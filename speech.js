// Ovoz uchun matn tayyorlash. Brauzer (app.js) va audio yig'ish skripti (tools/build-audio.js) bir xil kodni ishlatadi.
const SPEECH = {
  RU: [[/sweep/gi, "свип"], [/MSS/g, "эм эс эс"], [/setup/gi, "сетап"], [/\bRR\b/g, "эр эр"], [/\bhigh\b/gi, "хай"], [/\blow\b/gi, "лоу"]],

  // HTML javobdan o'qiladigan oddiy matn
  text(html, lang, t) {
    let s = html.replace(/<[^>]+>/g, "")
      .replace(/(\d),(\d{3})/g, "$1$2").replace(/\.00\b/g, "")
      .replace(/1:(\d+(?:\.\d+)?)/g, t("speech.rr"));
    if (lang === "ru") SPEECH.RU.forEach(([re, to]) => (s = s.replace(re, to)));
    return s;
  },

  // Matnni "so'z bo'lagi" va "raqam" bo'laklariga ajratadi: raqam har doim raqam-raqam o'qiladi
  chunks(text) {
    const out = [];
    const push = (s) => { s = s.trim(); if (/[\p{L}]/u.test(s)) out.push({ s }); };
    let last = 0, m;
    const re = /\d+(?:\.\d+)?/g;
    while ((m = re.exec(text))) {
      push(text.slice(last, m.index));
      out.push({ n: m[0] });
      last = re.lastIndex;
    }
    push(text.slice(last));
    return out;
  },

  // Audio fayl nomi (FNV-1a)
  id(lang, text) {
    let h = 0x811c9dc5;
    for (const ch of lang + "|" + text) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; }
    return h.toString(16).padStart(8, "0");
  },
};
if (typeof module !== "undefined") module.exports = SPEECH;
