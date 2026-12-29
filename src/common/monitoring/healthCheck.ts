import { RequestOptions } from "../../client.js";
import { ApiError, BursaError } from "../errors/index.js";
import type { BursaAPI } from "../../index.js";

export type HealthStatus = "healthy" | "degraded" | "unhealthy";

export interface HealthProbe {
    name: string;
    run: (api: BursaAPI, options?: RequestOptions<any>) => Promise<unknown>;
    expectedFields?: string[];
    slowThresholdMs?: number;
}

export interface SchemaDriftResult {
    missingFields: string[];
    unexpectedFields: string[];
}

export interface EndpointHealthResult {
    name: string;
    status: HealthStatus;
    latencyMs: number;
    recordCount: number | null;
    missingFields: string[];
    unexpectedFields: string[];
    httpStatus?: number;
    errorCode?: string;
    errorMessage?: string;
}

export interface HealthReport {
    checkedAt: string;
    overallStatus: HealthStatus;
    totalProbes: number;
    healthy: number;
    degraded: number;
    unhealthy: number;
    results: EndpointHealthResult[];
}

export interface HealthCheckOptions {
    timeoutMs?: number;
    signal?: AbortSignal;
    slowThresholdMs?: number;
}

function extractSampleRecord(data: unknown): { sample: Record<string, unknown> | null; count: number | null } {
    if (Array.isArray(data)) {
        const first = data[0];
        return {
            sample:
                first && typeof first === "object" && !Array.isArray(first) ? (first as Record<string, unknown>) : null,
            count: data.length,
        };
    }

    if (data && typeof data === "object") {
        const obj = data as Record<string, unknown>;
        for (const arrayKey of ["features", "records", "results"]) {
            const candidate = obj[arrayKey];
            if (Array.isArray(candidate)) {
                const first = candidate[0];
                return {
                    sample:
                        first && typeof first === "object" && !Array.isArray(first)
                            ? (first as Record<string, unknown>)
                            : null,
                    count: candidate.length,
                };
            }
        }
        return { sample: obj, count: 1 };
    }

    return { sample: null, count: null };
}

export function detectSchemaDrift(data: unknown, expectedFields: string[] = []): SchemaDriftResult {
    if (expectedFields.length === 0) {
        return { missingFields: [], unexpectedFields: [] };
    }
    const { sample } = extractSampleRecord(data);
    if (!sample) {
        return { missingFields: [], unexpectedFields: [] };
    }
    const actualKeys = new Set(Object.keys(sample));
    const expectedSet = new Set(expectedFields);
    return {
        missingFields: expectedFields.filter((field) => !actualKeys.has(field)),
        unexpectedFields: Array.from(actualKeys).filter((key) => !expectedSet.has(key)),
    };
}

export const DEFAULT_HEALTH_PROBES: HealthProbe[] = [
    {
        name: "belediye.getHalFiyatlari",
        run: (api, opts) => api.belediye.getHalFiyatlari(opts),
        expectedFields: ["urun_ad", "min", "max", "tarih"],
    },
    {
        name: "belediye.getEtkinlikler",
        run: (api, opts) => api.belediye.getEtkinlikler(opts),
        expectedFields: ["id", "adi"],
    },
    {
        name: "buski.getBarajDolulukGunluk",
        run: (api, opts) => api.buski.getBarajDolulukGunluk(opts),
    },
    {
        name: "turizm.getMuzeler",
        run: (api, opts) => api.turizm.getMuzeler(opts),
    },
    {
        name: "ckan.listPackages",
        run: (api, opts) => api.ckan.listPackages({ limit: 5 }, opts),
    },
];

export async function checkEndpointHealth(
    api: BursaAPI,
    probe: HealthProbe,
    options: HealthCheckOptions = {},
): Promise<EndpointHealthResult> {
    const slowThresholdMs = probe.slowThresholdMs ?? options.slowThresholdMs ?? 5000;
    const requestOptions: RequestOptions<any> = {
        cache: "no-cache",
        ...(options.timeoutMs !== undefined ? { timeoutMs: options.timeoutMs } : {}),
        ...(options.signal ? { signal: options.signal } : {}),
    };

    const startedAt = Date.now();
    try {
        const data = await probe.run(api, requestOptions);
        const latencyMs = Date.now() - startedAt;
        const { count } = extractSampleRecord(data);
        const drift = detectSchemaDrift(data, probe.expectedFields);
        const isDegraded = drift.missingFields.length > 0 || latencyMs > slowThresholdMs;

        return {
            name: probe.name,
            status: isDegraded ? "degraded" : "healthy",
            latencyMs,
            recordCount: count,
            missingFields: drift.missingFields,
            unexpectedFields: drift.unexpectedFields,
        };
    } catch (error) {
        const latencyMs = Date.now() - startedAt;
        return {
            name: probe.name,
            status: "unhealthy",
            latencyMs,
            recordCount: null,
            missingFields: [],
            unexpectedFields: [],
            ...(error instanceof ApiError ? { httpStatus: error.status } : {}),
            errorCode: error instanceof BursaError ? error.code : "ERROR",
            errorMessage: error instanceof Error ? error.message : String(error),
        };
    }
}

export async function checkApiHealth(
    api: BursaAPI,
    probes: HealthProbe[] = DEFAULT_HEALTH_PROBES,
    options: HealthCheckOptions = {},
): Promise<HealthReport> {
    const results = await Promise.all(probes.map((probe) => checkEndpointHealth(api, probe, options)));

    let healthy = 0;
    let degraded = 0;
    let unhealthy = 0;
    for (const r of results) {
        if (r.status === "healthy") healthy += 1;
        else if (r.status === "degraded") degraded += 1;
        else unhealthy += 1;
    }

    let overallStatus: HealthStatus = "healthy";
    if (unhealthy > 0 && healthy === 0 && degraded === 0) {
        overallStatus = "unhealthy";
    } else if (unhealthy > 0 || degraded > 0) {
        overallStatus = "degraded";
    }

    return {
        checkedAt: new Date().toISOString(),
        overallStatus,
        totalProbes: results.length,
        healthy,
        degraded,
        unhealthy,
        results,
    };
}
