/* 三上照相館 官方網站｜互動程式（不使用任何套件）
   店家資料、服務、價格、常見問題都在 js/config.js */
"use strict";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const isFilled = (v) => typeof v === "string" && v.trim() !== "" && !/^\s*\[/.test(v);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const isMobile = () => matchMedia("(max-width:767px)").matches;

/* ---------- LINE ---------- */

// 帶訊息的連結只有手機的 LINE 打得開；電腦上會跳到 LINE 首頁，所以改開加好友頁，讓客人用手機掃 QR Code。
const onPhone = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
function buildLineMessage(message) {
  return onPhone ? CONFIG.lineMessageBase + encodeURIComponent(message) : CONFIG.lineAddUrl;
}

const productLink = (productName) => buildLineMessage(`您好，我在官網看到【${productName}】客製服務，想詢問尺寸與報價，謝謝！`);

const uploadMessage = () => "您好，我想線上傳照片沖洗，請提供上傳方式，謝謝！";
const uploadUrl = () => (isFilled(CONFIG.uploadUrl) ? CONFIG.uploadUrl : buildLineMessage(uploadMessage()));

/* ---------- 圖示（同一套線條） ---------- */

const ICONS = {
  photo: "M4 5h16v14H4zM4 15l4.500-4 4 3.500 3-2.500L20 16M15.500 9h.01",
  id: "M5 4h14v16H5zM12 11.500a2.300 2.300 0 1 0 0-4.600 2.300 2.300 0 0 0 0 4.600ZM7.800 17c.5-2.200 2.100-3.300 4.200-3.300s3.700 1.100 4.200 3.300",
  camera: "M4 8h3.500L9 5.500h6L16.500 8H20v11H4zM12 16.300a3.200 3.200 0 1 0 0-6.400 3.200 3.200 0 0 0 0 6.400Z",
  mug: "M5 5h11v14H5zM16 8.500h1.500A2.500 2.500 0 0 1 20 11v2a2.500 2.500 0 0 1-2.500 2.500H16",
  pillow: "M4 4.500c5 1.500 11 1.500 16 0-1.500 5-1.500 10 0 15-5-1.500-11-1.500-16 0 1.500-5 1.500-10 0-15Z",
  puzzle: "M4 8h4.500a2 2 0 1 1 4 0H17v4a2 2 0 1 1 0 4v4H4v-4.500a2 2 0 1 0 0-4Z",
  key: "M8 11.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7ZM10.500 10.500l2 2M12 12h8v8h-8z",
  bag: "M5 9h14v11H5zM8.500 12V7.500a3.500 3.500 0 0 1 7 0V12",
  mouse: "M3.500 8h13v11h-13zM19 5.500a2 2 0 0 1 2 2v2.500a2 2 0 0 1-4 0V7.500a2 2 0 0 1 2-2Z",
  shirt: "M9 4 3.500 7l1.700 4L7.500 10v10h9V10l2.300 1 1.700-4L15 4c-.6 1.700-1.700 2.500-3 2.500S9.600 5.700 9 4Z",
  frame: "M4 4h16v16H4zM7.500 7.500h9v9h-9z",
  canvas: "M4 6.500 16.500 5v14L4 17.500zM16.500 5 20 7v10l-3.500 2",
  card: "M3.500 6.500h17v11h-17zM7 11h5M7 14h3M16.500 10.500h.01",
  poster: "M6 3.500h12v17H6zM9 8h6M9 11.500h6M9 15h3",
  banner: "M3.500 4v16M20.500 4v16M3.500 7c5.500 1.500 11.500 1.500 17 0v7.500c-5.500 1.500-11.500 1.500-17 0",
  tarp: "M4 6h16v12H4zM6.500 8.500h.01M17.500 8.500h.01M6.500 15.500h.01M17.500 15.500h.01",
  copy: "M8 8h12v12H8zM16 8V4H4v12h4",
  laminate: "M3.500 5h17v14h-17zM6.500 8h11v8h-11z",
  calendar: "M4 6.500h16V20H4zM4 11h16M8 4v4M16 4v4",
  postcard: "M3.500 6h17v12h-17zM12 9v6M15 14.500h3M15.500 9h2.500v2.500h-2.500z",
  wedding: "M3.500 7h17v12h-17zM3.500 7.500 12 14l8.500-6.500",
  redpacket: "M6.500 3.500h11v17h-11zM6.500 7c3.500 2.500 7.500 2.500 11 0M12 12.500v3M10.500 14h3",
  poker: "M8.500 5h10.500v15H8.500zM5 7l3.500-1M5 7l2.500 11M13.700 10c1 1.300 2 2 2 3.100 0 1.500-1.600 1.500-2 .5-.4 1-2 1-2-.5 0-1.100 1-1.800 2-3.100Z"
};
const icon = (k) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[k] || ICONS.photo}"/></svg>`;

