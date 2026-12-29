import { afterEach, describe, expect, it, vi } from "vitest";
import {
    AbortError,
    ApiError,
    BursaClient,
    BursaError,
    MemoryCache,
    NetworkError,
    TimeoutError,
    ValidationError,
    calculateBackoff,
    createMockClient,
    executeWithRetry,
    isAbortError,
    isRetryableError,
    parseRetryAfter,
} from "../src/index.js";
import { createJsonpCallbackName, fetchJsonpSafe } from "../src/common/transport/jsonp.js";

describe("Errors", () => {
    it("hata sınıfları doğru alan ve bayrakları taşır", () => {
        const base = new BursaError("temel");
        expect(base.code).toBe("BURSA_ERROR");
        expect(base.name).toBe("BursaError");

        const err404 = new ApiError("yok", { status: 404, url: "https://x" });
        expect(err404.isClientError).toBe(true);
        expect(err404.isServerError).toBe(false);
        expect(err404.retryable).toBe(false);
        expect(err404.code).toBe("HTTP_CLIENT_ERROR");

        const err429 = new ApiError("limit", { status: 429, retryAfterMs: 2000 });
        expect(err429.retryable).toBe(true);
        expect(err429.retryAfterMs).toBe(2000);

        const err503 = new ApiError("sunucu", { status: 503 });
        expect(err503.isServerError).toBe(true);
        expect(err503.retryable).toBe(true);
        expect(err503.code).toBe("HTTP_SERVER_ERROR");

        const err302 = new ApiError("yönlendirme", { status: 302, retryable: true });
        expect(err302.code).toBe("API_ERROR");
        expect(err302.retryable).toBe(true);

        const timeout = new TimeoutError(500);
        expect(timeout.timeoutMs).toBe(500);
        expect(timeout.code).toBe("TIMEOUT");

        const net = new NetworkError("bağlantı yok");
        expect(net.code).toBe("NETWORK_ERROR");

        const abort = new AbortError();
        expect(abort.code).toBe("ABORTED");
        expect(isAbortError(abort)).toBe(true);
        expect(isAbortError({ name: "AbortError" })).toBe(true);
        expect(isAbortError({ code: "ABORT_ERR" })).toBe(true);
        expect(isAbortError(null)).toBe(false);
        expect(isAbortError("abort")).toBe(false);
        expect(isAbortError(new Error("other"))).toBe(false);

        const val = new ValidationError("şema hatası", ["a: eksik"]);
        expect(val.code).toBe("VALIDATION_ERROR");
        expect(val.details).toEqual(["a: eksik"]);
    });
});

describe("MemoryCache", () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    it("TTL, silme, temizleme, size ve maxItems tahliyesini doğru yönetir", () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));

        const cache = new MemoryCache({ defaultTtlMs: 1000, maxItems: 2 });
        cache.set("a", 1);
        cache.set("b", 2, 5000);
        expect(cache.has("a")).toBe(true);
        expect(cache.size()).toBe(2);

        // Mevcut anahtarı güncellemek sırayı yeniler ("a" en yeni olur, "b" tahliye edilir)
        cache.set("a", 10);
        cache.set("c", 3);
        expect(cache.get("a")).toBe(10);
        expect(cache.get("b")).toBeUndefined();
        expect(cache.get("c")).toBe(3);

        vi.advanceTimersByTime(1500);
        expect(cache.get("a")).toBeUndefined();
        expect(cache.size()).toBe(0);

        cache.set("x", 42);
        expect(cache.delete("x")).toBe(true);
        expect(cache.delete("x")).toBe(false);
        cache.set("y", 99);
        cache.clear();
        expect(cache.size()).toBe(0);

        // Geçersiz opsiyonlar varsayılanlara döner
        const fallback = new MemoryCache({ defaultTtlMs: -1, maxItems: 0 });
        fallback.set("k", "v", -10);
        expect(fallback.get("k")).toBe("v");
    });
});

