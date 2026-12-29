<p align="center">
  <a href="https://atacanymc.com.tr/bursa-open-data-js/">
    <img src="site/assets/og.png" alt="bursa-open-data-js: afet toplanma alanlarının işaretlendiği Bursa ilçe haritası" width="860" />
  </a>
</p>

# bursa-open-data-js

[![CI](https://github.com/AtaCanYmc/bursa-open-data-js/actions/workflows/ci.yml/badge.svg)](https://github.com/AtaCanYmc/bursa-open-data-js/actions/workflows/ci.yml)
[![Lisans](https://img.shields.io/badge/lisans-Apache--2.0-blue.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/node-%3E%3D22.12-339933.svg)](https://nodejs.org)

Bursa Büyükşehir Belediyesi API Gateway servisleri ve Bursa Açık Yeşil portalı için TypeScript istemcisi, terminal aracı ve MCP sunucusu. Baraj doluluğu, hal fiyatları, toplanma alanları, turizm noktaları ve ilçe sınırları tek paketten sorgulanır. API anahtarı gerekmez.

[Web sitesi](https://atacanymc.com.tr/bursa-open-data-js/) | [Dokümantasyon](https://atacanymc.com.tr/bursa-open-data-js/docs/) | [English](README.en.md)

## Kurulum

Paket npm'de henüz yayımlanmadı. Node.js 22.12 veya üzeriyle kaynaktan derleyin:

```bash
git clone https://github.com/AtaCanYmc/bursa-open-data-js.git
cd bursa-open-data-js
npm install
npm run build
npm link
```

`npm link`, `bursa-cli` ve `bursa-mcp` komutlarını ekler. Kütüphaneyi kendi projenize `npm install ../bursa-open-data-js` ile kurun. Paket yalnızca ESM olarak dağıtılır, tip tanımları dahildir.

## Kullanım

### Kütüphane

```typescript
import { BursaAPI } from "bursa-open-data-js";

const api = new BursaAPI({ cache: true, retry: true, timeoutMs: 10_000 });

// 2025 ilçe nüfusları ve sınırları
const ilceler = await api.cbs.getIlceNufus(2025);
console.log(ilceler.features.map((ilce) => ilce.properties.AD));

// Afet toplanma alanları, haritaya hazır GeoJSON
const alanlar = await api.cbs.getToplanmaAlanlari();
console.log(`${alanlar.features.length} toplanma alanı`);

// Toptancı hali fiyatları
const hal = await api.belediye.getHalFiyatlari();
console.log(hal[0].urun_ad, hal[0].min, hal[0].max);
```

### CLI

```bash
bursa-cli hal --limit 4
```

```text
┌────────────────┬──────────┬───────┬────────┬───────┬────────────┐
│ urun           │ kategori │ min   │ max    │ birim │ tarih      │
├────────────────┼──────────┼───────┼────────┼───────┼────────────┤
│ Çilek          │ Meyve    │ 60,00 │ 210,00 │ Kg.   │ 22.10.2026 │
│ Üzüm Red globe │ Meyve    │ 50,00 │ 80,00  │ kg    │ 22.10.2026 │
│ İncir (Beyaz)  │ Meyve    │ 50,00 │ 90,00  │ Kg.   │ 22.10.2026 │
│ Şeftali        │ Meyve    │ 20,00 │ 60,00  │ (kg)  │ 22.10.2026 │
└────────────────┴──────────┴───────┴────────┴───────┴────────────┘
```

Diğer komutlar: `search`, `inspect`, `etkinlik`, `baraj`, `endpoints`, `call`, `health`, `completion`. Çıktı biçimleri: `table`, `json`, `csv`, `ndjson`.

### MCP sunucusu

Claude Desktop, Cursor ve diğer MCP istemcilerinin yapılandırmasına ekleyin:

```json
{
  "mcpServers": {
    "bursa-open-data": {
      "command": "node",
      "args": ["/mutlak/yol/bursa-open-data-js/dist/mcp/index.js"]
    }
  }
}
```

## Servisler

| Ad alanı | Kapsam | Metot |
| :--- | :--- | ---: |
| `api.cbs` | İlçe ve mahalle sınırları, toplanma alanları, nüfus, göller ve akarsular | 8 |
| `api.turizm` | Müze, plaj, kaplıca, park ve diğer turizm noktaları | 20 |
| `api.belediye` | Hal fiyatları, etkinlikler, ihaleler, meclis kararları, muhtarlar | 15 |
| `api.buski` | Baraj doluluğu, verilen su, su kesintileri | 10 |
| `api.ckan` | Açık Yeşil veri seti kataloğu | 14 |
| `api.istirakler` | BESAŞ, BURFAŞ ve BURULAŞ | 4 |

> [!NOTE]
> 29 Aralık 2026 yoklamasında 12 metodun belediye tarafındaki servisi `HTTP 500` döndürdü. Etkilenen metotlar, imzalar ve kaynak adresleri [uç nokta referansındadır](docs/ENDPOINTS.md).

## Mimari

Üç arayüz aynı istemciyi kullanır. Önbellek, yeniden deneme, süre sınırı ve doğrulama tüm servislerde aynı biçimde çalışır.

```mermaid
flowchart LR
    App["Uygulamanız"] --> API["BursaAPI"]
    MCP["bursa-mcp"] --> API
    CLI["bursa-cli"] --> Client["BursaClient"]
    API --> Client
    Client --> Core["Önbellek, yeniden deneme, süre sınırı, doğrulama"]
    Core --> Gateway["bapi.bursa.bel.tr: REST ve GeoJSON"]
    Core --> CKAN["acikyesil.bursa.bel.tr: CKAN v3"]
```

## Dokümantasyon

| Belge | İçerik |
| :--- | :--- |
| [Başlangıç](docs/index.md) | Kurulum, ilk istek ve arayüz seçimi |
| [Kod örnekleri](docs/EXAMPLES.md) | GeoJSON, baraj geçmişi, hal fiyatları, sayfalama, mock test |
| [Yapılandırma](docs/CONFIGURATION.md) | İstemci seçenekleri, önbellek, yeniden deneme, hata sınıfları |
| [Uç noktalar](docs/ENDPOINTS.md) | 71 metodun imzası, adresi ve durumu |
| [CLI](docs/CLI.md) ve [MCP](docs/MCP.md) | Komutlar, araçlar, sınırlar |
| [Sorun giderme](docs/TROUBLESHOOTING.md) | Bilinen sorunlar ve çözümleri |
| [Yol haritası](ROADMAP.md) ve [değişiklik günlüğü](CHANGELOG.md) | Planlanan ve tamamlanan işler |

## Geliştirme

```bash
make check         # derleme, tip denetimi, lint ve çevrimdışı testler
npm run test:live  # canlı belediye servislerine karşı testler
```

Katkı kuralları [CONTRIBUTING.md](CONTRIBUTING.md), güvenlik bildirimi [SECURITY.md](SECURITY.md), test yapısı [tests/README.md](tests/README.md) dosyasındadır.

## Lisans

Kod [Apache-2.0](LICENSE) lisanslıdır. Bursa Büyükşehir Belediyesi ile resmi bağlantısı bulunmayan bağımsız bir projedir. Veriler [Bursa Açık Veri Lisansı](https://acikyesil.bursa.bel.tr/license) koşullarına tabidir ve kaynak gösterilerek kullanılır.
