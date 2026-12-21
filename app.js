const API = "https://data-api.binance.vision/api/v3";
const WS = "wss://data-stream.binance.vision/ws/";
const BOT_USERNAME = "traderictbot";

const INSTRUMENTS = [
  { id: "BTCUSD", sym: "BTCUSDT", logo: "₿" },
  { id: "EURUSD", logo: "€", file: true },
  { id: "GBPUSD", logo: "£", file: true },
  { id: "XAUUSD", logo: "Au", file: true },
];
// MetaTrader shamlari: kompyuterdagi skaner `data` shoxiga yozadi (har 5 daqiqada).
const DATA = location.hostname === "localhost" ? "data/" : "https://raw.githubusercontent.com/go0g13/ict-ustoz/data/";
const TF_SEC = { "15m": 900, "1h": 3600, "4h": 14400, "1d": 86400 };
const RULES = ["sweep", "mss", "rr"];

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
const decimals = (n) => (Math.abs(n) < 10 ? 5 : 2);
const fmt = (n) => n == null ? "—" : Number(n).toLocaleString("en-US", { minimumFractionDigits: decimals(n), maximumFractionDigits: decimals(n) });

/* ---------- Til (asosiy: ru) ---------- */
let lang = store.get("lang", "ru");
const t = (k, p = {}) => (I18N[lang][k] ?? k).replace(/\{(\w+)\}/g, (_, n) => p[n] ?? "");

/* ---------- Ovozli javob ---------- */
const SPEECH_LANG = { ru: "ru-RU", uz: "uz-UZ", en: "en-US" };
// O'zbek ovozi telefonlarda deyarli yo'q: lotin imlosi yaqin turk ovoziga, keyin ruscha ovozga tushamiz.
const VOICE_PREFS = { ru: ["ru"], en: ["en"], uz: ["uz", "tr", "ru"] };
let voiceOn = store.get("voice", true);
let lastSpeech = "";
const canSpeak = "speechSynthesis" in window;

const speechText = (html) => SPEECH.text(html, lang, t);
function pickVoice() {
  const voices = speechSynthesis.getVoices();
  for (const p of VOICE_PREFS[lang]) {
    const v = voices.find((x) => x.lang.toLowerCase().replace("_", "-").startsWith(p));
    if (v) return v;
  }
  return null;
}
function speakSynth(text) {
  if (!canSpeak || !text) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const v = pickVoice();
  if (v) { u.voice = v; u.lang = v.lang; } else u.lang = SPEECH_LANG[lang];
  speechSynthesis.speak(u);
}
/* Neyron ovoz: oldindan yozilgan audio bo'laklar (audio/<til>/<id>.mp3) ketma-ket ijro etiladi.
   Bo'lak topilmasa yoki ijro xato bersa, telefonning o'z ovozi ishlaydi. */
let actx, playing = [], playToken = 0;
const clipCache = new Map();
const clipUrl = (name) => `audio/${lang}/${name}.mp3`;
function clipBuffer(url) {
  if (!clipCache.has(url)) {
    clipCache.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error(url); return r.arrayBuffer(); })
      .then((b) => new Promise((ok, no) => actx.decodeAudioData(b, ok, no))));
    clipCache.get(url).catch(() => clipCache.delete(url));
  }
  return clipCache.get(url);
}
function stopSpeech() {
  playToken++;
  playing.forEach((s) => { try { s.stop(); } catch (e) {} });
  playing = [];
  if (canSpeak) speechSynthesis.cancel();
}
async function speakClips(text) {
  const names = SPEECH.chunks(text).flatMap((c) => c.s ? [SPEECH.id(lang, c.s)] : [...c.n].map((d) => d === "." ? "dot" : "d" + d));
  const token = ++playToken;
  const bufs = await Promise.all(names.map((n) => clipBuffer(clipUrl(n))));
  if (token !== playToken) return;
  await actx.resume();
  let at = actx.currentTime + 0.05;
  bufs.forEach((b, i) => {
    const src = actx.createBufferSource();
    src.buffer = b; src.connect(actx.destination); src.start(at);
    playing.push(src);
    at += b.duration + (names[i].length < 4 ? 0.02 : 0.06);   // raqam bo'laklari orasida qisqa tanaffus
  });
}
function speak(text) {
  if (!text) return;
  stopSpeech();
  if (!actx) return speakSynth(text);
  speakClips(text).catch(() => speakSynth(text));
}
// iOS faqat bosish paytida ovozni ochadi: birinchi bosishda audio kontekstni va jim gapni "ochib" qo'yamiz.
let unlocked = false;
function unlockSpeech() {
  if (unlocked) return;
  unlocked = true;
  try {
    actx = new (window.AudioContext || window.webkitAudioContext)();
    actx.resume();
    const silent = new Audio("data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=");
    silent.play().catch(() => {});                 // iOS "mute" tugmasida ham Web Audio eshitilishi uchun
  } catch (e) { actx = null; }
  if (canSpeak) { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; speechSynthesis.speak(u); }
}
function say(html, spoken = true) {
  $("answerText").innerHTML = html;
  lastSpeech = speechText(html);
  if (spoken && voiceOn) speak(lastSpeech);
}
function renderVoiceBtn() { $("voiceBtn").classList.toggle("off", !voiceOn); }
$("voiceBtn").addEventListener("click", () => {
  unlockSpeech();
  voiceOn = !voiceOn;
  store.set("voice", voiceOn);
  renderVoiceBtn();
  if (voiceOn) speak(lastSpeech); else stopSpeech();
});

