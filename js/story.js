/* 首頁開場：照片在牆前飄 → 往下捲，自己排整齊 → 裝進相片袋
   不使用任何套件。沒有 WebGL2 時會改顯示一張靜態圖；系統設定「減少動態」時畫面不會自己動。 */
"use strict";
(() => {
  const box = document.querySelector("#story"), stage = box && box.querySelector(".stage"), cv = document.querySelector("#fly"), bk = document.querySelector("#flyBack");
  if (!box) return;
  const calm = matchMedia("(prefers-reduced-motion:reduce)");
  const g = cv.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: true, powerPreference: "high-performance" });
  if (!g || !window.STORY_PHOTOS) { box.classList.add("plain"); return; }
  const b2 = bk.getContext("2d");
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ss = (x) => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); }, rnd = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };

  /* ---- 著色器 ---- */
  const make = (v, f) => { const p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const x = g.createShader(t); g.shaderSource(x, "#version 300 es\nprecision highp float;" + s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(x)); g.attachShader(p, x); } g.bindAttribLocation(p, 0, "a"); g.linkProgram(p); const u = {}; for (let i = 0; i < g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i++) { const n = g.getActiveUniform(p, i).name; u[n] = g.getUniformLocation(p, n); } return { p, u }; };
  const CAM = "const float D=16.;uniform vec2 view;vec4 cam(vec3 q){float w=D-q.z;return vec4(q.x*D/view.x,q.y*D/view.y,-q.z/20.*w,w);}";
  // 相紙：沿著斜斜的軸彎曲，法線跟著算
  const paper = make(CAM + "in vec2 a;uniform vec3 pos;uniform mat3 rot;uniform vec2 size;uniform vec2 bend;out vec2 u;out vec3 n,wp;void main(){u=a*.5+.5;vec2 l=a*size*.5;vec2 ax=vec2(cos(bend.y),sin(bend.y));float s=dot(l,ax);float z=bend.x*s*s-bend.x*.22*size.x*size.x*.25;vec3 q=vec3(l,z);float d=2.*bend.x*s;n=rot*normalize(vec3(-d*ax,1.));wp=pos+rot*q;gl_Position=cam(wp);}",
    "in vec2 u;in vec3 n,wp;uniform sampler2D t;uniform vec2 size,crop;uniform float gloss,haze;out vec4 o;void main(){vec3 N=normalize(n);vec3 V=normalize(vec3(0,0,16)-wp);bool back=dot(N,V)<0.;if(back)N=-N;vec2 b=vec2(.055)/size;vec2 k=(u-b)/(1.-2.*b);vec3 c=vec3(.985,.985,.975);if(!back&&k.x>0.&&k.y>0.&&k.x<1.&&k.y<1.)c=texture(t,(k-.5)*crop+.5).rgb;else if(back)c=vec3(.93,.94,.95);vec3 L=normalize(vec3(-.45,.75,.9));float df=max(dot(N,L),0.);vec3 R=reflect(-V,N);float sp=smoothstep(.86,.995,dot(R,normalize(vec3(-.30,.62,.92))))*.30+smoothstep(.80,.97,dot(R,normalize(vec3(.75,.10,.70))))*.10;vec3 lit=c*(.72+.36*df);lit+=sp*gloss*(back?.25:1.);o=vec4(mix(min(lit,1.),vec3(.83,.88,.83),haze),1.);}");
  // 影子：邊緣越離開紙面越模糊
  const shade = make(CAM + "in vec2 a;uniform vec3 pos;uniform mat3 rot;uniform vec2 size;uniform float soft;out vec2 l;void main(){vec2 h=size*.5+soft;l=a*h;vec3 q=rot*vec3(l,0.);gl_Position=cam(vec3(pos.xy+q.xy,pos.z));}",
    "in vec2 l;uniform vec2 size;uniform float soft,dark;out vec4 o;void main(){vec2 d=abs(l)-size*.5;vec2 e=smoothstep(soft,-soft,d);o=vec4(.04,.11,.08,1.)*e.x*e.y*dark;}");
  // 相片袋
  const flat = make(CAM + "in vec2 a;uniform vec3 pos;uniform vec2 size;out vec2 u;void main(){u=a*.5+.5;gl_Position=cam(pos+vec3(a*size*.5,0.));}", "in vec2 u;uniform sampler2D t;out vec4 o;void main(){o=texture(t,u);if(o.a<.01)discard;}");

  /* ---- 網格 ---- */
  const NX = 14, NY = 8, v = []; for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { const p = (i, j) => v.push(i / NX * 2 - 1, j / NY * 2 - 1); p(x, y); p(x + 1, y); p(x, y + 1); p(x, y + 1); p(x + 1, y); p(x + 1, y + 1); }
  const buf = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, buf); g.bufferData(g.ARRAY_BUFFER, new Float32Array(v), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
  const quad = (n) => g.drawArrays(g.TRIANGLES, 0, n || v.length / 2);

  /* ---- 貼圖 ---- */
  const aniso = g.getExtension("EXT_texture_filter_anisotropic");
  const tex = (src) => { const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); if (aniso) g.texParameterf(g.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4); return { t, r: (src.naturalWidth || src.width) / (src.naturalHeight || src.height) }; };
  const load = (s) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = s; });

  // 袋子用畫布畫：後片帶封口，前片印店名
  const PW = 900, bagTex = (front) => {
    const c = document.createElement("canvas"), H = front ? 1010 : 1290; c.width = PW; c.height = H; const x = c.getContext("2d"), R = 20;
    x.beginPath(); if (front) x.roundRect(6, 6, PW - 12, H - 12, [6, 6, R, R]); else { x.moveTo(6, 270); x.lineTo(110, 40); x.quadraticCurveTo(124, 8, 160, 8); x.lineTo(PW - 160, 8); x.quadraticCurveTo(PW - 124, 8, PW - 110, 40); x.lineTo(PW - 6, 270); x.lineTo(PW - 6, H - 30); x.quadraticCurveTo(PW - 6, H - 8, PW - 30, H - 8); x.lineTo(30, H - 8); x.quadraticCurveTo(6, H - 8, 6, H - 30); x.closePath(); }
    x.save(); x.clip();
    let q = x.createLinearGradient(0, 0, PW * .6, H); if (front) { q.addColorStop(0, "#e7bd62"); q.addColorStop(.5, "#dcae4c"); q.addColorStop(1, "#cc9a37"); } else { q.addColorStop(0, "#cf9f3e"); q.addColorStop(.3, "#b98a2e"); q.addColorStop(1, "#9c7220"); } x.fillStyle = q; x.fillRect(0, 0, PW, H);
    for (let i = 0; i < 2600; i++) { const a = rnd(i, 1) * PW, b = rnd(i, 2) * H, l = 12 + rnd(i, 3) * 46; x.strokeStyle = rnd(i, 4) < .5 ? "rgba(255,255,255,.055)" : "rgba(120,70,0,.045)"; x.lineWidth = 1; x.beginPath(); x.moveTo(a, b); x.lineTo(a + l, b + (rnd(i, 5) - .5) * 5); x.stroke(); }
    if (front) {
      q = x.createLinearGradient(0, 0, 0, 46); q.addColorStop(0, "rgba(255,255,255,.75)"); q.addColorStop(.16, "rgba(255,255,255,.25)"); q.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = q; x.fillRect(0, 0, PW, 46);
      x.strokeStyle = "rgba(140,80,0,.26)"; x.lineWidth = 2; x.setLineDash([]); x.strokeRect(40, -20, PW - 80, H - 20);
      x.fillStyle = "#1b463b"; x.beginPath(); x.roundRect(PW / 2 - 66, 300, 132, 132, 30); x.fill(); x.lineWidth = 13; [["#dcae4c", 318, 0], ["#b9cbbd", 343, 0], ["#fff", 369, 0]].forEach(([k], i) => { const w = [62, 44, 74][i], y = [342, 366, 392][i]; x.strokeStyle = k; x.beginPath(); x.moveTo(PW / 2 - w / 2, y); x.lineTo(PW / 2 + w / 2, y); x.stroke(); });
      x.fillStyle = "#17382f"; x.textAlign = "center"; x.font = '700 92px "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif'; if ("letterSpacing" in x) x.letterSpacing = "10px"; x.fillText("三上照相館", PW / 2 + 5, 572); x.font = '500 40px "Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif'; if ("letterSpacing" in x) x.letterSpacing = "4px"; x.fillText("高雄市三民區建工路442號", PW / 2 + 2, 648);
    } else { q = x.createLinearGradient(0, 240, 0, 520); q.addColorStop(0, "rgba(90,50,0,0)"); q.addColorStop(1, "rgba(90,50,0,.42)"); x.fillStyle = q; x.fillRect(0, 240, PW, H); x.strokeStyle = "rgba(255,255,255,.35)"; x.lineWidth = 2; x.beginPath(); x.moveTo(0, 268); x.lineTo(PW, 268); x.stroke(); }
    x.restore(); return c;
  };

  /* ---- 版面：依畫面比例決定 ---- */
  let W = 0, H = 0, dpr = 1, asp = 1, M = {}, N = 20;
  const layout = () => {
    const r = stage.getBoundingClientRect(); W = Math.round(r.width); H = Math.round(r.height); dpr = Math.min(devicePixelRatio || 1, W < 768 ? 1.75 : 1.6); if (W * H * dpr * dpr > 4.2e6) dpr = Math.sqrt(4.2e6 / (W * H));
    for (const c of [cv, bk]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); } asp = W / H;
    const hw = 5 * asp, tall = matchMedia("(max-aspect-ratio:19/20)").matches;
    if (tall) { N = 9; const cw = Math.min((2 * hw - .5) / 3, 2.05); M = { tall, hw, s: cw / 1.42, rx: hw * .92, rz: 3.2, ty: 2.75, cy: 1.35, cols: 3, rows: 3, gx: 0, gy: 1.75, dx: cw, dy: cw * .72, bx: 0, by: .25, bw: Math.min(hw * 1.32, 3.5) }; }
    else { N = 9; const k = clamp(hw / 8, .74, 1.12); M = { tall, hw, s: 1.36 * k, rx: hw * .92, rz: 4.3, ty: 2.45, cy: .72, cols: 3, rows: 3, gx: hw * .385, gy: -.3, dx: Math.min(hw * 1.06 / 3, 3.0), dy: Math.min(hw * 1.06 / 3, 3.0) * .72, bx: hw * .38, by: -1.0, bw: 4.1 * Math.min(1, k * 1.04) }; }
    fit();
  };

  // 照片圈的高低：最下面那張不能壓到店址和按鈕，最上面那張不能被選單切掉
  const side = box.querySelectorAll(".st-side"), title = box.querySelector(".st-title"), up = (px) => 5 - px / H * 10;
  const fit = () => {
    if (M.tall) {
      M.gy = Math.max(M.gy, up(side[0].offsetTop) + .25 + M.dy * 1.5);
      const low = up(side[1].offsetTop) + .28; M.bw = Math.min(M.bw, (4.05 - low) / 1.5); M.by = low + M.bw * .561;
    }
    const e = box.querySelector(".st-lead"), floor = up(e.offsetTop), near = 16 / (16 - M.rz), c = .42 + M.s * .73 + (floor + .12) / near; M.ty = Math.min(M.ty, (4.7 - c) / 2); M.cy = M.ty + c;
    // 直式畫面：標題放在照片圈的正中央
    title.style.top = M.tall ? Math.max(66, (5 - M.cy) / 10 * H - title.offsetHeight / 2) + "px" : ""; title.style.marginTop = M.tall ? 0 : "";
    // 照片碰到標題就走到字的後面，字永遠看得清楚
    M.line = up(title.offsetTop + title.offsetHeight - parseFloat(getComputedStyle(title).fontSize) * .13);
  };
  const behind = (q) => q.k < .5 && (q.y + q.sc * (.5 * Math.abs(q.R[1]) + .334 * Math.abs(q.R[4]))) * 16 / (16 - q.z) > M.line;

  /* ---- 每張照片在每個階段的位置 ---- */
  const R3 = (yaw, pitch, roll) => { const a = Math.cos(yaw), b = Math.sin(yaw), c = Math.cos(pitch), d = Math.sin(pitch), e = Math.cos(roll), f = Math.sin(roll); return [a * e + b * d * f, c * f, -b * e + a * d * f, -a * f + b * d * e, c * e, b * f + a * d * e, b * c, -d, a * c]; };
  const place = (i, t, p, mx, my) => {
    const an = i / N * 6.28318 + t * .085 + p * 2.2 + rnd(i, 7) * .10, c = Math.cos(an), s = Math.sin(an), wob = t * (.5 + rnd(i, 1) * .5) + rnd(i, 2) * 6.28;
    // A 飄浮：繞著標題的一圈
    const tilt = M.tall ? -.05 : -.035, ax = c * M.rx * (1 + .06 * Math.sin(i * 2.3)), ay = -s * M.ty + (rnd(i, 3) - .5) * .55 + .14 * Math.sin(wob), az = s * M.rz;
    let x = ax * Math.cos(tilt) - ay * Math.sin(tilt) + mx * az * .10, y = M.cy + ax * Math.sin(tilt) + ay * Math.cos(tilt) + my * az * .07, z = az, yaw = -c * .62 + .28 * Math.sin(wob * .8) + mx * .22, pitch = .10 + .26 * Math.sin(wob * .63 + 1) - my * .16, roll = (rnd(i, 4) - .5) * .62 + .10 * Math.sin(wob * .7), bend = (.10 + .10 * rnd(i, 5)) * (rnd(i, 6) < .5 ? -1 : 1) + .055 * Math.sin(wob * 1.1), sc = M.s * 1.62;
    const go = clamp(p, 0, 1);
    // B 排整齊
    const k = ss((go - .10 - .12 * rnd(i, 8)) / .20);
    if (k > 0) {
      const col = i % M.cols, row = (i / M.cols) | 0, gx = M.gx + (col - (M.cols - 1) / 2) * M.dx, gy = M.gy - (row - (M.rows - 1) / 2) * M.dy, lift = Math.sin(k * Math.PI);
      x = mix(x, gx, k); y = mix(y, gy, k); z = mix(z, .02 + i * .002, k) + lift * 1.6; yaw = mix(yaw, 0, k); pitch = mix(pitch, 0, k); roll = mix(roll, 0, k) + lift * .25 * (rnd(i, 9) - .5); bend = mix(bend, .004, k); sc = mix(sc, M.dx * .93, k);
    }
    // C 裝袋：先飛到袋口上方，再滑進去；最後三張露出一截
    const o = N - 1 - i, st = .53 + .24 * (1 - (i / (N - 1))), h = clamp((go - st) / .17);
    if (h > 0) {
      const last = i < 3, a = ss(h / .60), d = ss((h - .50) / .50), bagH = M.bw * 1.122, mouth = M.by + bagH / 2, bs = M.bw * .80, fan = last ? (i - 1) * .13 : (rnd(i, 10) - .5) * .05;
      const tx = M.bx + (last ? (i - 1) * M.bw * .055 : 0), up = mouth + bs * .62 + .35, dn = last ? mouth + bs * (.10 + .05 * (i === 1)) : M.by - bagH * .12 + rnd(i, 11) * .2;
      x = mix(x, tx, a); y = mix(mix(y, up, a) + Math.sin(a * Math.PI) * .5, dn, d); z = mix(z, .10 + o * .012, a) + Math.sin(a * Math.PI) * 1.3 * (1 - d); roll = mix(roll, fan, a) + Math.sin(a * Math.PI) * .22; bend = mix(bend, .012, a) + Math.sin(a * Math.PI) * .07; pitch = Math.sin(a * Math.PI) * -.35; sc = mix(sc, bs, a);
    }
    return { x, y, z, R: R3(yaw, pitch, roll), Rf: R3(yaw * .4, pitch * .4, roll), bend, ang: .5 + rnd(i, 12) * .9, sc, k, h };
  };

  /* ---- 畫一格 ---- */
  let T = [], own = [], bagF, bagB, prog = 0, mx = 0, my = 0, tx = 0, ty = 0, t0 = 0, last = 0, on = false, raf = 0, ready = false;
  const target = () => { const r = box.getBoundingClientRect(), len = box.offsetHeight - H; return len > 40 ? clamp(-r.top / len) : 0; };
  const draw = (t) => {
    const S = []; for (let i = 0; i < N; i++) S.push({ i, ...place(i, t, prog, mx, my) });
    const free = prog < .40, view = [5 * asp, 5];
    g.viewport(0, 0, cv.width, cv.height); g.clearColor(0, 0, 0, 0); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.depthFunc(g.LEQUAL); g.enable(g.DEPTH_TEST);
    const tilt = ss((prog - .46) / .14), by = mix(-5 - M.bw * 1.5, M.by, tilt), bagH = M.bw * 1.122;
    const list = (L, plane, dark) => {
      g.useProgram(shade.p); g.uniform2fv(shade.u.view, view); g.depthMask(false); g.disable(g.DEPTH_TEST);
      for (const q of L) { if (q.h > .55) continue; const hgt = Math.max(0, q.z - plane), so = .05 + hgt * .13; g.uniform3f(shade.u.pos, q.x + .05 + hgt * .16, q.y - .06 - hgt * .24, plane); g.uniformMatrix3fv(shade.u.rot, false, q.Rf); g.uniform2f(shade.u.size, q.sc * .97, q.sc * .647); g.uniform1f(shade.u.soft, so); g.uniform1f(shade.u.dark, dark / (1 + hgt * .30) * (1 - clamp(q.h / .5))); quad(); }
      g.depthMask(true); g.enable(g.DEPTH_TEST);
    };
    const papers = (L) => { g.useProgram(paper.p); g.uniform2fv(paper.u.view, view); for (const q of L) { const s = (own.length ? own : T)[q.i % (own.length || T.length)]; g.uniform3f(paper.u.pos, q.x, q.y, q.z); g.uniformMatrix3fv(paper.u.rot, false, q.R); g.uniform2f(paper.u.size, q.sc, q.sc * .667); g.uniform2f(paper.u.bend, q.bend * 1.9 / q.sc, q.ang); g.uniform2f(paper.u.crop, s.r > 1.5 ? 1.5 / s.r : 1, s.r > 1.5 ? 1 : s.r / 1.5); g.uniform1f(paper.u.gloss, 1 - .8 * q.k); g.uniform1f(paper.u.haze, clamp((2.6 - q.z) / 6.5, 0, .5) * (1 - q.k)); g.bindTexture(g.TEXTURE_2D, s.t); quad(); } };
    const bag = (tx_, h, cy, z) => { g.useProgram(flat.p); g.uniform2fv(flat.u.view, view); g.uniform3f(flat.u.pos, M.bx, cy, z); g.uniform2f(flat.u.size, M.bw, h); g.bindTexture(g.TEXTURE_2D, tx_.t); quad(); };
    // 先畫標題後面的照片，複製到後層畫布
    b2.clearRect(0, 0, bk.width, bk.height);
    if (free) { const L = S.filter(behind).sort((a, b) => a.z - b.z); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); list(L, -5.4, .20); papers(L); b2.drawImage(cv, 0, 0); }
    g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    const F = (free ? S.filter((q) => !behind(q)) : S).sort((a, b) => a.z - b.z);
    if (tilt > 0) { g.useProgram(shade.p); g.uniform2fv(shade.u.view, view); g.disable(g.DEPTH_TEST); g.uniform3f(shade.u.pos, M.bx + .18, by - .28, -.02); g.uniformMatrix3fv(shade.u.rot, false, [1, 0, 0, 0, 1, 0, 0, 0, 1]); g.uniform2f(shade.u.size, M.bw * .97, bagH * .97); g.uniform1f(shade.u.soft, .42); g.uniform1f(shade.u.dark, .42); quad(); g.enable(g.DEPTH_TEST); bag(bagB, bagH * 1.277, by + bagH * .1385, .01); }
    list(F.filter((q) => q.h < .02), prog > .13 ? 0 : 0, .30); papers(F);
    if (tilt > 0) bag(bagF, bagH, by, .62);
  };

  const copy = [...box.querySelectorAll("[data-from]")].map((e) => ({ e, a: +e.dataset.from, b: +e.dataset.to })), sky = [...box.querySelectorAll(".sky i")];
  const words = () => {
    for (const { e, a, b } of copy) { const i = a <= 0 ? 1 : ss((prog - a) / .07), o = b >= 1 ? 0 : ss((prog - b) / .07), v = i * (1 - o); e.style.opacity = v.toFixed(3); e.style.transform = `translate3d(0,${((1 - i) * 36 - o * 36).toFixed(1)}px,0)`; e.style.visibility = v < .02 ? "hidden" : ""; }
    const ring = (e, v, at) => { e.style.visibility = v > 0 ? "visible" : "hidden"; e.style.clipPath = v >= 1 ? "none" : `circle(${(v * 120).toFixed(2)}% at ${at})`; };
    ring(sky[0], ss((prog - .48) / .16), M.tall ? "50% 100%" : "69% 100%");
    box.classList.toggle("deep", prog > .57);
  };
  const frame = (now) => {
    raf = 0; const gap = Math.min(.4, (now - last) / 1000 || .016), dt = Math.min(.05, gap); last = now; t0 += calm.matches ? 0 : dt;
    const k = 1 - Math.exp(-gap * 9), g1 = target(); prog = calm.matches || Math.abs(g1 - prog) < .0004 ? g1 : prog + (g1 - prog) * k; mx += (tx - mx) * k * .5; my += (ty - my) * k * .5;
    draw(t0); words();
    if (on && !document.hidden && (!calm.matches || Math.abs(g1 - prog) > .0004)) raf = requestAnimationFrame(frame);
  };
  const kick = () => { if (ready && !raf && on && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };

  addEventListener("scroll", kick, { passive: true }); document.addEventListener("visibilitychange", kick); calm.addEventListener("change", kick);
  addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { tx = e.clientX / innerWidth * 2 - 1; ty = 1 - e.clientY / innerHeight * 2; } }, { passive: true });
  new IntersectionObserver((e) => { on = e[e.length - 1].isIntersecting; kick(); }).observe(box); // 快速捲走又捲回時會一次收到好幾筆，以最後一筆為準
  new ResizeObserver(() => { const r = stage.getBoundingClientRect(); if (Math.round(r.width) !== W || Math.round(r.height) !== H) { layout(); if (ready) { draw(t0); words(); kick(); } } }).observe(stage);
  cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); ready = false; box.classList.add("plain"); });

  // 客人選了自己的照片，開場也換成那些照片
  window.STORY = { set(list) { own.forEach((x) => g.deleteTexture(x.t)); own = list.map((p) => { let c = p.canvas; const k = 960 / Math.max(c.width, c.height); if (k < 1) { const d = document.createElement("canvas"); d.width = c.width * k; d.height = c.height * k; d.getContext("2d").drawImage(c, 0, 0, d.width, d.height); c = d; } return tex(c); }); kick(); }, at: () => prog };

  document.fonts?.ready.then(() => { layout(); kick(); });
  layout(); words();
  Promise.all([Promise.all(window.STORY_PHOTOS.map(load)), Promise.race([document.fonts?.load('700 92px "Noto Sans TC"', "三上照相館") ?? 0, new Promise((r) => setTimeout(r, 1200))]).catch(() => 0)]).then(([im]) => { T = im.map(tex); bagB = tex(bagTex(false)); bagF = tex(bagTex(true)); ready = true; prog = target(); draw(0); words(); box.classList.add("live"); kick(); }).catch((e) => { console.warn("story", e); box.classList.add("plain"); });
})();
