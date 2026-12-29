<p align="center">
  <img src="assets/logo.svg" alt="bursa-open-data-js logo" width="160" height="160" />
</p>

# bursa-open-data-js

Bursa Büyükşehir Belediyesi Açık Yeşil Portalı (`acikyesil.bursa.bel.tr`) ve API Gateway (`bapi.bursa.bel.tr/apigateway/`) için TypeScript ve JavaScript istemci kütüphanesi, terminal CLI aracı ve Model Context Protocol (MCP) sunucusu.

[![CI](https://github.com/AtaCanYmc/bursa-open-data-js/actions/workflows/ci.yml/badge.svg)](https://github.com/AtaCanYmc/bursa-open-data-js/actions/workflows/ci.yml)
[![Pages Deployment](https://github.com/AtaCanYmc/bursa-open-data-js/actions/workflows/pages.yml/badge.svg)](https://github.com/AtaCanYmc/bursa-open-data-js/actions/workflows/pages.yml)
[![License](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](LICENSE)
[![Node Version](https://img.shields.io/badge/Node-%3E%3D22.12.0-339933.svg)](https://nodejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6.svg)](https://www.typescriptlang.org/)

[Türkçe](README.md) | [English](README.en.md) | [Canlı Tanıtım ve Dokümantasyon](https://atacanymc.github.io/bursa-open-data-js/)

---

## Bir Bakışta

| Bileşen | Giriş Noktası | Kapsam |
| :--- | :--- | :--- |
| Kütüphane | `import { BursaAPI } from "bursa-open-data-js"` | 6 servis ad alanı (`ckan`, `buski`, `belediye`, `turizm`, `cbs`, `istirakler`), `CKANQueryBuilder`, önbellek, retry, zaman aşımı, şema doğrulama, sağlık kontrolü, akış ve GeoJSON. |
| CLI | `bursa-cli` | `search`, `inspect`, `hal`, `etkinlik`, `baraj`, `endpoints`, `call`, `health` ve `completion` komutları; tablo, JSON, CSV ve NDJSON çıktısı. |
| MCP Sunucusu | `bursa-mcp` | Açık Yeşil CKAN kataloğu, Datastore ve tüm Bursa servis metotları için 6 stdio MCP aracı. |

## Hızlı Başlangıç

```typescript
import { BursaAPI, checkApiHealth } from "bursa-open-data-js";

const api = new BursaAPI({ cache: true, retry: true, timeoutMs: 10_000 });

const baraj = await api.buski.getBarajDolulukGunluk();
const hal = await api.belediye.getHalFiyatlari();
const muzeler = await api.turizm.getMuzeler(); // Doğrudan GeoJSON FeatureCollection
const toplanma = await api.cbs.getToplanmaAlanlari();
const katalog = await api.ckan.searchPackages("buski", { rows: 5 });
const health = await checkApiHealth(api);
```

## Dokümantasyon

- [Uç Nokta Referansı](docs/ENDPOINTS.md)
- [CLI Kılavuzu](docs/CLI.md)
- [MCP Sunucusu Rehberi](docs/MCP.md)
- [Kod Örnekleri](docs/EXAMPLES.md)
- [Test Rehberi](tests/README.md)
- [Katkı Rehberi](CONTRIBUTING.md) · [Güvenlik Politikası](SECURITY.md) · [Yol Haritası](ROADMAP.md) · [Değişiklik Günlüğü](CHANGELOG.md)

## Geliştirme ve Test

```bash
make check             # build + typecheck + lint + test
npm run test:coverage  # Kapsam raporu ile çevrimdışı testler
npm run test:live      # Canlı Bursa API entegrasyon testleri (LIVE_API_TESTS=1)
npm run site:build     # site/ dizinini yeniden üretir
```

## Lisans

[Apache-2.0](LICENSE). Bursa Büyükşehir Belediyesi ile resmi bağlantısı bulunmayan bağımsız açık kaynak projesidir.
