# Başlangıç

`bursa-open-data-js`, Bursa Büyükşehir Belediyesi'nin API Gateway servisleri (`bapi.bursa.bel.tr`) ve Bursa Açık Yeşil portalı (`acikyesil.bursa.bel.tr`) için bir TypeScript istemcisidir. Aynı paket `bursa-cli` terminal aracını ve `bursa-mcp` MCP sunucusunu da içerir. API anahtarı gerekmez.

## Kurulum

Node.js 22.12 veya üzeri gerekir.

```bash
npm install bursa-open-data-js
```

Paket yalnızca ESM olarak dağıtılır, tip tanımları dahildir.

`bursa-cli` ve `bursa-mcp` komutlarını her dizinden kullanmak için paketi genel olarak kurun:

```bash
npm install -g bursa-open-data-js
```

## İlk istek

Projenizde `baraj.mjs` adlı bir dosya oluşturun:

```js
import { BursaAPI } from "bursa-open-data-js";

const api = new BursaAPI({ cache: true, retry: true, timeoutMs: 10_000 });

const { sonuc } = await api.buski.getBarajDolulukAnlik();
const [olcum] = sonuc;
console.log(`${olcum.barajAdi}: %${olcum.dolulukOrani}`);
```

```bash
node baraj.mjs
```

```text
Bursa Geneli: %78.74
```

Çıktı 29 Aralık 2026 tarihlidir. Değer her gün değişir.

## Hangi arayüzü kullanmalı?

| İhtiyaç | Arayüz | Sonraki adım |
| :--- | :--- | :--- |
| Uygulama veya betik içinde veri | `BursaAPI` | [Kod örnekleri](EXAMPLES.md) |
| Terminalde sorgu, CSV veya NDJSON dışa aktarımı | `bursa-cli` | [CLI kılavuzu](CLI.md) |
| Claude, Cursor ve diğer MCP istemcilerinden erişim | `bursa-mcp` | [MCP sunucusu](MCP.md) |

## Servisler

| Ad alanı | Kapsam | Metot |
| :--- | :--- | ---: |
| `api.cbs` | İlçe ve mahalle sınırları, toplanma alanları, nüfus, su varlıkları | 8 |
| `api.turizm` | Müze, plaj, kaplıca ve diğer turizm noktaları | 20 |
| `api.belediye` | Hal fiyatları, etkinlikler, ihaleler, meclis kararları | 15 |
| `api.buski` | Baraj doluluğu, verilen su, su kesintileri | 10 |
| `api.ckan` | Açık Yeşil veri seti kataloğu | 14 |
| `api.istirakler` | BESAŞ, BURFAŞ ve BURULAŞ | 4 |

Bazı belediye servisleri şu anda hata döndürüyor. Metot bazında durum [uç nokta referansındadır](ENDPOINTS.md).
