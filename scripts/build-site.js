import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");
const docsDir = path.join(rootDir, "docs");
const siteDir = path.join(rootDir, "site");
const siteUrl = "https://atacanymc.github.io/bursa-open-data-js";
const repoUrl = "https://github.com/AtaCanYmc/bursa-open-data-js";
const packageVersion = JSON.parse(fs.readFileSync(path.join(rootDir, "package.json"), "utf8")).version;

function escapeHtml(text) {
    return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function renderInline(text) {
    let out = escapeHtml(text);
    out = out.replace(/`([^`]+)`/g, "<code>$1</code>");
    out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, href) => {
        const mapped = href.replace(/^(?:docs\/)?(ENDPOINTS|EXAMPLES|CLI|MCP)\.md$/, "$1.html");
        const external = /^https?:\/\//.test(mapped);
        return `<a href="${mapped}"${external ? ' target="_blank" rel="noopener noreferrer"' : ""}>${label}</a>`;
    });
    return out;
}

function markdownToHtml(md) {
    const lines = md.replace(/\r\n/g, "\n").split("\n");
    const html = [];
    let i = 0;
    while (i < lines.length) {
        const line = lines[i];
        if (!line.trim()) {
            i += 1;
            continue;
        }
        if (line.startsWith("```")) {
            const code = [];
            i += 1;
            while (i < lines.length && !lines[i].startsWith("```")) {
                code.push(lines[i]);
                i += 1;
            }
            i += 1;
            html.push(`<pre><code>${escapeHtml(code.join("\n"))}</code></pre>`);
            continue;
        }
        const h = line.match(/^(#{1,4})\s+(.*)$/);
        if (h) {
            html.push(`<h${h[1].length}>${renderInline(h[2].trim())}</h${h[1].length}>`);
            i += 1;
            continue;
        }
        if (/^\s*[-*]\s+/.test(line)) {
            const items = [];
            while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
                items.push(`<li>${renderInline(lines[i].replace(/^\s*[-*]\s+/, ""))}</li>`);
                i += 1;
            }
            html.push(`<ul>${items.join("")}</ul>`);
            continue;
        }
        html.push(`<p>${renderInline(line.trim())}</p>`);
        i += 1;
    }
    return html.join("\n");
}

function renderLayout({ title, description, activePage, canonicalPath, content }) {
    return `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="color-scheme" content="light dark">
  <title>${escapeHtml(title)} — bursa-open-data-js</title>
  <meta name="description" content="${escapeHtml(description)}">
  <link rel="canonical" href="${siteUrl}/${canonicalPath}">
  <link rel="icon" type="image/svg+xml" href="assets/logo.svg">
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <header class="site-header">
    <div class="container nav-wrapper">
      <a href="index.html" class="brand-link">
        <img src="assets/logo.svg" alt="bursa-open-data-js logo" width="32" height="32">
        <span>bursa-open-data-js</span>
        <span class="version-pill">v${packageVersion}</span><!-- x-release-please-version -->
      </a>
      <nav class="nav-menu">
        <a href="index.html#playground" class="nav-link ${activePage === "home" ? "active" : ""}">Canlı Demo</a>
        <a href="ENDPOINTS.html" class="nav-link ${activePage === "endpoints" ? "active" : ""}">Uç Noktalar</a>
        <a href="EXAMPLES.html" class="nav-link ${activePage === "examples" ? "active" : ""}">Örnekler</a>
        <a href="CLI.html" class="nav-link ${activePage === "cli" ? "active" : ""}">CLI</a>
        <a href="MCP.html" class="nav-link ${activePage === "mcp" ? "active" : ""}">MCP</a>
      </nav>
      <a href="${repoUrl}" class="btn-github" target="_blank" rel="noopener noreferrer">GitHub</a>
    </div>
  </header>
  <main>${content}</main>
  <footer class="site-footer">
    <div class="container footer-inner">
      <div><strong>bursa-open-data-js</strong> · Apache-2.0 Lisansı</div>
      <div class="footer-links">
        <a href="ENDPOINTS.html">Uç Noktalar</a>
        <a href="CLI.html">CLI</a>
        <a href="MCP.html">MCP</a>
        <a href="llms.txt">llms.txt</a>
      </div>
    </div>
  </footer>
  <script src="app.js"></script>
</body>
</html>`;
}

