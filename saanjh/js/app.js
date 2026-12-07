import { loadCatalog, SIZES, STORE, COLLECTIONS, sized } from "./catalog.js";

const $ = (id) => document.getElementById(id);
const inr = (n) => "₹" + Math.round(n).toLocaleString("en-IN");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const mobile = matchMedia("(max-width: 860px)").matches || matchMedia("(pointer: coarse)").matches;

// The store's own offer: "spend ₹6000 or more" and 10% comes off automatically at checkout.
const OFFER = { threshold: 6000, pct: 10 };

const WALLS = [
    { key: "lime", name: "Lime white", hex: "#ece6dc" },
    { key: "sage", name: "Sage", hex: "#b4bea4" },
    { key: "blush", name: "Blush", hex: "#e0c4b6" },
    { key: "terracotta", name: "Terracotta", hex: "#c0806a" },
    { key: "indigo", name: "Indigo", hex: "#44506b" },
];

// One pairing per collection, each shown in the light that suits its name.
const LOOKS = [
    { id: "shaam-saahil", collection: "shaam saahil", sheet: "petrol", duvet: "nimbus", light: "saanjh" },
    { id: "aamras", collection: "aamras", sheet: "creme", duvet: "toast", light: "morning" },
    { id: "pehla-noor", collection: "pehla noor", sheet: "rosewater", duvet: "lingonberry", light: "morning" },
    { id: "baagh", collection: "baagh", sheet: "mint", duvet: "petrol", light: "morning" },
    { id: "kohra-sa-dil", collection: "kohra sa dil", sheet: "ash", duvet: "ash", light: "night" },
];

const LIGHT_NAMES = { morning: "Morning light", saanjh: "Saanjh light", night: "Night, lamp on" };

const state = {
    size: "queen",
    sheet: null,
    duvet: null,
    extraOn: false,
    extra: null,
    extraSize: null,
    light: "saanjh",
    wall: "lime",
    view: "room",
};

let catalog = null;
let room = null;

/* ---------- URL state ---------- */

function readUrl() {
    const q = new URLSearchParams(location.search);
    if (q.get("size") in SIZES) state.size = q.get("size");
    if (q.get("sheet")) state.sheet = q.get("sheet").toLowerCase();
    if (q.get("duvet")) state.duvet = q.get("duvet").toLowerCase();
    if (q.get("extra")) { state.extra = q.get("extra").toLowerCase(); state.extraOn = true; }
    if (q.get("xsize") in SIZES) state.extraSize = q.get("xsize");
    if (["morning", "saanjh", "night"].includes(q.get("light"))) state.light = q.get("light");
    if (WALLS.some((w) => w.key === q.get("wall"))) state.wall = q.get("wall");
}

function shareUrl() {
    const q = new URLSearchParams();
    if (state.size !== "queen") q.set("size", state.size);
    if (state.sheet) q.set("sheet", state.sheet);
    if (state.duvet) q.set("duvet", state.duvet);
    if (state.extraOn && state.extra) {
        q.set("extra", state.extra);
        if (state.extraSize && state.extraSize !== state.size) q.set("xsize", state.extraSize);
    }
    if (state.light !== "saanjh") q.set("light", state.light);
    if (state.wall !== "lime") q.set("wall", state.wall);
    const s = q.toString();
    return location.origin + location.pathname + (s ? "?" + s : "");
}

function writeUrl() {
    history.replaceState(null, "", shareUrl());
}

/* ---------- catalogue helpers ---------- */

const extraSize = () => state.extraSize || state.size;
const sheetByKey = (k) => catalog?.sheets.find((s) => s.key === k) || null;
const duvetByKey = (k) => catalog?.duvets.find((d) => d.key === k) || null;
const itemFor = (role, key) => (role === "duvet" ? duvetByKey(key) : sheetByKey(key));

function variantFor(role, item, size = role === "extra" ? extraSize() : state.size) {
    if (!item) return null;
    return role === "duvet" ? item.variant : item.variants[size] || null;
}

const available = (role, key, size) => !!variantFor(role, itemFor(role, key), size)?.available;

function hexFor(role, key) {
    return itemFor(role, key)?.hex || null;
}

/* ---------- colour advice ---------- */

