const API = "https://data-api.binance.vision/api/v3";
const WS = "wss://data-stream.binance.vision/ws/";
const BOT_USERNAME = ""; // keyin to'ldiriladi: "Ustozdan so'rash" havolasi uchun

const INSTRUMENTS = [
  { id: "BTCUSD", sym: "BTCUSDT", name: "Bitcoin", logo: "₿", live: true },
  { id: "EURUSD", name: "Yevro / Dollar", logo: "€", live: false },
  { id: "GBPUSD", name: "Funt / Dollar", logo: "£", live: false },
  { id: "XAUUSD", name: "Oltin", logo: "Au", live: false },
];

const RULES = [
  { id: "sweep", title: "Kunlik sweep", sub: "Kechagi high yoki low olinib, narx ichkariga qaytsa" },
  { id: "mss", title: "Sweep + 1H MSS", sub: "Sweep'dan keyin 1H da MSS bo'lsa" },
  { id: "rr", title: "RR 1:3 dan yuqori", sub: "Faqat maqsadgacha RR yetarli bo'lsa" },
];

const tg = window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData !== undefined ? window.Telegram.WebApp : null;
if (tg) {
  tg.ready();
  tg.expand();
  try { tg.setHeaderColor("#0b0f14"); tg.setBackgroundColor("#0b0f14"); } catch (e) {}
}

const $ = (id) => document.getElementById(id);
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
};
const fmt = (n) => n == null ? "—" : Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/* ---------- Bo'limlar ---------- */
function show(view) {
  document.querySelectorAll(".view").forEach((v) => v.classList.toggle("active", v.id === "view-" + view));
  document.querySelectorAll(".tabbar button").forEach((b) => b.classList.toggle("on", b.dataset.view === view));
  document.querySelector(".tabbar").style.display = view === "chart" ? "none" : "";
  if (tg) view === "chart" ? tg.BackButton.show() : tg.BackButton.hide();
  if (view !== "chart") closeStream();
}
document.querySelectorAll(".tabbar button").forEach((b) => b.addEventListener("click", () => show(b.dataset.view)));
$("backBtn").addEventListener("click", () => show("market"));
if (tg) tg.BackButton.onClick(() => show("market"));

/* ---------- Bozor ---------- */
function renderMarket() {
  $("marketList").innerHTML = INSTRUMENTS.map((i) => `
    <button class="card market ${i.live ? "" : "locked"}" data-id="${i.id}" ${i.live ? "" : "disabled"}>
      <span class="logo">${i.logo}</span>
      <span class="name"><b>${i.id}</b><span>${i.name}</span></span>
      ${i.live
        ? `<span class="px"><b id="px-${i.id}">—</b><span id="ch-${i.id}" class="muted">—</span></span>`
        : `<span class="badge">MT5 ulanmagan</span>`}
    </button>`).join("");
  document.querySelectorAll(".market:not(.locked)").forEach((b) => b.addEventListener("click", () => openChart(b.dataset.id)));
}
async function refreshPrices() {
  for (const i of INSTRUMENTS.filter((x) => x.live)) {
    try {
      const t = await (await fetch(`${API}/ticker/24hr?symbol=${i.sym}`)).json();
      const ch = Number(t.priceChangePercent);
      $("px-" + i.id).textContent = fmt(t.lastPrice);
      const el = $("ch-" + i.id);
      el.textContent = (ch >= 0 ? "+" : "") + ch.toFixed(2) + "%";
      el.className = ch >= 0 ? "up" : "down";
    } catch (e) { /* tarmoq xatosi: keyingi urinishda yangilanadi */ }
  }
}

/* ---------- Grafik ---------- */
let chart, series, stream, current, tf = "1h";
let drawn = [];

function ensureChart() {
  if (chart) return;
  chart = LightweightCharts.createChart($("chart"), {
    autoSize: true,
    layout: { background: { type: "solid", color: "#141a22" }, textColor: "#8b97a6", fontFamily: "Inter" },
    grid: { vertLines: { color: "#1c2530" }, horzLines: { color: "#1c2530" } },
    rightPriceScale: { borderColor: "#243040" },
    timeScale: { borderColor: "#243040", timeVisible: true },
    crosshair: { mode: 0 },
  });
  series = chart.addCandlestickSeries({
    upColor: "#2ed47a", downColor: "#ff5a5f", borderVisible: false,
    wickUpColor: "#2ed47a", wickDownColor: "#ff5a5f",
  });
}

