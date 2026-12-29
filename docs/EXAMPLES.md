# Kod Örnekleri

```ts
import { BursaAPI, checkApiHealth } from "bursa-open-data-js";

const api = new BursaAPI({ cache: true, retry: true });

// Hal fiyatları
const hal = await api.belediye.getHalFiyatlari();
console.log(hal.slice(0, 5));

// BUSKİ günlük baraj doluluk
const baraj = await api.buski.getBarajDolulukGunluk();
console.log(baraj.parametreler);

// Turizm müzeler (doğrudan GeoJSON FeatureCollection)
const muzeler = await api.turizm.getMuzeler();
console.log("Müze sayısı:", muzeler.features.length);

// Sağlık kontrolü
const health = await checkApiHealth(api);
console.log(health.overallStatus);
```