function oklab(hex) {
    const n = parseInt(hex.slice(1), 16);
    const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    const r = lin((n >> 16) & 255), g = lin((n >> 8) & 255), b = lin(n & 255);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
    const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
    const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    return { L, C: Math.hypot(A, B), h: (Math.atan2(B, A) * 180) / Math.PI };
}

function harmony(sheet, duvet) {
    if (sheet.key === duvet.key) return `<b>One colour, head to toe.</b> Calm and hotel-like, and it lets the room do the talking.`;
    const a = oklab(sheet.hex), b = oklab(duvet.hex);
    const dL = a.L - b.L;
    const dh = Math.abs(((a.h - b.h + 540) % 360) - 180);
    if (a.C < 0.035 && b.C < 0.035) return `<b>Two quiet neutrals.</b> Soft, and easy to live with every day.`;
    if (dL > 0.16) return `<b>Light sheet, deeper duvet.</b> The bed looks layered and grounded, with ${esc(sheet.name)} showing at the pillows.`;
    if (dL < -0.16) return `<b>Deep sheet, light duvet.</b> ${esc(sheet.name)} peeks out at the pillows. Striking at night with the lamp on.`;
    if (dh < 50) return `<b>Two shades of one family.</b> Tonal and relaxed.`;
    return `<b>Two colours that contrast.</b> Lively, and plain walls suit it best.`;
}

/* ---------- toast ---------- */

let toastTimer;
function toast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
}

/* ---------- static controls ---------- */

function renderSizes() {
    const box = $("sizes");
    box.replaceChildren(...Object.entries(SIZES).map(([key, s]) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "size";
        b.setAttribute("role", "radio");
        b.dataset.size = key;
        const w = key === "king" ? 34 : 28;
        b.innerHTML = `
            <svg viewBox="0 0 40 44" aria-hidden="true">
                <rect x="${(40 - w) / 2}" y="3" width="${w}" height="38" rx="3"/>
                <rect class="pl" x="${(40 - w) / 2 + 3}" y="6" width="${w / 2 - 4.5}" height="7" rx="2"/>
                <rect class="pl" x="${20 + 1.5}" y="6" width="${w / 2 - 4.5}" height="7" rx="2"/>
            </svg>
            <span><strong>${s.label}</strong><small>${s.mattress} mattress</small></span>`;
        return b;
    }));
    box.addEventListener("click", (e) => {
        const b = e.target.closest(".size");
        if (b) setSize(b.dataset.size);
    });
    radioKeys(box, ".size");

    const mini = $("extraSizes");
    mini.replaceChildren(...Object.entries(SIZES).map(([key, s]) => {
        const b = document.createElement("button");
        b.type = "button";
        b.setAttribute("role", "radio");
        b.dataset.size = key;
        b.textContent = s.label;
        return b;
    }));
    mini.addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        state.extraSize = b.dataset.size;
        if (state.extra && !available("extra", state.extra)) {
            toast(`${sheetByKey(state.extra)?.name} isn't available in ${SIZES[extraSize()].label}`);
            state.extra = null;
            room?.setFabric("extra", null);
        }
        update();
    });
}

function renderWalls() {
    const box = $("walls");
    const label = document.createElement("span");
    label.className = "walls-label";
    label.textContent = "Wall";
    box.replaceChildren(label, ...WALLS.map((w) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "wall-dot";
        b.setAttribute("role", "radio");
        b.setAttribute("aria-label", w.name);
        b.title = w.name;
        b.dataset.wall = w.key;
        b.style.setProperty("--c", w.hex);
        return b;
    }));
    box.addEventListener("click", (e) => {
        const b = e.target.closest(".wall-dot");
        if (!b) return;
        state.wall = b.dataset.wall;
        room?.setWall(WALLS.find((w) => w.key === state.wall).hex);
        update();
    });
    radioKeys(box, ".wall-dot");
}

function wireStage() {
    $("lightSeg").addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (b) setLight(b.dataset.light);
    });
    radioKeys($("lightSeg"), "button");
    $("viewSeg").addEventListener("click", (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        state.view = b.dataset.view;
        room?.setView(state.view);
        stopIdle();
        update();
    });
    radioKeys($("viewSeg"), "button");
}

