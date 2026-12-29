# MCP Sunucusu

`bursa-mcp`, Model Context Protocol istemcilerinin Bursa açık verisini stdio üzerinden sorgulamasını sağlar. API anahtarı gerekmez.

## İstemciye ekleme

Önce paketi [kaynaktan kurun](index.md#kurulum). Ardından Claude Desktop için `claude_desktop_config.json`, Cursor için `.cursor/mcp.json` dosyasına klonun mutlak yolunu ekleyin ve uygulamayı yeniden başlatın:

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

`npm link` adımını uyguladıysanız Claude Code için:

```bash
claude mcp add bursa-open-data -- bursa-mcp
```

## Örnek sorular

- "Bursa'da barajların doluluk oranı kaç?"
- "Halde en pahalı beş meyve hangisi?"
- "BUSKİ'nin yayımladığı veri setlerini listele."

## Araçlar

| Araç | Açıklama | Zorunlu parametreler |
| :--- | :--- | :--- |
| `search_datasets` | Katalogda arar. `limit`, `offset`, `fq`, `sort` kabul eder | `query` |
| `inspect_dataset` | Veri setini, kaynaklarını ve varsa Datastore şemasını döndürür | `dataset` |
| `query_datastore` | Datastore tablosunu filtreler ve sayfalar | `resource_id` |
| `summarize_datastore` | Kayıt sayısını, alanları ve isteğe bağlı `group_by` dağılımını döndürür | `resource_id` |
| `list_endpoints` | Çağrılabilir metotları listeler | |
| `call_endpoint` | Bir servis metodunu `args` dizisiyle çağırır | `namespace`, `endpoint_name` |

Portalda şu anda Datastore'u etkin kaynak yoktur. `query_datastore` ve `summarize_datastore` bu nedenle hata döndürür.

## Sınırlar

| Sınır | Değer |
| :--- | :--- |
| Yanıt boyutu | 64 KB (65536 bayt) |
| `search_datasets` sonuç sayısı | 50 |
| `query_datastore` kayıt sayısı | 100 |
| `query_datastore` filtre ve alan sayısı | 50 |

Boyutu aşan yanıtlar kesilmez, `RESPONSE_TOO_LARGE` hatası döner. `call_endpoint` sayfalama yapmadığı için büyük katmanlar bu sınıra takılır. `turizm.getMuzeler` ve `cbs.getPazarAlanlari` bunlardandır. Bu verileri kütüphane veya CLI ile alın.

`call_endpoint` yalnızca `list_endpoints` çıktısındaki metotları çalıştırır. `__proto__`, `constructor`, `prototype`, `client`, `cache` ve `clearCache` engellenir.
