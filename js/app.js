/* 三上富祥照相館 官方網站｜互動程式（不使用任何套件）
   店家資料、服務、價格在 js/config.js；場合、證件照規格、教學、常見問題在 js/content.js */
"use strict";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const isFilled = (v) => typeof v === "string" && v.trim() !== "" && !/^\s*\[/.test(v);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const small = matchMedia("(max-width:767px)"), mid = matchMedia("(max-width:1160px)");
const ico = (n) => `<svg class="ico" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const calm = matchMedia("(prefers-reduced-motion:reduce)");
const list = (a) => a.map((x) => `<li>${esc(x)}</li>`).join("");
const sources = (a) => a.map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.text)}</a>`).join("");

/* ---------- LINE ---------- */

// 帶訊息的連結只有手機的 LINE 打得開；電腦上會跳到 LINE 首頁，所以改開加好友頁，讓客人用手機掃 QR Code。
const onPhone = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
function buildLineMessage(message) {
  return onPhone ? CONFIG.lineMessageBase + encodeURIComponent(message) : CONFIG.lineAddUrl;
}
const productLink = (productName) => buildLineMessage(`您好，我在官網看到【${productName}】客製服務，想詢問尺寸與報價，謝謝！`);
const uploadUrl = () => (isFilled(CONFIG.uploadUrl) ? CONFIG.uploadUrl : buildLineMessage("您好，我想線上傳照片沖洗，請提供上傳方式，謝謝！"));
// 電腦版開啟 LINE 時，順便把要問的話複製起來，貼到對話框就能問
function wireAsk(a, message) {
  a.href = buildLineMessage(message);
  if (onPhone) return;
  a.target = "_blank"; a.rel = "noopener";
  a.onclick = async () => { if (await copyText(message)) toast("問句已複製，加入 LINE 後貼上就能問"); };
}

/* ---------- 分頁籤（方向鍵可以切換） ---------- */

function tabs(box, items, show, first = 0) {
  const all = () => $$("[role=tab]", box);
  const go = (i, focus) => {
    all().forEach((b, j) => { b.setAttribute("aria-selected", i === j); b.tabIndex = i === j ? 0 : -1; });
    if (focus) { all()[i].focus({ preventScroll: true }); all()[i].scrollIntoView({ block: "nearest", inline: "center" }); }
    show(i, focus);
  };
  box.addEventListener("click", (e) => { const b = e.target.closest("[role=tab]"); if (b) go(all().indexOf(b), true); });
  box.addEventListener("keydown", (e) => {
    const n = items.length, i = all().findIndex((b) => b.getAttribute("aria-selected") === "true");
    const to = { ArrowRight: (i + 1) % n, ArrowDown: (i + 1) % n, ArrowLeft: (i + n - 1) % n, ArrowUp: (i + n - 1) % n, Home: 0, End: n - 1 }[e.key];
    if (to != null) { e.preventDefault(); go(to, true); }
  });
  go(first);
  return go;
}

/* ---------- 店家資料套用到頁面 ---------- */

function applyConfig() {
  const text = (s, v) => { const e = $(s); if (e) e.textContent = v; };
  $$("[data-c]").forEach((e) => { e.textContent = CONFIG[e.dataset.c]; });
  const set = (s, href, t) => $$(s).forEach((e) => { e.href = href; if (t) e.textContent = t; });
  set("[data-tel-land]", CONFIG.landlineTel, CONFIG.landlineDisplay);
  set("[data-tel-mob]", CONFIG.mobileTel, CONFIG.mobileDisplay);
  set("[data-tel]", CONFIG.landlineTel);
  set("[data-telm]", CONFIG.mobileTel);
  set("[data-map]", encodeURI(decodeURI(CONFIG.googleMapsUrl)));
  set("[data-line-add]", CONFIG.lineAddUrl);
  set("[data-food]", CONFIG.food.url);
  set("[data-line-general]", buildLineMessage("您好，我想詢問官網上沒有列出的品項，謝謝！"));
  set("[data-line-ask]", buildLineMessage("您好，我在官網的常見問題沒有找到答案，想請問："));
  set("[data-line-id]", buildLineMessage("您好，我想詢問證件照，謝謝！"));
  set("[data-line-price]", buildLineMessage("您好，我想詢問洗照片與客製印製的報價，謝謝！"));
  $$("[data-img]").forEach((e) => { const s = CONFIG.images[e.dataset.img]; e.hidden = !s; if (s && e.getAttribute("src") !== s) e.src = s; });
  set("[data-upload]", uploadUrl());
  // 上傳頁另開分頁：上傳到一半不會因為按上一頁而中斷
  $$("[data-upload]").forEach((e) => { e.target = isFilled(CONFIG.uploadUrl) ? "_blank" : ""; e.rel = "noopener"; });
  if (!onPhone) $$("[data-line-general],[data-line-ask],[data-line-id],[data-line-price]").forEach((e) => { e.target = "_blank"; e.rel = "noopener"; });
  const hours = isFilled(CONFIG.businessHours) ? CONFIG.businessHours : "營業時間待更新";
  text("#hours", hours); text("#footHours", hours);
  $$("[data-pickup]").forEach((e) => { e.textContent = CONFIG.food.pickup; });
  text("#sameDay", CONFIG.food.sameDay);
  text("#year", new Date().getFullYear());
  $$("[data-n]").forEach((e) => { e.textContent = SERVICES.length; });
}

/* ---------- 今天營業到幾點（一律用台灣時間）。國定假日照常營業，只有週日和過年休息 ---------- */