/* ---------- 店家資料套用到頁面 ---------- */

function applyConfig() {
  $$("[data-c]").forEach((e) => { e.textContent = CONFIG[e.dataset.c]; });
  const set = (s, href, text) => $$(s).forEach((e) => { e.href = href; if (text) e.textContent = text; });
  set("[data-tel-land]", CONFIG.landlineTel, CONFIG.landlineDisplay);
  set("[data-tel-mob]", CONFIG.mobileTel, CONFIG.mobileDisplay);
  set("[data-tel]", CONFIG.landlineTel);
  set("[data-map]", encodeURI(decodeURI(CONFIG.googleMapsUrl)));
  set("[data-line-add]", CONFIG.lineAddUrl);
  set("[data-food]", CONFIG.food.url);
  set("[data-line-general]", buildLineMessage("您好，我想詢問官網上沒有列出的品項，謝謝！"));
  set("[data-line-id]", buildLineMessage("您好，我想詢問證件照，謝謝！"));
  $$("[data-img]").forEach((e) => { const s = CONFIG.images[e.dataset.img]; e.hidden = !s; if (s && e.getAttribute("src") !== s) e.src = s; });
  set("[data-upload]", uploadUrl());
  // 上傳頁另開分頁：上傳到一半不會因為按上一頁而中斷
  $$("[data-upload]").forEach((e) => { e.target = isFilled(CONFIG.uploadUrl) ? "_blank" : ""; e.rel = "noopener"; });
  if (!onPhone) $$("[data-line-general],[data-line-id],[data-line-price],#mAsk").forEach((e) => { e.target = "_blank"; e.rel = "noopener"; });
  set("[data-line-price]", buildLineMessage("您好，我想詢問洗照片與客製印製的報價，謝謝！"));
  $("#hours").textContent = isFilled(CONFIG.businessHours) ? CONFIG.businessHours : "營業時間待更新";
  $$("[data-pickup]").forEach((e) => { e.textContent = CONFIG.food.pickup; });
  $("#sameDay").textContent = CONFIG.food.sameDay;
  $("#year").textContent = new Date().getFullYear();
}

/* ---------- 洗照片價格 ---------- */

function buildPrice() {
  const p = CONFIG.pricing, row = (n, v) => `<div><dt>${n}</dt><dd${typeof v === "number" ? "" : ' class="q"'}>${typeof v === "number" ? `<small>每張</small>$${v}` : v}</dd></div>`;
  $("#rates").innerHTML = row(`1–${p.bulkFrom - 1} 張`, p.unitPrice) + row(`${p.bulkFrom}–${p.quoteFrom - 1} 張`, p.bulkUnitPrice) + row(`${p.quoteFrom} 張以上，或 A4 沖印`, "專屬報價");
}

/* ---------- 23 項服務 ---------- */

const productSrc = (s) => "images/products/" + (/\.\w+$/.test(s.image) ? s.image : s.image + ".webp");

const pick = { cat: "全部", scene: null, all: false };
const match = (s, cat = pick.cat, scene = pick.scene) => (cat === "全部" || s.category.includes(cat)) && (!scene || s.scenes.includes(scene));

