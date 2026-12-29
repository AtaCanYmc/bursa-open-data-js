# Güvenlik Politikası

- `BursaClient.get` ve `getCKAN` metotları path traversal (`..`) ve harici şema enjeksiyonlarını reddeder.
- `parseCsvRow` prototype pollution anahtarlarını (`__proto__`, `constructor`, `prototype`) atlar.
- `bursa-mcp` dahili özellikleri engeller ve yanıt boyutunu 64 KB ile sınırlar.
- Güvenlik açıklarını herkese açık Issue yerine `atacanymc@gmail.com` adresine veya GitHub Private Vulnerability Reporting üzerinden bildirin.
