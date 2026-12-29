import { CacheProvider, MemoryCache, MemoryCacheOptions } from "./common/cache/memoryCache.js";
import { AbortError, ApiError, BursaError, isAbortError, NetworkError, TimeoutError } from "./common/errors/index.js";
import { executeWithRetry, parseRetryAfter, RetryConfig } from "./common/retry/retryMiddleware.js";
import { fetchJsonpSafe } from "./common/transport/jsonp.js";
import { CsvParseOptions, parseCsvRecords } from "./common/utils/csv.js";
import { ResponseValidator } from "./common/utils/validation.js";

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export type BrowserTransportMode = "jsonp" | "fetch" | "fetch-first";

export type CacheMode = "default" | "no-cache" | "reload";

export type QueryParams = Record<string, string | number | boolean | null | undefined>;

export interface BursaLogger {
    debug?: (message: string, meta?: Record<string, unknown>) => void;
    info?: (message: string, meta?: Record<string, unknown>) => void;
    warn?: (message: string, meta?: Record<string, unknown>) => void;
    error?: (message: string, meta?: Record<string, unknown>) => void;
}

export interface BursaRequestContext {
    url: string;
    operation: "get" | "ckan" | "dump" | "csv";
    cacheKey?: string;
}

export interface BursaResponseContext extends BursaRequestContext {
    durationMs: number;
    fromCache: boolean;
}

export interface BursaErrorContext extends BursaRequestContext {
    durationMs: number;
    error: unknown;
}

export interface BursaInterceptors {
    onRequest?: (ctx: BursaRequestContext) => void | Promise<void>;
    onResponse?: (ctx: BursaResponseContext) => void | Promise<void>;
    onError?: (ctx: BursaErrorContext) => void | Promise<void>;
}

export interface RequestOptions<T = unknown> {
    timeoutMs?: number;
    signal?: AbortSignal;
    validate?: ResponseValidator<T>;
    cache?: CacheMode;
}

export interface CsvRequestOptions<T = unknown> extends RequestOptions<T>, CsvParseOptions {}

export interface BursaClientOptions {
    /** Bursa Büyükşehir Belediyesi API Gateway taban adresi. Varsayılan: https://bapi.bursa.bel.tr/apigateway/ */
    baseUrl?: string;
    /** Bursa Açık Yeşil CKAN API adresi. Varsayılan: https://acikyesil.bursa.bel.tr/api/3/action/ */
    ckanBaseUrl?: string;
    /** Bursa Açık Yeşil CKAN Datastore Dump adresi. Varsayılan: https://acikyesil.bursa.bel.tr/datastore/dump/ */
    ckanDumpBaseUrl?: string;
    cache?: boolean | MemoryCacheOptions | CacheProvider;
    retry?: boolean | RetryConfig;
    timeoutMs?: number;
    fetch?: FetchLike;
    browserTransport?: BrowserTransportMode;
    responseValidator?: ResponseValidator<any>;
    logger?: BursaLogger;
    interceptors?: BursaInterceptors;
}

const DEFAULT_BASE_URL = "https://bapi.bursa.bel.tr/apigateway/";
const DEFAULT_CKAN_BASE_URL = "https://acikyesil.bursa.bel.tr/api/3/action/";
const DEFAULT_CKAN_DUMP_BASE_URL = "https://acikyesil.bursa.bel.tr/datastore/dump/";

function isBrowserEnv(): boolean {
    return typeof window !== "undefined";
}

function createHttpApiError(res: Response, message: string, url: string): ApiError {
    const retryAfterHeader = typeof res.headers?.get === "function" ? res.headers.get("retry-after") : null;
    const retryAfterMs = parseRetryAfter(retryAfterHeader);
    return new ApiError(message, {
        status: res.status,
        retryAfterMs,
        url,
    });
}

function assertSafeRelativePath(path: string, label: string): string {
    const normalized = path.replace(/^\/+/, "");
    if (
        normalized.includes("..") ||
        normalized.includes("\\") ||
        /%2e/i.test(normalized) ||
        /[\r\n]/.test(normalized) ||
        /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(normalized)
    ) {
        throw new Error(`Geçersiz veya güvensiz ${label}: ${path}`);
    }
    return normalized;
}