/* ---------- Bo'limlar ---------- */
function show(view) {
  document.querySelectorAll(".view").forEach((v) => v.classList.toggle("active", v.id === "view-" + view));
  document.querySelectorAll(".tabbar button").forEach((b) => b.classList.toggle("on", b.dataset.view === view));
  document.querySelector(".tabbar").style.display = view === "chart" ? "none" : "";
  if (tg) view === "chart" ? tg.BackButton.show() : tg.BackButton.hide();
  if (view !== "chart") { closeStream(); stopSpeech(); }
}
document.querySelectorAll(".tabbar button").forEach((b) => b.addEventListener("click", () => show(b.dataset.view)));
$("backBtn").addEventListener("click", () => show("market"));
if (tg) tg.BackButton.onClick(() => show("market"));

/* ---------- Bozor ---------- */
function renderMarket() {
  $("marketList").innerHTML = INSTRUMENTS.map((i) => `
    <button class="card market" data-id="${i.id}">
      <span class="logo">${i.logo}</span>
      <span class="name"><b>${i.id}</b><span>${t("inst." + i.id)}</span></span>
      <span class="px"><b id="px-${i.id}">—</b><span id="ch-${i.id}" class="muted">—</span></span>
    </button>`).join("");
  document.querySelectorAll(".market").forEach((b) => b.addEventListener("click", () => openChart(b.dataset.id)));
}
const isClosed = (last, tfName) => Date.now() / 1000 - last.time > TF_SEC[tfName] + 3 * 3600;
async function refreshPrices() {
  for (const i of INSTRUMENTS) {
    try {
      let price, ch, closed = false;
      if (i.file) {
        const d = await fileCandles(i.id, "1d");
        const last = d[d.length - 1];
        price = last.close; ch = (last.close / d[d.length - 2].close - 1) * 100; closed = isClosed(last, "1d");
      } else {
        const d = await (await fetch(`${API}/ticker/24hr?symbol=${i.sym}`)).json();
        price = d.lastPrice; ch = Number(d.priceChangePercent);
      }
      $("px-" + i.id).textContent = fmt(price);
      const el = $("ch-" + i.id);
      el.textContent = (ch >= 0 ? "+" : "") + ch.toFixed(2) + "%";
      el.className = ch >= 0 ? "up" : "down";
      if (closed) el.insertAdjacentHTML("beforeend", `<span class="closed-tag">${t("closed.short")}</span>`);
    } catch (e) { /* tarmoq xatosi: keyingi urinishda yangilanadi */ }
  }
}

/* ---------- Grafik ---------- */
let chart, series, stream, poll, current, tf = "1h";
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
async function fileCandles(id, interval) {
  const r = await fetch(`${DATA}${id}_${interval}.json?t=${Math.floor(Date.now() / 300000)}`);
  return (await r.json()).map(([time, open, high, low, close]) => ({ time, open, high, low, close }));
}
async function klines(interval, limit) {
  if (current.file) return fileCandles(current.id, interval);
  const r = await fetch(`${API}/klines?symbol=${current.sym}&interval=${interval}&limit=${limit}`);
  return (await r.json()).map(toCandle);
}

