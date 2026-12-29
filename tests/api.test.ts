import { describe, expect, it, vi } from "vitest";
import { BursaAPI, BursaClient, createMockClient, toGeoJSON } from "../src/index.js";
import { getEndpoints } from "../src/mcp/index.js";

describe("BursaAPI ve Endpoint Modülleri", () => {
    it("BUSKİ, Belediye, Turizm, CBS ve İştirakler uçlarını doğru adreslerle çağırır", async () => {
        const { fetch, calls } = createMockClient([
            { match: "baraj/dolulukOrani/gunluk", response: { json: { parametreler: { veriTuru: "dolulukOrani" } } } },
            {
                match: "acikveri/hal-fiyatlari",
                response: { json: [{ urun_ad: "Karpuz", min: "10,00", max: "12,00" }] },
            },
            { match: "acikveri/etkinlik", response: { json: [{ id: 1, adi: "Konser" }] } },
            { match: "acik_veri_turizm/muzeler", response: { json: { type: "FeatureCollection", features: [] } } },
            { match: "Toplanma_yerleri", response: { json: { type: "FeatureCollection", features: [] } } },
            { match: "besasbayilistesi", response: { json: [{ bayi: "Osmangazi" }] } },
            {
                match: "package_search",
                response: { json: { success: true, result: { count: 1, results: [{ name: "baraj-doluluk" }] } } },
            },
        ]);

        const api = new BursaAPI({ fetch });
        const baraj = await api.buski.getBarajDolulukGunluk();
        const hal = await api.belediye.getHalFiyatlari();
        const etkinlik = await api.belediye.getEtkinlikler();
        const muzeler = await api.turizm.getMuzeler();
        const toplanma = await api.cbs.getToplanmaAlanlari();
        const besas = await api.istirakler.getBesasBayileri();
        const ckanRes = await api.ckan.searchPackages("baraj");

        expect(baraj.parametreler?.veriTuru).toBe("dolulukOrani");
        expect(hal[0].urun_ad).toBe("Karpuz");
        expect(etkinlik[0].id).toBe(1);
        expect(muzeler.type).toBe("FeatureCollection");
        expect(toplanma.type).toBe("FeatureCollection");
        expect(besas).toHaveLength(1);
        expect(ckanRes.count).toBe(1);
        expect(calls).toHaveLength(7);
    });

    it("path traversal ve SSRF yollarını engeller", async () => {
        const client = new BursaClient({ fetch: vi.fn() });
        await expect(client.get("../secret")).rejects.toThrow("Geçersiz veya güvensiz");
        await expect(client.get("http://evil.example/data")).rejects.toThrow("Geçersiz veya güvensiz");
        await expect(client.getCKAN("../action")).rejects.toThrow("Geçersiz veya güvensiz");
    });

    it("GeoJSON dönüştürücü ve MCP endpoint keşfi doğru çalışır", () => {
        const fc = toGeoJSON([{ id: 1, ENLEM: "40,1885", BOYLAM: "29,0610" }]);
        expect(fc.features).toHaveLength(1);
        expect(fc.features[0].geometry.coordinates).toEqual([29.061, 40.1885]);

        const endpoints = getEndpoints(new BursaAPI({ fetch: vi.fn() }));
        expect(endpoints).toContain("buski.getBarajDolulukGunluk");
        expect(endpoints).toContain("buski.getBarajDolulukAnlik");
        expect(endpoints).toContain("buski.getBarajDolulukAylik");
        expect(endpoints).toContain("buski.getBarajVerilenSuGunluk");
        expect(endpoints).toContain("belediye.getHalFiyatlari");
        expect(endpoints).toContain("belediye.getMeclisKararDetayi");
        expect(endpoints).toContain("belediye.getYayinlar");
        expect(endpoints).toContain("belediye.getIdariYapi");
        expect(endpoints).toContain("belediye.getTrafikKameralari");
        expect(endpoints).toContain("turizm.getMuzeler");
        expect(endpoints).toContain("turizm.getSanalTurlar");
        expect(endpoints).toContain("turizm.getTiyatrolar");
        expect(endpoints).toContain("turizm.getUludagDogalGuzellikler");
        expect(endpoints).toContain("cbs.getToplanmaAlanlari");
        expect(endpoints).toContain("cbs.getDenizVeGoller");
        expect(endpoints).toContain("cbs.getAkarsular");
        expect(endpoints).toContain("cbs.getDiniTesisler");
        expect(endpoints).toContain("istirakler.getBesasBayileri");
        expect(endpoints).toContain("ckan.searchPackages");
        expect(endpoints.some((e) => e.startsWith("client."))).toBe(false);
    });

    it("yeni eklenen BUSKİ, Belediye, Turizm ve CBS uçlarını doğru adreslerle çağırır", async () => {
        const fc = { type: "FeatureCollection", features: [] };
        const { fetch, calls } = createMockClient([
            {
                match: "bbbAcikVeri_Buski/baraj/dolulukOrani/aylik",
                response: { json: { parametreler: { periyot: "aylik" } } },
            },
            { match: "bbbAcikVeri_Buski/baraj", response: { json: { parametreler: { periyot: "anlik" } } } },
            { match: "buskibarajverilensulistesi/gunluk", response: { json: [] } },
            { match: "acikveri/meclis-kararlari/467", response: { json: { id: 467, baslik: "20.10.2026" } } },
            { match: "acikveri/yayinlar", response: { json: [{ id: 1, baslik: "Bursa Dergisi" }] } },
            { match: "acikveri/idari", response: { json: [{ id: 1, birim: "Başkanlık" }] } },
            { match: "acikveri/kameralar_acikveri/135", response: { json: fc } },
            { match: "acik_veri_turizm/360_derece_bursa_sanal_turlari", response: { json: fc } },
            { match: "acik_veri_turizm/kongre_ve_kultur_merkezleri", response: { json: fc } },
            { match: "acik_veri_turizm/piknik_alanlari", response: { json: fc } },
            { match: "acik_veri_turizm/macera_sporlari", response: { json: fc } },
            { match: "acik_veri_turizm/kilise_ve_havralar", response: { json: fc } },
            { match: "acik_veri_turizm/arkeolojik_alanlar", response: { json: fc } },
            { match: "acik_veri_turizm/tiyatrolar", response: { json: fc } },
            { match: "acik_veri_turizm/kale_ve_kopruler", response: { json: fc } },
            { match: "acik_veri_turizm/sehrin_simgesel_ozellikleri", response: { json: fc } },
            { match: "acik_veri_turizm/uludag_dogal_guzellikler", response: { json: fc } },
            { match: "bbbAcikVeri_Cbs/Deniz_Gol", response: { json: fc } },
            { match: "bbbAcikVeri_Cbs/Akar_Su", response: { json: fc } },
            {
                match: "bbbAcikVeri_Cbs/dinitesis/api/dinitesis/dinitesislistesi",
                response: { json: [{ adi: "Ulu Cami" }] },
            },
        ]);

        const api = new BursaAPI({ fetch });
        expect((await api.buski.getBarajDolulukAnlik()).parametreler?.periyot).toBe("anlik");
        expect((await api.buski.getBarajDolulukAylik()).parametreler?.periyot).toBe("aylik");
        expect(await api.buski.getBarajVerilenSuGunluk()).toEqual([]);
        expect((await api.belediye.getMeclisKararDetayi(467)).id).toBe(467);
        expect(() => api.belediye.getMeclisKararDetayi("../bad")).toThrow("Geçersiz meclis karar kimliği");
        expect((await api.belediye.getYayinlar())[0].baslik).toBe("Bursa Dergisi");
        expect((await api.belediye.getIdariYapi())[0].birim).toBe("Başkanlık");
        expect((await api.belediye.getTrafikKameralari()).type).toBe("FeatureCollection");
        expect((await api.turizm.getSanalTurlar()).type).toBe("FeatureCollection");
        expect((await api.turizm.getKongreVeKulturMerkezleri()).type).toBe("FeatureCollection");
        expect((await api.turizm.getPiknikAlanlari()).type).toBe("FeatureCollection");
        expect((await api.turizm.getMaceraSporlari()).type).toBe("FeatureCollection");
        expect((await api.turizm.getKiliseVeHavralar()).type).toBe("FeatureCollection");
        expect((await api.turizm.getArkeolojikAlanlar()).type).toBe("FeatureCollection");
        expect((await api.turizm.getTiyatrolar()).type).toBe("FeatureCollection");
        expect((await api.turizm.getKaleVeKopruler()).type).toBe("FeatureCollection");
        expect((await api.turizm.getSimgeselEserler()).type).toBe("FeatureCollection");
        expect((await api.turizm.getUludagDogalGuzellikler()).type).toBe("FeatureCollection");
        expect((await api.cbs.getDenizVeGoller()).type).toBe("FeatureCollection");
        expect((await api.cbs.getAkarsular()).type).toBe("FeatureCollection");
        expect((await api.cbs.getDiniTesisler())[0].adi).toBe("Ulu Cami");
        expect(calls).toHaveLength(20);
    });
});
