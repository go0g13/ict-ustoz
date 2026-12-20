const LESSONS = [
  {
    ru: { title: "Основа CRT", sub: "Вчерашняя свеча = диапазон", body: [
      "High и low вчерашней дневной свечи — это диапазон.",
      "Если сегодня цена выходит за одну из границ, а дневная свеча закрывается обратно внутри диапазона — это sweep (снятие ликвидности). Ожидаемое движение — к противоположной границе.",
      "Если свеча закрывается за границей — это пробой, а не sweep."] },
    uz: { title: "CRT asosi", sub: "Kechagi sham = diapazon", body: [
      "Kechagi kunlik shamning high va low'i diapazon bo'ladi.",
      "Bugun narx shu chegaralardan biridan chiqib, kunlik sham yana diapazon ichida yopilsa — bu sweep. Kutilgan harakat qarama-qarshi chegaraga.",
      "Sham chegaradan tashqarida yopilsa — bu buzilish, sweep emas."] },
    en: { title: "CRT basics", sub: "Yesterday's candle = the range", body: [
      "The high and low of yesterday's daily candle form the range.",
      "If price today moves beyond one of these edges and the daily candle closes back inside the range, that is a sweep. The expected move is toward the opposite edge.",
      "If the candle closes outside the edge, it is a break, not a sweep."] },
  },
  {
    ru: { title: "Inside bar", sub: "Диапазоном остаётся большая свеча", body: [
      "Если вчерашняя свеча осталась внутри предыдущей (ни high, ни low не превышены), это inside bar.",
      "В таком случае используется диапазон большой (материнской) свечи."] },
    uz: { title: "Inside bar", sub: "Katta sham diapazoni qoladi", body: [
      "Kechagi sham oldingi shamning ichida qolsa (high ham, low ham oshmagan), bu inside bar.",
      "Bunday holatda katta (ona) shamning diapazoni ishlatiladi."] },
    en: { title: "Inside bar", sub: "The big candle's range stays", body: [
      "If yesterday's candle stayed inside the previous one (neither its high nor low was exceeded), it is an inside bar.",
      "In this case the range of the larger (mother) candle is used."] },
  },
  {
    ru: { title: "Sweep или пробой", sub: "Решает таймфрейм диапазона", body: [
      "Sweep это или пробой — определяется по закрытию свечи на том таймфрейме, где взят диапазон.",
      "Даже если на 1H несколько свечей закрылись за линией, но дневная свеча закрылась внутри — на дневном графике это sweep. Такое движение на младшем ТФ — ложный пробой."] },
    uz: { title: "Sweep yoki buzilish", sub: "Qaror diapazon timeframe'ida", body: [
      "Sweep yoki buzilish diapazon olingan timeframe'dagi sham yopilishiga qarab aniqlanadi.",
      "1H da bir necha sham chiziq ustida yopilsa ham, kunlik sham ichkarida yopilsa — kunlikda bu sweep. Kichik TF'dagi bunday harakat soxta yorib o'tish."] },
    en: { title: "Sweep or break", sub: "The range timeframe decides", body: [
      "Whether it is a sweep or a break is decided by the candle close on the timeframe where the range was taken.",
      "Even if several 1H candles close beyond the line, if the daily candle closes inside, it is a sweep on the daily. Such a move on a lower timeframe is a false break."] },
  },
  {
    fig: 1,
    ru: { title: "Структура sweep", sub: "Начало, вершина, возврат", body: [
      "На младшем таймфрейме sweep состоит из нескольких свечей: свеча, пробившая линию, свеча-вершина и свеча, в которой цена вернулась внутрь.",
      "Стоп ставится чуть выше вершины."] },
    uz: { title: "Sweep vaqt oralig'i", sub: "Boshlanish, cho'qqi, qaytish", body: [
      "Kichik timeframe'da sweep bir necha shamdan iborat: chiziq yorilgan sham, cho'qqi shami va narx ichkariga qaytgan sham.",
      "Stop cho'qqidan biroz yuqoriga qo'yiladi."] },
    en: { title: "Anatomy of a sweep", sub: "Start, peak, return", body: [
      "On a lower timeframe a sweep consists of several candles: the candle that breaks the line, the peak candle, and the candle where price returns inside.",
      "The stop goes slightly above the peak."] },
  },
  {
    fig: 2,
    ru: { title: "MSS", sub: "Слом последнего минимума", body: [
      "В росте цена идёт ступенями. Последний минимум (P) — линия защиты.",
      "Если тело свечи закрылось ниже этой линии — это MSS. Одна лишь тень ниже — не MSS.",
      "Порядок: сначала sweep, потом MSS, и только после этого ищем вход."] },
    uz: { title: "MSS", sub: "Oxirgi pastki nuqta buzilishi", body: [
      "O'sishda narx zinapoya bo'lib ko'tariladi. Oxirgi pastki nuqta (P) — himoya chizig'i.",
      "Sham tanasi shu chiziq ostida yopilsa — bu MSS. Faqat dum tushsa, MSS emas.",
      "Tartib: avval sweep, keyin MSS, shundan keyin kirish qidiriladi."] },
    en: { title: "MSS", sub: "Break of the last low", body: [
      "In a rise, price climbs in steps. The last low (P) is the line of defense.",
      "If a candle body closes below this line, that is an MSS. A wick alone is not an MSS.",
      "Order: first the sweep, then the MSS, and only then do we look for an entry."] },
  },
  {
    ru: { title: "Противоречивые сигналы", sub: "Сомневаетесь — ждите", body: [
      "Если один диапазон показывает sweep, а другой — пробой, сигналы противоречат друг другу.",
      "В такой день лучшее решение — ждать или не торговать."] },
    uz: { title: "Zid signallar", sub: "Shubha bo'lsa — kutish", body: [
      "Bir diapazon sweep, boshqasi buzilish ko'rsatsa, signallar zid.",
      "Bunday kunda eng to'g'ri qaror — kutish yoki savdo qilmaslik."] },
    en: { title: "Conflicting signals", sub: "In doubt — wait", body: [
      "If one range shows a sweep and another shows a break, the signals conflict.",
      "On such a day the best decision is to wait or not trade."] },
  },
];