function buildServices() {
  $("#cats").innerHTML = CATEGORIES.map((c) => `<button type="button" data-v="${c}">${c}<small>${SERVICES.filter((s) => match(s, c, null)).length}</small></button>`).join("");
  $("#scenes").innerHTML = SCENES.map((c) => `<button type="button" data-v="${c}">${c}</button>`).join("");
  $("#cats").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; pick.cat = b.dataset.v; if (!SERVICES.some((s) => match(s))) pick.scene = null; pick.all = false; renderServices(); });
  $("#scenes").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b || b.disabled) return; pick.scene = pick.scene === b.dataset.v ? null : b.dataset.v; pick.all = false; renderServices(); });
  $("#more").addEventListener("click", () => { const i = $$(".tile").length; pick.all = true; renderServices(); $$(".tile")[i]?.focus({ preventScroll: true }); });
  $("#tiles").addEventListener("click", (e) => { const b = e.target.closest(".tile"); if (b) openModal(SERVICES[b.dataset.i], b); });
  matchMedia("(max-width:767px)").addEventListener("change", renderServices);
  renderServices();
}

function renderServices() {
  $$("#cats button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === pick.cat));
  $$("#scenes button").forEach((b) => { b.setAttribute("aria-pressed", b.dataset.v === pick.scene); b.disabled = !SERVICES.some((s) => match(s, pick.cat, b.dataset.v)); });
  const list = SERVICES.filter((s) => match(s));
  const LIMIT = 10, wide = pick.cat === "全部" && !pick.scene, cut = isMobile() && !pick.all && list.length > LIMIT + 2;
  $("#tiles").innerHTML = (cut ? list.slice(0, LIMIT) : list).map((s) => `
    <li${wide && s.big ? ' class="big-t"' : ""}><button class="tile" type="button" data-i="${SERVICES.indexOf(s)}" aria-haspopup="dialog">
      <span class="pic" data-p="${s.preview ? s.image : ""}">${s.seasonal ? '<span class="season">季節推薦</span>' : ""}<img src="${productSrc(s)}" width="880" height="660" loading="lazy" decoding="async" alt=""></span>
      <span class="t-n">${icon(s.icon)}${esc(s.name)}</span>
      <span class="t-d">${esc(s.description)}</span>
      <span class="t-u">適合：${esc(s.suitable)}</span>
    </button></li>`).join("");
  $("#more").hidden = !cut;
  $("#more").textContent = `再看其他 ${list.length - LIMIT} 項`;
  $("#count").textContent = `目前顯示 ${list.length} 項服務`;
  watchPreviews();
}

/* ---------- 商品彈窗 ---------- */

let modalFrom = null;
function openModal(s, from) {
  const m = $("#modal"); modalFrom = from;
  $("#mName").textContent = s.name;
  $("#mDesc").textContent = s.description;
  $("#mFit").textContent = s.suitable;
  const li = (a) => a.map((x) => `<li>${esc(x)}</li>`).join("");
  $("#mPrep").innerHTML = li(s.prepare);
  $("#mConf").innerHTML = li(s.confirm);
  $("#mAsk").href = productLink(s.name);
  $("#mImg").innerHTML = `<img src="${productSrc(s)}" width="880" height="660" alt="${esc(s.name)}示意圖">`;
  if (PHOTOS.length && s.preview) drawPreview(s.image, $("#mImg"));
  m.showModal();
  $(".m-in").scrollTop = 0; $(".m-body").scrollTop = 0;
}
function buildModal() {
  const m = $("#modal");
  $(".m-x").addEventListener("click", () => m.close());
  m.addEventListener("click", (e) => { if (e.target === m) m.close(); });
  m.addEventListener("close", () => { if (modalFrom?.isConnected) modalFrom.focus({ preventScroll: true }); });
}

/* ---------- 放進客人的照片（只在瀏覽器裡處理，不會送出） ---------- */

const PHOTOS = [];
const PREVIEW = { data: {}, wait: {}, add(k, v) { this.data[k] = v; this.wait[k]?.(v); } };
window.PREVIEW = PREVIEW;

const loadScript = (src) => new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
const engine = () => (engine.p ||= loadScript("js/preview.js"));
function previewData(k) {
  if (PREVIEW.data[k]) return Promise.resolve(PREVIEW.data[k]);
  return (previewData[k] ||= new Promise((ok, no) => { PREVIEW.wait[k] = ok; loadScript(`js/preview/${k}.js`).catch(no); }));
}

async function readPhoto(file) {
  let bmp;
  try { bmp = await createImageBitmap(file, { imageOrientation: "from-image" }); }
  catch {
    const url = URL.createObjectURL(file);
    try { bmp = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; }); } finally { setTimeout(() => URL.revokeObjectURL(url), 4000); }
  }
  const w = bmp.width || bmp.naturalWidth, h = bmp.height || bmp.naturalHeight, k = Math.min(1, 1600 / Math.max(w, h));
  const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
  c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height); bmp.close?.();
  return { canvas: c, w, h, url: c.toDataURL("image/jpeg", 0.86) };
}

