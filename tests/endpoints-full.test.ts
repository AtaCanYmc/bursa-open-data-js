import { describe, expect, it } from "vitest";
import { BursaAPI, createMockClient } from "../src/index.js";

describe("Tüm Endpoint Modülleri ve CKANQueryBuilder", () => {
    it("tüm CKAN metotları ve CKANQueryBuilder doğru çalışır", async () => {
        const { fetch, calls } = createMockClient([
            { match: "package_search", response: { json: { success: true, result: { count: 1, results: [] } } } },
            { match: "package_show", response: { json: { success: true, result: { id: "pkg-1" } } } },
            { match: "package_list", response: { json: { success: true, result: ["a", "b"] } } },
            {
                match: "datastore_search",
                response: (url) => {
                    const u = new URL(url);
                    const offset = Number(u.searchParams.get("offset") ?? 0);
                    const limit = Number(u.searchParams.get("limit") ?? 10);
                    const all = [{ id: 1 }, { id: 2 }, { id: 3 }];
                    return {
                        json: {
                            success: true,
                            result: { total: 3, records: all.slice(offset, offset + limit), fields: [] },
                        },
                    };
                },
            },
            { match: "datastore/dump/res-1", response: { json: { records: [{ id: 1 }] } } },
            { match: "organization_list", response: { json: { success: true, result: ["buski"] } } },
            { match: "group_list", response: { json: { success: true, result: ["cevre"] } } },
            { match: "tag_list", response: { json: { success: true, result: ["su"] } } },
            { match: "resource_show", response: { json: { success: true, result: { id: "r1" } } } },
            { match: "organization_show", response: { json: { success: true, result: { id: "o1", name: "buski" } } } },
            { match: "group_show", response: { json: { success: true, result: { id: "g1" } } } },
            { match: "tag_show", response: { json: { success: true, result: { id: "t1", name: "su" } } } },
            { match: "status_show", response: { json: { success: true, result: { ckan_version: "2.10" } } } },
        ]);

        const api = new BursaAPI({ fetch });
        await api.ckan.searchPackages({ q: "su", rows: 5 });
        await api.ckan.searchPackages(undefined, { rows: 2 });
        await api.ckan.getPackage("pkg-1");
        await api.ckan.listPackages();
        await api.ckan.searchDatastore("res-1", { fields: ["a", "b"], limit: 5 });
        await api.ckan.dumpDatastore("res-1");
        await api.ckan.listOrganizations();
        await api.ckan.listGroups();
        await api.ckan.listTags();
        await api.ckan.listTags({ query: "su" });
        await api.ckan.getResource("r1");
        await api.ckan.getOrganization("buski");
        await api.ckan.getGroup("cevre");
        await api.ckan.getTag("su");
        await api.ckan.getPortalStatus();

        const qb = api.ckan
            .query<{ id: number }>("res-1")
            .where("ilce", "Osmangazi")
            .filter("durum", "aktif")
            .whereAll({ yil: 2026 })
            .search("su")
            .page(2, 10)
            .limit(-5)
            .offset(-1)
            .limit(2)
            .offset(0)
            .sort("id", "desc")
            .fields(["id"]);

        expect(qb.toParams()).toEqual({
            resource_id: "res-1",
            limit: 2,
            offset: 0,
            q: "su",
            filters: { ilce: "Osmangazi", durum: "aktif", yil: 2026 },
            sort: "id desc",
            fields: ["id"],
        });

        const execRes = await qb.execute();
        expect(execRes.records).toHaveLength(2);

        const all = await api.ckan.query<{ id: number }>("res-1").fetchAll({ batchSize: 2 });
        expect(all).toHaveLength(3);

        expect(await api.ckan.query("res-1").fetchAll({ maxRecords: 0 })).toEqual([]);
        expect(calls.length).toBeGreaterThan(15);
    });

    it("BUSKİ, Belediye, Turizm, CBS ve İştirakler kalan tüm uçları kapsar", async () => {
        const fc = { type: "FeatureCollection", features: [] };
        const { fetch, calls } = createMockClient([
            { match: "bbbAcikVeri_Buski/", response: { json: { ok: true } } },
            { match: "acikveri/mobil_kesfet_acikveri/179", response: { json: fc } },
            { match: "acikveri/turistik_kameralar", response: { json: fc } },
            { match: "acikveri/projeler", response: { json: fc } },
            { match: "acikveri/", response: { json: [] } },
            { match: "acik_veri_turizm/", response: { json: fc } },
            { match: "bbbAcikVeri_Cbs/carsipazar", response: { json: [] } },
            { match: "bbbAcikVeri_Cbs/", response: { json: fc } },
            { match: "bbbAcikVeri_Burfas/", response: { json: [] } },
            { match: "bbbAcikVeri_Burulas/", response: { json: [] } },
        ]);

        const api = new BursaAPI({ fetch });

        // BUSKİ
        await api.buski.getBarajDolulukYillik();
        await api.buski.getBarajVerilenSuAylik();
        await api.buski.getBarajVerilenSuYillik();
        await api.buski.getAboneSayilari();
        await api.buski.getHizmetNoktalari();
        await api.buski.getSuKesintileri();

        // Belediye
        await api.belediye.getHaberler();
        await api.belediye.getDuyurular();
        await api.belediye.getMuhtarlar();
        await api.belediye.getMeclisKararlari();
        await api.belediye.getIhaleler();
        await api.belediye.getOnemliNumaralar();
        await api.belediye.getWifiNoktalari();
        await api.belediye.getCanliKameralar();
        await api.belediye.getProjeler();

        // Turizm
        await api.turizm.getKutuphaneler();
        await api.turizm.getParklar();
        await api.turizm.getPlajlar();
        await api.turizm.getTarihiHamamlar();
        await api.turizm.getHanlarVeCarsilar();
        await api.turizm.getCamilerVeTurbeler();
        await api.turizm.getTermalKaplicalar();
        await api.turizm.getLezzetDuraklari();
        await api.turizm.getUnescoMirasAlanlari();

        // CBS
        await api.cbs.getIlceSinirlari();
        await api.cbs.getMahalleSinirlari();
        await api.cbs.getIlceNufus();
        await api.cbs.getIlceNufus(2023);
        await api.cbs.getPazarAlanlari();
        expect(() => api.cbs.getIlceNufus(NaN)).toThrow("Geçersiz yıl değeri");
        expect(() => api.cbs.getIlceNufus(1990)).toThrow("Geçersiz yıl değeri");

        // İştirakler
        await api.istirakler.getBurfasSosyalTesisler();
        await api.istirakler.getBurfasMenuler();
        await api.istirakler.getBurulasDuyurular();

        expect(calls.length).toBe(32);
    });
});
