# Changelog

Bu proje [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) ve [Semantic Versioning](https://semver.org/) standartlarını izler.

## [0.2.0](https://github.com/AtaCanYmc/bursa-open-data-js/compare/v0.1.0...v0.2.0) (2026-12-29)


### Features

* initial release of bursa-open-data-js SDK, CLI, and MCP server ([dd81f36](https://github.com/AtaCanYmc/bursa-open-data-js/commit/dd81f36579a464e04bd6ad11222c9d1abbffcb73))


### Bug Fixes

* **cli:** run bursa-cli when started through npm symlinks ([30fa51c](https://github.com/AtaCanYmc/bursa-open-data-js/commit/30fa51cbd5aed76e24a043c0356616fd77138b91))

## [0.1.0] - 2026-12-29

### Eklenenler

- `BursaAPI` ve `BursaClient` (`bapi.bursa.bel.tr/apigateway/` + `acikyesil.bursa.bel.tr/api/3/action/`).
- 6 servis ad alanı: `ckan`, `buski`, `belediye`, `turizm`, `cbs`, `istirakler`.
- `MemoryCache`, `Retry-After` destekli retry, `AbortSignal`, zaman aşımı, `checkApiHealth`, `createMockClient`, `toGeoJSON`, `bursa-cli` ve `bursa-mcp`.