function taipei(now = new Date()) {
  const f = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Taipei", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now).map((x) => [x.type, x.value]));
  return { day: `${f.year}-${f.month}-${f.day}`, time: `${f.hour}:${f.minute}` };
}
const nextDay = (day) => new Date(Date.parse(day) + 864e5).toISOString().slice(0, 10);
const isSunday = (day) => new Date(day).getUTCDay() === 0;
const inNewYear = (day) => day >= CONFIG.closed.from && day <= CONFIG.closed.to;
// 過年後哪一天開門（最後一天的隔天，遇到週日再往後一天）
const reopen = () => { const d = nextDay(CONFIG.closed.to); return dayText(isSunday(d) ? nextDay(d) : d); };
// 門市區塊的小標籤：今天沒開才有字
const restToday = (now) => { const { day } = taipei(now); return inNewYear(day) ? "今天過年休息" : isSunday(day) ? "今天週日，公休" : ""; };

function todayText(now) {
  const { day, time } = taipei(now), h = /^週一至週六 (\d\d:\d\d)–(\d\d:\d\d)（週日公休）$/.exec(CONFIG.businessHours || "");
  if (!h) return isFilled(CONFIG.businessHours) ? CONFIG.businessHours : "營業時間待更新";
  if (inNewYear(day)) return `過年休息，${reopen()}${h[1]} 開門`;
  if (isSunday(day)) return `今天週日公休，平日 ${h[1]} 開門`;
  if (time < h[1]) return `今天 ${h[1]} 開門，營業到 ${h[2]}`;
  if (time < h[2]) return `今天營業到 ${h[2]}`;
  return inNewYear(nextDay(day)) ? `明天開始過年休息，${reopen()}${h[1]} 開門` : `今天已打烊，營業時間 ${CONFIG.businessHours}`;
}
function buildToday() {
  const put = () => {
    $$("#now,[data-now]").forEach((e) => { e.textContent = todayText(); });
    $$("[data-new-year]").forEach((e) => { e.textContent = taipei().day > CONFIG.closed.to ? "" : `${NEW_YEAR}，${reopen()}開始營業。`; });
  };
  put(); setInterval(put, 60000); document.addEventListener("visibilitychange", () => { if (!document.hidden) put(); });
}

/* ---------- 洗照片價格 ---------- */

function buildPrice() {
  const p = CONFIG.pricing, row = (n, v) => `<div><dt>${n}</dt><dd><small>每張</small><span class="amt">$${v}</span></dd></div>`;
  $("#rates").innerHTML = row(`1–${p.bulkFrom - 1} 張`, p.unitPrice) + row(`${p.bulkFrom}–${p.quoteFrom - 1} 張`, p.bulkUnitPrice) + `<div class="q"><dt>${p.quoteFrom} 張以上，或 A4 沖印</dt><dd>專屬報價</dd></div>`;
}

/* ---------- 服務 ---------- */

const productSrc = (s, big) => "images/products/" + (/\.\w+$/.test(s.image) ? s.image : s.image + (big ? "@2" : "") + ".webp");
// 小、中、大三種檔案，瀏覽器依螢幕自己挑
const shot = (s, sizes, more = "") => { const m = productSrc(s); return `<img src="${m}"${m === `images/products/${s.image}.webp` ? ` srcset="images/products/${s.image}@s.webp 440w, ${m} 880w, ${productSrc(s, true)} 1400w" sizes="${sizes}"` : ""} width="880" height="660"${more} alt="">`; };
const byKey = (k) => SERVICES.find((s) => s.image === k);
// 換行時整句一起換，不把「掛在」拆成兩行
const phrases = (t) => t.replace(/[^，。；]+[，。；]?/g, '<span class="nb2">$&</span>');
const shortName = (s) => s.name.split("／")[0];

const pick = { cat: "全部", scene: null, all: false };
const match = (s, cat = pick.cat, scene = pick.scene) => (cat === "全部" || s.category.includes(cat)) && (!scene || s.scenes.includes(scene));

function buildServices() {
  $("#cats").innerHTML = CATEGORIES.map((c) => `<button type="button" data-v="${c}">${c}<small>${SERVICES.filter((s) => match(s, c, null)).length}</small></button>`).join("");
  $("#scenes").innerHTML = SCENES.map((c) => `<button type="button" class="picky" data-v="${c}">${c}</button>`).join("");
  $("#cats").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; pick.cat = b.dataset.v; if (!SERVICES.some((s) => match(s))) pick.scene = null; pick.all = false; shuffle(renderServices); });
  $("#scenes").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b || b.disabled) return; pick.scene = pick.scene === b.dataset.v ? null : b.dataset.v; pick.all = false; shuffle(renderServices); });
  $("#more").addEventListener("click", () => { const i = $$(".tile").length; pick.all = true; renderServices(); $$(".tile")[i]?.focus({ preventScroll: true }); });
  $("#tiles").addEventListener("click", (e) => { const b = e.target.closest(".tile"); if (b) openModal(SERVICES[b.dataset.i], b); });
  small.addEventListener("change", renderServices);
  renderServices();
}