async function addPhotos(files) {
  const msg = $("#tryMsg"), list = [...files].slice(0, 6);
  if (!list.length) return;
  msg.textContent = "正在讀取照片…";
  const got = await Promise.allSettled(list.map(readPhoto));
  const ok = got.filter((r) => r.status === "fulfilled").map((r) => r.value), bad = got.length - ok.length;
  if (ok.length) { PHOTOS.length = 0; PHOTOS.push(...ok); }
  msg.textContent = [files.length > 6 ? "最多放 6 張，已使用前 6 張。" : "", bad ? `有 ${bad} 張打不開，請改用 JPG 或 PNG。` : "", ok.length ? "已放進下方商品，客廳牆上的照片也換好了。" : ""].join("");
  refreshPhotos();
}

function refreshPhotos() {
  $("#thumbs").innerHTML = PHOTOS.map((p, i) => `<li role="img" aria-label="第 ${i + 1} 張照片" style="background-image:url(${p.url})"></li>`).join("");
  $("#pickText").textContent = PHOTOS.length ? "更換照片" : "選擇照片";
  $("#clearPick").hidden = !PHOTOS.length;
  $$(".pic canvas").forEach((c) => c.remove());
  $$(".pic img").forEach((i) => { i.style.opacity = ""; });
  watchPreviews();
  renderWall(); renderSize();
  window.STORY?.set(PHOTOS);
}

let io;
function watchPreviews() {
  io?.disconnect();
  if (!PHOTOS.length) return;
  io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); drawPreview(e.target.dataset.p, e.target); } }), { rootMargin: "300px" });
  $$(".pic").forEach((p) => { if (p.dataset.p) io.observe(p); });
}
async function drawPreview(k, box) {
  try {
    const [d] = await Promise.all([previewData(k), engine()]);
    const c = await window.composePreview(k, d, PHOTOS);
    if (!c || !box.isConnected || !PHOTOS.length) return;
    $("canvas", box)?.remove();
    c.setAttribute("aria-hidden", "true"); box.append(c);
    const i = $("img", box); if (i) i.style.opacity = 0;
  } catch (e) { console.warn("preview", k, e); }
}
function buildPicker() {
  const on = (input) => input.addEventListener("change", () => { addPhotos(input.files); input.value = ""; });
  on($("#pick"));
  $("#clearPick").addEventListener("click", () => { PHOTOS.length = 0; $("#tryMsg").textContent = ""; refreshPhotos(); $("#pick").focus(); });
  $("#sizeInfo").addEventListener("change", (e) => { if (e.target.type === "file") { addPhotos(e.target.files); } });
}

/* ---------- 證件照指南 ---------- */

// 人像圖中，頭頂與下巴的位置（比例）與中心線；沒有放人像時，畫簡單的人形輪廓
const FIG = CONFIG.idFigure.src
  ? { src: CONFIG.idFigure.src, w: CONFIG.idFigure.width, h: CONFIG.idFigure.height, top: CONFIG.idFigure.top, chin: CONFIG.idFigure.chin, cx: CONFIG.idFigure.center }
  : { src: "", w: 1000, h: 1250, top: 0.092, chin: 0.572, cx: 0.5 };
const figure = () => FIG.src
  ? `<image href="${FIG.src}" width="${FIG.w}" height="${FIG.h}"/>`
  : `<path d="M-160 2400V1080C-120 900 180 868 330 800C382 776 398 742 398 690V560H602V690C602 742 618 776 670 800C820 868 1120 900 1160 1080V2400Z" fill="#a9beb1"/><path d="M500 115C650 115 734 236 728 400C722 566 622 715 500 715C378 715 278 566 272 400C266 236 350 115 500 115Z" fill="#d6e1d8"/>`;

