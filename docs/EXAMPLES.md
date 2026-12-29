# Kod Örnekleri

Örnekler canlı belediye servislerine bağlanır ve API anahtarı istemez. Her blok tek başına çalışan bir ESM dosyasıdır.

## İlçeye göre toplanma alanlarını sayma

```js
import { BursaAPI } from "bursa-open-data-js";

const api = new BursaAPI({ cache: true, retry: true });
const alanlar = await api.cbs.getToplanmaAlanlari();

const sayilar = new Map();
for (const { properties } of alanlar.features) {
    sayilar.set(properties.ilce, (sayilar.get(properties.ilce) ?? 0) + 1);
}
console.table([...sayilar].sort((a, b) => b[1] - a[1]).slice(0, 5));
```

Sonuç standart GeoJSON'dur. Leaflet, MapLibre ve QGIS doğrudan okur.

## Baraj doluluğunun son 30 ölçümü

```js
import { BursaAPI } from "bursa-open-data-js";

const api = new BursaAPI({ retry: true, timeoutMs: 20_000 });
const { sonuc } = await api.buski.getBarajDolulukGunluk();

for (const { olcumTarihi, olcumVerisi } of sonuc.slice(-30)) {
    console.log(olcumTarihi, `%${(olcumVerisi * 100).toFixed(1)}`);
}
```

Geçmiş servisi 2021'den bugüne tüm ölçümleri tek yanıtta döndürür ve 5 ile 7 saniye sürebilir. `olcumVerisi` 0 ile 1 arasında bir orandır. `getBarajDolulukAnlik` ise yüzde değerini `dolulukOrani` alanında verir. TypeScript'te BUSKİ yanıtlarının `sonuc` alanı `unknown` tipindedir, kullanmadan önce kendi tipinize daraltın.

## Hal fiyatlarını sayıya çevirme

```js
import { BursaAPI } from "bursa-open-data-js";

const api = new BursaAPI();
const fiyatlar = await api.belediye.getHalFiyatlari();

const sayi = (metin) => Number(metin.replace(".", "").replace(",", "."));
const meyveler = fiyatlar
    .filter((urun) => urun.KategoriIsim === "Meyve")
    .map((urun) => ({ urun: urun.urun_ad, max: sayi(urun.max), tarih: urun.tarih }));

console.table(meyveler.sort((a, b) => b.max - a.max).slice(0, 5));
```

Fiyatlar kaynakta `"60,00"` biçiminde metindir. Verinin güncelliğini `tarih` alanından kontrol edin.

## Katalogda arama

```js
import { BursaAPI } from "bursa-open-data-js";

const api = new BursaAPI();
const { count, results } = await api.ckan.searchPackages("buski", { rows: 5 });

console.log(`${count} veri seti`);
for (const paket of results) {
    console.log(paket.title, paket.resources.map((kaynak) => kaynak.url));
}
```

## Tüm kataloğu sayfa sayfa gezme

```js
import { BursaClient, collectPages, paginatePackages } from "bursa-open-data-js";

const client = new BursaClient({ retry: true });
const paketler = await collectPages(paginatePackages(client, undefined, { pageSize: 25 }));

console.log(`Toplam ${paketler.length} veri seti`);
```

Kayıtları bellekte biriktirmek istemiyorsanız `paginatePackages` sonucunu `for await` ile işleyin.

## Servis sağlığını izleme

```js
import { BursaAPI, checkApiHealth } from "bursa-open-data-js";

const api = new BursaAPI();
const rapor = await checkApiHealth(api, undefined, { timeoutMs: 10_000 });

console.log(rapor.overallStatus);
for (const servis of rapor.results) {
    console.log(servis.name, servis.status, `${servis.latencyMs} ms`, servis.missingFields);
}
```

## Ağ kullanmadan test yazma

```js
import { BursaAPI, createMockClient } from "bursa-open-data-js";

const { fetch } = createMockClient([
    { match: "hal-fiyatlari", response: { json: [{ urun_ad: "Çilek", min: "60,00", max: "210,00" }] } },
]);

const api = new BursaAPI({ fetch });
const [urun] = await api.belediye.getHalFiyatlari();
console.log(urun.urun_ad); // Çilek
```