describe("RetryMiddleware", () => {
    it("parseRetryAfter saniye, HTTP tarihi ve geçersiz değerleri ayrıştırır", () => {
        expect(parseRetryAfter(null)).toBeUndefined();
        expect(parseRetryAfter("   ")).toBeUndefined();
        expect(parseRetryAfter("12")).toBe(12_000);
        expect(parseRetryAfter("999999999999999999999")).toBeUndefined();
        expect(parseRetryAfter("12.5")).toBeUndefined();
        expect(parseRetryAfter("invalid-date")).toBeUndefined();

        const now = Date.UTC(2026, 0, 1, 0, 0, 0);
        expect(parseRetryAfter("Thu, 01 Jan 2026 00:00:05 GMT", now)).toBe(5000);
        expect(parseRetryAfter("Thu, 01 Jan 2026 00:00:00 GMT", now + 1000)).toBe(0);
    });

    it("calculateBackoff ve isRetryableError kenar durumlarını işler", () => {
        expect(calculateBackoff(1, { baseDelayMs: 100, maxDelayMs: 1000, jitter: false })).toBe(100);
        expect(calculateBackoff(3, { baseDelayMs: 100, maxDelayMs: 1000, jitter: false })).toBe(400);
        expect(calculateBackoff(10, { baseDelayMs: 100, maxDelayMs: 500, jitter: false })).toBe(500);
        const jittered = calculateBackoff(2, { baseDelayMs: 100, maxDelayMs: 1000, jitter: true });
        expect(jittered).toBeGreaterThanOrEqual(0);
        expect(jittered).toBeLessThan(200);

        expect(isRetryableError(null, [500])).toBe(false);
        expect(isRetryableError(new AbortError(), [500])).toBe(false);
        expect(isRetryableError(new ValidationError("bad"), [500])).toBe(false);
        expect(isRetryableError(new ApiError("err", { status: 503 }), [503])).toBe(true);
        expect(isRetryableError(new ApiError("err", { status: 400 }), [503])).toBe(false);
        expect(isRetryableError(new TimeoutError(100), [])).toBe(true);
        expect(isRetryableError(new NetworkError("net"), [])).toBe(true);
        expect(isRetryableError({ status: 429 }, [429])).toBe(true);
        expect(isRetryableError(new Error("HTTP 502 Bad Gateway"), [502])).toBe(true);
        expect(isRetryableError(new Error("ECONNRESET happened"), [])).toBe(true);
        expect(isRetryableError(new Error("unknown logic failure"), [500])).toBe(false);
    });

    it("executeWithRetry geçici hatalarda yeniden dener, Retry-After ve iptale uyar", async () => {
        let attempts = 0;
        const ok = await executeWithRetry(
            async () => {
                attempts += 1;
                if (attempts < 3) throw new ApiError("rate limit", { status: 429, retryAfterMs: 1 });
                return "done";
            },
            { retries: 3, baseDelayMs: 1, jitter: false, maxRetryAfterMs: 5 },
        );
        expect(ok).toBe("done");
        expect(attempts).toBe(3);

        // Retry kapalı / retries: 0
        await expect(executeWithRetry(async () => "direct", false)).resolves.toBe("direct");
        await expect(executeWithRetry(async () => "zero", { retries: 0 })).resolves.toBe("zero");

        // Yeniden denenemeyen hata hemen fırlatılır
        let nonRetryAttempts = 0;
        await expect(
            executeWithRetry(
                async () => {
                    nonRetryAttempts += 1;
                    throw new ApiError("bad", { status: 400 });
                },
                { retries: 3, baseDelayMs: 1 },
            ),
        ).rejects.toBeInstanceOf(ApiError);
        expect(nonRetryAttempts).toBe(1);

        // Önceden iptal edilmiş sinyal
        const preAborted = new AbortController();
        preAborted.abort("stop");
        await expect(executeWithRetry(async () => "x", true, preAborted.signal)).rejects.toBeInstanceOf(AbortError);

        // Bekleme sırasında iptal
        const midAbort = new AbortController();
        const promise = executeWithRetry(
            async () => {
                setTimeout(() => midAbort.abort(), 10);
                throw new NetworkError("down");
            },
            { retries: 2, baseDelayMs: 500, jitter: false },
            midAbort.signal,
        );
        await expect(promise).rejects.toBeInstanceOf(AbortError);
    });
});