const stylesCss = `:root {
  color-scheme: light dark;
  --bg: light-dark(#f8fafc, #04150e);
  --surface: light-dark(#ffffff, #082217);
  --elevated: light-dark(#f1f5f9, #0e3122);
  --border: light-dark(#e2e8f0, #164430);
  --text: light-dark(#0f172a, #f8fafc);
  --muted: light-dark(#475569, #94a3b8);
  --brand: light-dark(#059669, #34d399);
}
* { box-sizing: border-box; }
html, body { margin: 0; max-width: 100%; overflow-x: clip; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: var(--bg); color: var(--text); line-height: 1.6; }
a { color: var(--brand); text-decoration: none; }
a:hover { text-decoration: underline; }
code, pre { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
code { background: var(--elevated); padding: 0.12rem 0.35rem; border-radius: 5px; font-size: 0.88em; overflow-wrap: anywhere; }
pre { background: #040c08; color: #e2e8f0; padding: 1rem 1.2rem; border-radius: 10px; overflow-x: auto; max-width: 100%; border: 1px solid var(--border); }
pre code { background: transparent; padding: 0; overflow-wrap: normal; }
.container { width: 100%; max-width: 1080px; margin: 0 auto; padding: 0 1.25rem; }
.site-header { border-bottom: 1px solid var(--border); background: var(--surface); }
.nav-wrapper { display: flex; justify-content: space-between; align-items: center; gap: 1rem; min-height: 62px; flex-wrap: wrap; padding: 0.5rem 0; }
.brand-link { display: inline-flex; align-items: center; gap: 0.55rem; font-weight: 800; color: var(--text); }
.version-pill { font-size: 0.72rem; font-family: ui-monospace, monospace; background: var(--elevated); color: var(--brand); padding: 0.14rem 0.45rem; border-radius: 999px; border: 1px solid var(--border); }
.nav-menu { display: flex; gap: 1rem; flex-wrap: wrap; }
.nav-link { color: var(--muted); font-weight: 600; font-size: 0.92rem; }
.nav-link.active, .nav-link:hover { color: var(--text); text-decoration: none; }
.btn-github, .chip { border: 1px solid var(--border); background: var(--elevated); color: var(--text); border-radius: 8px; padding: 0.42rem 0.8rem; font-size: 0.85rem; font-weight: 600; cursor: pointer; }
.btn-primary { display: inline-block; background: var(--brand); color: #04150e; border: none; border-radius: 8px; padding: 0.65rem 1.15rem; font-weight: 800; cursor: pointer; }
.hero { padding: 3rem 0 2.25rem; }
.hero-grid { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.95fr); gap: 1.75rem; align-items: center; }
.hero-grid > * { min-width: 0; }
.hero h1 { font-size: clamp(1.75rem, 3.5vw, 2.6rem); line-height: 1.15; margin: 0 0 0.9rem; }
.section { padding: 2.5rem 0; }
.playground-box { background: var(--surface); border: 1px solid var(--border); border-radius: 14px; padding: 1.25rem; }
.playground-controls { display: flex; gap: 0.6rem; flex-wrap: wrap; margin-bottom: 0.8rem; }
.playground-controls input { flex: 1 1 200px; min-width: 0; padding: 0.65rem 0.9rem; border-radius: 8px; border: 1px solid var(--border); background: var(--bg); color: var(--text); }
.preset-chips { display: flex; gap: 0.5rem; flex-wrap: wrap; margin-bottom: 0.9rem; }
.playground-results { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(260px, 100%), 1fr)); gap: 0.85rem; }
.result-card { background: var(--bg); border: 1px solid var(--border); border-radius: 10px; padding: 0.9rem; min-width: 0; }
.doc-article { padding: 2rem 0 3rem; max-width: 880px; }
.site-footer { padding: 1.8rem 0; border-top: 1px solid var(--border); font-size: 0.88rem; }
.footer-inner { display: flex; justify-content: space-between; gap: 1rem; flex-wrap: wrap; }
.footer-links { display: flex; gap: 1rem; flex-wrap: wrap; }
@media (max-width: 860px) { .hero-grid { grid-template-columns: minmax(0, 1fr); } }
`;

const appJs = `(function () {
  function jsonp(url) {
    return new Promise((resolve, reject) => {
      const cb = "__bursa_demo_" + Date.now() + "_" + Math.floor(Math.random() * 1e6);
      const s = document.createElement("script");
      const t = setTimeout(() => { cleanup(); reject(new Error("Zaman aşımı")); }, 10000);
      function cleanup() { clearTimeout(t); delete window[cb]; if (s.parentNode) s.parentNode.removeChild(s); }
      window[cb] = (d) => { cleanup(); resolve(d); };
      s.onerror = () => { cleanup(); reject(new Error("Bağlantı hatası")); };
      s.src = url + (url.includes("?") ? "&" : "?") + "callback=" + cb;
      document.head.appendChild(s);
    });
  }
  const form = document.getElementById("ckan-form");
  const input = document.getElementById("ckan-query");
  const statusEl = document.getElementById("ckan-status");
  const resultsEl = document.getElementById("ckan-results");
  async function search(q) {
    if (!statusEl || !resultsEl) return;
    statusEl.textContent = "acikyesil.bursa.bel.tr sorgulanıyor: " + q + "...";
    resultsEl.innerHTML = "";
    try {
      const data = await jsonp("https://acikyesil.bursa.bel.tr/api/3/action/package_search?rows=6&q=" + encodeURIComponent(q));
      const items = (data && data.result && data.result.results) || [];
      statusEl.textContent = "Toplam " + (data.result?.count ?? 0) + " veri seti bulundu.";
      items.forEach((pkg) => {
        const card = document.createElement("div");
        card.className = "result-card";
        const a = document.createElement("a");
        a.href = "https://acikyesil.bursa.bel.tr/dataset/" + encodeURIComponent(pkg.name);
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.textContent = pkg.title || pkg.name;
        card.appendChild(a);
        resultsEl.appendChild(card);
      });
    } catch (e) {
      statusEl.textContent = "Hata: " + (e?.message || String(e));
    }
  }
  if (form && input) {
    form.addEventListener("submit", (e) => { e.preventDefault(); if (input.value.trim()) search(input.value.trim()); });
    document.querySelectorAll(".chip[data-query]").forEach((c) => c.addEventListener("click", () => { input.value = c.getAttribute("data-query") || ""; search(input.value); }));
  }
})();
`;