export class BursaClient {
    private readonly baseUrl: string;
    private readonly ckanBaseUrl: string;
    private readonly ckanDumpBaseUrl: string;
    private readonly cacheProvider?: CacheProvider;
    private readonly retryConfig?: boolean | RetryConfig;
    private readonly defaultTimeoutMs?: number;
    private readonly customFetch?: FetchLike;
    private readonly browserTransport: BrowserTransportMode;
    private readonly responseValidator?: ResponseValidator<any>;
    private readonly logger?: BursaLogger;
    private readonly interceptors?: BursaInterceptors;

    constructor(
        baseUrlOrOptions: string | BursaClientOptions = DEFAULT_BASE_URL,
        ckanBaseUrl = DEFAULT_CKAN_BASE_URL,
        ckanDumpBaseUrl = DEFAULT_CKAN_DUMP_BASE_URL,
    ) {
        if (typeof baseUrlOrOptions === "object" && baseUrlOrOptions !== null) {
            this.baseUrl = baseUrlOrOptions.baseUrl ?? DEFAULT_BASE_URL;
            this.ckanBaseUrl = baseUrlOrOptions.ckanBaseUrl ?? DEFAULT_CKAN_BASE_URL;
            this.ckanDumpBaseUrl = baseUrlOrOptions.ckanDumpBaseUrl ?? DEFAULT_CKAN_DUMP_BASE_URL;
            this.retryConfig = baseUrlOrOptions.retry;
            this.defaultTimeoutMs = baseUrlOrOptions.timeoutMs;
            this.customFetch = baseUrlOrOptions.fetch;
            this.browserTransport = baseUrlOrOptions.browserTransport ?? "jsonp";
            this.responseValidator = baseUrlOrOptions.responseValidator;
            this.logger = baseUrlOrOptions.logger;
            this.interceptors = baseUrlOrOptions.interceptors;

            if (baseUrlOrOptions.cache === true) {
                this.cacheProvider = new MemoryCache();
            } else if (typeof baseUrlOrOptions.cache === "object" && baseUrlOrOptions.cache !== null) {
                if ("get" in baseUrlOrOptions.cache) {
                    this.cacheProvider = baseUrlOrOptions.cache as CacheProvider;
                } else {
                    this.cacheProvider = new MemoryCache(baseUrlOrOptions.cache);
                }
            }
        } else {
            this.baseUrl = baseUrlOrOptions;
            this.ckanBaseUrl = ckanBaseUrl;
            this.ckanDumpBaseUrl = ckanDumpBaseUrl;
            this.browserTransport = "jsonp";
        }
    }

    get cache(): CacheProvider | undefined {
        return this.cacheProvider;
    }

    clearCache(): void {
        this.cacheProvider?.clear();
    }

    private resolveTimeout(options?: RequestOptions<any>, fallbackMs?: number): number | undefined {
        const candidate = options?.timeoutMs !== undefined ? options.timeoutMs : this.defaultTimeoutMs;
        if (candidate === 0) {
            return undefined;
        }
        if (typeof candidate === "number" && Number.isFinite(candidate) && candidate > 0) {
            return candidate;
        }
        return fallbackMs;
    }

    private validateResponse<T>(data: unknown, url: string, options?: RequestOptions<T>): T {
        const validator = options?.validate ?? this.responseValidator;
        return validator ? validator(data, { url }) : (data as T);
    }

    private async runWithLifecycle<T>(
        ctx: BursaRequestContext,
        options: RequestOptions<T> | undefined,
        fetcher: () => Promise<T>,
    ): Promise<T> {
        const cacheMode: CacheMode = options?.cache ?? "default";
        const startedAt = Date.now();

        this.logger?.debug?.("İstek başlatıldı", { operation: ctx.operation, url: ctx.url, cacheMode });
        await this.interceptors?.onRequest?.(ctx);

        try {
            if (this.cacheProvider && ctx.cacheKey && cacheMode === "default") {
                const cached = await this.cacheProvider.get<T>(ctx.cacheKey);
                if (cached !== undefined) {
                    const durationMs = Date.now() - startedAt;
                    this.logger?.debug?.("Önbellekten yanıt döndü", {
                        operation: ctx.operation,
                        url: ctx.url,
                        durationMs,
                    });
                    await this.interceptors?.onResponse?.({ ...ctx, durationMs, fromCache: true });
                    return cached;
                }
            }

            const result = this.retryConfig
                ? await executeWithRetry(fetcher, this.retryConfig, options?.signal)
                : await fetcher();

            if (this.cacheProvider && ctx.cacheKey && cacheMode !== "no-cache") {
                await this.cacheProvider.set(ctx.cacheKey, result);
            }

            const durationMs = Date.now() - startedAt;
            this.logger?.info?.("İstek tamamlandı", { operation: ctx.operation, url: ctx.url, durationMs });
            await this.interceptors?.onResponse?.({ ...ctx, durationMs, fromCache: false });
            return result;
        } catch (error) {
            const durationMs = Date.now() - startedAt;
            this.logger?.error?.("İstek başarısız", {
                operation: ctx.operation,
                url: ctx.url,
                durationMs,
                error: error instanceof Error ? error.message : String(error),
            });
            await this.interceptors?.onError?.({ ...ctx, durationMs, error });
            throw error;
        }
    }

