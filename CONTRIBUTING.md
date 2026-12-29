# Katkı Rehberi

## Kurulum

Node.js 22.12 veya üzeri gerekir.

```bash
npm install
make check
```

`make check` derleme, tip denetimi, lint ve çevrimdışı testleri çalıştırır. Biçimlendirme için `npm run format` kullanın.

## Yeni uç nokta ekleme

1. Metodu `src/endpoints/<modul>.ts` dosyasına ekleyin. Yeni modülü `src/index.ts` içinde `BursaAPI` sınıfına bağlayın.
2. Çevrimdışı birim testi yazın. Ağ yerine `createMockClient` kullanın.
3. Metodu [docs/ENDPOINTS.md](docs/ENDPOINTS.md) tablosuna ve `site/index.html` listesine ekleyin. `tests/docs.test.ts` ikisini de `BursaAPI` ile karşılaştırır.

Kaynak servislerdeki alan adlarını değiştirmeyin.

## Dokümantasyon ve site

`docs/` MkDocs ile, `site/` elle yazılmış tanıtım sayfasıyla yayımlanır.

```bash
pip install -r requirements-docs.txt
npm run docs:build
npm run site:serve
```

Site `http://localhost:8080` adresinde açılır. Haritayı güncel veriyle yenilemek için `npm run build && npm run site:map` çalıştırın.

## Pull request

Commit başlıkları Conventional Commits biçimindedir: `feat:`, `fix:`, `docs:`, `test:`, `chore:`. Sürüm numaralarını Release Please yönetir, elle değiştirmeyin.