function idDrawing(frames, display) {
  // display：圖實際顯示的寬度。用它換算字級，兩張並排時文字才不會變太小。
  const U = 62, n = frames.length, inner = frames.reduce((a, f) => a + f.w * U, 0), H = Math.max(...frames.map((f) => f.h)) * U;
  const g0 = frames[0].headMin ? 82 : 56, r0 = frames[n - 1].headMin ? 40 : 12;
  const k = Math.max(0.72, inner / (display - 38 - r0 - g0 * (n - 1))), gap = g0 * k, padT = 28 * k, padL = 38 * k, padB = 42 * k, padR = r0 * k;
  const total = inner + gap * (n - 1) + padL + padR, fs = 14 * k, line = 'stroke="#5b7067" fill="none"';
  let x = padL, out = "";
  for (const f of frames) {
    const w = f.w * U, h = f.h * U, y = padT + (H - h), mid = x + w / 2;
    const head = f.headMin ? (f.headMin + f.headMax) / 2 : f.h * 0.66;
    const px = ((FIG.chin - FIG.top) * FIG.h) / head;           // 每公分在人像圖裡是幾像素
    const cw = f.w * px, ch = f.h * px, above = (f.h - head) * 0.44;
    const cy = FIG.top * FIG.h - above * px, y1 = y + above * U, y2 = y1 + head * U, b = padT + H + 12 * k, l = x - 12 * k;
    out += `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${FIG.cx * FIG.w - cw / 2} ${cy} ${cw} ${ch}" preserveAspectRatio="xMidYMid slice"><rect x="${-FIG.w}" y="${-FIG.h}" width="${FIG.w * 3}" height="${FIG.h * 3}" fill="#fff"/>${figure()}</svg><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#8ba396" stroke-width="${k}"/>
      <path d="M${x} ${b - 4 * k}v${8 * k}M${x + w} ${b - 4 * k}v${8 * k}M${x} ${b}h${w}M${l - 4 * k} ${y}h${8 * k}M${l - 4 * k} ${y + h}h${8 * k}M${l} ${y}v${h}" ${line} stroke-width="${k}"/>
      <text x="${mid}" y="${b + 20 * k}" text-anchor="middle" font-size="${fs}" fill="#17382f">${f.w} cm</text>
      <text x="${l - 10 * k}" y="${y + h / 2}" text-anchor="middle" font-size="${fs}" fill="#17382f" transform="rotate(-90 ${l - 10 * k} ${y + h / 2})">${f.h} cm</text>
      <text x="${mid}" y="${y - 9 * k}" text-anchor="middle" font-size="${fs * 0.95}" fill="#52665d">${f.label}</text>`;
    if (f.headMin) out += `<path d="M${x} ${y1}H${x + w + 11 * k}M${x} ${y2}H${x + w + 11 * k}" stroke="#a5731d" stroke-width="${k}" stroke-dasharray="${4 * k} ${4 * k}" fill="none"/>
      <path d="M${x + w + 8 * k} ${y1}V${y2}" stroke="#a5731d" stroke-width="${k}"/><text x="${x + w + 20 * k}" y="${(y1 + y2) / 2}" text-anchor="middle" font-size="${fs}" font-weight="500" fill="#85590f" transform="rotate(90 ${x + w + 20 * k} ${(y1 + y2) / 2})" dominant-baseline="middle">${f.headMin}–${f.headMax} cm</text>`;
    x += w + gap;
  }
  return `<svg viewBox="0 0 ${total} ${H + padT + padB}" role="img" aria-label="${frames.map((f) => `${f.label} ${f.w} × ${f.h} 公分`).join("；")}">${out}</svg>`;
}

