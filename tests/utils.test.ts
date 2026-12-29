import { describe, expect, it } from "vitest";
import {
    AbortError,
    ApiError,
    BursaAPI,
    ValidationError,
    assertArray,
    assertObject,
    checkApiHealth,
    checkEndpointHealth,
    coerceCsvCell,
    collectPages,
    createArrayValidator,
    createMockClient,
    createObjectValidator,
    detectSchemaDrift,
    extractCoordinates,
    isPlainObject,
    normalizeCoordinate,
    paginateDatastore,
    paginatePackages,
    parseCsvLine,
    parseCsvRecords,
    parseCsvRow,
    streamCSVRows,
    streamDatastoreNDJSON,
    toGeoJSON,
    toGeoJSONFeature,
} from "../src/index.js";
import { isEntrypoint } from "../src/common/utils/entrypoint.js";

describe("CSV utilities", () => {
    it("tırnak, kaçış, BOM, sayı dönüştürme ve prototip korumasını doğru işler", () => {
        expect(parseCsvLine('"a;b";"c ""d""";42\r', ";")).toEqual(["a;b", 'c "d"', "42"]);
        expect(coerceCsvCell("12.5")).toBe(12.5);
        expect(coerceCsvCell("12.5", { parseNumbers: false })).toBe("12.5");
        expect(coerceCsvCell("")).toBe("");
        expect(coerceCsvCell("abc")).toBe("abc");

        const row = parseCsvRow<Record<string, unknown>>(
            "1;0224;bad;x",
            ["id", "tel", "__proto__", "constructor"],
            ";",
            {
                stringColumns: ["tel"],
            },
        );
        expect(row).toEqual({ id: 1, tel: "0224" });
        expect(Object.prototype.hasOwnProperty.call(row, "__proto__")).toBe(false);

        const records = parseCsvRecords<{ ad: string; sayi: number }>("\uFEFF\n\nad;sayi\nBursa;16\n\nİznik;5");
        expect(records).toEqual([
            { ad: "Bursa", sayi: 16 },
            { ad: "İznik", sayi: 5 },
        ]);
        expect(parseCsvRecords("   \n  ")).toEqual([]);
    });
});

describe("GeoJSON utilities", () => {
    it("koordinat normalizasyonu, WKT, geometryWkt, fallback ve koleksiyon dönüşümünü işler", () => {
        expect(normalizeCoordinate(null)).toBeNull();
        expect(normalizeCoordinate(NaN)).toBeNull();
        expect(normalizeCoordinate("40,1885")).toBe(40.1885);
        expect(normalizeCoordinate("invalid")).toBeNull();
        expect(normalizeCoordinate({})).toBeNull();

        expect(extractCoordinates(null)).toBeNull();
        expect(extractCoordinates({ lng: "", lon: "29.06", lat: "40.18" })).toEqual([29.06, 40.18]);
        expect(extractCoordinates({ BOYLAM: 999, ENLEM: 40 })).toBeNull();
        expect(extractCoordinates({ Location: "POINT (29.06 40.18)" })).toEqual([29.06, 40.18]);
        expect(extractCoordinates({ geometryWkt: "POINT(29.05 40.19)" })).toEqual([29.05, 40.19]);
        expect(extractCoordinates({ Location: "POINT (999 40)" })).toBeNull();
        expect(extractCoordinates({ Location: "POLYGON ((0 0))" })).toBeNull();

        expect(toGeoJSONFeature({ name: "no-coords" })).toBeNull();
        const feat = toGeoJSONFeature({ ID: "u1", longitude: 29.06, latitude: 40.18 });
        expect(feat?.id).toBe("u1");

        expect(toGeoJSON({ records: [{ id: 1, lon: 29, lat: 40 }] }).features).toHaveLength(1);
        expect(toGeoJSON({ Data: [{ id: 2, lon: 29, lat: 40 }] }).features).toHaveLength(1);
        expect(toGeoJSON("invalid").features).toHaveLength(0);
    });
});

