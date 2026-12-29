(function () {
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
