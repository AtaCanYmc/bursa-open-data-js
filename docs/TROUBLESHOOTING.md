# Sorun Giderme

## `HTTP 500` alıyorum

Belediyenin bazı servisleri sunucu tarafında hata döndürüyor. 29 Aralık 2026'da BUSKİ verilen su, abone, hizmet noktası ve kesinti servisleri, BURFAŞ, BURULAŞ, duyurular ve kameralar bu durumdaydı. Metot bazında liste [uç nokta referansının](ENDPOINTS.md) Kayıt sütunundadır.

Servisin düzelip düzelmediğini deneyin:

```bash
bursa-cli call buski.getSuKesintileri
```

## `HTTP 429` alıyorum

API Gateway art arda gelen istekleri sınırlar. `retry: true` ile bekleyip yeniden denemeyi, `cache: true` ile önbelleği açın. Çok sayıda metodu paralel yerine sırayla çağırın. Ayrıntılar [yapılandırma](CONFIGURATION.md) sayfasındadır.

## `TimeoutError` alıyorum

Mahalle sınırları, göller ve baraj geçmişi büyük yanıtlardır. Mahalle sınırları yoklamada 25 saniye sürdü. Bu istekler için süre sınırını artırın:

```ts
import { BursaAPI } from "bursa-open-data-js";

const api = new BursaAPI({ timeoutMs: 10_000 });
const mahalleler = await api.cbs.getMahalleSinirlari({ timeoutMs: 60_000 });
console.log(mahalleler.features.length);
```

## Datastore sorgusu 404 döndürüyor

Portalda Datastore'u etkin kaynak yoktur. Kaynak listesini `bursa-cli inspect <veri-seti>` ile alın ve `url` adresini kullanın.

## Tarayıcıda CORS hatası

`api.buski` baraj doluluğu yanıtları CORS başlığı taşımaz. Bu metotları Node.js tarafında çağırın.

## Haritada 0,0 noktasında kayıt var

Bazı kaynak kayıtlarında koordinat girilmemiştir. `getWifiNoktalari` yanıtında böyle bir kayıt vardır. Haritaya eklemeden önce süzün:

```ts
import { BursaAPI } from "bursa-open-data-js";

const wifi = await new BursaAPI().belediye.getWifiNoktalari();
const gecerli = wifi.features.filter(({ geometry }) => geometry.coordinates[0] !== 0);
console.log(gecerli.length);
```

## `ERR_REQUIRE_ESM` hatası

Paket yalnızca ESM olarak dağıtılır. Dosya uzantısını `.mjs` yapın veya `package.json` dosyanıza `"type": "module"` ekleyin.