async function openChart(id) {
  current = INSTRUMENTS.find((i) => i.id === id);
  $("chartSymbol").textContent = current.id;
  show("chart");
  ensureChart();
  const p = decimals(current.id === "BTCUSD" || current.id === "XAUUSD" ? 100 : 1);
  series.applyOptions({ priceFormat: { type: "price", precision: p, minMove: 1 / 10 ** p } });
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
  updateClosedNote(data[data.length - 1]);
  openStream();
}
document.querySelectorAll("#tfRow button").forEach((b) => b.addEventListener("click", () => loadTf(b.dataset.tf)));

function setPrice(p) { $("chartPrice").textContent = fmt(p); }

function updateClosedNote(last) {
  const note = $("closedNote");
  note.hidden = !(current.file && isClosed(last, tf));
  if (!note.hidden) note.textContent = t("closed.note", { time: new Date(last.time * 1000).toLocaleString(lang === "ru" ? "ru-RU" : lang === "uz" ? "uz-UZ" : "en-GB", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) });
}

function openStream() {
  closeStream();
  if (current.file) {                          // MetaTrader snapshot: 60 s da qayta o'qiymiz
    $("liveDot").classList.add("off");
    poll = setInterval(async () => {
      const data = await klines(tf, 300);
      const last = data[data.length - 1];
      series.update(last); setPrice(last.close); updateClosedNote(last);
      $("liveDot").classList.toggle("off", isClosed(last, tf));
    }, 60000);
    return;
  }
  stream = new WebSocket(`${WS}${current.sym.toLowerCase()}@kline_${tf}`);
  stream.onopen = () => $("liveDot").classList.remove("off");
  stream.onclose = () => $("liveDot").classList.add("off");
  stream.onmessage = (e) => {
    const k = JSON.parse(e.data).k;
    series.update({ time: k.t / 1000, open: +k.o, high: +k.h, low: +k.l, close: +k.c });
    setPrice(k.c);
  };
}
function closeStream() {
  clearInterval(poll);
  if (stream) { stream.onclose = null; stream.close(); stream = null; }
}

/* ---------- Chizish ---------- */
function line(price, title, color, style = 2) {
  drawn.push(series.createPriceLine({ price, title, color, lineWidth: 2, lineStyle: style, axisLabelVisible: true }));
}
function clearDrawings() {
  drawn.forEach((l) => series.removePriceLine(l));
  drawn = [];
  if (series) series.setMarkers([]);
}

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
  line(s.prev.high, t("line.h"), "#c6ff3d");
  line(s.prev.low, t("line.l"), "#c6ff3d");
}

async function cmdHL() {
  clearDrawings();
  const s = await dailyState();
  drawHL(s);
  say(t("hl", { h: fmt(s.prev.high), l: fmt(s.prev.low) }));
}

function describeSweep(s) {
  const parts = [];
  if (s.high) parts.push(t(s.high === "sweep" ? "sw.hs" : "sw.hb", { v: fmt(s.prev.high) }));
  if (s.low) parts.push(t(s.low === "sweep" ? "sw.ls" : "sw.lb", { v: fmt(s.prev.low) }));
  if (!parts.length) return t("sw.none");
  if (s.high && s.low) parts.push(t("sw.both"));
  return parts.join(" ") + ` <span class='muted'>${t("sw.open")}</span>`;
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
  if (start < 0) return { dir, level };
  let peak = start;
  for (let i = start; i < h.length; i++) {
    if (dir === "high" ? h[i].high > h[peak].high : h[i].low < h[peak].low) peak = i;
  }
  const guard = dir === "high" ? h[start].low : h[start].high;
  const mss = h.slice(peak + 1).find((c) => (dir === "high" ? c.close < guard : c.close > guard));
  return { dir, level, peak: h[peak], guard, mss };
}