function renderServices() {
  $$("#cats button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === pick.cat));
  $$("#scenes button").forEach((b) => { b.setAttribute("aria-pressed", b.dataset.v === pick.scene); b.disabled = !SERVICES.some((s) => match(s, pick.cat, b.dataset.v)); });
  const all = SERVICES.filter((s) => match(s)), LIMIT = 10, wide = pick.cat === "全部" && !pick.scene, cut = small.matches && !pick.all && all.length > LIMIT + 2;
  $("#tiles").innerHTML = (cut ? all.slice(0, LIMIT) : all).map((s) => `
    <li${wide && s.big ? ' class="big-t"' : ""} data-k="${s.image}"><button class="tile" type="button" data-i="${SERVICES.indexOf(s)}" aria-haspopup="dialog">
      <span class="pic">${s.seasonal ? '<span class="season">季節<br>推薦</span>' : ""}${shot(s, wide && s.big ? "(max-width:767px) 92vw, 640px" : "(max-width:767px) 45vw, (max-width:1040px) 30vw, 310px", ' loading="lazy" decoding="async"')}</span>
      <span class="t-n">${esc(s.name)}</span>
      <span class="t-d">${phrases(esc(SERVICE_MORE[s.image]?.ideas[0] || s.description))}</span>
    </button></li>`).join("");
  $("#more").hidden = !cut;
  $("#more").innerHTML = `再看<br>${all.length - LIMIT} 項`;
  $("#count").textContent = `目前顯示 ${all.length} 項服務`;
}

// 層架大圖上可以點的商品（位置在 js/shelf.js）
function buildShelf() {
  const box = $("#hots"), map = window.SHELF; if (!map) return;
  const draw = () => { box.innerHTML = (small.matches ? map.mobile : map.desktop).map((h) => { const s = byKey(h.key); return s ? `<button type="button" class="hot" data-k="${h.key}" aria-haspopup="dialog" aria-label="${esc(s.name)}" style="left:${h.x * 100}%;top:${h.y * 100}%;width:${h.w * 100}%;height:${h.h * 100}%"><span>${esc(shortName(s))}</span></button>` : ""; }).join(""); };
  draw(); small.addEventListener("change", draw);
  box.addEventListener("click", (e) => { const b = e.target.closest(".hot"); if (b) openModal(byKey(b.dataset.k), b); });
}

/* ---------- 換畫面時的銜接（瀏覽器不支援，或設定減少動態效果，就直接換） ---------- */

const touch = matchMedia("(pointer:coarse),(max-width:767px)");   // 手機、平板：動態從簡，捲動才會順
const canMorph = () => "startViewTransition" in document && !calm.matches && !touch.matches && !document.hidden;
const tag = (els, on) => els.forEach((e) => { e.style.viewTransitionName = on ? "k-" + e.dataset.k : ""; });
let shuffleId = 0, shotEl = null;
// 篩選：留下來的商品滑到新位置
function shuffle(change) {
  if (!canMorph()) return change();
  const id = ++shuffleId;
  tag($$("#tiles li"), true);
  document.startViewTransition(() => { change(); tag($$("#tiles li"), true); }).finished.catch(() => {}).finally(() => { if (id === shuffleId) tag($$("#tiles li"), false); });
}
// 打開商品：清單上的圖直接放大成彈窗裡的圖
function grow(from, change) {
  const r = from?.getBoundingClientRect();
  if (!from?.naturalWidth || !r?.width || r.bottom < 0 || r.top > innerHeight || !canMorph()) return change();
  if (shotEl) shotEl.style.viewTransitionName = "";
  const old = $("#mImg img"); if (old) old.style.viewTransitionName = "";
  shotEl = from; from.style.viewTransitionName = "shot";
  document.startViewTransition(() => { from.style.viewTransitionName = ""; if (change() !== false) $("#mImg img").style.viewTransitionName = "shot"; }).finished.catch(() => {}).finally(() => { const i = $("#mImg img"); if (i) i.style.viewTransitionName = ""; });
}

/* ---------- 商品彈窗 ---------- */

let modalFrom = null, modalReq = 0, leaving = false;
// 打開彈窗時在瀏覽紀錄多放一格，手機按返回鍵就只關彈窗，不會離開網站
const markBack = () => { try { if (!history.state?.modal) history.pushState({ modal: 1 }, ""); } catch { /* 不能寫入瀏覽紀錄 */ } };
function openModal(s, from) {
  if (from) modalFrom = from;
  const req = ++modalReq;   // 連點時只開最後一次點的
  grow(from && $("img", from), () => (req === modalReq ? fillModal(s) : false));
}
function fillModal(s) {
  const m = $("#modal"), x = SERVICE_MORE[s.image] || { ideas: [], tip: "", pair: [] };
  $("#mName").textContent = s.name;
  $("#mDesc").textContent = s.description;
  $("#mIdea").innerHTML = list(x.ideas);
  $("#mTip").textContent = x.tip;
  $("#mPrep").innerHTML = list(s.prepare);
  $("#mConf").innerHTML = list(s.confirm);
  $("#mPair").innerHTML = x.pair.map(byKey).filter(Boolean).map((p) => `<button type="button" data-k="${p.image}">${shot(p, "84px")}${esc(shortName(p))}</button>`).join("");
  // 洗照片走上傳頁，其他商品先問 LINE
  const wash = s.image === "photo"; $("#mUp").hidden = !wash; $("#mAsk").classList.toggle("dk", !wash);
  wireAsk($("#mAsk"), `您好，我在官網看到【${s.name}】客製服務，想詢問尺寸與報價，謝謝！`);
  $("#mImg").innerHTML = `<img src="${productSrc(s, true)}" width="1400" height="1050" alt="${esc(s.name)}示意圖">`;
  if (!m.open) { m.showModal(); if (!leaving) markBack(); }
  $(".m-in").scrollTop = 0; $(".m-body").scrollTop = 0;
}
function buildModal() {
  const m = $("#modal");
  $(".m-x").addEventListener("click", () => m.close());
  m.addEventListener("click", (e) => { if (e.target === m && e.detail < 2) m.close(); const b = e.target.closest("#mPair button"); if (b) { openModal(byKey(b.dataset.k)); $("#mName").focus({ preventScroll: true }); } });
  addEventListener("popstate", () => {
    if (leaving) { leaving = false; if (m.open) markBack(); return; }   // 自己關掉彈窗後退回來的那一格
    ++modalReq; if (m.open) m.close();
  });
  m.addEventListener("close", () => {
    if (m.open) return;
    if (!leaving && history.state?.modal) { leaving = true; history.back(); setTimeout(() => { leaving = false; }, 800); }
    if (modalFrom?.isConnected) modalFrom.focus({ preventScroll: true });
  });
}

/* ---------- 場合 ---------- */

function buildOccasions() {
  const box = $("#occLines"), SAG = 26; let cur = 0, go;
  const when = (o) => (o.when || "").match(/(\d+)\/(\d+)（/g)?.[0].slice(0, -1) || (o.when ? "6 月" : "");
  const draw = () => {
    const rows = small.matches ? [10] : mid.matches ? [5, 5] : [4, 3, 3]; let n = 0;
    box.innerHTML = rows.map((c) => `<div class="row"><svg viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0Q50 ${SAG * 2} 100 0"/><path d="M0 0Q50 ${SAG * 2} 100 0"/></svg>${OCCASIONS.slice(n, n += c).map((o, i) => { const k = OCCASIONS.indexOf(o), x = (i + .5) / c; return `<button type="button" role="tab" class="pr" aria-controls="occPanel" aria-selected="${k === cur}" tabindex="${k === cur ? 0 : -1}" style="--dy:${(4 * SAG * x * (1 - x)).toFixed(1)}px;--r:${[-1.6, 1.1, -.6, 1.8, -1.2, .8, -2, 1.4, -.9, 1.7][k]}deg;--peg:url(${new URL(`images/mark/peg${k % 3 + 1}.webp`, location.href).href})"><img src="images/occ/${o.id}.webp" width="600" height="400" loading="lazy" decoding="async" alt=""><b>${o.name}<small>${when(o)}</small></b></button>`; }).join("")}</div>`).join("");
  };
  const show = (i) => {
    cur = i; const o = OCCASIONS[i];
    $("#occPanel").setAttribute("aria-label", o.name);
    $("#occPanel").innerHTML = `<div class="occ-s"><div><div class="h"><h3>${o.name}</h3>${o.when ? `<p class="w">${esc(o.when)}</p>` : ""}</div><p class="l">${esc(o.lead)}</p>
      <div class="picks">${o.picks.map((p) => { const s = byKey(p.key); return `<button type="button" data-k="${p.key}" aria-haspopup="dialog"><span>${shot(s, "96px", ' loading="lazy"')}</span><div><b>${esc(shortName(s))}</b><i>${esc(p.why)}</i></div></button>`; }).join("")}</div></div>
      <div><p class="hint"><b>選哪張照片</b>${esc(o.photoHint)}</p><p class="say">${esc(o.ask)}</p><a class="btn bub dk wide" href="#">${ico("line")}${onPhone ? "用 LINE 傳這句話" : "複製這句話，開啟 LINE"}</a></div></div>`;
    wireAsk($("#occPanel .btn"), o.ask);
  };
  draw(); go = tabs(box, OCCASIONS, show);
  for (const m of [small, mid]) m.addEventListener("change", () => { draw(); go(cur); });
  $("#occPanel").addEventListener("click", (e) => { const b = e.target.closest(".picks button"); if (b) openModal(byKey(b.dataset.k), b); });
}

/* ---------- 證件照：相片放在鋼尺旁邊，1 公分就是尺上的 1 公分 ---------- */

// 人像圖中，頭頂與下巴的位置（比例）與中心線；沒有放人像時，畫簡單的人形輪廓
const FIG = CONFIG.idFigure.src
  ? { src: CONFIG.idFigure.src, w: CONFIG.idFigure.width, h: CONFIG.idFigure.height, top: CONFIG.idFigure.top, chin: CONFIG.idFigure.chin, cx: CONFIG.idFigure.center }
  : { src: "", w: 1000, h: 1250, top: 0.092, chin: 0.572, cx: 0.5 };
const figure = () => FIG.src
  ? `<image href="${FIG.src}" width="${FIG.w}" height="${FIG.h}"/>`
  : `<path d="M398 560H602V800L500 900L398 800Z" fill="#cdb196"/><path d="M-160 2400V1080C-120 900 180 868 330 800L398 768L500 880L602 768L670 800C820 868 1120 900 1160 1080V2400Z" fill="#8c7360"/><path d="M282 395C236 372 232 520 290 520ZM718 395C764 372 768 520 710 520Z" fill="#d3b89e"/><path d="M500 140C640 140 728 236 722 400C716 566 622 715 500 715C378 715 284 566 278 400C272 236 360 140 500 140Z" fill="#e2ccb6"/><path d="M270 420C222 236 336 115 500 115C664 115 778 236 730 420C726 344 696 296 652 262C566 306 424 300 356 268C306 304 274 344 270 420Z" fill="#5b4536"/>`;

function idDrawing(g) {
  const f = g.frames[0], U = 100, W = 5.1 * U, H = 5.1 * U, w = (f ? f.w : 3.5) * U, h = (f ? f.h : 4.5) * U;
  const X0 = f ? 0 : (W - w) / 2, Y0 = H - h, head = f?.headMin ? (f.headMin + f.headMax) / 2 : h / U * 0.66;
  const px = ((FIG.chin - FIG.top) * FIG.h) / head, cw = w / U * px, ch = h / U * px, above = (h / U - head) * 0.44, cy = FIG.top * FIG.h - above * px, y1 = Y0 + above * U, y2 = y1 + head * U;
  const tick = (v) => { let s = ""; for (let i = 0; i <= 55; i++) { const p = i * U / 10, l = i % 10 === 0 ? 30 : i % 5 === 0 ? 21 : 13; s += v ? `M-8 ${H - p}h-${l}` : `M${p} ${H + 8}v${l}`; } return s; };
  const nums = [1, 2, 3, 4, 5].map((n) => `<text x="${n * U}" y="${H + 60}" text-anchor="middle">${n}</text><text x="-48" y="${H - n * U + 7}" text-anchor="middle">${n}</text>`).join("");
  const label = f ? `${f.label}，寬 ${f.w}、高 ${f.h} 公分` : `${g.title}，${g.size}`;
  return `<svg viewBox="${f ? -92 : -46} ${f ? -36 : -20} ${W + (f ? 262 : 92)} ${H + (f ? 128 : 60)}" role="img" aria-label="${esc(label)}">
    <defs><linearGradient id="st" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#efece6"/><stop offset=".45" stop-color="#d3cdc3"/><stop offset="1" stop-color="#e8e4dc"/></linearGradient><filter id="sh" x="-20%" y="-20%" width="150%" height="150%"><feDropShadow dx="5" dy="9" stdDeviation="7" flood-color="#5a3418" flood-opacity=".34"/></filter></defs>
    <rect x="-400" y="-400" width="1600" height="1600" fill="#e7d6bf"/>
    ${f ? `<g filter="url(#sh)"><path d="M-78 -26H-2V${H + 2}H${W + 58}V${H + 78}H-78Z" fill="url(#st)"/></g><path d="${tick(1)}${tick(0)}" stroke="#4b3a2e" stroke-width="1.6"/><g font-family="Noto Sans TC,sans-serif" font-size="21" font-weight="500" fill="#3b2b20">${nums}</g>` : ""}
    <g filter="url(#sh)"><rect x="${X0}" y="${Y0}" width="${w}" height="${h}" fill="#fff"/></g>
    <svg x="${X0}" y="${Y0}" width="${w}" height="${h}" viewBox="${FIG.cx * FIG.w - cw / 2} ${cy} ${cw} ${ch}" preserveAspectRatio="xMidYMid slice"><rect x="${-FIG.w}" y="${-FIG.h}" width="${FIG.w * 3}" height="${FIG.h * 3}" fill="#fff"/>${figure()}</svg>
    ${f?.headMin ? `<g stroke="#567486" stroke-width="3" stroke-dasharray="11 8" fill="none"><path d="M${X0 - 2} ${y1}H${w + 30}M${X0 - 2} ${y2}H${w + 30}"/></g><path d="M${w + 22} ${y1 + 3}V${y2 - 3}" stroke="#567486" stroke-width="3"/><g font-family="Iansui,Noto Sans TC,sans-serif" fill="#567486"><text x="${w + 36}" y="${(y1 + y2) / 2 - 6}" font-size="26">頭頂到下巴</text><text x="${w + 36}" y="${(y1 + y2) / 2 + 28}" font-size="30">${f.headMin}–${f.headMax} cm</text></g>` : ""}
    ${f ? "" : `<text x="${W / 2}" y="${Y0 + h - 40}" text-anchor="middle" font-family="Noto Serif TC,serif" font-weight="900" font-size="64" fill="#fffdf8">${esc(g.size.slice(0, 3))}</text>`}</svg>`;
}

function buildId() {
  $("#idTabs").innerHTML = ID_GUIDE.map((g, i) => `<button type="button" role="tab" id="idt${i}" aria-controls="idPanel">${g.tab}</button>`).join("");
  tabs($("#idTabs"), ID_GUIDE, (i) => {
    const g = ID_GUIDE[i], d = g.checked.split("-").map(Number);
    $("#idPanel").setAttribute("aria-labelledby", "idt" + i);
    $("#idPanel").innerHTML = `<div class="idd">${idDrawing(g)}<p class="n">${g.frameNote ? esc(g.frameNote) : "人形為示意，尺寸依實際比例畫。"}</p><h4>拍攝提醒</h4><ul>${list(g.tips)}</ul></div>
      <div class="idt"><h3>${esc(g.title)}</h3><dl><div><dt>尺寸</dt><dd>${esc(g.size)}</dd></div><div><dt>背景</dt><dd>${esc(g.background)}</dd></div><div><dt>容易退件</dt><dd><ul class="no">${list(g.mistakes)}</ul></dd></div></dl>
      <p class="fine">${ID_NOTICE}<br>${d[0]} 年 ${d[1]} 月 ${d[2]} 日查證：${sources(g.source)}</p></div>`;
  });
}

/* ---------- 尺寸比例牆 ---------- */

// 客廳照片涵蓋的牆面（公分），和每張照片在牆上的位置（公分，從左上角算起）
const ROOM = window.ROOM_MAP || { w: 278, h: 188, at: { "c2": [102, 32], "c1": [171, 32], "a4": [171, 75], "4x6": [141, 85], "3x5": [120, 85] } };
let sizeId = "4x6";
const sizeOf = () => SIZES.find((s) => s.id === sizeId);

function renderWall() {
  const wall = $("#wall");
  if (!wall.children.length) {
    wall.innerHTML = ["c2", "c1", "a4", "4x6", "3x5"].map((id) => {
      const s = SIZES.find((x) => x.id === id), [x, y] = ROOM.at[id], [w, h] = s.cm;
      return `<button type="button" class="print${s.canvas ? " cv" : ""}" data-id="${id}" aria-label="${s.name}，${s.label}" style="--x:${x / ROOM.w * 100}%;--y:${y / ROOM.h * 100}%;--w:${w / ROOM.w * 100}%;--a:${w}/${h};--bd:${s.canvas ? 0 : "4.5%"}"><i><u></u></i><span>${s.name.replace("無框畫 ", "")}</span></button>`;
    }).join("");
    wall.addEventListener("click", (e) => { const b = e.target.closest(".print"); if (b) { sizeId = b.dataset.id; renderWall(); renderSize(); } });
  }
  $$(".print", wall).forEach((b) => { b.setAttribute("aria-pressed", b.dataset.id === sizeId); $("i", b).style.setProperty("--img", `url(${new URL(`images/sizes/${b.dataset.id}${small.matches ? "-s" : ""}.webp`, location.href).href})`); });
}

// 一張照片填滿一張相紙會裁掉哪裡。a＝照片寬÷高，p＝相紙寬÷高（都橫放）
function cropView(a, p, src) {
  const all = 1 - Math.min(a, p) / Math.max(a, p), e = (all / 2) * 100, none = all < .015, tall = a < p;
  const bar = tall ? [`inset:0 0 auto;height:${e}%`, `inset:auto 0 0;height:${e}%`] : [`inset:0 auto 0 0;width:${e}%`, `inset:0 0 0 auto;width:${e}%`];
  const line = tall ? ["left:0;width:100%;height:12px;top:calc(" + e + "% - 6px)", "left:0;width:100%;height:12px;bottom:calc(" + e + "% - 6px)"] : ["top:0;height:100%;width:12px;left:calc(" + e + "% - 6px)", "top:0;height:100%;width:12px;right:calc(" + e + "% - 6px)"];
  return { cut: Math.round(all * 100), none, side: tall ? "上下" : "左右", html: `<div class="ph0" style="--a:${a}"><img src="${src}" width="${Math.round(520 * a)}" height="520" loading="lazy" alt="">${none ? "" : bar.map((x) => `<i class="cut" style="${x}"></i>`).join("") + line.map((x) => `<i class="cl${tall ? "" : " v"}" style="${x}"></i>`).join("")}</div>` };
}

function renderSize() {
  const s = sizeOf(), p = s.cm[0] / s.cm[1], wash = s.id === "3x5" || s.id === "4x6";
  const fig = [["手機照片 4:3", 4 / 3, "43"], ["相機照片 3:2", 3 / 2, "32"]].map(([n, a, f]) => {
    const v = cropView(a, p, `images/crop/${f}.webp`);
    return `<figure>${v.html}<figcaption><b>${n}</b>${v.none ? "整張都會印出來" : `${v.side}各裁一點，共少 ${v.cut}%`}</figcaption></figure>`;
  }).join("");
  $("#sizeInfo").innerHTML = `<div>
    <div><h3>${s.name}</h3><p class="cm">${s.label}</p><ul>${list(s.fit)}</ul><p class="n">${esc(s.note)}</p></div>
    <div class="c2"><h4>填滿這張紙，會裁掉哪裡</h4><div class="cf">${fig}</div>
      <p class="fine">畫斜線的地方不會印出來。想保留整張，可以請門市留白邊。</p>
      ${wash ? `<a class="btn red" href="${esc(uploadUrl())}" target="_blank" rel="noopener">${ico("upload")}上傳照片，洗 ${s.name}</a>` : `<a class="btn bub" id="sizeAsk" href="#">${ico("line")}LINE 詢價</a>`}</div></div>`;
  if (!wash) wireAsk($("#sizeAsk"), `您好，我想詢問【${s.name}】的報價，謝謝！`);
}

/* ---------- 洗照片教學 ---------- */

function buildGuide() {
  $("#sendTabs").innerHTML = GUIDE.send.map((g, i) => `<button type="button" class="picky" role="tab" id="gst${i}" aria-controls="sendPanel">${g.title}</button>`).join("");
  tabs($("#sendTabs"), GUIDE.send, (i) => {
    const g = GUIDE.send[i]; $("#sendPanel").setAttribute("aria-labelledby", "gst" + i);
    $("#sendPanel").innerHTML = `<ol>${g.steps.map((s, n) => `<li><b>${n + 1}</b><span>${esc(s)}</span></li>`).join("")}</ol><p class="fine">說明出處：${sources([g.source])}</p>`;
  });

  // 洗成 4×6 會裁掉哪裡
  $("#strip").innerHTML = [["43", 4 / 3, "手機 4:3"], ["32", 3 / 2, "相機 3:2"], ["169", 16 / 9, "寬螢幕 16:9"], ["11", 1, "正方形 1:1"]].map(([f, a, name]) => {
    const v = cropView(a, 1.5, `images/crop/${f}.webp`), g = GUIDE.ratio.find((r) => r.from === name && r.to === "4×6");
    return `<li style="--a:${a}">${v.html}<b>${name}　<em>${g.cutPercent ? `少 ${Math.round(g.cutPercent)}%` : "整張都在"}</em></b><p>${esc(g.note)}</p></li>`;
  }).join("");

  // 各尺寸需要的像素與裁切
  const loss = (r, [w, h]) => { const p = w / h, n = Math.round((1 - Math.min(r, p) / Math.max(r, p)) * 100); return n < 2 ? "不用裁" : `約 ${n}%`; };
  $("#pxTable").innerHTML = `<caption class="sr">各尺寸需要的像素與裁切比例</caption><thead><tr><th scope="col">洗成</th><th scope="col">公分</th><th scope="col">要清楚，像素至少</th><th scope="col">手機 4:3 會裁掉</th><th scope="col">相機 3:2 會裁掉</th><th scope="col">怎麼看</th></tr></thead><tbody>${GUIDE.pixels.map((p) => `<tr><th scope="row">${p.size}</th><td>${p.cm[1]} × ${p.cm[0]}</td><td data-l="像素至少"><b>${p.px300.join(" × ")}</b></td><td data-l="手機 4:3 裁掉">${loss(4 / 3, p.cm)}</td><td data-l="相機 3:2 裁掉">${loss(3 / 2, p.cm)}</td><td>${esc(p.note)}</td></tr>`).join("")}</tbody>`;

  // 六個拍照習慣：mk 是蠟筆記號的位置（%）
  const mk = [[], [["arrow", 57, 17, 34, 17, "scaleX(1)"]], [], [["line", 2, 3.5, 96, 5], ["line", 2, 91.5, 96, 5]], [["ring", 30, -3, 40, 106]], []];
  const alt = ["左半張霧霧的，右半張清楚", "貓面向窗戶，臉是亮的", "左半張放大後糊掉，右半張清楚", "狗的四周留了空間，藍線是會被裁掉的位置", "連拍三張，圈起清楚的那一張", "左半張濾鏡太暗，右半張是原本的顏色"];
  $("#tips").innerHTML = GUIDE.shoot.map((t, i) => `<li><div class="fr"><img src="images/tips/${i + 1}.webp" srcset="images/tips/${i + 1}-s.webp 500w, images/tips/${i + 1}.webp 840w" sizes="(max-width:767px) 40vw, 840px" width="840" height="630" loading="lazy" decoding="async" alt="${alt[i]}">${mk[i].map(([n, x, y, w, h]) => `<i class="mk" style="background-image:url(images/mark/${n}.webp);left:${x}%;top:${y}%;width:${w}%;height:${h}%"></i>`).join("")}</div><b>${esc(t.title)}</b><p>${esc(t.text)}</p></li>`).join("");
  $("#keep").innerHTML = GUIDE.keep.map((k) => `<li><b>${esc(k.title)}</b><p>${esc(k.text)}</p></li>`).join("") + `<li><p class="fine" style="color:var(--cream-sub)">整理自：${[...new Map(GUIDE.keep.map((k) => [k.source.url, k.source])).values()].map((s) => sources([s])).join("、")}</p></li>`;
}

/* ---------- 常見問題 ---------- */

function buildFaq() {
  const cats = [...new Set(FAQ.map((f) => f.cat))], out = (h) => (/^https/.test(h) ? ' target="_blank" rel="noopener"' : "");
  $("#faqList").innerHTML = cats.map((c) => `<section><h3>${c}</h3>${FAQ.map((f, i) => (f.cat !== c ? "" : `<div class="q1"><h4><button type="button" aria-expanded="false" aria-controls="fa${i}">${esc(f.q)}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button></h4><div class="a" id="fa${i}" hidden><p>${esc(f.a)}</p>${f.link ? `<a href="${f.link.href}"${out(f.link.href)}>${esc(f.link.text)}</a>` : ""}</div></div>`)).join("")}</section>`).join("");
  $("#faqList").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; const on = b.getAttribute("aria-expanded") !== "true"; b.setAttribute("aria-expanded", on); $("#" + b.getAttribute("aria-controls")).hidden = !on; });
}

