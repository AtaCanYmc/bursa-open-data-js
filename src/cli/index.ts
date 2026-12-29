#!/usr/bin/env node
import { Command, Option } from "commander";
import Table from "cli-table3";
import pc from "picocolors";
import { pathToFileURL } from "node:url";
import { BursaClient, RequestOptions } from "../client.js";
import { checkApiHealth } from "../common/monitoring/healthCheck.js";
import { belediye } from "../endpoints/belediye.js";
import { buski } from "../endpoints/buski.js";
import { ckan } from "../endpoints/ckan.js";
import { BursaAPI } from "../index.js";
import { PACKAGE_VERSION } from "../version.js";

export type OutputFormat = "table" | "json" | "csv" | "ndjson";

export const CLI_EXIT_CODES = {
    SUCCESS: 0,
    UPSTREAM_ERROR: 1,
    INVALID_ARGUMENTS: 2,
} as const;

class CliUsageError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "CliUsageError";
    }
}

function formatValue(val: unknown): string {
    const raw = typeof val === "object" && val !== null ? JSON.stringify(val) : String(val ?? "");
    const singleLine = raw.replace(/[\r\n\t]+/g, " ");
    return singleLine.length > 40 ? `${singleLine.slice(0, 37)}...` : singleLine;
}

function escapeCsvCell(value: unknown): string {
    if (value === null || value === undefined) return "";
    const raw = typeof value === "object" ? JSON.stringify(value) : String(value);
    return /[",\r\n]/.test(raw) ? `"${raw.replace(/"/g, '""')}"` : raw;
}

export function formatCsv(items: Record<string, unknown>[]): string {
    if (items.length === 0) return "";
    const keySet = new Set<string>();
    for (const item of items) {
        if (item && typeof item === "object") {
            for (const key of Object.keys(item)) keySet.add(key);
        }
    }
    const headers = Array.from(keySet);
    const lines = [headers.map(escapeCsvCell).join(",")];
    for (const item of items) {
        lines.push(headers.map((h) => escapeCsvCell(item?.[h])).join(","));
    }
    return lines.join("\n");
}

function parseInteger(value: string, option: string, allowZero = false): number {
    if (!/^\d+$/.test(value)) {
        throw new CliUsageError(`${option} pozitif bir tam sayı olmalıdır.`);
    }
    const parsed = Number(value);
    if (!Number.isSafeInteger(parsed) || (allowZero ? parsed < 0 : parsed < 1)) {
        throw new CliUsageError(`${option} ${allowZero ? "sıfır veya pozitif" : "pozitif"} bir tam sayı olmalıdır.`);
    }
    return parsed;
}

function printJson(value: unknown, compact: boolean): void {
    console.log(compact ? JSON.stringify(value) : JSON.stringify(value, null, 2));
}

function printTable(items: Record<string, any>[], emptyMessage: string): void {
    if (items.length === 0) {
        console.log(pc.yellow(emptyMessage));
        return;
    }
    const keysToShow = Object.keys(items[0]).slice(0, 6);
    const table = new Table({
        head: keysToShow.map((k) => pc.bold(pc.green(k))),
        style: { head: [], border: ["green"] },
    });
    for (const item of items) {
        table.push(keysToShow.map((k) => formatValue(item[k])));
    }
    console.log(table.toString());
}

function outputFormatOption(): Option {
    return new Option("-f, --format <format>", "Çıktı biçimi")
        .choices(["table", "json", "csv", "ndjson"])
        .default("table");
}

function handleCommandError(error: unknown): void {
    const code = error instanceof CliUsageError ? CLI_EXIT_CODES.INVALID_ARGUMENTS : CLI_EXIT_CODES.UPSTREAM_ERROR;
    const message = error instanceof Error ? error.message : String(error);
    console.error(pc.bold(pc.red("Hata: ")) + pc.red(message));
    process.exitCode = code;
}

function generateCompletionScript(shell: string): string {
    const commands = "search inspect hal etkinlik baraj endpoints call health completion";
    switch (shell) {
        case "bash":
            return `complete -W "${commands}" bursa-cli`;
        case "zsh":
            return `#compdef bursa-cli\n_bursa_cli() { compadd ${commands}; }\ncompdef _bursa_cli bursa-cli`;
        case "fish":
            return `complete -c bursa-cli -f -n "__fish_use_subcommand" -a "${commands}"`;
        default:
            throw new CliUsageError(`Desteklenmeyen kabuk: '${shell}'. Desteklenen değerler: bash, zsh, fish.`);
    }
}

const DISALLOWED_CLI_PROPERTIES = new Set(["__proto__", "constructor", "prototype", "client", "cache", "clearCache"]);
const NON_CALLABLE_CLI_ENDPOINTS = new Set(["ckan.query"]);

function listApiEndpoints(api: BursaAPI): string[] {
    const endpoints: string[] = [];
    for (const [namespace, service] of Object.entries(api)) {
        if (
            typeof service === "object" &&
            service !== null &&
            !DISALLOWED_CLI_PROPERTIES.has(namespace) &&
            Object.prototype.hasOwnProperty.call(api, namespace)
        ) {
            for (const methodName of Object.keys(service)) {
                const fullName = `${namespace}.${methodName}`;
                if (
                    !DISALLOWED_CLI_PROPERTIES.has(methodName) &&
                    !NON_CALLABLE_CLI_ENDPOINTS.has(fullName) &&
                    typeof (service as Record<string, unknown>)[methodName] === "function"
                ) {
                    endpoints.push(fullName);
                }
            }
        }
    }
    return endpoints;
}

function parseCliArg(raw: string): unknown {
    if (raw === "true") return true;
    if (raw === "false") return false;
    if (/^-?\d+(\.\d+)?$/.test(raw)) return Number(raw);
    if ((raw.startsWith("{") && raw.endsWith("}")) || (raw.startsWith("[") && raw.endsWith("]"))) {
        try {
            return JSON.parse(raw);
        } catch {
            return raw;
        }
    }
    return raw;
}

export function createProgram(
    clientFactory: () => BursaClient = () => new BursaClient(),
    signal?: AbortSignal,
): Command {
    const program = new Command();

    program
        .name("bursa-cli")
        .description("Bursa Open Data CLI")
        .version(PACKAGE_VERSION)
        .option("--timeout <ms>", "İstek zaman aşımı süresi (milisaniye)")
        .option("--pretty", "JSON çıktısını girintili biçimlendir")
        .option("--compact", "JSON çıktısını tek satır biçimde yazdır");

    const getRequestOptions = (): RequestOptions<any> | undefined => {
        const rawTimeout = program.opts<{ timeout?: string }>().timeout;
        const timeoutMs = rawTimeout !== undefined ? parseInteger(rawTimeout, "--timeout") : undefined;
        if (timeoutMs === undefined && !signal) return undefined;
        return {
            ...(timeoutMs !== undefined ? { timeoutMs } : {}),
            ...(signal ? { signal } : {}),
        };
    };

    const isCompactJson = (): boolean => {
        const opts = program.opts<{ pretty?: boolean; compact?: boolean }>();
        if (opts.pretty && opts.compact) {
            throw new CliUsageError("--pretty ve --compact seçenekleri aynı anda kullanılamaz.");
        }
        return opts.compact === true;
    };

    program
        .command("search")
        .description("Bursa Açık Yeşil CKAN kataloğunda veri seti arar.")
        .argument("<query>", "Arama terimi (örn. 'buski', 'baraj', 'hal')")
        .option("-l, --limit <number>", "Gösterilecek azami sonuç sayısı", "10")
        .addOption(outputFormatOption())
        .action(async (query: string, options: { limit: string; format: OutputFormat }) => {
            try {
                const compact = isCompactJson();
                const limit = parseInteger(options.limit, "--limit");
                const result = await ckan(clientFactory()).searchPackages(query, { rows: limit }, getRequestOptions());
                if (options.format === "json") return printJson(result, compact);
                if (options.format === "csv") {
                    console.log(
                        formatCsv(
                            result.results.map((p) => ({
                                id: p.id,
                                name: p.name,
                                title: p.title,
                                num_resources: p.num_resources,
                            })),
                        ),
                    );
                    return;
                }
                if (options.format === "ndjson") {
                    for (const pkg of result.results) console.log(JSON.stringify(pkg));
                    return;
                }
                printTable(
                    result.results.map((p) => ({ slug: p.name, baslik: p.title, kaynaklar: p.num_resources })),
                    `"${query}" ile eşleşen veri seti bulunamadı.`,
                );
            } catch (error) {
                handleCommandError(error);
            }
        });

    program
        .command("inspect")
        .description("Belirli bir Açık Yeşil veri setinin kaynaklarını listeler.")
        .argument("<dataset>", "Veri seti slug adı veya UUID")
        .addOption(outputFormatOption())
        .action(async (dataset: string, options: { format: OutputFormat }) => {
            try {
                const compact = isCompactJson();
                const pkg = await ckan(clientFactory()).getPackage(dataset, getRequestOptions());
                if (options.format === "json") return printJson(pkg, compact);
                const resources = pkg.resources ?? [];
                if (options.format === "csv") {
                    console.log(
                        formatCsv(resources.map((r) => ({ id: r.id, name: r.name, format: r.format, url: r.url }))),
                    );
                    return;
                }
                if (options.format === "ndjson") {
                    for (const r of resources) console.log(JSON.stringify(r));
                    return;
                }
                printTable(
                    resources.map((r) => ({ format: r.format, ad: r.name, url: r.url })),
                    "Kaynak bulunamadı.",
                );
            } catch (error) {
                handleCommandError(error);
            }
        });

    program
        .command("hal")
        .description("Bursa Toptancı Hali günlük sebze ve meyve fiyatlarını listeler.")
        .option("-l, --limit <number>", "Kayıt limiti", "15")
        .addOption(outputFormatOption())
        .action(async (options: { limit: string; format: OutputFormat }) => {
            try {
                const compact = isCompactJson();
                const limit = parseInteger(options.limit, "--limit");
                const items = (await belediye(clientFactory()).getHalFiyatlari(getRequestOptions())).slice(0, limit);
                if (options.format === "json") return printJson(items, compact);
                if (options.format === "csv") {
                    console.log(formatCsv(items as Record<string, unknown>[]));
                    return;
                }
                if (options.format === "ndjson") {
                    for (const item of items) console.log(JSON.stringify(item));
                    return;
                }
                printTable(
                    items.map((x) => ({
                        urun: x.urun_ad,
                        kategori: x.KategoriIsim,
                        min: x.min,
                        max: x.max,
                        birim: x.br,
                        tarih: x.tarih,
                    })),
                    "Hal verisi bulunamadı.",
                );
            } catch (error) {
                handleCommandError(error);
            }
        });

    program
        .command("etkinlik")
        .description("Bursa Büyükşehir Belediyesi etkinliklerini listeler.")
        .option("-l, --limit <number>", "Kayıt limiti", "10")
        .addOption(outputFormatOption())
        .action(async (options: { limit: string; format: OutputFormat }) => {
            try {
                const compact = isCompactJson();
                const limit = parseInteger(options.limit, "--limit");
                const items = (await belediye(clientFactory()).getEtkinlikler(getRequestOptions())).slice(0, limit);
                if (options.format === "json") return printJson(items, compact);
                if (options.format === "csv") {
                    console.log(formatCsv(items.map((x) => ({ id: x.id, adi: x.adi }))));
                    return;
                }
                if (options.format === "ndjson") {
                    for (const item of items) console.log(JSON.stringify(item));
                    return;
                }
                printTable(
                    items.map((x) => ({ id: x.id, etkinlik: x.adi })),
                    "Etkinlik bulunamadı.",
                );
            } catch (error) {
                handleCommandError(error);
            }
        });

    program
        .command("baraj")
        .description("BUSKİ günlük baraj doluluk verisini döndürür.")
        .addOption(outputFormatOption())
        .action(async (options: { format: OutputFormat }) => {
            try {
                const compact = isCompactJson();
                const data = await buski(clientFactory()).getBarajDolulukGunluk(getRequestOptions());
                if (options.format === "json" || options.format === "ndjson") return printJson(data, compact);
                printJson(data, compact);
            } catch (error) {
                handleCommandError(error);
            }
        });

    program
        .command("endpoints")
        .description("Çağrılabilir tüm Bursa servis metotlarını listeler.")
        .addOption(outputFormatOption())
        .action((options: { format: OutputFormat }) => {
            try {
                const compact = isCompactJson();
                const items = listApiEndpoints(new BursaAPI());
                if (options.format === "json") return printJson(items, compact);
                if (options.format === "csv") {
                    console.log(formatCsv(items.map((endpoint) => ({ endpoint }))));
                    return;
                }
                if (options.format === "ndjson") {
                    for (const endpoint of items) console.log(JSON.stringify(endpoint));
                    return;
                }
                printTable(
                    items.map((endpoint) => {
                        const [namespace, method] = endpoint.split(".");
                        return { namespace, method };
                    }),
                    "Uç nokta bulunamadı.",
                );
            } catch (error) {
                handleCommandError(error);
            }
        });

    program
        .command("call")
        .description("Herhangi bir Bursa servis metodunu çağırır (örn. turizm.getTiyatrolar, cbs.getIlceNufus 2024).")
        .argument("<endpoint>", "Servis metodu (adAlani.metot)")
        .argument("[args...]", "Metoda geçirilecek isteğe bağlı argümanlar")
        .addOption(outputFormatOption())
        .action(async (endpoint: string, rawArgs: string[], options: { format: OutputFormat }) => {
            try {
                const compact = isCompactJson();
                const parts = endpoint.trim().split(".");
                if (parts.length !== 2 || !parts[0] || !parts[1]) {
                    throw new CliUsageError("Uç nokta 'adAlani.metot' biçiminde olmalıdır (örn. cbs.getDiniTesisler).");
                }
                const [namespace, methodName] = parts;
                const requestOptions = getRequestOptions();
                const client = clientFactory();
                const api = new BursaAPI({
                    fetch: (url, init) => client.fetchRaw(url, init, requestOptions),
                    ...(requestOptions?.timeoutMs !== undefined ? { timeoutMs: requestOptions.timeoutMs } : {}),
                });
                if (DISALLOWED_CLI_PROPERTIES.has(namespace) || !Object.prototype.hasOwnProperty.call(api, namespace)) {
                    throw new CliUsageError(`Geçersiz ad alanı: '${namespace}'.`);
                }
                const service = (api as unknown as Record<string, Record<string, unknown>>)[namespace];
                if (
                    !service ||
                    typeof service !== "object" ||
                    DISALLOWED_CLI_PROPERTIES.has(methodName) ||
                    NON_CALLABLE_CLI_ENDPOINTS.has(`${namespace}.${methodName}`) ||
                    !Object.prototype.hasOwnProperty.call(service, methodName) ||
                    typeof service[methodName] !== "function"
                ) {
                    throw new CliUsageError(`'${methodName}' metodu '${namespace}' ad alanında bulunamadı.`);
                }
                const parsedArgs = rawArgs.map(parseCliArg);
                const result = await (service[methodName] as (...a: unknown[]) => Promise<unknown>)(...parsedArgs);
                if (options.format === "json") return printJson(result, compact);
                const rows = Array.isArray(result)
                    ? result
                    : Array.isArray((result as { features?: unknown[] })?.features)
                      ? ((result as { features: Record<string, unknown>[] }).features ?? [])
                      : undefined;
                if (options.format === "csv" && rows) {
                    console.log(formatCsv(rows as Record<string, unknown>[]));
                    return;
                }
                if (options.format === "ndjson" && rows) {
                    for (const row of rows) console.log(JSON.stringify(row));
                    return;
                }
                if (options.format === "table" && rows && rows.length > 0 && typeof rows[0] === "object") {
                    printTable(rows.slice(0, 25) as Record<string, any>[], "Veri bulunamadı.");
                    return;
                }
                printJson(result, compact);
            } catch (error) {
                handleCommandError(error);
            }
        });

    program
        .command("health")
        .description("Bursa Açık Yeşil ve API Gateway servislerinin sağlığını kontrol eder.")
        .addOption(outputFormatOption())
        .action(async (options: { format: OutputFormat }) => {
            try {
                const compact = isCompactJson();
                const requestOptions = getRequestOptions();
                const client = clientFactory();
                const api = new BursaAPI({
                    fetch: (url, init) => client.fetchRaw(url, init),
                    ...(requestOptions?.timeoutMs !== undefined ? { timeoutMs: requestOptions.timeoutMs } : {}),
                });
                const report = await checkApiHealth(api, undefined, {
                    timeoutMs: requestOptions?.timeoutMs ?? 10_000,
                    signal: requestOptions?.signal,
                });

                if (options.format === "json") {
                    printJson(report, compact);
                } else if (options.format === "csv") {
                    console.log(
                        formatCsv(
                            report.results.map((r) => ({
                                name: r.name,
                                status: r.status,
                                latencyMs: r.latencyMs,
                                recordCount: r.recordCount ?? "",
                            })),
                        ),
                    );
                } else if (options.format === "ndjson") {
                    for (const r of report.results) console.log(JSON.stringify(r));
                } else {
                    console.log(`${pc.bold("Overall Status:")} ${report.overallStatus} (${report.checkedAt})\n`);
                    printTable(
                        report.results.map((r) => ({
                            probe: r.name,
                            status: r.status,
                            latencyMs: r.latencyMs,
                            records: r.recordCount ?? "-",
                            error: r.errorCode ?? "",
                        })),
                        "Prob bulunamadı.",
                    );
                }

                if (report.overallStatus === "unhealthy") {
                    process.exitCode = CLI_EXIT_CODES.UPSTREAM_ERROR;
                }
            } catch (error) {
                handleCommandError(error);
            }
        });

    program
        .command("completion")
        .description("Kabuk otomatik tamamlama betiği üretir (bash, zsh veya fish).")
        .argument("<shell>", "Hedef kabuk: bash, zsh veya fish")
        .action((shell: string) => {
            try {
                console.log(generateCompletionScript(shell.trim().toLowerCase()));
            } catch (error) {
                handleCommandError(error);
            }
        });

    return program;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    createProgram().parseAsync(process.argv);
}