    async fetchRaw(url: string, init?: RequestInit, options?: RequestOptions<any>): Promise<Response> {
        const timeoutMs = this.resolveTimeout(options);
        const externalSignal = options?.signal ?? init?.signal ?? undefined;

        if (externalSignal?.aborted) {
            throw new AbortError("İstek iptal edildi", { url, cause: externalSignal.reason });
        }

        const fetchFn: FetchLike =
            this.customFetch ?? ((input, reqInit) => (reqInit === undefined ? fetch(input) : fetch(input, reqInit)));

        if (!timeoutMs && !externalSignal) {
            try {
                return init ? await fetchFn(url, init) : await fetchFn(url);
            } catch (error) {
                if (error instanceof BursaError) {
                    throw error;
                }
                if (isAbortError(error)) {
                    throw new AbortError("İstek iptal edildi", { url, cause: error });
                }
                throw new NetworkError(error instanceof Error ? error.message : String(error), { url, cause: error });
            }
        }

        const controller = new AbortController();
        let timedOut = false;
        let timer: ReturnType<typeof setTimeout> | undefined;

        const onExternalAbort = () => {
            controller.abort(externalSignal?.reason);
        };

        if (externalSignal) {
            externalSignal.addEventListener("abort", onExternalAbort, { once: true });
        }

        if (timeoutMs) {
            timer = setTimeout(() => {
                timedOut = true;
                controller.abort();
            }, timeoutMs);
        }

        try {
            return await fetchFn(url, {
                ...(init ?? {}),
                signal: controller.signal,
            });
        } catch (error) {
            if (timedOut && timeoutMs) {
                throw new TimeoutError(timeoutMs, { url, cause: error });
            }
            if (externalSignal?.aborted || isAbortError(error)) {
                throw new AbortError("İstek iptal edildi", { url, cause: error });
            }
            if (error instanceof BursaError) {
                throw error;
            }
            throw new NetworkError(error instanceof Error ? error.message : String(error), { url, cause: error });
        } finally {
            if (timer !== undefined) {
                clearTimeout(timer);
            }
            if (externalSignal) {
                externalSignal.removeEventListener("abort", onExternalAbort);
            }
        }
    }

    async get<T = any>(path: string, params?: QueryParams, options?: RequestOptions<T>): Promise<T> {
        const normalizedPath = assertSafeRelativePath(path, "istek yolu");
        const query = new URLSearchParams();
        if (params) {
            for (const key of Object.keys(params).sort()) {
                const value = params[key];
                if (value !== undefined && value !== null) {
                    query.append(key, String(value));
                }
            }
        }
        const qs = query.toString();
        const url = qs
            ? `${this.baseUrl}${normalizedPath}${normalizedPath.includes("?") ? "&" : "?"}${qs}`
            : `${this.baseUrl}${normalizedPath}`;
        const cacheKey = `GET:${url}`;

        return this.runWithLifecycle({ url, operation: "get", cacheKey }, options, async () => {
            const res = await this.fetchRaw(url, undefined, options);
            if (!res.ok) {
                throw createHttpApiError(res, `API response error: ${res.status}`, url);
            }
            const data = await res.json();
            return this.validateResponse<T>(data, url, options);
        });
    }