const toCandle = (k) => ({ time: k[0] / 1000, open: +k[1], high: +k[2], low: +k[3], close: +k[4] });
async function klines(interval, limit) {
  const r = await fetch(`${API}/klines?symbol=${current.sym}&interval=${interval}&limit=${limit}`);
  return (await r.json()).map(toCandle);
}

async function openChart(id) {
  current = INSTRUMENTS.find((i) => i.id === id);
  $("chartSymbol").textContent = current.id;
  show("chart");
  ensureChart();
  await loadTf(tf);
}

async function loadTf(next) {
  tf = next;
  document.querySelectorAll("#tfRow button").forEach((b) => b.classList.toggle("on", b.dataset.tf === tf));
  clearDrawings();
  const data = await klines(tf, 300);
  series.setData(data);
  chart.timeScale().scrollToRealTime();
  setPrice(data[data.length - 1].close);
  openStream();
}
document.querySelectorAll("#tfRow button").forEach((b) => b.addEventListener("click", () => loadTf(b.dataset.tf)));

function setPrice(p) { $("chartPrice").textContent = fmt(p); }

function openStream() {
  closeStream();
  stream = new WebSocket(`${WS}${current.sym.toLowerCase()}@kline_${tf}`);
  stream.onopen = () => $("liveDot").classList.remove("off");
  stream.onclose = () => $("liveDot").classList.add("off");
  stream.onmessage = (e) => {
    const k = JSON.parse(e.data).k;
    series.update({ time: k.t / 1000, open: +k.o, high: +k.h, low: +k.l, close: +k.c });
    setPrice(k.c);
  };
}
function closeStream() { if (stream) { stream.onclose = null; stream.close(); stream = null; } }

/* ---------- Chizish ---------- */
function line(price, title, color, style = 2) {
  drawn.push(series.createPriceLine({ price, title, color, lineWidth: 2, lineStyle: style, axisLabelVisible: true }));
}
function clearDrawings() {
  drawn.forEach((l) => series.removePriceLine(l));
  drawn = [];
  if (series) series.setMarkers([]);
}
function say(html) { $("answerText").innerHTML = html; }

/* ---------- Qoidalar (CRT + MSS) ---------- */
async function dailyState() {
  const d = await klines("1d", 3);
  const prev = d[d.length - 2], today = d[d.length - 1];
  const side = (crossed, back) => (crossed ? (back ? "sweep" : "break") : null);
  return {
    prev, today,
    high: side(today.high > prev.high, today.close < prev.high),
    low: side(today.low < prev.low, today.close > prev.low),
  };
}

function drawHL(s) {
  line(s.prev.high, "Kechagi H", "#c6ff3d");
  line(s.prev.low, "Kechagi L", "#c6ff3d");
}

async function cmdHL() {
  clearDrawings();
  const s = await dailyState();
  drawHL(s);
  say(`Kechagi high <b>${fmt(s.prev.high)}</b>, low <b>${fmt(s.prev.low)}</b>. Grafikka chizildi.`);
}

function describeSweep(s) {
  const parts = [];
  if (s.high === "sweep") parts.push(`High (${fmt(s.prev.high)}) olindi, narx ichkariga qaytdi — <b>sweep</b>.`);
  if (s.high === "break") parts.push(`High (${fmt(s.prev.high)}) yorildi, narx hozircha tashqarida — <b>buzilish</b>.`);
  if (s.low === "sweep") parts.push(`Low (${fmt(s.prev.low)}) olindi, narx ichkariga qaytdi — <b>sweep</b>.`);
  if (s.low === "break") parts.push(`Low (${fmt(s.prev.low)}) yorildi, narx hozircha tashqarida — <b>buzilish</b>.`);
  if (!parts.length) return "Bugun kechagi high ham, low ham olinmagan. Sweep yo'q.";
  if (s.high && s.low) parts.push("Ikki tomon ham olingan — signallar zid, kutgan ma'qul.");
  return parts.join(" ") + " <span class='muted'>Kunlik sham hali yopilmagan.</span>";
}

