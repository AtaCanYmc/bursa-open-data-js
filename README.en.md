<p align="center">
  <img src="assets/logo.svg" alt="bursa-open-data-js logo" width="160" height="160" />
</p>

# bursa-open-data-js

TypeScript and JavaScript client library, CLI tool, and Model Context Protocol (MCP) server for Bursa Metropolitan Municipality Open Data Portal (`acikyesil.bursa.bel.tr`) and API Gateway (`bapi.bursa.bel.tr/apigateway/`).

[Türkçe](README.md) | [English](README.en.md) | [Live Demo](https://atacanymc.github.io/bursa-open-data-js/)

## Quick Start

```typescript
import { BursaAPI, checkApiHealth } from "bursa-open-data-js";

const api = new BursaAPI({ cache: true, retry: true, timeoutMs: 10_000 });
const dams = await api.buski.getBarajDolulukGunluk();
const market = await api.belediye.getHalFiyatlari();
const museums = await api.turizm.getMuzeler();
const health = await checkApiHealth(api);
```

## Documentation

- [Endpoints](docs/ENDPOINTS.md) · [CLI](docs/CLI.md) · [MCP](docs/MCP.md) · [Examples](docs/EXAMPLES.md) · [Tests](tests/README.md)
- [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Roadmap](ROADMAP.md) · [Changelog](CHANGELOG.md)

## License

[Apache-2.0](LICENSE). Independent open-source project not officially affiliated with Bursa Metropolitan Municipality.
