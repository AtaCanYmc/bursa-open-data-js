// site/index.html içindeki Bursa haritasını canlı belediye verisinden yeniden üretir.
// Kullanım: npm run build && npm run site:map
import fs from "node:fs";
import { BursaAPI } from "../dist/index.js";

const PAGE = new URL("../site/index.html", import.meta.url);
const WIDTH = 1000;
const TOLERANCE = 0.6;

const LAYERS = [
    { id: "toplanma", label: "Toplanma alanları", method: "cbs.getToplanmaAlanlari" },
    { id: "cami", label: "Camiler ve türbeler", method: "turizm.getCamilerVeTurbeler" },
    { id: "wifi", label: "Ücretsiz Wi-Fi", method: "belediye.getWifiNoktalari" },
    { id: "lezzet", label: "Lezzet durakları", method: "turizm.getLezzetDuraklari" },
    { id: "muze", label: "Müzeler", method: "turizm.getMuzeler" },
    { id: "kaplica", label: "Termal kaplıcalar", method: "turizm.getTermalKaplicalar" },
    { id: "plaj", label: "Plajlar", method: "turizm.getPlajlar" },
];

// Komşu ilçe adları üst üste binmesin diye uygulanan kaydırmalar
const LABEL_OFFSETS = { OSMANGAZİ: [-10, 45], YILDIRIM: [30, -22] };

const api = new BursaAPI({ retry: true, timeoutMs: 45_000 });

function call(method) {
    const [namespace, name] = method.split(".");
    return api[namespace][name]();
}

function outerRings(feature) {
    const { type, coordinates } = feature.geometry ?? {};
    if (type === "Polygon") return [coordinates[0]];
    if (type === "MultiPolygon") return coordinates.map((polygon) => polygon[0]);
    return [];
}

function ringArea(ring) {
    let sum = 0;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        sum += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
    }
    return Math.abs(sum / 2);
}

function largestRing(feature) {
    return outerRings(feature).sort((a, b) => ringArea(b) - ringArea(a))[0];
}

function centerOf(ring) {
    const xs = ring.map((p) => p[0]);
    const ys = ring.map((p) => p[1]);
    return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
}

// Douglas-Peucker sadeleştirmesi
function simplify(points) {
    const keep = new Uint8Array(points.length);
    keep[0] = keep[points.length - 1] = 1;
    const stack = [[0, points.length - 1]];
    while (stack.length > 0) {
        const [first, last] = stack.pop();
        const [ax, ay] = points[first];
        const dx = points[last][0] - ax;
        const dy = points[last][1] - ay;
        const length = Math.hypot(dx, dy);
        let farthest = 0;
        let index = -1;
        for (let i = first + 1; i < last; i += 1) {
            const px = points[i][0] - ax;
            const py = points[i][1] - ay;
            const distance = length === 0 ? Math.hypot(px, py) : Math.abs(px * dy - py * dx) / length;
            if (distance > farthest) {
                farthest = distance;
                index = i;
            }
        }
        if (farthest > TOLERANCE) {
            keep[index] = 1;
            stack.push([first, index], [index, last]);
        }
    }
    return points.filter((_, i) => keep[i]);
}

const [districts, water] = await Promise.all([api.cbs.getIlceSinirlari(), api.cbs.getDenizVeGoller()]);
const layers = [];
for (const layer of LAYERS) {
    layers.push({ ...layer, features: (await call(layer.method)).features });
}

const all = districts.features.flatMap(outerRings).flat();
const bounds = all.reduce(
    ([w, s, e, n], [x, y]) => [Math.min(w, x), Math.min(s, y), Math.max(e, x), Math.max(n, y)],
    [Infinity, Infinity, -Infinity, -Infinity],
);
const [west, south, east, north] = bounds;
const scale = WIDTH / (east - west);
const yScale = scale / Math.cos((((south + north) / 2) * Math.PI) / 180);
const height = Math.ceil((north - south) * yScale);
const project = ([x, y]) => [(x - west) * scale, (north - y) * yScale];
const format = (value) => String(Number(value.toFixed(1)));

function areaPath(features, minimumArea) {
    return features
        .flatMap(outerRings)
        .map((ring) => ring.map(project))
        .filter((ring) => ringArea(ring) >= minimumArea)
        .map((ring) => `M${simplify(ring).map((p) => p.map(format).join(" ")).join("L")}Z`)
        .join("");
}

// Kaynakta koordinatı 0,0 girilmiş kayıtlar var, il sınırı dışındakiler çizilmez.
function pointsInside(features) {
    return features
        .map((f) => (f.geometry?.type === "Point" ? f.geometry.coordinates : f.geometry && centerOf(largestRing(f))))
        .filter(Boolean)
        .map(project)
        .filter(([x, y]) => x >= 0 && y >= 0 && x <= WIDTH && y <= height);
}

for (const layer of layers) {
    layer.points = pointsInside(layer.features);
    console.log(`${layer.label}: ${layer.points.length}/${layer.features.length} nokta çizildi`);
}

const titleCase = (name) =>
    name.toLocaleLowerCase("tr").replace(/^./u, (letter) => letter.toLocaleUpperCase("tr"));
const names = districts.features.map((f) => {
    const [dx, dy] = LABEL_OFFSETS[f.properties.AD] ?? [0, 0];
    const [cx, cy] = project(centerOf(largestRing(f)));
    const [x, y] = [cx + dx, cy + dy].map(Math.round);
    return `<text x="${x}" y="${y}">${titleCase(f.properties.AD)}</text>`;
});

const today = new Intl.DateTimeFormat("tr-TR", { dateStyle: "long", timeZone: "Europe/Istanbul" }).format(new Date());
const options = layers.map(
    ({ id, label, points }, i) =>
        `          <label><input type="radio" name="katman" value="${id}"${i === 0 ? " checked" : ""}><span>${label}</span><b>${points.length.toLocaleString("tr-TR")}</b></label>`,
);
const dots = layers.map(
    ({ id, points }) =>
        `          <path data-layer="${id}" d="${points.map((p) => `M${p.map(format).join(" ")}h0`).join("")}"/>`,
);
const calls = layers.map(({ id, method }) => `          <code data-layer="${id}">await api.${method}()</code>`);

const markup = `<!-- map:start -->
        <fieldset class="layers">
          <legend>Katman seçin</legend>
${options.join("\n")}
        </fieldset>
        <svg class="map" viewBox="-6 -6 ${WIDTH + 12} ${height + 12}" role="img" aria-label="Bursa'nın ${districts.features.length} ilçesi ve seçilen katmandaki noktalar">
          <path class="land" d="${areaPath(districts.features, 4)}"/>
          <path class="water" d="${areaPath(water.features, 12)}"/>
${dots.join("\n")}
          <g class="names" aria-hidden="true">${names.join("")}</g>
        </svg>
        <figcaption>
${calls.join("\n")}
          <span>${today} verisi. Kaynak: <a href="https://acikyesil.bursa.bel.tr/license">Bursa Büyükşehir Belediyesi, Bursa Açık Veri Lisansı</a></span>
        </figcaption>
        <!-- map:end -->`;

const page = fs.readFileSync(PAGE, "utf8");
const pattern = /<!-- map:start -->[\s\S]*<!-- map:end -->/;
if (!pattern.test(page)) throw new Error("site/index.html içinde map:start ve map:end işaretleri bulunamadı.");
fs.writeFileSync(
    PAGE,
    page.replace(pattern, () => markup),
);
console.log(`Harita yazıldı: ${WIDTH}x${height}, ${(markup.length / 1024).toFixed(0)} KB`);
