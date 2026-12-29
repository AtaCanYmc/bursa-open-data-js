# AGENTS.md

- `bursa-open-data-js` v0.1.0<!-- x-release-please-version -->: TypeScript ESM library + CLI (`bursa-cli`) + MCP server (`bursa-mcp`) wrapping Bursa Metropolitan Municipality API Gateway (`bapi.bursa.bel.tr/apigateway/`) and Açık Yeşil CKAN v3 portal (`acikyesil.bursa.bel.tr/api/3/action/`).
- Commands: `make check` (`build` + `typecheck` + `lint` + `test`), `npm run test:coverage`, `npm run test:live`, `npm run site:build`.
- Architecture: `BursaAPI` exposes 6 readonly namespaces (`ckan`, `buski`, `belediye`, `turizm`, `cbs`, `istirakler`).
- Releases: managed by Release Please (`release-please-config.json`, `.release-please-manifest.json`); do not bump versions manually.
