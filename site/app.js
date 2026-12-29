const root = document.documentElement;

// Tema
const themeButton = document.getElementById("theme");
const prefersDark = matchMedia("(prefers-color-scheme: dark)");
const isDark = () => (root.style.colorScheme ? root.style.colorScheme === "dark" : prefersDark.matches);
const labelTheme = () => (themeButton.textContent = isDark() ? "Açık tema" : "Koyu tema");
themeButton.hidden = false;
labelTheme();
prefersDark.addEventListener("change", labelTheme);
themeButton.addEventListener("click", () => {
    const next = isDark() ? "light" : "dark";
    root.style.colorScheme = next;
    try {
        localStorage.setItem("color-scheme", next);
    } catch {}
    labelTheme();
});

// Veri seti araması. acikyesil.bursa.bel.tr CORS başlığı vermediği için JSONP kullanılır.
const PORTAL = "https://acikyesil.bursa.bel.tr";
const form = document.getElementById("search");
const input = document.getElementById("q");
const statusLine = document.getElementById("search-status");
const results = document.getElementById("search-results");
let latestSearch = 0;

function jsonp(url) {
    return new Promise((resolve, reject) => {
        const callback = `bursa_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
        const script = document.createElement("script");
        const finish = (settle, value) => {
            clearTimeout(timer);
            script.remove();
            // Geç gelen yanıt tanımsız fonksiyon hatası vermesin.
            window[callback] = () => delete window[callback];
            settle(value);
        };
        const timer = setTimeout(() => finish(reject, new Error("Portal 10 saniye içinde yanıt vermedi.")), 10_000);
        window[callback] = (data) => {
            finish(resolve, data);
            delete window[callback];
        };
        script.onerror = () => finish(reject, new Error("Portala bağlanılamadı."));
        script.src = `${url}&callback=${callback}`;
        document.head.append(script);
    });
}

function resultRow(dataset) {
    const row = document.createElement("li");
    const link = document.createElement("a");
    link.href = `${PORTAL}/dataset/${encodeURIComponent(dataset.name)}`;
    link.textContent = dataset.title || dataset.name;
    const formats = document.createElement("span");
    formats.textContent = [...new Set((dataset.resources ?? []).map((r) => r.format).filter(Boolean))].join(", ");
    row.append(link, formats);
    return row;
}

async function search(term) {
    const current = (latestSearch += 1);
    input.value = term;
    statusLine.textContent = `"${term}" için portal sorgulanıyor.`;
    results.replaceChildren();
    try {
        const data = await jsonp(`${PORTAL}/api/3/action/package_search?rows=6&q=${encodeURIComponent(term)}`);
        if (current !== latestSearch) return;
        if (!data?.success) throw new Error("Portal geçersiz bir yanıt döndürdü.");
        const { count, results: datasets } = data.result;
        results.replaceChildren(...datasets.map(resultRow));
        statusLine.textContent = count
            ? `"${term}" için ${count} veri seti bulundu.${count > datasets.length ? ` İlk ${datasets.length} sonuç gösteriliyor.` : ""}`
            : `"${term}" için sonuç yok. Daha kısa veya farklı bir terim deneyin.`;
    } catch (error) {
        if (current === latestSearch) statusLine.textContent = `${error.message} Biraz sonra yeniden deneyin.`;
    }
}

form.addEventListener("submit", (event) => {
    event.preventDefault();
    const term = input.value.trim();
    if (term) search(term);
});
for (const button of form.querySelectorAll("[data-q]")) {
    button.addEventListener("click", () => search(button.dataset.q));
}