function buildId() {
  const tabs = $("#idTabs");
  let cur = 0;
  tabs.innerHTML = ID_GUIDE.map((g, i) => `<button type="button" role="tab" id="idt${i}" aria-controls="idPanel">${g.tab}</button>`).join("");
  const show = (i, focus) => {
    cur = i;
    const g = ID_GUIDE[i], li = (a) => `<ul>${a.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;
    $$("button", tabs).forEach((b, j) => { b.setAttribute("aria-selected", i === j); b.tabIndex = i === j ? 0 : -1; if (i === j && focus) { b.focus(); b.scrollIntoView({ block: "nearest", inline: "center" }); } });
    $("#idPanel").setAttribute("aria-labelledby", "idt" + i);
    $("#idPanel").innerHTML = `<div class="idd"></div>
      <div class="idt"><h3>${g.title}</h3><dl><dt>標準尺寸</dt><dd>${esc(g.size)}</dd><dt>背景要求</dt><dd>${esc(g.background)}</dd><dt>容易重拍</dt><dd>${li(g.mistakes)}</dd><dt>拍攝提醒</dt><dd>${li(g.tips)}</dd></dl>
      <p class="fine">${ID_NOTICE}${g.source.length ? `<br>官方說明：${g.source.map((s) => `<a href="${s.url}" target="_blank" rel="noopener">${s.text}</a>`).join("")}` : ""}</p></div>`;
    draw();
  };
  const draw = () => { const box = $("#idPanel .idd"), cs = getComputedStyle(box); box.innerHTML = idDrawing(ID_GUIDE[cur].frames, box.clientWidth - parseFloat(cs.paddingLeft) * 2); };
  let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(draw, 160); });
  tabs.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) show($$("button", tabs).indexOf(b)); });
  tabs.addEventListener("keydown", (e) => {
    const n = ID_GUIDE.length, i = $$("button", tabs).findIndex((b) => b.getAttribute("aria-selected") === "true");
    const to = { ArrowRight: (i + 1) % n, ArrowLeft: (i + n - 1) % n, Home: 0, End: n - 1 }[e.key];
    if (to != null) { e.preventDefault(); show(to, true); }
  });
  show(0);
}

/* ---------- 尺寸比例牆 ---------- */

// 客廳照片涵蓋 280 × 175 公分的牆面；[左, 上] 是每張在牆上的位置（公分，從左上角算起）
const ROOM = [280, 175], WALL = { "c2": [32, 10], "c1": [99, 10], "a4": [99, 49], "4x6": [32, 59], "3x5": [55, 59] };
let sizeId = "4x6";
const sizeOf = () => SIZES.find((s) => s.id === sizeId);
const srcOf = (s) => { const i = SIZES.indexOf(s); return PHOTOS.length ? PHOTOS[i % PHOTOS.length] : { url: `images/samples/${s.photo}.jpg`, w: 1500, h: 1000, sample: true }; };

function renderWall() {
  const wall = $("#wall"), order = ["c2", "c1", "a4", "4x6", "3x5"];
  if (!wall.children.length) {
    wall.innerHTML = order.map((id) => {
      const s = SIZES.find((x) => x.id === id), [x, y] = WALL[id], [w, h] = s.cm;
      return `<button type="button" class="print${s.canvas ? " cv" : ""}" data-id="${id}" aria-label="${s.name}，${s.label}" style="--x:${x / ROOM[0] * 100}%;--y:${y / ROOM[1] * 100}%;--w:${w / ROOM[0] * 100}%;--a:${w}/${h};--bd:${s.canvas ? 0 : "4.5%"};--ls:${ROOM[0] / w * 100}% ${ROOM[1] / h * 100}%;--lp:${x / (ROOM[0] - w) * 100}% ${y / (ROOM[1] - h) * 100}%"><i><u></u></i><span>${s.name.replace("無框畫 ", "")}</span></button>`;
    }).join("");
    wall.addEventListener("click", (e) => { const b = e.target.closest(".print"); if (b) { sizeId = b.dataset.id; renderWall(); renderSize(); } });
  }
  $$(".print", wall).forEach((b) => { b.setAttribute("aria-pressed", b.dataset.id === sizeId); $("i", b).style.setProperty("--img", `url(${new URL(srcOf(SIZES.find((s) => s.id === b.dataset.id)).url, location.href).href})`); });
}

function renderSize() {
  const s = sizeOf(), p = srcOf(s), portrait = p.h > p.w;
  const [L, S] = s.cm, tw = portrait ? S : L, th = portrait ? L : S;            // 照片直的，就用直的紙
  const k = Math.min(p.w / tw, p.h / th), cw = (tw * k) / p.w, ch = (th * k) / p.h; // 會被印出來的範圍
  const cut = Math.round((1 - cw * ch) * 100), ppi = Math.round(k * 2.54);
  const grade = ppi >= 240 ? "細節清楚。" : ppi >= 150 ? "一般觀看距離可以接受。" : "可能看得出顆粒，建議先請門市看過檔案。";
  const l = ((1 - cw) / 2) * 100, t = ((1 - ch) / 2) * 100;
  $("#sizeInfo").innerHTML = `<div>
    <div><h3>${s.name}</h3><p class="cm">${s.label}</p>
    <ul>${s.fit.map((x) => `<li>${esc(x)}</li>`).join("")}</ul><p class="n">${esc(s.note)}</p></div>
    <div class="c2">
      <div class="crop"><img src="${p.url}" alt=""><b style="left:${l}%;top:${t}%;width:${cw * 100}%;height:${ch * 100}%"><img src="${p.url}" alt="" style="width:${100 / cw}%;left:${-l / cw}%;top:${-t / ch}%"></b></div>
      <p class="q">${cut < 2 ? "比例幾乎相同，整張都會印出來。" : `框線內會印出來，大約裁掉 <b>${cut}%</b>。`}${p.sample ? "" : `<br>您的照片 <b>${p.w} × ${p.h}</b>，印成這個尺寸約 <b>${ppi} ppi</b>，${grade}`}</p>
      <label class="btn btn-line btn-s"><input type="file" accept="image/*" multiple aria-label="用自己的照片試看尺寸">${p.sample ? "用自己的照片試看" : "換一批照片"}</label>
      <p class="fine">${p.sample ? "照片只在這台裝置上預覽，不會上傳。" : "清晰度是依像素換算的參考值，實際以門市確認為準。"}</p>
    </div></div>`;
}

/* ---------- 常見問題 ---------- */

function buildFaq() {
  $("#faq").innerHTML = FAQ.map((f, i) => `<div><h3><button type="button" aria-expanded="false" aria-controls="fa${i}">${esc(f.q)}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button></h3><div class="a" id="fa${i}" hidden><p>${esc(f.a)}</p>${f.link ? `<a href="${f.link.href}">${f.link.text}</a>` : ""}</div></div>`).join("");
  $("#faq").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; const on = b.getAttribute("aria-expanded") !== "true"; b.setAttribute("aria-expanded", on); $("#" + b.getAttribute("aria-controls")).hidden = !on; });
}

/* ---------- 其他 ---------- */

let toastTimer;
function toast(text) { const t = $("#toast"); t.textContent = text; t.classList.add("on"); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("on"), 2200); }

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* 舊瀏覽器或非 https */ }
  const a = document.createElement("textarea"); a.value = text; a.style.cssText = "position:fixed;opacity:0"; document.body.append(a); a.select();
  let ok = false; try { ok = document.execCommand("copy"); } catch { /* 無法複製 */ } a.remove(); return ok;
}

function buildMisc() {
  const btn = $(".menu-btn"), menu = $("#menu");
  const toggle = (on) => { menu.classList.toggle("on", on); btn.setAttribute("aria-expanded", on); btn.textContent = on ? "關閉" : "選單"; };
  btn.addEventListener("click", () => toggle(!menu.classList.contains("on")));
  menu.addEventListener("click", (e) => { if (e.target.closest("a")) toggle(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && menu.classList.contains("on")) { toggle(false); btn.focus(); } });
  document.addEventListener("click", (e) => { if (menu.classList.contains("on") && !e.target.closest(".nav")) toggle(false); });
  $("#copyId").addEventListener("click", async (e) => { const b = e.currentTarget; toast((await copyText(CONFIG.lineId)) ? "LINE ID 已複製" : `請手動複製：${CONFIG.lineId}`); b.focus({ preventScroll: true }); });
}

applyConfig();
buildPrice();
buildServices(); buildModal(); buildPicker();
buildId();
renderWall(); renderSize();
buildFaq(); buildMisc();
