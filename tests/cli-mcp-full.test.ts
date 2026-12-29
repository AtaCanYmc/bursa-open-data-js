import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CLI_EXIT_CODES, createProgram, formatCsv } from "../src/cli/index.js";
import { BursaAPI, createMockClient } from "../src/index.js";
import { createMcpServer, getEndpoints } from "../src/mcp/index.js";

describe("CLI kapsamlı testler", () => {
    afterEach(() => {
        vi.restoreAllMocks();
        process.exitCode = undefined;
    });

    it("formatCsv özel karakterleri ve boş diziyi doğru biçimlendirir", () => {
        expect(formatCsv([])).toBe("");
        const csv = formatCsv([{ a: 'x,"y"', b: { nested: 1 }, c: null }]);
        expect(csv).toContain('"x,""y"""');
        expect(csv).toContain('"{""nested"":1}"');
    });

    it("tüm CLI komutlarını ve biçimlerini (table, json, csv, ndjson) çalıştırır", async () => {
        const logs: string[] = [];
        const errs: string[] = [];
        vi.spyOn(console, "log").mockImplementation((m?: unknown) => logs.push(String(m ?? "")));
        vi.spyOn(console, "error").mockImplementation((m?: unknown) => errs.push(String(m ?? "")));

        const { client } = createMockClient([
            {
                match: "package_search",
                response: {
                    json: {
                        success: true,
                        result: {
                            count: 1,
                            results: [{ id: "1", name: "baraj", title: "Baraj", num_resources: 1 }],
                        },
                    },
                },
            },
            {
                match: "package_show",
                response: {
                    json: {
                        success: true,
                        result: {
                            id: "1",
                            name: "baraj",
                            resources: [{ id: "r1", name: "JSON", format: "JSON", url: "https://x" }],
                        },
                    },
                },
            },
            {
                match: "hal-fiyatlari",
                response: {
                    json: [
                        { urun_ad: "Elma", KategoriIsim: "Meyve", min: "10", max: "20", br: "Kg", tarih: "29.12.2026" },
                    ],
                },
            },
            { match: "acikveri/etkinlik", response: { json: [{ id: 1, adi: "Konser" }] } },
            { match: "dolulukOrani/gunluk", response: { json: { parametreler: { veri: 1 } } } },
            {
                match: "acik_veri_turizm/muzeler",
                response: { json: { type: "FeatureCollection", features: [{ id: 1, type: "Feature" }] } },
            },
            { match: "package_list", response: { json: { success: true, result: ["baraj"] } } },
        ]);

        const run = (argv: string[]) => createProgram(() => client).parseAsync(["node", "bursa-cli", ...argv]);

        await run(["search", "baraj"]);
        await run(["search", "baraj", "--format", "json"]);
        await run(["search", "baraj", "--format", "ndjson"]);
        await run(["inspect", "baraj"]);
        await run(["inspect", "baraj", "--format", "json"]);
        await run(["inspect", "baraj", "--format", "csv"]);
        await run(["inspect", "baraj", "--format", "ndjson"]);
        await run(["hal"]);
        await run(["hal", "--format", "csv"]);
        await run(["hal", "--format", "ndjson"]);
        await run(["etkinlik"]);
        await run(["etkinlik", "--format", "json"]);
        await run(["etkinlik", "--format", "csv"]);
        await run(["etkinlik", "--format", "ndjson"]);
        await run(["baraj"]);
        await run(["baraj", "--format", "json"]);
        await run(["endpoints"]);
        await run(["endpoints", "--format", "csv"]);
        await run(["endpoints", "--format", "ndjson"]);
        await run(["call", "turizm.getMuzeler", "--format", "csv"]);
        await run(["call", "turizm.getMuzeler", "--format", "ndjson"]);
        await run(["call", "turizm.getMuzeler", "--format", "table"]);
        await run(["health"]);
        await run(["health", "--format", "json"]);
        await run(["health", "--format", "csv"]);
        await run(["health", "--format", "ndjson"]);
        await run(["completion", "bash"]);
        await run(["completion", "zsh"]);
        await run(["completion", "fish"]);

        expect(errs).toHaveLength(0);
        expect(logs.length).toBeGreaterThan(20);
    });

    it("geçersiz CLI argümanları ve yasaklı call hedeflerini INVALID_ARGUMENTS ile reddeder", async () => {
        vi.spyOn(console, "error").mockImplementation(() => {});
        const { client } = createMockClient([]);
        const run = (argv: string[]) => createProgram(() => client).parseAsync(["node", "bursa-cli", ...argv]);

        await run(["--pretty", "--compact", "hal"]);
        expect(process.exitCode).toBe(CLI_EXIT_CODES.INVALID_ARGUMENTS);

        process.exitCode = undefined;
        await run(["--timeout", "abc", "hal"]);
        expect(process.exitCode).toBe(CLI_EXIT_CODES.INVALID_ARGUMENTS);

        process.exitCode = undefined;
        await run(["completion", "powershell"]);
        expect(process.exitCode).toBe(CLI_EXIT_CODES.INVALID_ARGUMENTS);

        process.exitCode = undefined;
        await run(["call", "invalidFormat"]);
        expect(process.exitCode).toBe(CLI_EXIT_CODES.INVALID_ARGUMENTS);

        process.exitCode = undefined;
        await run(["call", "client.get"]);
        expect(process.exitCode).toBe(CLI_EXIT_CODES.INVALID_ARGUMENTS);

        process.exitCode = undefined;
        await run(["call", "ckan.query", "res-1"]);
        expect(process.exitCode).toBe(CLI_EXIT_CODES.INVALID_ARGUMENTS);
    });
});