function main() {
    fs.mkdirSync(path.join(siteDir, "assets"), { recursive: true });
    fs.copyFileSync(path.join(rootDir, "assets", "logo.svg"), path.join(siteDir, "assets", "logo.svg"));
    fs.writeFileSync(path.join(siteDir, "styles.css"), stylesCss, "utf8");
    fs.writeFileSync(path.join(siteDir, "app.js"), appJs, "utf8");

    const indexContent = `
  <section class="hero">
    <div class="container hero-grid">
      <div>
        <h1>Bursa Açık Yeşil ve API Gateway için TypeScript istemcisi, CLI ve MCP sunucusu.</h1>
        <p><code>acikyesil.bursa.bel.tr</code> (50 CKAN veri seti) ve <code>bapi.bursa.bel.tr/apigateway/</code> (BUSKİ, Belediye, Turizm GeoJSON, CBS, BESAŞ/BURFAŞ/BURULAŞ) servislerini tek pakette kullanın.</p>
        <a href="#playground" class="btn-primary">Canlı CKAN Demosu</a>
      </div>
      <pre><code>import { BursaAPI } from "bursa-open-data-js";

const api = new BursaAPI({ cache: true, retry: true });
const baraj = await api.buski.getBarajDolulukGunluk();
const hal = await api.belediye.getHalFiyatlari();
const muzeler = await api.turizm.getMuzeler();</code></pre>
    </div>
  </section>
  <section id="playground" class="section">
    <div class="container">
      <h2>Canlı Bursa Açık Yeşil CKAN Demosu</h2>
      <div class="playground-box">
        <form id="ckan-form" class="playground-controls">
          <input type="text" id="ckan-query" value="buski" placeholder="Örn: buski, baraj, hal, park, wifi...">
          <button type="submit" class="btn-primary">Sorgula</button>
        </form>
        <div class="preset-chips">
          <button type="button" class="chip" data-query="buski">BUSKİ</button>
          <button type="button" class="chip" data-query="baraj">Baraj</button>
          <button type="button" class="chip" data-query="hal">Hal</button>
          <button type="button" class="chip" data-query="park">Park</button>
          <button type="button" class="chip" data-query="wifi">WiFi</button>
        </div>
        <div id="ckan-status">Hazır.</div>
        <div id="ckan-results" class="playground-results"></div>
      </div>
    </div>
  </section>`;

    fs.writeFileSync(
        path.join(siteDir, "index.html"),
        renderLayout({ title: "Ana Sayfa", description: "Bursa Open Data JS SDK, CLI ve MCP", activePage: "home", canonicalPath: "", content: indexContent }),
        "utf8",
    );

    for (const page of [
        { file: "ENDPOINTS.md", out: "ENDPOINTS.html", title: "Uç Nokta Referansı", active: "endpoints" },
        { file: "EXAMPLES.md", out: "EXAMPLES.html", title: "Kod Örnekleri", active: "examples" },
        { file: "CLI.md", out: "CLI.html", title: "CLI Kılavuzu", active: "cli" },
        { file: "MCP.md", out: "MCP.html", title: "MCP Rehberi", active: "mcp" },
    ]) {
        const md = fs.readFileSync(path.join(docsDir, page.file), "utf8");
        const html = renderLayout({
            title: page.title,
            description: `${page.title} — bursa-open-data-js`,
            activePage: page.active,
            canonicalPath: page.out,
            content: `<div class="container"><article class="doc-article">${markdownToHtml(md)}</article></div>`,
        });
        fs.writeFileSync(path.join(siteDir, page.out), html, "utf8");
    }

    fs.writeFileSync(path.join(siteDir, "llms.txt"), `# bursa-open-data-js (v${packageVersion})\n- Portal: https://acikyesil.bursa.bel.tr/api/3/action/\n- Gateway: https://bapi.bursa.bel.tr/apigateway/\n- Repo: ${repoUrl}\n`, "utf8");
    fs.writeFileSync(path.join(siteDir, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`, "utf8");
    fs.writeFileSync(path.join(siteDir, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${siteUrl}/</loc></url>\n  <url><loc>${siteUrl}/ENDPOINTS.html</loc></url>\n  <url><loc>${siteUrl}/CLI.html</loc></url>\n  <url><loc>${siteUrl}/MCP.html</loc></url>\n  <url><loc>${siteUrl}/EXAMPLES.html</loc></url>\n</urlset>\n`, "utf8");
    console.log(`Site generated in ${siteDir} (v${packageVersion})`);
}

main();