// Arrow keys move between options in a radio group, like native radios.
function radioKeys(box, selector) {
    box.addEventListener("keydown", (e) => {
        if (!["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp"].includes(e.key)) return;
        const items = [...box.querySelectorAll(selector)].filter((x) => !x.disabled);
        const i = items.indexOf(document.activeElement);
        if (i < 0) return;
        e.preventDefault();
        const next = items[(i + (e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length];
        next.focus();
        next.click();
    });
}

/* ---------- actions ---------- */

function setSize(size) {
    if (state.size === size) return;
    state.size = size;
    room?.setSize(size);
    if (state.sheet && !available("sheet", state.sheet)) {
        toast(`${sheetByKey(state.sheet)?.name} isn't available in ${SIZES[size].label}`);
        state.sheet = null;
        room?.setFabric("sheet", null);
    }
    if (!state.extraSize && state.extra && !available("extra", state.extra)) {
        state.extra = null;
        room?.setFabric("extra", null);
    }
    update();
}

function setLight(light) {
    if (state.light === light) return;
    state.light = light;
    room?.setLight(light);
    update();
}

function choose(role, key, { toggle = true } = {}) {
    const current = state[role];
    const next = toggle && current === key ? null : key;
    if (next && !available(role, next)) return;
    state[role] = next;
    room?.setFabric(role, next ? hexFor(role, next) : null);
    update();
}

function applyLook(look) {
    const sheet = available("sheet", look.sheet) ? look.sheet : state.sheet;
    const duvet = available("duvet", look.duvet) ? look.duvet : state.duvet;
    state.sheet = sheet;
    state.duvet = duvet;
    room?.setFabric("sheet", sheet ? hexFor("sheet", sheet) : null);
    room?.setFabric("duvet", duvet ? hexFor("duvet", duvet) : null);
    if (look.light) setLight(look.light);
    if (state.view === "detail") { state.view = "room"; room?.setView("room"); }
    update();
}

function surprise() {
    const sheets = catalog.sheets.filter((s) => available("sheet", s.key));
    const duvets = catalog.duvets.filter((d) => available("duvet", d.key));
    const pairs = [];
    for (const s of sheets) {
        for (const d of duvets) {
            if (s.key === state.sheet && d.key === state.duvet) continue;
            const a = oklab(s.hex), b = oklab(d.hex);
            const good = s.key === d.key || Math.abs(a.L - b.L) > 0.12 || Math.abs(((a.h - b.h + 540) % 360) - 180) < 45;
            if (good) pairs.push([s.key, d.key]);
        }
    }
    if (!pairs.length) return;
    const [sheet, duvet] = pairs[Math.floor(Math.random() * pairs.length)];
    applyLook({ sheet, duvet });
    toast(`${sheetByKey(sheet).name} with ${duvetByKey(duvet).name}`);
}

/* ---------- catalogue UI ---------- */

function renderLooks() {
    const box = $("looks");
    const cards = LOOKS.filter((l) => sheetByKey(l.sheet) && duvetByKey(l.duvet) && available("duvet", l.duvet)).map((l) => {
        const c = COLLECTIONS[l.collection];
        const b = document.createElement("button");
        b.type = "button";
        b.className = "look";
        b.dataset.look = l.id;
        b.innerHTML = `
            <span class="look-chips" aria-hidden="true"><i style="--c:${sheetByKey(l.sheet).hex}"></i><i style="--c:${duvetByKey(l.duvet).hex}"></i></span>
            <strong>${esc(c.name)}</strong><span>${esc(c.line)}</span>`;
        b.setAttribute("aria-label", `${c.name} look: ${sheetByKey(l.sheet).name} sheet set with ${duvetByKey(l.duvet).name} duvet cover`);
        return b;
    });
    const s = document.createElement("button");
    s.type = "button";
    s.className = "look surprise";
    s.dataset.look = "surprise";
    s.innerHTML = `
        <span class="look-chips" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="3.5"/><circle cx="9" cy="9" r="1.2" fill="currentColor"/><circle cx="15" cy="15" r="1.2" fill="currentColor"/><circle cx="15" cy="9" r="1.2" fill="currentColor"/><circle cx="9" cy="15" r="1.2" fill="currentColor"/></svg></span>
        <strong>Surprise me</strong><span>A pairing that works</span>`;
    box.replaceChildren(...cards, s);
    box.addEventListener("click", (e) => {
        const b = e.target.closest(".look");
        if (!b) return;
        if (b.dataset.look === "surprise") surprise();
        else applyLook(LOOKS.find((l) => l.id === b.dataset.look));
    });
}

function swatchBox(role) {
    return $({ sheet: "sheetSwatches", duvet: "duvetSwatches", extra: "extraSwatches" }[role]);
}

function renderSwatches(role) {
    const box = swatchBox(role);
    const items = role === "duvet" ? catalog.duvets : catalog.sheets;
    // Only rebuild when the size or catalogue changes, so keyboard focus survives a pick.
    const sig = `${role === "extra" ? extraSize() : state.size}|${catalog.source}|${items.length}`;
    if (box.dataset.sig === sig) return;
    box.dataset.sig = sig;
    box.replaceChildren(...items.map((item) => {
        const v = variantFor(role, item);
        const sold = !v || !v.available;
        const b = document.createElement("button");
        b.type = "button";
        b.className = "swatch";
        b.setAttribute("role", "radio");
        b.dataset.key = item.key;
        b.disabled = sold;
        b.style.setProperty("--c", item.hex);
        b.innerHTML = `<span class="chip" aria-hidden="true"></span><span class="nm">${esc(item.name)}</span>`
            + (sold ? `<span class="so">Sold out</span>` : `<span class="cl">${esc(item.collection?.name || "")}</span>`);
        b.setAttribute("aria-label", `${item.name}${item.collection ? ", " + item.collection.name : ""}${v ? ", " + inr(v.price) : ""}${sold ? ", sold out" : ""}`);
        return b;
    }));
}

function wireSwatches(role) {
    const box = swatchBox(role);
    box.addEventListener("click", (e) => {
        const b = e.target.closest(".swatch");
        if (b && !b.disabled) choose(role, b.dataset.key);
    });
    box.addEventListener("pointerover", (e) => {
        if (e.pointerType !== "mouse" || !room) return;
        const b = e.target.closest(".swatch");
        if (b && !b.disabled) room.preview(role, hexFor(role, b.dataset.key));
    });
    box.addEventListener("pointerleave", () => room?.preview(role, null));
    radioKeys(box, ".swatch");
}

function priceMeta(role) {
    const items = role === "duvet" ? catalog.duvets : catalog.sheets;
    const prices = items.map((i) => variantFor(role, i)).filter((v) => v?.available).map((v) => v.price);
    if (!prices.length) return "";
    const lo = Math.min(...prices), hi = Math.max(...prices);
    const size = role === "duvet" ? "Double" : SIZES[role === "extra" ? extraSize() : state.size].label;
    return `${size} · ${lo === hi ? inr(lo) : inr(lo) + "–" + inr(hi)}`;
}

function describe(role, item, v) {
    if (role === "duvet") return { title: `${item.name} duvet cover`, meta: `${item.collection?.name ? item.collection.name + " · " : ""}Double, 90 × 100 in` };
    const size = role === "extra" ? extraSize() : state.size;
    return { title: `${item.name} fitted sheet set`, meta: `${item.collection?.name ? item.collection.name + " · " : ""}${SIZES[size].label} ${SIZES[size].mattress}, 2 pillowcases` };
}

function renderPick(role) {
    const el = $({ sheet: "sheetPick", duvet: "duvetPick", extra: "extraPick" }[role]);
    const item = itemFor(role, state[role]);
    const v = variantFor(role, item);
    if (!item || !v) { el.hidden = true; el.replaceChildren(); el.dataset.key = ""; return; }
    const key = `${item.key}|${v.id}`;
    if (el.dataset.key === key && !el.hidden) return;
    el.dataset.key = key;
    const d = describe(role, item, v);
    el.innerHTML = `
        <img src="${esc(sized(item.image, 240))}" alt="${esc(d.title)}, product photo" loading="lazy" width="76" height="76">
        <div><strong>${esc(d.title)}</strong><small>${esc(d.meta)}</small></div>
        <div class="price">${inr(v.price)}<a href="${esc(item.url)}" target="_blank" rel="noopener">See photos ↗</a></div>`;
    el.hidden = false;
}

/* ---------- summary ---------- */

function lineItems() {
    const out = [];
    for (const role of ["sheet", "duvet", "extra"]) {
        if (role === "extra" && !state.extraOn) continue;
        const item = itemFor(role, state[role]);
        const v = variantFor(role, item);
        if (!item || !v || !v.available) continue;
        out.push({ role, item, v, ...describe(role, item, v) });
    }
    return out;
}

function checkoutUrl(lines) {
    // Shopify cart permalink: /cart/<variant>:<qty>,... opens checkout with these items.
    const qty = new Map();
    for (const l of lines) qty.set(l.v.id, (qty.get(l.v.id) || 0) + 1);
    return `${STORE}/cart/${[...qty].map(([id, q]) => `${id}:${q}`).join(",")}`;
}

let lastTotal = null;
function renderSummary() {
    const lines = lineItems();
    const ul = $("lines");
    if (!lines.length) {
        ul.innerHTML = `<li class="empty-row" style="display:block;border:0;padding:0"><span class="empty">Nothing yet. Pick a colour, or start from a look.</span></li>`;
    } else {
        ul.replaceChildren(...lines.map((l) => {
            const li = document.createElement("li");
            li.innerHTML = `
                <img src="${esc(sized(l.item.image, 120))}" alt="" width="48" height="48" loading="lazy">
                <div><div class="t">${esc(l.title)}</div><div class="m">${esc(l.meta)}</div></div>
                <span class="p">${inr(l.v.price)}</span>
                <button type="button" class="x" data-role="${l.role}" aria-label="Remove ${esc(l.title)}"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`;
            return li;
        }));
    }

    const subtotal = lines.reduce((s, l) => s + l.v.price, 0);
    const unlocked = subtotal >= OFFER.threshold;
    const saving = unlocked ? Math.round((subtotal * OFFER.pct) / 100) : 0;
    const total = subtotal - saving;

    $("subtotal").textContent = inr(subtotal);
    $("savingRow").hidden = !unlocked;
    $("saving").textContent = "−" + inr(saving);
    $("total").textContent = inr(total);
    if (lastTotal !== null && lastTotal !== total) {
        for (const id of ["total", "mTotal"]) {
            const el = $(id);
            el.classList.remove("bump");
            void el.offsetWidth;
            el.classList.add("bump");
        }
    }
    lastTotal = total;

    const offer = $("offer");
    offer.classList.toggle("unlocked", unlocked);
    $("offerFill").style.width = Math.min(100, (subtotal / OFFER.threshold) * 100) + "%";
    $("offerText").textContent = unlocked
        ? `10% off unlocked. You save ${inr(saving)}, applied automatically at checkout.`
        : subtotal === 0
            ? `Spend ${inr(OFFER.threshold)} and the store takes 10% off at checkout.`
            : `Add ${inr(OFFER.threshold - subtotal)} more and the store takes 10% off at checkout.`;

    const ready = lines.length > 0;
    for (const id of ["checkout", "mCheckout"]) {
        const a = $(id);
        a.setAttribute("aria-disabled", String(!ready));
        a.href = ready ? checkoutUrl(lines) : `${STORE}/pages/build-your-bundle`;
        if (ready) { a.target = "_blank"; a.rel = "noopener"; } else a.removeAttribute("target");
    }
    $("ctaText").textContent = ready
        ? `Checkout on saanjhhomes.in · ${lines.length} item${lines.length > 1 ? "s" : ""}`
        : "Pick a sheet set to begin";
    $("mTotal").textContent = inr(total);
    $("mNote").textContent = !ready
        ? "Pick a sheet set to begin"
        : unlocked
            ? `${lines.length} item${lines.length > 1 ? "s" : ""} · 10% off applied`
            : `${lines.length} item${lines.length > 1 ? "s" : ""} · ${inr(OFFER.threshold - subtotal)} more for 10% off`;

    const words = describeBed();
    $("waBtn").href = `https://wa.me/?text=${encodeURIComponent(`${words ? words + ", from Saanjh Homes. " : "Make a bed with Saanjh Homes: "}${shareUrl()}`)}`;
}

function describeBed() {
    const s = sheetByKey(state.sheet), d = duvetByKey(state.duvet);
    if (s && d) return `${s.name} sheets under a ${d.name} duvet`;
    if (s) return `${s.name} sheets`;
    if (d) return `A ${d.name} duvet`;
    return "";
}

function renderCaption() {
    const s = sheetByKey(state.sheet), d = duvetByKey(state.duvet);
    const head = `${SIZES[state.size].label} · ${LIGHT_NAMES[state.light]}`;
    let body = "Pick a sheet colour to begin";
    if (s && d) body = `${esc(s.name)} sheets, ${esc(d.name)} duvet`;
    else if (s) body = `${esc(s.name)} sheets. Now a duvet cover`;
    else if (d) body = `${esc(d.name)} duvet. Now a sheet set`;
    $("caption").innerHTML = `<small>${esc(head)}</small>${body}`;
}

/* ---------- master update ---------- */

function setChecked(selector, attr, value) {
    document.querySelectorAll(selector).forEach((el) => {
        el.setAttribute("aria-checked", String(el.dataset[attr] === value));
        if (el.getAttribute("role") === "radio") el.tabIndex = el.dataset[attr] === value ? 0 : -1;
    });
    // Keep at least one option reachable by Tab when nothing is picked.
    const group = document.querySelectorAll(selector);
    if (group.length && ![...group].some((el) => el.tabIndex === 0)) {
        const first = [...group].find((el) => !el.disabled);
        if (first) first.tabIndex = 0;
    }
}

function update() {
    setChecked(".size", "size", state.size);
    setChecked("#extraSizes button", "size", extraSize());
    setChecked(".wall-dot", "wall", state.wall);
    setChecked("#lightSeg button", "light", state.light);
    setChecked("#viewSeg button", "view", state.view);

    $("extraToggle").checked = state.extraOn;
    $("extraBody").hidden = !state.extraOn;

    if (catalog) {
        renderSwatches("sheet");
        renderSwatches("duvet");
        if (state.extraOn) renderSwatches("extra");
        setChecked("#sheetSwatches .swatch", "key", state.sheet ?? "");
        setChecked("#duvetSwatches .swatch", "key", state.duvet ?? "");
        setChecked("#extraSwatches .swatch", "key", state.extra ?? "");
        $("sheetMeta").textContent = priceMeta("sheet");
        $("duvetMeta").textContent = priceMeta("duvet");
        renderPick("sheet");
        renderPick("duvet");
        renderPick("extra");

        const s = sheetByKey(state.sheet), d = duvetByKey(state.duvet);
        const h = $("harmony");
        if (s && d) {
            const html = harmony(s, d);
            if (h.innerHTML !== html) h.innerHTML = html;
            h.hidden = false;
        } else h.hidden = true;

        document.querySelectorAll(".look").forEach((b) => {
            const l = LOOKS.find((x) => x.id === b.dataset.look);
            b.setAttribute("aria-pressed", String(!!l && l.sheet === state.sheet && l.duvet === state.duvet));
        });
        renderSummary();
    }
    renderCaption();
    writeUrl();
}

/* ---------- picture + share ---------- */

async function savePicture() {
    if (!room) return;
    const shot = room.snapshot(2);
    const img = new Image();
    img.src = shot;
    await img.decode();
    const band = Math.round(img.height * 0.11);
    const c = document.createElement("canvas");
    c.width = img.width;
    c.height = img.height + band;
    const g = c.getContext("2d");
    g.drawImage(img, 0, 0);
    g.fillStyle = "#f4ede4";
    g.fillRect(0, img.height, c.width, band);
    const pad = Math.round(band * 0.38);
    g.fillStyle = "#1f1b17";
    g.font = `500 ${Math.round(band * 0.34)}px Newsreader, Georgia, serif`;
    g.textBaseline = "middle";
    g.fillText("Saanjh Homes", pad, img.height + band / 2);
    g.font = `600 ${Math.round(band * 0.22)}px "Red Hat Display", system-ui, sans-serif`;
    g.fillStyle = "#776b5f";
    g.textAlign = "right";
    const words = describeBed() || "Make your bed";
    g.fillText(`${words} · ${SIZES[state.size].label}`, c.width - pad, img.height + band / 2);
    const a = document.createElement("a");
    a.download = "saanjh-bed.jpg";
    a.href = c.toDataURL("image/jpeg", 0.9);
    a.click();
    toast("Picture saved");
}

async function share() {
    const url = shareUrl();
    const text = describeBed() ? `${describeBed()}, from Saanjh Homes` : "Make a bed with Saanjh Homes";
    if (navigator.share && mobile) {
        try { await navigator.share({ title: "My Saanjh bed", text, url }); return; } catch (e) { if (e.name === "AbortError") return; }
    }
    try {
        await navigator.clipboard.writeText(url);
        toast("Link copied. It opens this exact bed.");
    } catch {
        prompt("Copy this link:", url);
    }
}

/* ---------- idle camera drift ---------- */

let idleTimer = null;
let idleOn = false;
function stopIdle() {
    clearTimeout(idleTimer);
    if (room) room.controls.autoRotate = false;
    idleOn = false;
    if (!mobile && !matchMedia("(prefers-reduced-motion: reduce)").matches) idleTimer = setTimeout(startIdle, 12000);
}
function startIdle() {
    if (!room || state.view !== "room") return;
    idleOn = true;
    room.controls.autoRotateSpeed = 0.35;
    room.controls.autoRotate = true;
}

/* ---------- boot ---------- */

function boot() {
    readUrl();
    renderSizes();
    renderWalls();
    wireStage();
    ["sheet", "duvet", "extra"].forEach(wireSwatches);

    $("extraToggle").addEventListener("change", (e) => {
        state.extraOn = e.target.checked;
        if (!state.extraOn) { state.extra = null; room?.setFabric("extra", null); }
        update();
        if (state.extraOn) $("extraBody").scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
    $("lines").addEventListener("click", (e) => {
        const b = e.target.closest(".x");
        if (!b) return;
        const role = b.dataset.role;
        state[role] = null;
        room?.setFabric(role, null);
        update();
    });
    $("shareBtn").addEventListener("click", share);
    $("photoBtn").addEventListener("click", savePicture);
    $("mobileSum").addEventListener("click", () => $("summary").scrollIntoView({ behavior: "smooth", block: "start" }));
    update();

    const stage = $("stage");
    const canvas = $("room");

    const roomReady = import("./scene.js")
        .then(({ createRoom }) => createRoom(canvas, {
            mobile,
            onProgress: (p) => {
                $("loading").querySelector(".loader-ring").style.setProperty("--p", Math.round(p * 100));
            },
        }))
        .then((r) => {
            room = r;
            room.setSize(state.size);
            room.setLight(state.light);
            room.setWall(WALLS.find((w) => w.key === state.wall).hex);
            room.controls.addEventListener("start", () => {
                stopIdle();
                $("dragHint").classList.remove("show");
            });
            requestAnimationFrame(() => stage.classList.add("ready"));
            const hint = $("dragHint");
            setTimeout(() => hint.classList.add("show"), 900);
            setTimeout(() => hint.classList.remove("show"), 3800);
            stopIdle();
        })
        .catch((err) => {
            console.error("[room]", err);
            $("loading").innerHTML = `<p>The 3D room couldn't start on this device.<br>Everything else still works.</p>`;
        });

    const catalogReady = loadCatalog().then((c) => {
        catalog = c;
        // Drop picks from the link that the store doesn't sell (or has sold out).
        for (const role of ["sheet", "duvet", "extra"]) {
            if (state[role] && !available(role, state[role])) state[role] = null;
        }
        renderLooks();
        const src = $("source");
        src.innerHTML = c.source === "live"
            ? `<span class="dot"></span>Prices and stock live from saanjhhomes.in`
            : `<span class="dot saved"></span>Prices saved ${c.when.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}; the store didn't answer`;
        update();
    }).catch((err) => {
        console.error("[catalog]", err);
        $("source").textContent = "Couldn't load the products. Try again in a minute.";
    });

    Promise.all([roomReady, catalogReady]).then(() => {
        if (!room || !catalog) return;
        for (const role of ["sheet", "duvet", "extra"]) {
            if (state[role]) room.setFabric(role, hexFor(role, state[role]));
        }
    });
}

boot();