/* ---------- 其他 ---------- */

let toastTimer;
function toast(text) { const t = $("#toast"); t.textContent = text; t.classList.add("on"); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("on"), 2600); }

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* 舊瀏覽器或非 https */ }
  const a = document.createElement("textarea"); a.value = text; a.style.cssText = "position:fixed;opacity:0"; document.body.append(a); a.select();
  let ok = false; try { ok = document.execCommand("copy"); } catch { /* 無法複製 */ } a.remove(); return ok;
}

function buildMisc() {
  const nav = $(".nav"), btn = $(".menu-btn"), menu = $("#menu");
  const toggle = (on) => { menu.classList.toggle("on", on); btn.setAttribute("aria-expanded", on); btn.lastElementChild.textContent = on ? "關閉" : "選單"; document.documentElement.classList.toggle("mn", on); };
  btn.addEventListener("click", () => toggle(!menu.classList.contains("on")));
  menu.addEventListener("click", (e) => { if (e.target.closest("a")) toggle(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && menu.classList.contains("on")) { toggle(false); btn.focus(); } });
  document.addEventListener("click", (e) => { if (menu.classList.contains("on") && !e.target.closest("#menu,.menu-btn")) toggle(false); });
  matchMedia("(max-width:1040px)").addEventListener("change", (e) => { if (!e.matches && menu.classList.contains("on")) toggle(false); });
  $("#copyId")?.addEventListener("click", async (e) => { const b = e.currentTarget; toast((await copyText(CONFIG.lineId)) ? "LINE ID 已複製" : `請手動複製：${CONFIG.lineId}`); b.focus({ preventScroll: true }); });

  // 捲動：選單底色、目前所在區塊、一疊照片在布上攤開
  const story = $("#story"), pile = $("#pile"), links = $$("#menu > a"), secs = links.map((a) => $(a.getAttribute("href")));
  let raf = 0;
  const slide = touch.matches && !calm.matches && "IntersectionObserver" in window;
  const paint = () => {
    raf = 0; const H = innerHeight, y = scrollY;
    const run = story ? story.offsetHeight - H : 0;
    nav.classList.toggle("on", !story || y > (run > H ? run * .155 : story.offsetHeight - 80));   // 離開海面後換成深色字
    let now = -1; secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top < H * .4) now = i; }); links.forEach((a, i) => a.classList.toggle("now", i === now));
    if (slide) return; const r = pile.getBoundingClientRect(); if (r.bottom > -400 && r.top < H + 400) { const t = Math.min(1, Math.max(0, (H * .92 - r.top) / (H * .62))); pile.style.setProperty("--p", calm.matches ? 1 : (1 - (1 - t) ** 3).toFixed(4)); }
  };
  const kick = () => { raf ||= requestAnimationFrame(paint); };
  addEventListener("scroll", kick, { passive: true }); addEventListener("resize", kick); kick();
  // 手機：照片看得到時自己滑出袋子，不跟著手指算，捲動才不會頓
  if (slide) { pile.classList.add("slide"); const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { io.disconnect(); pile.style.setProperty("--p", 1); } }, { rootMargin: "0px 0px -34% 0px" }); io.observe(pile); }
}