async function drawMss(s, m) {
  if (tf !== "1h") await loadTf("1h");
  drawHL(s);
  line(m.guard, t("line.mss"), "#9d8cff", 0);
  const marks = [{
    time: m.peak.time,
    position: m.dir === "high" ? "aboveBar" : "belowBar",
    shape: m.dir === "high" ? "arrowDown" : "arrowUp",
    color: "#c6ff3d", text: "Sweep",
  }];
  if (m.mss) marks.push({ time: m.mss.time, position: m.dir === "high" ? "belowBar" : "aboveBar", shape: "circle", color: "#9d8cff", text: "MSS" });
  series.setMarkers(marks.sort((a, b) => a.time - b.time));
}

// MSS yopilishi sweep yo'nalishiga teskari: high sweep → pastda, low sweep → tepada.
const closeSide = (dir) => t(dir === "high" ? "below" : "above");

async function cmdMss() {
  clearDrawings();
  const s = await dailyState();
  const m = await findMss(s);
  if (!m.dir) { drawHL(s); return say(t("mss.nosweep")); }
  if (!m.peak) { drawHL(s); return say(t("mss.nopeak")); }
  await drawMss(s, m);
  say(t(m.mss ? "mss.yes" : "mss.no", { g: fmt(m.guard), dir: closeSide(m.dir) }));
}

// Setup yo'q bo'lsa, sababini aniq aytadi: qaysi shart bajarilmagan va nimani kutamiz.
async function cmdSetup() {
  clearDrawings();
  const s = await dailyState();
  const m = await findMss(s);
  if (!m.dir) {
    drawHL(s);
    const touched = [s.high && "high", s.low && "low"].filter(Boolean);
    const lv = { h: fmt(s.prev.high), l: fmt(s.prev.low) };
    if (touched.length === 0) return say(t("setup.none", lv));
    if (touched.length === 2) return say(t("setup.both", lv));
    const side = touched[0];
    return say(t("setup.break", {
      side: t("side." + side), v: fmt(side === "high" ? s.prev.high : s.prev.low),
      out: t(side === "high" ? "above" : "below"), back: t(side === "high" ? "toBelow" : "toAbove"),
    }));
  }
  const side = t("side." + m.dir);
  if (!m.peak) { drawHL(s); return say(t("setup.nopeak")); }
  await drawMss(s, m);
  if (!m.mss) return say(t("setup.nomss", { side, v: fmt(m.level), g: fmt(m.guard), dir: closeSide(m.dir) }));
  const price = s.today.close;
  const buffer = price * 0.001;
  const stop = m.dir === "high" ? m.peak.high + buffer : m.peak.low - buffer;
  const target = m.dir === "high" ? s.prev.low : s.prev.high;
  const rr = Math.abs(price - target) / Math.abs(stop - price);
  line(stop, t("line.stop"), "#ff5a5f", 0);
  line(target, t("line.target"), "#2ed47a", 0);
  say(t("setup.ok", { side, stop: fmt(stop), target: fmt(target), rr: rr.toFixed(1) })
    + (rr < 3 ? ` <span class='muted'>${t("setup.lowrr")}</span>` : "")
    + ` <span class='muted'>${t("disclaimer")}</span>`);
}

const COMMANDS = {
  hl: cmdHL, sweep: cmdSweep, mss: cmdMss, setup: cmdSetup,
  clear: async () => { clearDrawings(); say(t("cleared")); },
};
function run(cmd) {
  unlockSpeech();
  say(t("checking"), false);
  COMMANDS[cmd]().catch(() => say(t("err")));
}
document.querySelectorAll("#actionChips button").forEach((b) => b.addEventListener("click", () => run(b.dataset.cmd)));

// Uch tildagi kalit so'zlar (ru / uz / en).
function understand(text) {
  const x = text.toLowerCase();
  if (/очист|убер|сотри|toza|o'chir|clear|erase/.test(x)) return "clear";
  if (/сетап|вход|хорош|сигнал|setup|entry|kirish|yaxshi|signal|trade/.test(x)) return "setup";
  if (/mss|мсс|структур/.test(x)) return "mss";
  if (/sweep|свип|снят|вынос|ликвид|svip/.test(x)) return "sweep";
  if (/high|low|хай|лоу|макс|мин|вчера|kecha|maks|minim|yesterday/.test(x)) return "hl";
  return null;
}

$("askForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const text = $("askInput").value.trim();
  if (!text) return;
  $("askInput").value = "";
  const cmd = understand(text);
  if (cmd) return run(cmd);
  unlockSpeech();
  say(t("unknown") + (BOT_USERNAME ? ` <a class="link" id="toBot">${t("openChat")}</a>` : ""));
  const a = $("toBot");
  if (a) a.addEventListener("click", () => tg ? tg.openTelegramLink(`https://t.me/${BOT_USERNAME}`) : open(`https://t.me/${BOT_USERNAME}`));
});