async function cmdSweep() {
  clearDrawings();
  const s = await dailyState();
  drawHL(s);
  say(describeSweep(s));
}

async function findMss(s) {
  const dir = s.high === "sweep" ? "high" : s.low === "sweep" ? "low" : null;
  if (!dir) return { dir: null };
  const h = (await klines("1h", 48)).filter((c) => c.time >= s.today.time);
  const level = dir === "high" ? s.prev.high : s.prev.low;
  const start = h.findIndex((c) => (dir === "high" ? c.high > level : c.low < level));
  if (start < 0) return { dir };
  let peak = start;
  for (let i = start; i < h.length; i++) {
    if (dir === "high" ? h[i].high > h[peak].high : h[i].low < h[peak].low) peak = i;
  }
  const guard = dir === "high" ? h[start].low : h[start].high;
  const mss = h.slice(peak + 1).find((c) => (dir === "high" ? c.close < guard : c.close > guard));
  return { dir, peak: h[peak], guard, mss };
}

async function drawMss(s, m) {
  if (tf !== "1h") await loadTf("1h");
  drawHL(s);
  line(m.guard, "MSS darajasi", "#9d8cff", 0);
  const marks = [{
    time: m.peak.time,
    position: m.dir === "high" ? "aboveBar" : "belowBar",
    shape: m.dir === "high" ? "arrowDown" : "arrowUp",
    color: "#c6ff3d", text: "Sweep",
  }];
  if (m.mss) marks.push({ time: m.mss.time, position: m.dir === "high" ? "belowBar" : "aboveBar", shape: "circle", color: "#9d8cff", text: "MSS" });
  series.setMarkers(marks.sort((a, b) => a.time - b.time));
}

async function cmdMss() {
  clearDrawings();
  const s = await dailyState();
  const m = await findMss(s);
  if (!m.dir) { drawHL(s); return say("Bugun sweep yo'q, shuning uchun MSS qidirilmaydi."); }
  if (!m.peak) { drawHL(s); return say("Sweep 1H grafikda hali shakllanmagan."); }
  await drawMss(s, m);
  say(m.mss
    ? `MSS bor: 1H sham tanasi <b>${fmt(m.guard)}</b> ${m.dir === "high" ? "ostida" : "ustida"} yopildi.`
    : `MSS hali yo'q. Sham tanasi <b>${fmt(m.guard)}</b> ${m.dir === "high" ? "ostida" : "ustida"} yopilishi kutilmoqda.`);
}

async function cmdSetup() {
  clearDrawings();
  const s = await dailyState();
  const m = await findMss(s);
  if (!m.dir) { drawHL(s); return say(`Hozircha setup yo'q. ${describeSweep(s)}`); }
  if (!m.peak || !m.mss) {
    if (m.peak) await drawMss(s, m); else drawHL(s);
    return say("Sweep bor, lekin 1H MSS hali yo'q. <b>Kutilmoqda.</b>");
  }
  await drawMss(s, m);
  const price = s.today.close;
  const buffer = price * 0.001;
  const stop = m.dir === "high" ? m.peak.high + buffer : m.peak.low - buffer;
  const target = m.dir === "high" ? s.prev.low : s.prev.high;
  const risk = Math.abs(stop - price), reward = Math.abs(price - target);
  const rr = reward / risk;
  line(stop, "Stop", "#ff5a5f", 0);
  line(target, "Maqsad", "#2ed47a", 0);
  say(`<b>Qoidangiz bajarildi:</b> kunlik ${m.dir} sweep + 1H MSS. Joriy narxdan stop <b>${fmt(stop)}</b>, maqsad <b>${fmt(target)}</b>, RR <b>1:${rr.toFixed(1)}</b>.`
    + (rr < 3 ? " <span class='muted'>RR 1:3 dan past.</span>" : "")
    + " <span class='muted'>Bu savdo signali emas, qaror sizniki.</span>");
}

const COMMANDS = {
  hl: cmdHL, sweep: cmdSweep, mss: cmdMss, setup: cmdSetup,
  clear: async () => { clearDrawings(); say("Grafik tozalandi."); },
};
function run(cmd) {
  say("Tekshirilmoqda…");
  COMMANDS[cmd]().catch(() => say("Ma'lumot olinmadi. Internetni tekshirib, qayta urinib ko'ring."));
}
document.querySelectorAll("#actionChips button").forEach((b) => b.addEventListener("click", () => run(b.dataset.cmd)));

