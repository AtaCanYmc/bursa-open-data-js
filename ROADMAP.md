# Yol Haritası

## v0.1.0 (Tamamlandı)

- `BursaClient` ve `BursaAPI` (6 servis ad alanı: `ckan`, `buski`, `belediye`, `turizm`, `cbs`, `istirakler`).
- Kararlılık katmanı: `MemoryCache`, `Retry-After` destekli yeniden deneme, `AbortSignal`, zaman aşımı, şema doğrulama, `checkApiHealth`, `createMockClient`, sayfalama ve akış.
- `bursa-cli`, `bursa-mcp`, GitHub Pages sitesi, CI ve Release Please otomasyonu.

## v0.2.0 (Planlanan)

- BURULAŞ gerçek zamanlı toplu ulaşım uçları ve durak/hat sorguları.
- Yeni Açık Yeşil veri setleri için ek yardımcı metotlar.