// Diagramma tilga qarab chiziladi (rasm fayli emas), shuning uchun har uch tilda mos.
function figure(kind) {
  const L = (k) => t("fig." + k);
  const prev = kind === 1
    ? `<path d="M80 215H520" stroke="#d9582b" stroke-width="3" stroke-dasharray="10 8"/><text x="80" y="195" font-size="26" fill="#9a3b1c">${L("prevHigh")}</text>` : "";
  const head = kind === 2 ? `<text x="40" y="48" font-size="30" font-weight="700" fill="#222">${L("title")}</text>` : "";
  const cap = kind === 1
    ? `<text x="40" y="535" font-size="26" fill="#333">${L("cap1")}</text>`
    : `<text x="40" y="505" font-size="26" fill="#333">${L("cap2a")}</text><text x="40" y="540" font-size="26" fill="#333">${L("cap2b")}</text>`;
  return `<svg class="fig" viewBox="0 0 760 560" role="img">
    <rect width="760" height="560" fill="#fff"/>${head}${prev}
    <path d="M300 360H720" stroke="#5b44c0" stroke-width="3" stroke-dasharray="10 8"/>
    <path d="M60 470L160 380L220 440L340 280L400 360L500 140L660 520" fill="none" stroke="#444" stroke-width="6" stroke-linejoin="round"/>
    <circle cx="500" cy="140" r="11" fill="#d9582b"/><circle cx="400" cy="360" r="11" fill="#5b44c0"/>
    <circle cx="585" cy="360" r="15" fill="none" stroke="#a02a2a" stroke-width="5"/>
    <text x="500" y="108" font-size="27" text-anchor="middle" fill="#9a3b1c">${L("peak")}</text>
    <text x="400" y="402" font-size="27" text-anchor="middle" fill="#3f2f8f">${L("p")}</text>
    <text x="640" y="335" font-size="30" font-weight="700" fill="#a02a2a">${L("mss")}</text>${cap}</svg>`;
}