describe("Validation utilities", () => {
    it("nesne ve dizi şema doğrulayıcıları tüm tipleri ve hataları yakalar", () => {
        expect(isPlainObject({})).toBe(true);
        expect(isPlainObject([])).toBe(false);
        expect(isPlainObject(null)).toBe(false);
        expect(() => assertObject([])).toThrow(ValidationError);
        expect(() => assertArray({})).toThrow(ValidationError);

        const validateObj = createObjectValidator({
            id: { type: ["number", "string"] },
            name: { type: "string" },
            active: { type: "boolean", optional: true },
            meta: { type: "object", nullable: true },
            tags: { type: "array", optional: true },
        });

        expect(validateObj({ id: 1, name: "Bursa", active: true, meta: null, tags: [] })).toEqual({
            id: 1,
            name: "Bursa",
            active: true,
            meta: null,
            tags: [],
        });

        expect(() => validateObj({ id: NaN, name: null, meta: "wrong" })).toThrow(ValidationError);
        expect(() => validateObj({ meta: {} })).toThrow(ValidationError);

        const validateArr = createArrayValidator({ id: { type: "number" } });
        expect(validateArr([{ id: 1 }])).toEqual([{ id: 1 }]);
        expect(() => validateArr(["not-obj", { id: "bad" }])).toThrow(ValidationError);
    });
});

describe("Pagination and Streaming", () => {
    it("paginatePackages, paginateDatastore ve collectPages sayfalama sınırlarını işler", async () => {
        const { client } = createMockClient([
            {
                match: "package_search",
                response: (url) => {
                    const u = new URL(url);
                    const start = Number(u.searchParams.get("start") ?? 0);
                    const rows = Number(u.searchParams.get("rows") ?? 2);
                    const all = [{ name: "p1" }, { name: "p2" }, { name: "p3" }];
                    return { json: { success: true, result: { count: 3, results: all.slice(start, start + rows) } } };
                },
            },
            {
                match: "datastore_search",
                response: (url) => {
                    const u = new URL(url);
                    const offset = Number(u.searchParams.get("offset") ?? 0);
                    const limit = Number(u.searchParams.get("limit") ?? 2);
                    const all = [{ id: 1 }, { id: 2 }, { id: 3 }];
                    return {
                        json: { success: true, result: { total: 3, records: all.slice(offset, offset + limit) } },
                    };
                },
            },
        ]);

        const pkgs = await collectPages(paginatePackages(client, "bursa", { pageSize: 2 }));
        expect(pkgs.map((p) => p.name)).toEqual(["p1", "p2", "p3"]);

        const limitedPkgs = await collectPages(paginatePackages(client, undefined, { pageSize: 2, maxPages: 1 }));
        expect(limitedPkgs).toHaveLength(2);

        const capped = await collectPages(paginateDatastore(client, "res-1", { pageSize: 2, maxItems: 2 }), 2);
        expect(capped).toHaveLength(2);
        expect(await collectPages(paginateDatastore(client, "res-1"), 0)).toEqual([]);

        const ndjson: string[] = [];
        for await (const line of streamDatastoreNDJSON(client, "res-1", { pageSize: 2 })) {
            ndjson.push(line);
        }
        expect(ndjson).toHaveLength(3);
    });

    it("streamCSVRows ReadableStream ve text fallback ile satırları okur", async () => {
        const encoder = new TextEncoder();
        const stream = new ReadableStream<Uint8Array>({
            start(controller) {
                controller.enqueue(encoder.encode("\uFEFFad;deger\r\n"));
                controller.enqueue(encoder.encode("A;1\nB;"));
                controller.enqueue(encoder.encode("2\nC;3"));
                controller.close();
            },
        });

        const streamClient = new BursaAPI({
            fetch: async () =>
                ({
                    ok: true,
                    status: 200,
                    headers: new Headers(),
                    body: stream,
                }) as unknown as Response,
        });

        // Access BursaClient via createMockClient for fallback + direct BursaClient for ReadableStream
        const rawClient = (streamClient as any).client;
        const rows: any[] = [];
        for await (const row of streamCSVRows(rawClient, "https://x.test/s.csv", { maxRows: 2 })) {
            rows.push(row);
        }
        expect(rows).toEqual([
            { ad: "A", deger: 1 },
            { ad: "B", deger: 2 },
        ]);

        // maxRows <= 0
        const emptyRows: any[] = [];
        for await (const row of streamCSVRows(rawClient, "https://x.test/s.csv", { maxRows: 0 })) {
            emptyRows.push(row);
        }
        expect(emptyRows).toEqual([]);

        // Non-stream fallback + HTTP error + abort
        const { client: fallbackClient } = createMockClient([
            { match: "ok.csv", response: { text: "k;v\nx;10\ny;20" } },
            { match: "err.csv", response: { status: 500, text: "fail" } },
        ]);
        const fbRows: any[] = [];
        for await (const row of streamCSVRows(fallbackClient, "https://x.test/ok.csv", { maxRows: 1 })) {
            fbRows.push(row);
        }
        expect(fbRows).toEqual([{ k: "x", v: 10 }]);

        await expect(async () => {
            const iter = streamCSVRows(fallbackClient, "https://x.test/err.csv");
            await iter.next();
        }).rejects.toBeInstanceOf(ApiError);

        const ctrl = new AbortController();
        ctrl.abort();
        await expect(async () => {
            const iter = streamCSVRows(fallbackClient, "https://x.test/ok.csv", {
                requestOptions: { signal: ctrl.signal },
            });
            await iter.next();
        }).rejects.toBeInstanceOf(AbortError);
    });
});