/* ---------- Ovozli kiritish ---------- */
// Telegram'ning iPhone ichki brauzerida Web Speech ishlamaydi. Bunda klaviaturadagi mikrofon (diktovka) qoladi.
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
function micFallback() {
  say(t("mic.fallback"), false);
  $("askInput").focus();
}
$("micBtn").addEventListener("click", () => {
  unlockSpeech();
  if (!Recognition) return micFallback();
  const rec = new Recognition();
  rec.lang = SPEECH_LANG[lang];
  rec.interimResults = false;
  rec.onresult = (e) => {
    $("askInput").value = e.results[0][0].transcript;
    $("askForm").requestSubmit();
  };
  rec.onerror = (e) => (e.error === "no-speech" || e.error === "aborted" ? say(t("mic.nospeech"), false) : micFallback());
  rec.onend = () => $("micBtn").classList.remove("rec");
  try {
    rec.start();
    $("micBtn").classList.add("rec");
    say(t("mic.listen"), false);
  } catch (e) { micFallback(); }
});

/* ---------- Signallar ---------- */
function renderRules() {
  const on = store.get("rules", { sweep: true, mss: true, rr: false });
  $("ruleList").innerHTML = RULES.map((id) => `
    <div class="card rule">
      <div><b>${t(`rule.${id}.t`)}</b><span>${t(`rule.${id}.s`)}</span></div>
      <button class="switch ${on[id] ? "on" : ""}" data-id="${id}" aria-label="${t(`rule.${id}.t`)}"></button>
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
      <div><b>${l[lang].title}</b><span>${l[lang].sub}</span></div>
    </button>`).join("");
  document.querySelectorAll(".lesson").forEach((b) => b.addEventListener("click", () => {
    openLesson = +b.dataset.i;
    showLesson();
    $("lessonSheet").hidden = false;
  }));
}
function showLesson() {
  const l = LESSONS[openLesson];
  $("sheetNum").textContent = t("sheet.num", { n: openLesson + 1 });
  $("sheetTitle").textContent = l[lang].title;
  $("sheetContent").innerHTML = l[lang].body.map((p) => `<p>${p}</p>`).join("") + (l.fig ? figure(l.fig) : "");
}
$("sheetClose").addEventListener("click", () => ($("lessonSheet").hidden = true));
$("sheetDone").addEventListener("click", () => {
  const done = store.get("done", []);
  if (!done.includes(openLesson)) store.set("done", [...done, openLesson]);
  $("lessonSheet").hidden = true;
  renderLessons();
});

/* ---------- Til almashtirgich ---------- */
document.querySelectorAll(".top").forEach((h) => {
  const box = document.createElement("div");
  box.className = "lang";
  box.innerHTML = ["ru", "uz", "en"].map((l) => `<button data-lang="${l}">${l.toUpperCase()}</button>`).join("");
  h.insertBefore(box, h.children[1] || null);
});
document.addEventListener("click", (e) => {
  const b = e.target.closest(".lang button");
  if (!b) return;
  lang = b.dataset.lang;
  store.set("lang", lang);
  applyLang();
});

function applyLang() {
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-i]").forEach((e) => (e.innerHTML = t(e.dataset.i)));
  document.querySelectorAll("[data-ph]").forEach((e) => (e.placeholder = t(e.dataset.ph)));
  document.querySelectorAll("[data-aria]").forEach((e) => e.setAttribute("aria-label", t(e.dataset.aria)));
  document.querySelectorAll(".lang button").forEach((b) => b.classList.toggle("on", b.dataset.lang === lang));
  renderMarket(); renderRules(); renderLessons(); refreshPrices();
  if (openLesson !== null && !$("lessonSheet").hidden) showLesson();
  if (series) clearDrawings();
  stopSpeech();
  say(t("answer.idle"), false);
}

renderVoiceBtn();
applyLang();
setInterval(() => { if ($("view-market").classList.contains("active")) refreshPrices(); }, 10000);
