# CLI Rehberi (`bursa-cli`)

```bash
npm run build
node dist/cli/index.js search buski --limit 5
node dist/cli/index.js inspect baraj-doluluk
node dist/cli/index.js hal --limit 10
node dist/cli/index.js etkinlik --format json
node dist/cli/index.js baraj --format json
node dist/cli/index.js endpoints
node dist/cli/index.js call turizm.getTiyatrolar --format json
node dist/cli/index.js call belediye.getMeclisKararDetayi 467 --format json
node dist/cli/index.js health
node dist/cli/index.js completion zsh
```

Tüm veri komutları `-f, --format <table|json|csv|ndjson>`, `--timeout <ms>`, `--pretty` ve `--compact` seçeneklerini destekler.