describe("BursaClient yaşam döngüsü, güvenlik, önbellek ve taşıma", () => {
    it("path traversal, ters eğik çizgi, %2e ve CRLF yollarını reddeder", async () => {
        const client = new BursaClient({ fetch: vi.fn() });
        await expect(client.get("../secret")).rejects.toThrow("Geçersiz veya güvensiz");
        await expect(client.get("a\\b")).rejects.toThrow("Geçersiz veya güvensiz");
        await expect(client.get("a/%2e%2e/b")).rejects.toThrow("Geçersiz veya güvensiz");
        await expect(client.get("a\r\nb")).rejects.toThrow("Geçersiz veya güvensiz");
        await expect(client.get("https://evil.example/x")).rejects.toThrow("Geçersiz veya güvensiz");
        await expect(client.getCKANDump("   ")).rejects.toThrow("Geçersiz veya boş");
    });

    it("sorgu parametreleri, önbellek modları, interceptors ve logger çalışır", async () => {
        const events: string[] = [];
        const logs: string[] = [];
        const { client, calls } = createMockClient(
            [
                { match: "acikveri/test", response: { json: { ok: true } } },
                { match: "acikveri/fail", response: { status: 500, headers: { "retry-after": "2" }, json: {} } },
            ],
            {
                cache: { defaultTtlMs: 60_000 },
                logger: {
                    debug: (m) => logs.push(`debug:${m}`),
                    info: (m) => logs.push(`info:${m}`),
                    error: (m) => logs.push(`error:${m}`),
                },
                interceptors: {
                    onRequest: (ctx) => {
                        events.push(`req:${ctx.operation}`);
                    },
                    onResponse: (ctx) => {
                        events.push(`res:${ctx.fromCache}`);
                    },
                    onError: (ctx) => {
                        events.push(`err:${ctx.operation}`);
                    },
                },
            },
        );

        await client.get("acikveri/test?a=1", { z: 2, b: "x", skip: undefined, nil: null });
        expect(calls[0].url).toContain("acikveri/test?a=1&b=x&z=2");

        // Cache hit
        await client.get("acikveri/test?a=1", { z: 2, b: "x" });
        expect(calls).toHaveLength(1);
        expect(events).toContain("res:true");

        // Reload bypasses cache and updates it
        await client.get("acikveri/test?a=1", { z: 2, b: "x" }, { cache: "reload" });
        expect(calls).toHaveLength(2);

        // no-cache does not store
        client.clearCache();
        await client.get("acikveri/test", undefined, { cache: "no-cache" });
        await client.get("acikveri/test");
        expect(calls).toHaveLength(4);

        // Error lifecycle + Retry-After header
        await expect(client.get("acikveri/fail")).rejects.toMatchObject({ status: 500, retryAfterMs: 2000 });
        expect(events).toContain("err:get");
        expect(logs.some((l) => l.startsWith("error:"))).toBe(true);
    });

    it("getCKAN, getCKANDump, getCSV, özel CacheProvider ve dış iptal sinyali çalışır", async () => {
        const customStore = new Map<string, unknown>();
        const customCache = {
            get: <T>(k: string) => customStore.get(k) as T | undefined,
            set: <T>(k: string, v: T) => {
                customStore.set(k, v);
            },
            delete: (k: string) => customStore.delete(k),
            clear: () => customStore.clear(),
        };

        const { client, calls } = createMockClient(
            [
                { match: "package_show", response: { json: { success: true, result: { id: "p1" } } } },
                { match: "ckan_err", response: { json: { success: false, error: { message: "Not found" } } } },
                { match: "ckan_bad_json", response: { text: "not-json" } },
                { match: "ckan_http_err", response: { status: 502, text: "bad gateway" } },
                { match: "ckan_net_err", response: { error: new TypeError("fetch failed") } },
                { match: "datastore/dump/res-1", response: { json: { records: [1, 2] } } },
                { match: "datastore/dump/res-fail", response: { status: 404, json: {} } },
                { match: "data.csv", response: { text: "a;b\n1;2" } },
                { match: "fail.csv", response: { status: 500, text: "err" } },
            ],
            { cache: customCache, timeoutMs: 0 },
        );

        expect(await client.getCKAN("package_show", { id: "p1", filters: { k: "v" } })).toEqual({ id: "p1" });
        expect(calls[0].url).toContain("filters=%7B%22k%22%3A%22v%22%7D");
        await expect(client.getCKAN("ckan_err")).rejects.toThrow("Not found");
        await expect(client.getCKAN("ckan_bad_json")).rejects.toMatchObject({ code: "CKAN_PARSE_ERROR" });
        await expect(client.getCKAN("ckan_http_err")).rejects.toBeInstanceOf(ApiError);
        await expect(client.getCKAN("ckan_net_err")).rejects.toBeInstanceOf(NetworkError);

        expect(await client.getCKANDump("res-1")).toEqual({ records: [1, 2] });
        await expect(client.getCKANDump("res-fail")).rejects.toBeInstanceOf(ApiError);

        // getCSV cache key delimiter & parseNumbers bazlı ayrışır
        const parsedNums = await client.getCSV("https://x.test/data.csv", ";", { parseNumbers: true });
        const parsedStrs = await client.getCSV("https://x.test/data.csv", ";", { parseNumbers: false });
        expect(parsedNums[0].a).toBe(1);
        expect(parsedStrs[0].a).toBe("1");
        await expect(client.getCSV("https://x.test/fail.csv")).rejects.toBeInstanceOf(ApiError);

        // Pre-aborted signal
        const ctrl = new AbortController();
        ctrl.abort();
        await expect(
            client.fetchRaw("https://x.test/data.csv", undefined, { signal: ctrl.signal }),
        ).rejects.toBeInstanceOf(AbortError);

        // String constructor
        const strClient = new BursaClient("https://custom.test/");
        expect(strClient.cache).toBeUndefined();
    });
});