    async getCKAN<T = any>(action: string, params: Record<string, any> = {}, options?: RequestOptions<T>): Promise<T> {
        const cleanAction = assertSafeRelativePath(action, "CKAN aksiyonu");
        const queryParams = new URLSearchParams();

        for (const [key, value] of Object.entries(params)) {
            if (value !== undefined && value !== null) {
                if (typeof value === "object") {
                    queryParams.append(key, JSON.stringify(value));
                } else {
                    queryParams.append(key, String(value));
                }
            }
        }

        const qs = queryParams.toString();
        const url = qs ? `${this.ckanBaseUrl}${cleanAction}?${qs}` : `${this.ckanBaseUrl}${cleanAction}`;
        const cacheKey = `CKAN:${url}`;

        return this.runWithLifecycle({ url, operation: "ckan", cacheKey }, options, async () => {
            let rawResult: unknown;
            if (!isBrowserEnv() || this.browserTransport === "fetch") {
                rawResult = await this.getCKANWithFetch<T>(url, options);
            } else if (this.browserTransport === "fetch-first") {
                try {
                    rawResult = await this.getCKANWithFetch<T>(url, options);
                } catch (error) {
                    if (error instanceof NetworkError) {
                        rawResult = await this.getCKANWithJsonp<T>(url, options);
                    } else {
                        throw error;
                    }
                }
            } else {
                rawResult = await this.getCKANWithJsonp<T>(url, options);
            }

            return this.validateResponse<T>(rawResult, url, options);
        });
    }

    private async getCKANWithJsonp<T>(url: string, options?: RequestOptions<T>): Promise<T> {
        const timeoutMs = this.resolveTimeout(options, 10_000);
        const data = await fetchJsonpSafe<any>(url, {
            callbackParam: "callback",
            timeoutMs,
            signal: options?.signal,
        });

        if (data && typeof data === "object" && data.success) {
            return data.result as T;
        }
        throw new BursaError(`JSONP Hatası: ${data?.error?.message || "API verisi alınamadı"}`, {
            code: "CKAN_ERROR",
            url,
        });
    }

    private async getCKANWithFetch<T>(url: string, options?: RequestOptions<T>): Promise<T> {
        let res: Response;
        try {
            res = await this.fetchRaw(url, undefined, options);
        } catch (error) {
            if (error instanceof NetworkError) {
                throw new NetworkError(`CKAN Hatası: ${error.message}`, { url, cause: error.cause ?? error });
            }
            throw error;
        }

        if (!res.ok) {
            throw createHttpApiError(res, `CKAN Hatası: CKAN API response error: ${res.status}`, url);
        }

        let data: any;
        try {
            data = await res.json();
        } catch (error) {
            throw new BursaError(`CKAN Hatası: ${error instanceof Error ? error.message : "JSON çözümlenemedi"}`, {
                code: "CKAN_PARSE_ERROR",
                url,
                cause: error,
            });
        }

        if (data && typeof data === "object" && data.success) {
            return data.result as T;
        }
        throw new BursaError(`CKAN Hatası: ${data?.error?.message || "API verisi alınamadı"}`, {
            code: "CKAN_ERROR",
            url,
        });
    }

    async getCKANDump<T = any>(resourceId: string, options?: RequestOptions<T>): Promise<T> {
        const trimmed = resourceId.trim();
        if (!trimmed) {
            throw new Error("Geçersiz veya boş CKAN kaynak kimliği");
        }
        const cleanId = encodeURIComponent(trimmed);
        const url = `${this.ckanDumpBaseUrl}${cleanId}?format=json`;
        const cacheKey = `DUMP:${url}`;

        return this.runWithLifecycle({ url, operation: "dump", cacheKey }, options, async () => {
            const res = await this.fetchRaw(url, undefined, options);
            if (!res.ok) {
                throw createHttpApiError(res, `CKAN Dump Hatası: CKAN Dump API response error: ${res.status}`, url);
            }
            const data = (await res.json()) as T;
            return this.validateResponse<T>(data, url, options);
        });
    }

    async getCSV<T = Record<string, string>>(
        url: string,
        delimiter = ";",
        options?: CsvRequestOptions<T[]>,
    ): Promise<T[]> {
        const stringColsKey = options?.stringColumns ? [...options.stringColumns].sort().join(",") : "";
        const parseNumsKey = options?.parseNumbers === false ? "0" : "1";
        const cacheKey = `CSV:${url}|d=${delimiter}|n=${parseNumsKey}|s=${stringColsKey}`;

        return this.runWithLifecycle({ url, operation: "csv", cacheKey }, options, async () => {
            const res = await this.fetchRaw(url, undefined, options);
            if (!res.ok) {
                throw createHttpApiError(res, `CSV API response error: ${res.status}`, url);
            }
            const text = await res.text();
            const parsed = parseCsvRecords<T>(text, delimiter, options);
            return this.validateResponse<T[]>(parsed, url, options);
        });
    }
}
