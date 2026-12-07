// Loads Saanjh Homes' catalogue live from their Shopify store, with a saved copy as fallback.
// Shopify serves /products.json with "Access-Control-Allow-Origin: *", so the browser can read it directly.

export const STORE = "https://saanjhhomes.in";

// Fabric colours sampled from each colour's own product photo (the bed shots on saanjhhomes.in),
// lifted slightly to stand in for unlit fabric. The store's current preview uses flat swatches that
// don't match the photos (its Petrol is light teal; the fabric is deep green).
export const SWATCH = {
    ash: "#3e3d4e",
    creme: "#e6ded2",
    lingonberry: "#af2047",
    mint: "#889486",
    nimbus: "#77b4db",
    petrol: "#1e3538",
    rosewater: "#9a7377",
    toast: "#a38e76",
    // Older colours from the store's swatch set, kept in case they come back.
    butter: "#f5e3b3",
    cocoa: "#523235",
    moss: "#4f7c75",
};

export const COLLECTIONS = {
    "aamras": { name: "Aamras", line: "A bowlful of sunshine", handle: "aamras-a-bowlful-of-sunshine" },
    "baagh": { name: "Baagh", line: "A garden waking up", handle: "baagh-a-garden-waking-up" },
    "kohra sa dil": { name: "Kohra Sa Dil", line: "A heart full of mist", handle: "kohra-sa-dil-a-heart-like-mist" },
    "pehla noor": { name: "Pehla Noor", line: "The first light", handle: "pehla-noor-the-first-light" },
    "shaam saahil": { name: "Shaam Saahil", line: "Where day meets dusk", handle: "shaam-saahil-where-day-meets-dusk" },
};

const SIZES = {
    queen: { label: "Queen", mattress: "60 × 78 in", depth: "up to 12 in deep", inches: 60 },
    king: { label: "King", mattress: "72 × 78 in", depth: "up to 12 in deep", inches: 72 },
};
export { SIZES };

function titleCase(s) {
    return s.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());
}

function collectionOf(title) {
    const m = title.match(/\(([^)]+)\)\s*$/);
    if (!m) return null;
    const key = m[1].trim().toLowerCase().replace(/\s+/g, " ").replace("shaam sahil", "shaam saahil");
    return COLLECTIONS[key] || { name: titleCase(m[1].trim()), line: "", handle: null };
}

function colourOf(product, variant) {
    const idx = product.options.findIndex((o) => /colou?r/i.test(o.name));
    const raw = idx >= 0 ? variant[`option${idx + 1}`] : null;
    return raw ? raw.trim() : null;
}

function sizeOf(product, variant) {
    const idx = product.options.findIndex((o) => /size/i.test(o.name));
    const raw = (idx >= 0 ? variant[`option${idx + 1}`] : variant.option1) || "";
    if (/^queen/i.test(raw)) return "queen";
    if (/^king/i.test(raw)) return "king";
    return raw.trim();
}

function lightness(hex) {
    const n = parseInt(hex.slice(1), 16);
    const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    return 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
}

// For a colour this page doesn't know yet, sample it from the product's bed photo,
// the same way the known colours were measured.
async function sampleColour(src) {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = sized(src, 300);
    await img.decode();
    const c = document.createElement("canvas");
    c.width = 24;
    c.height = 10;
    const g = c.getContext("2d", { willReadFrequently: true });
    g.drawImage(img, img.width * 0.3, img.height * 0.66, img.width * 0.4, img.height * 0.14, 0, 0, 24, 10);
    const d = g.getImageData(0, 0, 24, 10).data;
    let r = 0, gg = 0, b = 0;
    for (let i = 0; i < d.length; i += 4) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; }
    const n = d.length / 4;
    const hex = (v) => Math.min(255, Math.round((v / n) * 1.12)).toString(16).padStart(2, "0");
    return "#" + hex(r) + hex(gg) + hex(b);
}

async function fillUnknownColours(data) {
    const unknown = [...data.sheets, ...data.duvets].filter((i) => !SWATCH[i.key] && i.bedPhoto);
    await Promise.race([
        Promise.all(unknown.map(async (i) => { try { i.hex = await sampleColour(i.bedPhoto); } catch { /* keep the neutral */ } })),
        new Promise((r) => setTimeout(r, 2500)),
    ]);
    return data;
}

export function sized(src, width) {
    if (!src) return "";
    return src + (src.includes("?") ? "&" : "?") + "width=" + width;
}

function normalise(products) {
    const sheets = new Map();
    const duvets = new Map();

    for (const p of products) {
        const type = (p.product_type || p.title).toLowerCase();
        const isDuvet = type.includes("duvet");
        const isSheet = !isDuvet && /sheet/.test(type);
        if (!isDuvet && !isSheet) continue;

        const colour = colourOf(p, p.variants[0]);
        if (!colour) continue;
        const key = colour.toLowerCase();
        const base = {
            key,
            name: titleCase(colour),
            hex: SWATCH[key] || "#d8d0c4",
            collection: collectionOf(p.title),
            title: p.title,
            url: `${STORE}/products/${p.handle}`,
            image: p.images?.[0]?.src || "",
            bedPhoto: (p.images || []).map((i) => i.src).find((src) => /bed_model/i.test(src)) || null,
            images: (p.images || []).map((i) => i.src),
        };

        if (isSheet) {
            const entry = sheets.get(key) || { ...base, variants: {} };
            for (const v of p.variants) {
                const size = sizeOf(p, v);
                const price = Math.round(parseFloat(v.price));
                const current = entry.variants[size];
                if (!current || (!current.available && v.available)) {
                    entry.variants[size] = { id: v.id, price, available: !!v.available, label: v.option1 };
                }
            }
            sheets.set(key, entry);
        } else {
            const v = p.variants.find((x) => x.available) || p.variants[0];
            const current = duvets.get(key);
            if (!current || (!current.variant.available && v.available)) {
                duvets.set(key, {
                    ...base,
                    variant: { id: v.id, price: Math.round(parseFloat(v.price)), available: !!v.available, label: v.option1 },
                });
            }
        }
    }

    // Light to deep, so each row of swatches reads as a gradient.
    const sort = (a, b) => lightness(b.hex) - lightness(a.hex) || a.name.localeCompare(b.name);
    return {
        sheets: [...sheets.values()].sort(sort),
        duvets: [...duvets.values()].sort(sort),
    };
}

async function fetchJson(url, timeoutMs) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
        const res = await fetch(url, { signal: ctrl.signal, credentials: "omit" });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.json();
    } finally {
        clearTimeout(timer);
    }
}

export async function loadCatalog() {
    try {
        const live = await fetchJson(`${STORE}/products.json?limit=250`, 7000);
        const data = await fillUnknownColours(normalise(live.products || []));
        if (data.sheets.length && data.duvets.length) {
            return { ...data, source: "live", when: new Date() };
        }
        throw new Error("Empty catalogue");
    } catch (err) {
        console.warn("[catalog] live store unavailable, using the saved copy:", err.message);
        const saved = await fetchJson(new URL("../data/catalog.json", import.meta.url).href, 7000);
        return { ...normalise(saved.products), source: "saved", when: new Date(saved.fetched) };
    }
}