/* ---------- 店裡的影片：按了才載入，沒按就不會用到客人的流量；手機拿小檔 ---------- */
function buildFilm() {
  const a = $(".film-s"); if (!a) return;
  const box = a.parentElement, phone = matchMedia("(max-width:767px),(max-height:500px)");
  a.addEventListener("click", (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault();
    const v = Object.assign(document.createElement("video"), { controls: true, playsInline: true, ariaLabel: "店裡的影片", poster: $("img", a).currentSrc, src: phone.matches ? a.dataset.phone : a.href });
    v.addEventListener("error", () => { v.remove(); a.hidden = false; box.classList.remove("on"); toast("影片沒有載入，請再按一次"); });
    a.hidden = true; box.prepend(v); box.classList.add("on"); v.play().catch(() => {}); v.focus({ preventScroll: true });
  });
}

/* ---------- 手機：下面的區塊先不排版，趁空檔一段一段補 ----------
   網頁一打開只排看得到的部分，不會整個卡住。各段先用預估高度佔位（_tools/heights.json）。
   中文字第一次出現時，瀏覽器要逐字量寬度，這是排版最花時間的地方；先用畫布一次量 20 個字，每次約 1 毫秒，量完再放開那一段。 */
function settle() {
  if (!small.matches || !window.CSS?.supports?.("content-visibility", "auto")) return;
  const left = $$("main > section:not(#story), .foot"), free = (e) => { const i = left.indexOf(e); if (i >= 0) { left.splice(i, 1); e.style.contentVisibility = "visible"; } };
  document.addEventListener("contentvisibilityautostatechange", (e) => { if (!e.skipped) free(e.target); }, true);   // 快捲到的那段馬上放開
  const pen = document.createElement("canvas").getContext("2d"), known = new Map(), idle = window.requestIdleCallback ? (f) => requestIdleCallback(f) : (f) => setTimeout(() => f({ timeRemaining: () => 0 }), 30);
  let jobs = null;
  const collect = (box) => {
    const add = new Map(), walk = document.createTreeWalker(box, NodeFilter.SHOW_TEXT); let n;
    while ((n = walk.nextNode())) {
      const t = n.textContent.trim(); if (!t) continue; const c = getComputedStyle(n.parentElement), f = `${c.fontWeight} ${c.fontSize} ${c.fontFamily}`;
      if (!known.has(f)) known.set(f, new Set()); const k = known.get(f); for (const ch of t) if (ch > " " && !k.has(ch)) { k.add(ch); add.set(f, (add.get(f) || "") + ch); }
    }
    return [...add].flatMap(([f, t]) => t.match(/.{1,20}/gsu).map((part) => [f, part]));
  };
  const step = (spare) => {
    if (!left.length) return;
    do { if (!jobs) { jobs = collect(left[0]); jobs.box = left[0]; } else if (jobs.length) { const [f, t] = jobs.pop(); pen.font = f; pen.measureText(t); } else { free(jobs.box); jobs = null; break; } } while (spare.timeRemaining() > 7);
    idle(step);
  };
  let begun = false; const begin = () => { if (begun) return; begun = true; (document.fonts?.ready || Promise.resolve()).then(() => idle(step)); };
  const story = $("#story"); if (!story) return begin();
  new MutationObserver((_, o) => { if (/live|plain/.test(story.className)) { o.disconnect(); begin(); } }).observe(story, { attributes: true, attributeFilter: ["class"] }); setTimeout(begin, 9000);
}

