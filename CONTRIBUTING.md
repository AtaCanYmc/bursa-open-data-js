# Katkı Rehberi

- Gereksinim: Node.js >= 22.12.0.
- Komutlar: `npm install`, `make check` (`build` + `typecheck` + `lint` + `test`), `npm run format`.
- Commit biçimi: Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:`).
- Yeni endpoint eklerken `src/endpoints/<modul>.ts` oluşturun, `src/index.ts` içine bağlayın, çevrimdışı birim testini ekleyin ve [docs/ENDPOINTS.md](docs/ENDPOINTS.md) dosyasını güncelleyin.
