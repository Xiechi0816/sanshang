/* 三上照相館｜越南小吃 #food、門市資訊 #store 的動態
   沒有這支程式，兩個區塊照樣完整顯示；這裡只加動畫、標出今天、把營業時間跟 config.js 對齊。
   只動 transform 和 opacity。設定「減少動態效果」時不播動畫。 */
(() => {
  "use strict";
  const food = document.getElementById("food"), store = document.getElementById("store");
  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches, canWatch = "IntersectionObserver" in window;
  const watch = (els, fn, opt) => { const io = new IntersectionObserver((list) => list.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); fn(e.target); } }), opt); els.forEach((e) => io.observe(e)); };
  const loaded = (img, fn) => { if (img.complete && img.naturalWidth) return fn(); const go = () => { clearTimeout(t); fn(); }, t = setTimeout(go, 6000); img.addEventListener("load", go, { once: true }); img.addEventListener("error", go, { once: true }); };

  /* 餐桌 */
  if (food && canWatch) {
    const dishes = [...food.querySelectorAll(".f-dish")];
    food.classList.add("f-js", "f-far");
    watch([food], () => food.classList.remove("f-far"), { rootMargin: "1400px 0px" });
    // 盤子的圖載好，才連同影子和標籤一起放上桌
    const serve = (d) => loaded(d.querySelector(".f-pl"), () => d.classList.add("on"));
    watch(dishes, serve, { rootMargin: calm ? "600px 0px" : "0px 0px -14% 0px" });
    addEventListener("shotall", () => { food.classList.remove("f-far"); dishes.forEach(serve); });

    // 前景的葉子離鏡頭近，捲動時跑得比桌面快
    // （手機不做：跟著手指算位置反而會抖）
    if (!calm && !matchMedia("(pointer:coarse),(max-width:767px)").matches) {
      const leaves = [...food.querySelectorAll(".f-fore img")].map((el) => ({ el, p: +el.dataset.p || 0.4, mid: 0 }));
      let near = false, queued = false;
      const measure = () => { const top = food.getBoundingClientRect().top; leaves.forEach((l) => { l.el.style.transform = ""; const r = l.el.getBoundingClientRect(); l.mid = r.top - top + l.el.offsetHeight / 2; }); };
      const move = () => { queued = false; const top = food.getBoundingClientRect().top, vh = innerHeight; leaves.forEach((l) => { const d = top + l.mid - vh / 2; if (Math.abs(d) < vh * 1.4) l.el.style.transform = `translate3d(0,${(d * l.p * 0.55).toFixed(1)}px,0) rotate(${(d * l.p * 0.02).toFixed(2)}deg)`; }); };
      const ask = () => { if (near && !queued) { queued = true; requestAnimationFrame(move); } };
      new IntersectionObserver((e) => { near = e[0].isIntersecting; if (near) { measure(); ask(); } }, { rootMargin: "200px 0px" }).observe(food);
      addEventListener("scroll", ask, { passive: true });
      addEventListener("resize", () => { if (near) { measure(); ask(); } });
    }
  }

  if (!store) return;
  /* 招牌：先閃兩下，再穩定亮著 */
  if (canWatch && !calm) {
    const lamp = store.querySelector(".s-on");
    // 等第一次排版完再量，免得逼瀏覽器多排一次
    requestAnimationFrame(() => {
      if (store.getBoundingClientRect().top <= innerHeight * 0.7) return;
      store.classList.add("s-dark");
      const light = () => loaded(lamp, () => { store.classList.remove("s-dark"); store.classList.add("s-light"); });
      watch([store.querySelector(".s-head")], light, { threshold: 0.6 });
      addEventListener("shotall", light);
    });
  }
  /* 只有週日才提醒「今天公休」（台灣時間）。平日可能遇到國定假日，不寫死有沒有開 */
  const today = store.querySelector("#today");
  const mark = () => {
    const sun = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Taipei", weekday: "short" }).format(new Date()) === "Sun";
    today.textContent = sun ? "今天週日，公休" : ""; today.hidden = !sun || typeof CONFIG === "undefined" || !/週日公休/.test(CONFIG.businessHours || "");
  };
  mark(); document.addEventListener("visibilitychange", () => { if (!document.hidden) mark(); });
})();