/* ---------- 進場：標題升起、照片像顯影一樣浮出來、相片掛上去晃兩下 ----------
   只有這支程式跑到最後才會加上 mo，所以程式出錯時內容照樣看得到 */

function buildPhrases() {
  $$(".go-t i, .lead, .route i, .st3 p").forEach((e) => { if (!e.children.length) e.innerHTML = phrases(e.innerHTML); });
}

function buildMotion() {
  if (calm.matches || !("IntersectionObserver" in window)) return;
  const once = (els, name, gap) => {
    const io = new IntersectionObserver((list) => { let n = 0; for (const e of list) if (e.isIntersecting) { io.unobserve(e.target); e.target.style.setProperty("--i", gap ? n++ : 0); e.target.classList.add("seen"); } }, { rootMargin: "0px 0px -10% 0px" });
    els.forEach((e) => { e.classList.add(name); io.observe(e); });
  };
  const heads = $$("main h2:not(.sr)").filter((h) => !h.closest("#story"));
  heads.forEach((h) => { h.innerHTML = h.innerHTML.split(/<br\s*\/?>/i).map((l, i) => `<span class="ln"><span style="--n:${i}">${l}</span></span>`).join(""); });
  once(heads, "rv-h");
  once($$("#tiles li"), "rv-t", true);
  once($$(".film-s, .st3 figure, .id-pic, .cmp, .strip .ph0, .tips .fr, .al-p .ph"), "rv-p", true);
  once($$("#wall"), "rv-w");
  once([$(".shelf-p")], "rv-s");
  document.documentElement.classList.add("mo");
  // 掛著的相片：第一次看到時晃兩下，之後像有風一樣輕輕動；離開畫面就停
  const line = $("#occLines"); $$(".pr", line).forEach((e, i) => e.style.setProperty("--k", i));
  new IntersectionObserver((e) => { const on = e[e.length - 1].isIntersecting; line.classList.toggle("breeze", on); if (on) line.classList.add("hung"); }, { threshold: .15 }).observe(line);
}

/* 平常只載入網站用得到的字。文字改過、清單還沒更新時，補載完整字型 */
function checkFonts() {
  if (typeof FONT_CHARS === "undefined") return;
  const have = new Set(FONT_CHARS), miss = [...document.body.textContent + JSON.stringify([SERVICES, SERVICE_MORE, OCCASIONS, FAQ])].some((c) => c >= "\u3400" && c <= "\u9fff" && !have.has(c));
  if (miss) document.head.append(Object.assign(document.createElement("link"), { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Iansui&family=Noto+Sans+TC:wght@400..700&family=Noto+Serif+TC:wght@900&display=swap" }));
}

applyConfig();
buildToday();
buildPrice();
buildServices(); buildShelf(); buildModal();
buildOccasions();
buildId();
renderWall(); renderSize();
buildGuide();
buildFaq(); buildMisc(); buildFilm(); buildPhrases(); buildMotion(); settle(); setTimeout(checkFonts, 3000);
