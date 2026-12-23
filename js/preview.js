/* 把客人的照片合成到商品示意圖上（只有選了照片才會載入）
   每個商品有三張底圖疊在一起：印刷區全黑、印刷區全白、透明度。
   黑白兩張的差，就是照片受光的樣子。 */
"use strict";
window.composePreview = (() => {
  const W = 880, H = 660, cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const g = cv.getContext("webgl", { preserveDrawingBuffer: true, antialias: false, alpha: true, premultipliedAlpha: true });
  if (!g) return async () => null;                       // 沒有 WebGL 就保留原本的示意圖

  const prog = (v, f) => {
    const p = g.createProgram();
    for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(x)); g.attachShader(p, x); }
    g.bindAttribLocation(p, 0, "a"); g.bindAttribLocation(p, 1, "b"); g.linkProgram(p); return p;
  };
  // 1. 照片貼到商品表面（透視正確）
  const pMesh = prog("attribute vec3 a;attribute vec2 b;varying vec2 u;void main(){u=b;gl_Position=vec4(a.xy*a.z,0.,a.z);}",
    "precision highp float;varying vec2 u;uniform sampler2D t;uniform vec2 s;void main(){gl_FragColor=vec4(texture2D(t,(u-.5)*s+.5).rgb,1.);}");
  // 2. 與明暗合成
  const pMix = prog("attribute vec3 a;varying vec2 u;void main(){u=a.xy*.5+.5;gl_Position=vec4(a.xy,0.,1.);}",
    "precision highp float;varying vec2 u;uniform sampler2D t,m;void main(){float y=u.y/3.;vec3 a=pow(texture2D(m,vec2(u.x,y+.66667)).rgb,vec3(2.2)),b=pow(texture2D(m,vec2(u.x,y+.33333)).rgb,vec3(2.2));float k=texture2D(m,vec2(u.x,y)).g;vec4 p=texture2D(t,u);vec3 c=mix(vec3(.18),pow(p.rgb,vec3(2.2)),p.a);vec3 v=pow(a+max(b-a,0.)*c,vec3(1./2.2));gl_FragColor=vec4(clamp(v,0.,1.)*k,k);}");
  const tex = (src, flip) => {
    const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, flip);
    g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src);
    for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v);
    return t;
  };
  const SS = 2, layer = g.createTexture(); g.bindTexture(g.TEXTURE_2D, layer);
  g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, W * SS, H * SS, 0, g.RGBA, g.UNSIGNED_BYTE, null);
  for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v);
  const fbo = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, fbo); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, layer, 0);
  const buf = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, buf); g.enableVertexAttribArray(0);
  const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

  // 商品上的照片可能很小，先縮到合適大小，避免鋸齒
  const small = (p) => {
    if (p.small) return p.small;
    let c = p.canvas;
    while (Math.max(c.width, c.height) > 1000) { const d = document.createElement("canvas"); d.width = Math.max(1, c.width >> 1); d.height = Math.max(1, c.height >> 1); const x = d.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(c, 0, 0, d.width, d.height); c = d; }
    return (p.small = c);
  };

  let queue = Promise.resolve();
  const job = async (d, photos) => {
    const base = d.el || (d.el = await load(d.img));
    if (!photos.length) return null;
    const list = photos.slice(), T = list.map((p) => tex(small(p), true));
    g.bindFramebuffer(g.FRAMEBUFFER, fbo); g.viewport(0, 0, W * SS, H * SS); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT);
    g.useProgram(pMesh); g.enableVertexAttribArray(1);
    d.p.forEach((q, n) => {
      const i = (q.same ? 0 : n) % list.length, a = q.a, b = list[i].w / list[i].h, v = [], R = q.nx + 1, at = (x, y) => { const k = (y * R + x) * 3; v.push(q.v[k], q.v[k + 1], q.v[k + 2], x / q.nx * (q.u1 - q.u0) + q.u0, y / q.ny * (q.v1 - q.v0) + q.v0); };
      for (let y = 0; y < q.ny; y++) for (let x = 0; x < q.nx; x++) { at(x, y); at(x + 1, y); at(x, y + 1); at(x, y + 1); at(x + 1, y); at(x + 1, y + 1); }
      g.bufferData(g.ARRAY_BUFFER, new Float32Array(v), g.STREAM_DRAW);
      g.vertexAttribPointer(0, 3, g.FLOAT, false, 20, 0); g.vertexAttribPointer(1, 2, g.FLOAT, false, 20, 12);
      g.bindTexture(g.TEXTURE_2D, T[i]); g.uniform2f(g.getUniformLocation(pMesh, "s"), a > b ? 1 : a / b, a > b ? b / a : 1);
      g.drawArrays(g.TRIANGLES, 0, v.length / 5);
    });
    const m = tex(base, true);
    g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, W, H); g.useProgram(pMix); g.disableVertexAttribArray(1);
    g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), g.STREAM_DRAW); g.vertexAttribPointer(0, 3, g.FLOAT, false, 0, 0);
    g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, m); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, layer);
    g.uniform1i(g.getUniformLocation(pMix, "t"), 0); g.uniform1i(g.getUniformLocation(pMix, "m"), 1); g.drawArrays(g.TRIANGLES, 0, 3);
    [m, ...T].forEach((t) => g.deleteTexture(t));
    const out = document.createElement("canvas"); out.width = W; out.height = H; out.getContext("2d").drawImage(cv, 0, 0); return out;
  };
  return (k, d, photos) => (queue = queue.catch(() => { }).then(() => job(d, photos)));
})();
