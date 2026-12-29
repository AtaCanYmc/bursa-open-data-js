<p align="center">
  <a href="https://atacanymc.com.tr/bursa-open-data-js/">
    <img src="site/assets/og.png" alt="bursa-open-data-js: district map of Bursa with emergency assembly areas marked" width="860" />
  </a>
</p>

# bursa-open-data-js

[![CI](https://github.com/AtaCanYmc/bursa-open-data-js/actions/workflows/ci.yml/badge.svg)](https://github.com/AtaCanYmc/bursa-open-data-js/actions/workflows/ci.yml)
[![License](https://img.shields.io/badge/license-Apache--2.0-blue.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/node-%3E%3D22.12-339933.svg)](https://nodejs.org)

TypeScript client, terminal tool, and MCP server for the Bursa Metropolitan Municipality API Gateway and the Bursa Açık Yeşil open data portal. Query dam levels, wholesale market prices, emergency assembly areas, tourism sites, and district boundaries from one package. No API key required.

[Website](https://atacanymc.com.tr/bursa-open-data-js/) | [Documentation (Turkish)](https://atacanymc.com.tr/bursa-open-data-js/docs/) | [Türkçe](README.md)

## Installation

The package is not on npm yet. Build it from source with Node.js 22.12 or later:

```bash
git clone https://github.com/AtaCanYmc/bursa-open-data-js.git
cd bursa-open-data-js
npm install
npm run build
npm link
```

`npm link` adds the `bursa-cli` and `bursa-mcp` commands. To use the library in your own project, run `npm install ../bursa-open-data-js` there. The package is ESM-only and includes type definitions.

## Usage

### Library

```typescript
import { BursaAPI } from "bursa-open-data-js";

const api = new BursaAPI({ cache: true, retry: true, timeoutMs: 10_000 });

// 2025 district populations with boundaries
const districts = await api.cbs.getIlceNufus(2025);
console.log(districts.features.map((district) => district.properties.AD));

// Emergency assembly areas as map-ready GeoJSON
const areas = await api.cbs.getToplanmaAlanlari();
console.log(`${areas.features.length} assembly areas`);

// Wholesale market prices
const prices = await api.belediye.getHalFiyatlari();
console.log(prices[0].urun_ad, prices[0].min, prices[0].max);
```

Method names are Turkish and response fields keep their upstream names.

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

Other commands: `search`, `inspect`, `etkinlik`, `baraj`, `endpoints`, `call`, `health`, `completion`. Output formats: `table`, `json`, `csv`, `ndjson`.

### MCP server

Add this to the configuration of Claude Desktop, Cursor, or another MCP client:

```json
{
  "mcpServers": {
    "bursa-open-data": {
      "command": "node",
      "args": ["/absolute/path/bursa-open-data-js/dist/mcp/index.js"]
    }
  }
}
```

## Services

| Namespace | Coverage | Methods |
| :--- | :--- | ---: |
| `api.cbs` | District and neighborhood boundaries, assembly areas, population, lakes and rivers | 8 |
| `api.turizm` | Museums, beaches, thermal baths, parks, and other tourism sites | 20 |
| `api.belediye` | Market prices, events, tenders, council decisions, neighborhood heads | 15 |
| `api.buski` | Dam levels, water supplied, outages | 10 |
| `api.ckan` | Açık Yeşil dataset catalog | 14 |
| `api.istirakler` | Municipal companies BESAŞ, BURFAŞ, and BURULAŞ | 4 |

> [!NOTE]
> In a probe on 29 December 2026, the municipal services behind 12 methods returned `HTTP 500`. The [endpoint reference](docs/ENDPOINTS.md) lists the affected methods, signatures, and upstream addresses.

## Architecture

All three interfaces share one client. Cache, retry, timeout, and validation work the same way across services.

```mermaid
flowchart LR
    App["Your app"] --> API["BursaAPI"]
    MCP["bursa-mcp"] --> API
    CLI["bursa-cli"] --> Client["BursaClient"]
    API --> Client
    Client --> Core["Cache, retry, timeout, validation"]
    Core --> Gateway["bapi.bursa.bel.tr: REST and GeoJSON"]
    Core --> CKAN["acikyesil.bursa.bel.tr: CKAN v3"]
```

## Documentation

The guides are written in Turkish. Code samples are language-neutral.

| Document | Contents |
| :--- | :--- |
| [Getting started](docs/index.md) | Installation, first request, choosing an interface |
| [Code examples](docs/EXAMPLES.md) | GeoJSON, dam history, market prices, pagination, mock tests |
| [Configuration](docs/CONFIGURATION.md) | Client options, cache, retry, error classes |
| [Endpoints](docs/ENDPOINTS.md) | Signature, address, and status of all 71 methods |
| [CLI](docs/CLI.md) and [MCP](docs/MCP.md) | Commands, tools, limits |
| [Troubleshooting](docs/TROUBLESHOOTING.md) | Known issues and fixes |
| [Roadmap](ROADMAP.md) and [changelog](CHANGELOG.md) | Planned and completed work |

## Development

```bash
make check         # build, typecheck, lint, and offline tests
npm run test:live  # tests against live municipal services
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for contribution rules, [SECURITY.md](SECURITY.md) for vulnerability reports, and [tests/README.md](tests/README.md) for the test layout.

## License

Code is licensed under [Apache-2.0](LICENSE). This is an independent project, not affiliated with Bursa Metropolitan Municipality. Data is subject to the [Bursa Open Data License](https://acikyesil.bursa.bel.tr/license) and requires attribution.
