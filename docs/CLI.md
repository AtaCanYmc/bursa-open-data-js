# CLI Kılavuzu

`bursa-cli`, belediye servislerini terminalden sorgular. Komut [kurulumdaki](index.md#kurulum) `npm link` adımından sonra kullanılabilir. Bağlantı kurmadan çalıştırmak için `bursa-cli` yerine `node dist/cli/index.js` yazın.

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

## Komutlar

| Komut | İşlev | Seçenekler |
| :--- | :--- | :--- |
| `search <query>` | Açık Yeşil kataloğunda veri seti arar | `--limit` (10), `--format` |
| `inspect <dataset>` | Veri setinin kaynaklarını listeler | `--format` |
| `hal` | Toptancı hali fiyatları | `--limit` (15), `--format` |
| `etkinlik` | Belediye etkinlikleri | `--limit` (10), `--format` |
| `baraj` | Günlük baraj doluluk geçmişi. Her biçimde JSON yazar | `--format` |
| `endpoints` | Çağrılabilir metotlar | `--format` |
| `call <endpoint> [args...]` | Herhangi bir servis metodunu çağırır | `--format` |
| `health` | Beş servisi yoklar | `--format` |
| `completion <shell>` | `bash`, `zsh` veya `fish` tamamlama betiği | |

## Genel seçenekler

Genel seçenekler komuttan önce veya sonra yazılabilir.

| Seçenek | Açıklama |
| :--- | :--- |
| `--timeout <ms>` | İstek süre sınırı |
| `--pretty` | Girintili JSON. Varsayılan davranıştır |
| `--compact` | Tek satır JSON |

`--format` değerleri `table`, `json`, `csv` ve `ndjson` olabilir. Varsayılan `table` değeridir.

## Herhangi bir metodu çağırma

```bash
bursa-cli call cbs.getIlceNufus 2024 --format json
bursa-cli call belediye.getMeclisKararDetayi 467 --format json
bursa-cli call turizm.getPlajlar --format json > plajlar.geojson
```

GeoJSON dosyası almak için `--format json` kullanın. `table` biçimi ilk 25 satırı gösterir. `csv` ve `ndjson` yalnızca `features` dizisini yazar.

## Çıkış kodları

| Kod | Anlam |
| ---: | :--- |
| `0` | Başarılı |
| `1` | Servis hatası, süre aşımı veya bilinmeyen komut |
| `2` | Geçersiz seçenek değeri, ad alanı veya metot |

`health`, yalnızca tüm servisler erişilemez olduğunda `1` döndürür.

## Kabuk tamamlama

```bash
echo 'source <(bursa-cli completion zsh)' >> ~/.zshrc
```