describe("HealthCheck, MockClient ve Entrypoint", () => {
    it("detectSchemaDrift ve checkApiHealth healthy/degraded/unhealthy durumlarını raporlar", async () => {
        expect(detectSchemaDrift([{ a: 1 }], [])).toEqual({ missingFields: [], unexpectedFields: [] });
        expect(detectSchemaDrift([], ["a"])).toEqual({ missingFields: [], unexpectedFields: [] });
        expect(detectSchemaDrift({ features: [] }, ["a"])).toEqual({ missingFields: [], unexpectedFields: [] });
        expect(detectSchemaDrift("primitive", ["a"])).toEqual({ missingFields: [], unexpectedFields: [] });
        expect(detectSchemaDrift({ records: [{ a: 1, extra: 2 }] }, ["a", "b"])).toEqual({
            missingFields: ["b"],
            unexpectedFields: ["extra"],
        });

        const { fetch, resetCalls, calls } = createMockClient([
            { match: /hal-fiyatlari/, response: { json: [{ urun_ad: "Elma" }] } },
            { match: (u) => u.includes("etkinlik"), response: { status: 503, json: {} } },
        ]);
        const api = new BursaAPI({ fetch });

        const degraded = await checkEndpointHealth(api, {
            name: "hal",
            run: (a, o) => a.belediye.getHalFiyatlari(o),
            expectedFields: ["urun_ad", "min"],
        });
        expect(degraded.status).toBe("degraded");
        expect(degraded.missingFields).toEqual(["min"]);

        const unhealthy = await checkEndpointHealth(api, {
            name: "etkinlik",
            run: (a, o) => a.belediye.getEtkinlikler(o),
        });
        expect(unhealthy.status).toBe("unhealthy");
        expect(unhealthy.httpStatus).toBe(503);

        const reportDegraded = await checkApiHealth(api, [
            { name: "ok", run: async () => [{ x: 1 }] },
            { name: "bad", run: async () => Promise.reject(new Error("boom")) },
        ]);
        expect(reportDegraded.overallStatus).toBe("degraded");

        const reportUnhealthy = await checkApiHealth(api, [
            { name: "bad", run: async () => Promise.reject(new Error("boom")) },
        ]);
        expect(reportUnhealthy.overallStatus).toBe("unhealthy");

        expect(calls.length).toBeGreaterThan(0);
        resetCalls();
        expect(calls).toHaveLength(0);
    });

    it("isEntrypoint geçersiz/boş yolları false döndürür", () => {
        expect(isEntrypoint("file:///a.js", undefined)).toBe(false);
        expect(isEntrypoint("file:///a.js", "/nonexistent/path/xyz.js")).toBe(false);
    });
});
