import { describe, expect, it } from "vitest";
import { BursaAPI, checkApiHealth } from "../../src/index.js";

const runLive = process.env.LIVE_API_TESTS === "1";

describe.skipIf(!runLive)("Bursa Canlı API Entegrasyon Testleri", () => {
    const api = new BursaAPI({ timeoutMs: 15_000, retry: { retries: 2, baseDelayMs: 500 } });

    it("Açık Yeşil CKAN portalı veri setlerini listeler", async () => {
        const packages = await api.ckan.listPackages({ limit: 5 });
        expect(packages.length).toBeGreaterThan(0);
    });

    it("Toptancı hali fiyatlarını ve etkinlikleri döndürür", async () => {
        const hal = await api.belediye.getHalFiyatlari();
        const etkinlikler = await api.belediye.getEtkinlikler();
        expect(hal.length).toBeGreaterThan(0);
        expect(etkinlikler.length).toBeGreaterThan(0);
    });

    it("BUSKİ günlük baraj doluluk ve turizm müzeler GeoJSON verisini döndürür", async () => {
        const baraj = await api.buski.getBarajDolulukGunluk();
        const barajAnlik = await api.buski.getBarajDolulukAnlik();
        const muzeler = await api.turizm.getMuzeler();
        const tiyatrolar = await api.turizm.getTiyatrolar();
        expect(baraj).toBeTruthy();
        expect(barajAnlik).toBeTruthy();
        expect(Array.isArray(muzeler.features)).toBe(true);
        expect(Array.isArray(tiyatrolar.features)).toBe(true);
    });

    it("Belediye idari yapı, yayınlar, meclis detay ve CBS dini tesisler verisini döndürür", async () => {
        const idari = await api.belediye.getIdariYapi();
        const yayinlar = await api.belediye.getYayinlar();
        const meclis = await api.belediye.getMeclisKararlari();
        const dini = await api.cbs.getDiniTesisler();
        expect(idari.length).toBeGreaterThan(0);
        expect(yayinlar.length).toBeGreaterThan(0);
        expect(meclis.length).toBeGreaterThan(0);
        expect(dini.length).toBeGreaterThan(0);
        const detay = await api.belediye.getMeclisKararDetayi(meclis[0].id);
        expect(detay.id).toBe(meclis[0].id);
    });

    it("checkApiHealth canlı servislerde sağlıklı rapor üretir", async () => {
        const report = await checkApiHealth(api, undefined, { timeoutMs: 15_000 });
        expect(report.totalProbes).toBe(5);
        expect(report.unhealthy).toBe(0);
    });
});