describe("JSONP transport", () => {
    const origWindow = (globalThis as any).window;
    const origDocument = (globalThis as any).document;

    afterEach(() => {
        if (origWindow === undefined) delete (globalThis as any).window;
        else (globalThis as any).window = origWindow;
        if (origDocument === undefined) delete (globalThis as any).document;
        else (globalThis as any).document = origDocument;
    });

    it("callback adı üretir ve tarayıcı dışı / geçersiz URL / protokol durumlarını reddeder", async () => {
        expect(createJsonpCallbackName("1bad-prefix!")).toMatch(/^_1bad_prefix__/);
        await expect(fetchJsonpSafe("https://acikyesil.bursa.bel.tr/api")).rejects.toBeInstanceOf(NetworkError);

        const preAborted = new AbortController();
        preAborted.abort();
        await expect(
            fetchJsonpSafe("https://acikyesil.bursa.bel.tr/api", { signal: preAborted.signal }),
        ).rejects.toBeInstanceOf(AbortError);

        const fakeWin: Record<string, any> = {};
        const scripts: any[] = [];
        const fakeHead = {
            appendChild(el: any) {
                el.parentNode = fakeHead;
                scripts.push(el);
            },
            removeChild(el: any) {
                el.parentNode = null;
            },
        };
        (globalThis as any).window = fakeWin;
        (globalThis as any).document = {
            head: fakeHead,
            createElement: () => ({ src: "", async: false, onload: null, onerror: null, parentNode: null }),
        };

        await expect(fetchJsonpSafe("not-a-url")).rejects.toBeInstanceOf(ValidationError);
        await expect(fetchJsonpSafe("javascript:alert(1)")).rejects.toBeInstanceOf(ValidationError);

        // Başarılı JSONP
        const pOk = fetchJsonpSafe<{ ok: boolean }>("https://acikyesil.bursa.bel.tr/api/3/action/package_list");
        const sOk = scripts.at(-1);
        const cbName = new URL(sOk.src).searchParams.get("callback")!;
        fakeWin[cbName]({ ok: true });
        await expect(pOk).resolves.toEqual({ ok: true });
        expect(cbName in fakeWin).toBe(false);

        // Boş callback yanıtı
        const pEmpty = fetchJsonpSafe("https://acikyesil.bursa.bel.tr/api");
        const cbEmpty = new URL(scripts.at(-1).src).searchParams.get("callback")!;
        fakeWin[cbEmpty](undefined);
        await expect(pEmpty).rejects.toBeInstanceOf(ValidationError);

        // Script onerror
        const pErr = fetchJsonpSafe("https://acikyesil.bursa.bel.tr/api");
        scripts.at(-1).onerror();
        await expect(pErr).rejects.toBeInstanceOf(NetworkError);

        // Script onload ama callback çağrılmadı
        const pNoCb = fetchJsonpSafe("https://acikyesil.bursa.bel.tr/api");
        scripts.at(-1).onload();
        await expect(pNoCb).rejects.toBeInstanceOf(ValidationError);

        // Timeout
        await expect(fetchJsonpSafe("https://acikyesil.bursa.bel.tr/api", { timeoutMs: 15 })).rejects.toBeInstanceOf(
            TimeoutError,
        );

        // Mid-flight abort
        const mid = new AbortController();
        const pAbort = fetchJsonpSafe("https://acikyesil.bursa.bel.tr/api", { signal: mid.signal });
        mid.abort();
        await expect(pAbort).rejects.toBeInstanceOf(AbortError);

        // BursaClient fetch-first tarayıcı modu: fetch NetworkError -> JSONP fallback
        const browserClient = new BursaClient({
            browserTransport: "fetch-first",
            fetch: async () => {
                throw new TypeError("CORS failed");
            },
        });
        const ckanPromise = browserClient.getCKAN("package_list");
        await new Promise((r) => setTimeout(r, 5));
        const cbFallback = new URL(scripts.at(-1).src).searchParams.get("callback")!;
        fakeWin[cbFallback]({ success: true, result: ["baraj"] });
        await expect(ckanPromise).resolves.toEqual(["baraj"]);
    });
});