describe("MCP sunucusu kapsamlı testler", () => {
    it("tüm MCP araçları, doğrulamalar ve hata eşlemeleri doğru çalışır", async () => {
        const { fetch } = createMockClient([
            {
                match: "package_search",
                response: {
                    json: {
                        success: true,
                        result: {
                            count: 1,
                            results: [
                                {
                                    id: "p1",
                                    name: "baraj",
                                    title: "Baraj",
                                    notes: "x".repeat(600),
                                    organization: { name: "buski", title: "BUSKİ" },
                                    num_resources: 2,
                                    tags: [{ id: "t1", name: "su" }],
                                },
                            ],
                        },
                    },
                },
            },
            {
                match: "package_show",
                response: {
                    json: {
                        success: true,
                        result: {
                            id: "p1",
                            name: "baraj",
                            title: "Baraj",
                            num_resources: 2,
                            tags: [],
                            resources: [
                                { id: "r-ok", name: "DS", format: "CSV", url: "https://x", datastore_active: true },
                                { id: "r-err", name: "Bad", format: "CSV", url: "https://y", datastore_active: true },
                            ],
                        },
                    },
                },
            },
            {
                match: "resource_id=r-err",
                response: { status: 500, json: {} },
            },
            {
                match: "datastore_search",
                response: {
                    json: {
                        success: true,
                        result: {
                            total: 3,
                            fields: [{ id: "ilce", type: "text", info: { label: "İlçe", notes: "Not" } }],
                            records: [{ ilce: "Osmangazi" }, { ilce: "Osmangazi" }, { ilce: "" }],
                        },
                    },
                },
            },
            { match: "hal-fiyatlari", response: { json: [{ urun_ad: "İncir" }] } },
        ]);

        const api = new BursaAPI({ fetch });
        expect(getEndpoints(api)).not.toContain("ckan.query");

        const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
        const server = createMcpServer(api, { timeoutMs: 5000 });
        const client = new Client({ name: "test", version: "1.0.0" });
        await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);

        try {
            const searchRes = await client.callTool({
                name: "search_datasets",
                arguments: { query: "baraj", limit: 5, fq: "organization:buski", sort: "score desc" },
            });
            expect(searchRes.isError).toBeFalsy();
            expect((searchRes.content as any)[0].text).toContain("notes_truncated");

            const inspectRes = await client.callTool({
                name: "inspect_dataset",
                arguments: { dataset: "baraj" },
            });
            expect(inspectRes.isError).toBe(true); // r-err schema_error set
            expect((inspectRes.content as any)[0].text).toContain("schema_error");

            const queryRes = await client.callTool({
                name: "query_datastore",
                arguments: {
                    resource_id: "r-ok",
                    query: "Osman",
                    filters: { ilce: "Osmangazi" },
                    fields: ["ilce"],
                    sort: "ilce asc",
                    limit: 10,
                },
            });
            expect(queryRes.isError).toBeFalsy();

            const sumRes = await client.callTool({
                name: "summarize_datastore",
                arguments: { resource_id: "r-ok", group_by: "ilce", top_n: 1 },
            });
            expect(sumRes.isError).toBeFalsy();
            expect((sumRes.content as any)[0].text).toContain("Osmangazi");

            const listRes = await client.callTool({ name: "list_endpoints", arguments: {} });
            expect(listRes.isError).toBeFalsy();
            expect((listRes.content as any)[0].text).toContain("cbs.getDiniTesisler");

            // Invalid calls
            const badFilter = await client.callTool({
                name: "query_datastore",
                arguments: { resource_id: "r-ok", filters: { constructor: "x" } },
            });
            expect(badFilter.isError).toBe(true);

            const badFields = await client.callTool({
                name: "query_datastore",
                arguments: { resource_id: "r-ok", fields: [""] },
            });
            expect(badFields.isError).toBe(true);

            const blockedQuery = await client.callTool({
                name: "call_endpoint",
                arguments: { namespace: "ckan", endpoint_name: "query", args: ["r-ok"] },
            });
            expect(blockedQuery.isError).toBe(true);

            const badNs = await client.callTool({
                name: "call_endpoint",
                arguments: { namespace: "client", endpoint_name: "get" },
            });
            expect(badNs.isError).toBe(true);

            const unknown = await client.callTool({ name: "does_not_exist", arguments: {} });
            expect(unknown.isError).toBe(true);
        } finally {
            await Promise.all([client.close(), server.close()]);
        }
    });
});
