# AGENTS.md

- `bursa-open-data-js` v0.2.0<!-- x-release-please-version -->: TypeScript ESM library + CLI (`bursa-cli`) + MCP server (`bursa-mcp`) wrapping Bursa Metropolitan Municipality API Gateway (`bapi.bursa.bel.tr/apigateway/`) and Açık Yeşil CKAN v3 portal (`acikyesil.bursa.bel.tr/api/3/action/`).
- Commands: `make check` (`build` + `typecheck` + `lint` + `test`), `npm run test:coverage`, `npm run test:live`, `npm run docs:build` (strict MkDocs, needs `pip install -r requirements-docs.txt`), `npm run site:map` (regenerates the landing page map from live data, needs `dist/`).
- Architecture: `BursaAPI` exposes 6 readonly namespaces (`ckan`, `buski`, `belediye`, `turizm`, `cbs`, `istirakler`).
- Docs: `docs/` builds with MkDocs into gitignored `site/docs/`. `site/index.html`, `site/styles.css`, and `site/app.js` are hand-written except the block between `map:start` and `map:end`. Method lists in `docs/ENDPOINTS.md` and `site/index.html` must match `BursaAPI`; `tests/docs.test.ts` enforces this.
- Releases: managed by Release Please (`release-please-config.json`, `.release-please-manifest.json`); do not bump versions manually.