function understand(text) {
  const t = text.toLowerCase();
  if (/toza|o'chir/.test(t)) return "clear";
  if (/kirish|setup|entry|yaxshi|signal/.test(t)) return "setup";
  if (/mss/.test(t)) return "mss";
  if (/sweep|svip/.test(t)) return "sweep";
  if (/high|low|maks|minim|kecha/.test(t)) return "hl";
  return null;
}

$("askForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const text = $("askInput").value.trim();
  if (!text) return;
  $("askInput").value = "";
  const cmd = understand(text);
  if (cmd) return run(cmd);
  say("Bu savolni grafikda tekshira olmayman. Uni Telegram chatida ustozga yozing."
    + (BOT_USERNAME ? ` <a class="link" id="toBot">Chatni ochish</a>` : ""));
  const a = $("toBot");
  if (a) a.addEventListener("click", () => tg ? tg.openTelegramLink(`https://t.me/${BOT_USERNAME}`) : open(`https://t.me/${BOT_USERNAME}`));
});

/* ---------- Ovoz ---------- */
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
$("micBtn").addEventListener("click", () => {
  if (!Recognition) return say("Bu qurilmada ovoz bilan kiritish ishlamaydi. Savolni yozib yuboring.");
  const rec = new Recognition();
  rec.lang = "uz-UZ";
  rec.interimResults = false;
  $("micBtn").classList.add("rec");
  say("Eshityapman…");
  rec.onresult = (e) => {
    $("askInput").value = e.results[0][0].transcript;
    $("askForm").requestSubmit();
  };
  rec.onerror = () => say("Ovoz tanilmadi. Qayta urinib ko'ring yoki yozib yuboring.");
  rec.onend = () => $("micBtn").classList.remove("rec");
  rec.start();
});

/* ---------- Signallar ---------- */
function renderRules() {
  const on = store.get("rules", { sweep: true, mss: true, rr: false });
  $("ruleList").innerHTML = RULES.map((r) => `
    <div class="card rule">
      <div><b>${r.title}</b><span>${r.sub}</span></div>
      <button class="switch ${on[r.id] ? "on" : ""}" data-id="${r.id}" aria-label="${r.title}"></button>
    </div>`).join("");
  document.querySelectorAll(".switch").forEach((s) => s.addEventListener("click", () => {
    on[s.dataset.id] = !on[s.dataset.id];
    store.set("rules", on);
    s.classList.toggle("on");
  }));
}

/* ---------- Darslar ---------- */
let openLesson = null;
function renderLessons() {
  const done = store.get("done", []);
  $("lessonProgress").textContent = `${done.length}/${LESSONS.length}`;
  $("lessonList").innerHTML = LESSONS.map((l, i) => `
    <button class="card lesson ${done.includes(i) ? "done" : ""}" data-i="${i}">
      <span class="num">${done.includes(i) ? "✓" : i + 1}</span>
      <div><b>${l.title}</b><span>${l.sub}</span></div>
    </button>`).join("");
  document.querySelectorAll(".lesson").forEach((b) => b.addEventListener("click", () => {
    openLesson = +b.dataset.i;
    const l = LESSONS[openLesson];
    $("sheetNum").textContent = `${openLesson + 1}-dars`;
    $("sheetTitle").textContent = l.title;
    $("sheetContent").innerHTML = l.body.map((p) => `<p>${p}</p>`).join("") + (l.img ? `<img src="${l.img}" alt="">` : "");
    $("lessonSheet").hidden = false;
  }));
}
$("sheetClose").addEventListener("click", () => ($("lessonSheet").hidden = true));
$("sheetDone").addEventListener("click", () => {
  const done = store.get("done", []);
  if (!done.includes(openLesson)) store.set("done", [...done, openLesson]);
  $("lessonSheet").hidden = true;
  renderLessons();
});

renderMarket();
renderRules();
renderLessons();
refreshPrices();
setInterval(() => { if ($("view-market").classList.contains("active")) refreshPrices(); }, 10000);
