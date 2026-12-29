import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createProgram } from "../src/cli/index.js";
import { BursaAPI, TimeoutError, checkApiHealth, createMockClient } from "../src/index.js";
import { createMcpServer } from "../src/mcp/index.js";

describe("Bursa Kararlılık, CLI ve MCP Testleri", () => {
    afterEach(() => {
        vi.restoreAllMocks();
        process.exitCode = undefined;
    });

    it("zaman aşımı, önbellek ve healthCheck doğru çalışır", async () => {
        const { client: slowClient } = createMockClient([{ match: "hal", response: { delayMs: 150, json: [] } }], {
            timeoutMs: 25,
        });
        await expect(slowClient.get("acikveri/hal-fiyatlari")).rejects.toBeInstanceOf(TimeoutError);

        const { fetch } = createMockClient([
            {
                match: "hal-fiyatlari",
                response: { json: [{ urun_ad: "Elma", min: "10", max: "20", tarih: "29.12.2026" }] },
            },
            { match: "etkinlik", response: { json: [{ id: 1, adi: "Tiyatro" }] } },
            { match: "dolulukOrani/gunluk", response: { json: { parametreler: {} } } },
            { match: "muzeler", response: { json: { type: "FeatureCollection", features: [] } } },
            { match: "package_list", response: { json: { success: true, result: ["baraj-doluluk"] } } },
        ]);
        const api = new BursaAPI({ fetch, cache: true });
        const report = await checkApiHealth(api);
        expect(report.overallStatus).toBe("healthy");
        expect(report.healthy).toBe(5);
    });

    it("bursa-cli hal ve search komutlarını JSON biçiminde çalıştırır", async () => {
        const logs: string[] = [];
        vi.spyOn(console, "log").mockImplementation((m?: unknown) => logs.push(String(m ?? "")));
        const { client } = createMockClient([
            { match: "hal-fiyatlari", response: { json: [{ urun_ad: "Şeftali", min: "30", max: "40" }] } },
            {
                match: "package_search",
                response: {
                    json: {
                        success: true,
                        result: {
                            count: 1,
                            results: [{ id: "1", name: "baraj-doluluk", title: "Baraj", num_resources: 2 }],
                        },
                    },
                },
            },
        ]);
        const program = createProgram(() => client);
        await program.parseAsync(["node", "bursa-cli", "--compact", "hal", "--format", "json"]);
        await program.parseAsync(["node", "bursa-cli", "search", "baraj", "--format", "csv"]);

        expect(JSON.parse(logs[0])[0].urun_ad).toBe("Şeftali");
        expect(logs[1]).toContain("baraj-doluluk");
    });

    it("bursa-cli endpoints ve call komutlarını çalıştırır", async () => {
        const logs: string[] = [];
        vi.spyOn(console, "log").mockImplementation((m?: unknown) => logs.push(String(m ?? "")));
        const { client } = createMockClient([
            { match: "acikveri/meclis-kararlari/467", response: { json: { id: 467, baslik: "20.10.2026" } } },
        ]);
        const program = createProgram(() => client);
        await program.parseAsync(["node", "bursa-cli", "--compact", "endpoints", "--format", "json"]);
        await program.parseAsync([
            "node",
            "bursa-cli",
            "--compact",
            "call",
            "belediye.getMeclisKararDetayi",
            "467",
            "--format",
            "json",
        ]);

        const listed = JSON.parse(logs[0]) as string[];
        expect(listed).toContain("cbs.getDiniTesisler");
        expect(listed).toContain("turizm.getTiyatrolar");
        expect(JSON.parse(logs[1]).id).toBe(467);
    });

    it("bursa-mcp sunucusu araçları listeler ve call_endpoint çalıştırır", async () => {
        const { fetch } = createMockClient([
            { match: "hal-fiyatlari", response: { json: [{ urun_ad: "Kestane", min: "80", max: "120" }] } },
        ]);
        const api = new BursaAPI({ fetch });
        const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
        const server = createMcpServer(api);
        const client = new Client({ name: "test", version: "1.0.0" });
        await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);

        try {
            const tools = await client.listTools();
            expect(tools.tools.map((t) => t.name)).toContain("call_endpoint");
            const res = await client.callTool({
                name: "call_endpoint",
                arguments: { namespace: "belediye", endpoint_name: "getHalFiyatlari" },
            });
            expect(res.isError).toBeFalsy();
            expect((res.content as any)[0].text).toContain("Kestane");
        } finally {
            await Promise.all([client.close(), server.close()]);
        }
    });
});
