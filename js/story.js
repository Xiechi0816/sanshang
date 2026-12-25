/* 三上富祥照相館｜開場動畫
   一台攝影機、一個 3D 場景，從頭到尾不切換畫面：
   會動的高雄港 → 按下快門，變成一張照片 → 排整齊、圈選 → 收攏、敲齊，疊成一疊
   自製 WebGL2，不使用任何套件。長度單位是公分，桌面在 z = 0，z 朝向鏡頭。
   對外介面：STORY.at() 目前進度 0–1；STORY.set(list) 換成客人的照片，傳空陣列恢復。
   照片和木紋在 story-photos.js；它還沒下載完時，水面會先動起來，文字停在第一段。 */
"use strict";
(() => {
  const box = document.querySelector(".story"); if (!box) return;
  const stage = box.querySelector(".stage"), cv = box.querySelector("canvas"), still = box.querySelector(".still"), page = box.querySelector(".words"), calm = matchMedia("(prefers-reduced-motion:reduce)");
  const give = () => { box.classList.remove("live", "sea"); box.classList.add("plain"); };
  window.STORY = { at: () => 0, set() {} };
  let g = null; try { g = cv.getContext("webgl2", { alpha: false, antialias: false, depth: true, stencil: false, powerPreference: "high-performance" }); } catch { /* 沒有 WebGL2 */ }
  if (!g) { give(); return; }

  const lite = matchMedia("(pointer:coarse)").matches;   // 手機、平板：葉影整片一起搖、解析度低一點、靜止時少畫幾格

  /* ---------- 小工具 ---------- */
  const { sin, cos, tan, exp, log, sqrt, abs, min, max, PI, floor, round, hypot } = Math, DEG = PI / 180;
  const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, t) => a + (b - a) * t, seg = (p, a, b) => clamp((p - a) / (b - a));
  const soft = (x) => x * x * (3 - 2 * x), ease = (x) => x * x * x * (x * (x * 6 - 15) + 10), out3 = (x) => 1 - (1 - x) ** 3;
  const rnd = (i, k) => { const s = sin(i * 127.1 + k * 311.7) * 43758.5453; return s - floor(s); };
  const mix3 = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)], add3 = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (v) => { const n = hypot(...v) || 1; return [v[0] / n, v[1] / n, v[2] / n]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

  /* ---------- 場景常數 ---------- */
  const PW = 15.2, PH = 10.2, EDGE = .38, IW = PW - 2 * EDGE, IH = PH - 2 * EDGE;   // 4×6 相紙與白邊
  const NAMES = ["harbor", "shiba", "cat", "mountain", "pagoda", "birthday", "sea", "balloon", "child"], N = NAMES.length;
  const SUN = unit([-.60, .46, .655]), FOV = 30 * DEG;

  /* ---------- 著色器 ---------- */
  const FRAME = `layout(std140) uniform Frame{mat4 VP;vec4 eye,fwd,sun,air,lens,pen0,pen1;vec4 cA[${N}],cU[${N}],cV[${N}],cK[${N}];};
#define L sun.xyz
#define HI eye.w
`;
  const LIGHT = `
uniform sampler2D gobo,noise;uniform int from;uniform vec4 sway;
const vec2 WD=vec2(.2402,.9707);                       // 窗牆的走向
float sq(float x){return x*x;}
float edge(float x){return smoothstep(-1.,1.,x);}
vec3 amb(){return mix(vec3(.475,.418,.368),vec3(.800,.775,.740),HI);}     // 環境光；結尾桌面提亮時跟著變亮
vec3 day(){return mix(vec3(.860,.765,.635),vec3(.360,.338,.305),HI);}     // 午後的太陽
// 窗格、近的葉影、遠的樹影；紙張離桌面越高，光影跟著平移
float pane(vec3 P){vec2 q=P.xy-L.xy/L.z*P.z;float t=air.z;
#ifdef LITE
 vec2 a=sway.xy,b=sway.zw,u=(q-air.xy)/150.+.5;
#else
 vec2 a=vec2(sin(t*.61+q.y*.045)+.5*sin(t*1.13+q.x*.08),cos(t*.47+q.x*.04)+.4*sin(t*.97+q.y*.07))*.0042,b=vec2(sin(t*.23+q.y*.02),cos(t*.19+q.x*.02))*.0133,u=(q-air.xy)/150.+.5;
#endif
 return sq(texture(gobo,u).r*texture(gobo,(q-lens.zw)/150.+.5+a).g*texture(gobo,u+b).b);}
// 上面的紙擋住多少光。x：太陽，邊緣清楚、會偏移；y：環境光，貼著紙邊的柔影
vec2 cover(vec3 P){float s=1.,a=1.;int n=int(air.w);
 for(int i=from;i<n;i++){vec3 d=cA[i].xyz-P;float dz=abs(d.z),rr=10.2+1.3*dz;vec2 far=d.xy-L.xy/L.z*d.z*.64;if(dot(far,far)>rr*rr)continue;   // 照片外接圓加上柔影能到的範圍
  vec3 U=cU[i].xyz,V=cV[i].xyz,M=cross(U,V);vec2 h=vec2(cU[i].w,cV[i].w);vec4 K=cK[i];
  float ln=dot(L,M),f=1.;if(ln<0.){M=-M;ln=-ln;f=-1.;}ln=max(ln,.08);float hp=dot(d,M);if(hp<-.6)continue;vec2 o=-vec2(dot(d,U),dot(d,V)),lo=vec2(dot(L,U),dot(L,V))/ln;
  vec2 m=clamp(o+lo*hp,-h,h);float ht=hp+f*(K.x*sq(dot(m,K.zw))+K.y*sq(dot(m,vec2(-K.w,K.z))));if(ht<.004)continue;
  vec2 e=(h-abs(o+lo*ht))/(.030+.052*ht);s*=1.-edge(e.x)*edge(e.y);
  e=(h-abs(o+lo*ht*.28))/(.10+.80*ht);float k=h.x*h.y;a*=1.-.70*edge(e.x)*edge(e.y)*k/(k+1.2*ht*ht);}
#ifndef NOPEN
 if(pen0.w>0.){float R=pen0.w;vec3 A=pen0.xyz,B=pen1.xyz-A,w=P-A;float b=dot(L,B),c=dot(B,B),d=dot(L,w),e=dot(B,w),v=clamp((e-b*d)/max(c-b*b,.001),0.,1.);vec3 X=A+B*v;float t=dot(X-P,L);   // 蠟筆的影子：光線到線段的距離
  if(t>.02){float wd=.05+.06*t;s*=1.-smoothstep(-wd,wd,R-length(P+L*t-X));}
  vec2 q=P.xy-A.xy;float v2=clamp(dot(q,B.xy)/max(dot(B.xy,B.xy),.01),0.,1.),hz=max(A.z+B.z*v2-P.z-R*.6,0.);a*=1.-.55*smoothstep(R*1.5+hz*.9,0.,length(q-B.xy*v2))*R/(R+hz*.6);}
#endif
 return vec2(s,a);}
// 反光裡看得到的房間：左邊牆上的大窗、頭頂一片柔光，其餘是暖色的牆
vec3 room(vec3 P,vec3 R,float rough){vec3 c=mix(vec3(.13,.105,.085),vec3(.30,.265,.225),smoothstep(-.3,1.,R.z))*(1.+HI);vec2 nw=vec2(WD.y,-WD.x);float dn=-dot(R.xy,nw);
 if(dn>.03){vec3 h=P-vec3(-118.,26.,0.);float t=dot(h.xy,nw)/dn;h+=R*t;float a=dot(h.xy,WD),b=3.+rough*t;
  float w=edge((a+66.)/b)*edge((95.-a)/b)*edge((h.z-24.)/b)*edge((222.-h.z)/b),br=(1.-.8*edge((3.-abs(a-14.))/b*1.6))*(1.-.8*edge((3.-abs(h.z-110.))/b*1.6));c+=vec3(5.6,5.35,4.9)*w*br*smoothstep(.03,.12,dn);}
 if(R.z>.2){float t=(250.-P.z)/R.z;vec2 h=P.xy+R.xy*t-vec2(-30.,128.);float b=16.+rough*t*.6;c+=vec3(1.35,1.32,1.24)*edge((70.-abs(h.x))/b)*edge((46.-abs(h.y))/b);}
 return c;}
vec3 tone(vec3 c){vec3 k=max(c-.72,0.)/.28;return mix(c,.72+.28*(1.-exp(-k)),step(.72,c));}
vec3 enc(vec3 c){c=clamp(c,0.,1.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
float grain(){return(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;}
`;
  const make = (vs, fs, def = "") => {
    const p = g.createProgram(), head = "#version 300 es\n" + (lite ? "#define LITE\n" : "") + def + "precision highp float;precision highp int;\n" + FRAME;
    for (const [t, s] of [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]]) { const x = g.createShader(t); g.shaderSource(x, head + s); g.compileShader(x); g.attachShader(p, x); p[t] = x; }
    g.bindAttribLocation(p, 0, "a"); g.bindAttribLocation(p, 1, "b"); g.linkProgram(p); return p;
  };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms)), next = () => new Promise((r) => { let d = 0; const f = () => { if (!d) { d = 1; r(); } }; requestAnimationFrame(f); setTimeout(f, 60); });
  const later = g.getExtension("KHR_parallel_shader_compile");
  const link = async (p) => {   // 等顯示卡在背景編好，才不會卡住畫面
    if (later) for (let i = 0; i < 400 && !g.getProgramParameter(p, later.COMPLETION_STATUS_KHR) && !g.isContextLost(); i++) await wait(12);
    if (!g.getProgramParameter(p, g.LINK_STATUS)) throw Error(g.getShaderInfoLog(p[g.VERTEX_SHADER]) || g.getShaderInfoLog(p[g.FRAGMENT_SHADER]) || g.getProgramInfoLog(p));
    const u = {}; for (let i = 0; i < g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i++) { const n = g.getActiveUniform(p, i).name; u[n] = g.getUniformLocation(p, n); }
    const fb = g.getUniformBlockIndex(p, "Frame"); if (fb !== g.INVALID_INDEX) g.uniformBlockBinding(p, fb, 0); g.useProgram(p);
    const slot = { gobo: 0, noise: 1, pic: 2, hd: 3, mask: 4, wave: 5, sky: 6 }; for (const k in slot) if (u[k]) g.uniform1i(u[k], slot[k]);
    return { p, u };
  };

  // 桌面：淺橡木。結尾時陽光漫開，亮的地方先變成紙白，最後正好是下一段的底色
  const TABLE = [`in vec2 a;out vec3 P;void main(){P=vec3(eye.xy+a*260.,0.);gl_Position=VP*vec4(P,1.);gl_Position.z=.98*gl_Position.w;}`, LIGHT + `
in vec3 P;uniform sampler2D pic;out vec4 o;
void main(){vec3 w=texture(pic,P.xy/vec2(50.,37.5)+vec2(.31,.18)).rgb;vec2 s=cover(P);float d=pane(P);vec3 V=normalize(eye.xyz-P),N=normalize(vec3((texture(noise,P.xy*.05).rg-.5)*.03,1.)),R=reflect(-V,N);
 float F=.035+.5*pow(1.-max(V.z,0.),5.);vec3 c=w*(amb()*s.y+day()*d*s.x)+room(P,R,.55)*F*(.35+.65*w.g)*s.y*.5;c=enc(tone(c));
 if(HI>0.){float q=clamp(.40*(1.-s.x)+.62*(1.-s.y)+.105*(1.-d)*s.x,0.,1.)*smoothstep(.015,.17,gl_FragCoord.y/fwd.w);c=mix(c,vec3(.98431,.96863,.94510)*mix(vec3(1.),vec3(.60,.485,.395),q),smoothstep(0.,1.,HI*1.7-(1.-d*s.x)*.7));}
 o=vec4(c+grain(),1.);}`];

  // 相紙：彎曲、白邊、亮面。water 版本多了會動的水面，只給第一張用
  const BEND = `vec3 bend(int i,vec2 l,out vec3 N){vec4 K=cK[i];vec2 x1=K.zw,x2=vec2(-K.w,K.z);float r=dot(l,x1),q=dot(l,x2);vec2 d=2.*(K.x*r*x1+K.y*q*x2);vec3 U=cU[i].xyz,V=cV[i].xyz,n=cross(U,V);N=n-U*d.x-V*d.y;return cA[i].xyz+U*l.x+V*l.y+n*(K.x*r*r+K.y*q*q);}`;
  const PRINT_V = BEND + `in vec2 a;uniform int id;uniform float marg;out vec2 l;out vec3 N,P;void main(){l=a*(vec2(cU[id].w,cV[id].w)+marg);P=bend(id,l,N);gl_Position=VP*vec4(P,1.);gl_Position.z=(.90-.09*float(id))*gl_Position.w;}`;
  // 先把每張照片「一定不透明」的中間部分登記進深度圖，下面的桌面和照片就不用白算
  const HIDE = [BEND + `in vec2 a;uniform int id;uniform float marg;void main(){vec3 N,P=bend(id,a*(vec2(cU[id].w,cV[id].w)-marg),N);gl_Position=VP*vec4(P,1.);gl_Position.z=(.94-.09*float(id))*gl_Position.w;}`, `out vec4 o;void main(){o=vec4(0.);}`];
  const printF = (water) => LIGHT + `
in vec2 l;in vec3 N,P;uniform int id;uniform sampler2D pic;uniform vec4 crop;uniform float bare,flash,hole,pile;out vec4 o;
${water ? `uniform sampler2D hd,mask,wave,sky;uniform vec4 hdr;uniform vec2 wat;uniform float solo;
vec3 pick(vec2 u){vec2 q=(u-hdr.xy)/hdr.zw;if(solo>1.5)return texture(hd,q,-.4).rgb;vec3 a=texture(pic,u,-.4).rgb;if(solo<.5)return a;vec2 e=min(q,1.-q)*vec2(24.,200.);return mix(a,texture(hd,q,-.4).rgb,clamp(min(e.x,e.y),0.,1.));}
// 高雄港：地平線以下是水，波紋近大遠小；天空的雲極慢地漂
vec3 scene(vec2 u){vec2 mk=vec2(texture(mask,vec2(u.x*.5,u.y)).r,texture(mask,vec2(.5+clamp(u.x,.004,.996)*.5,u.y)).r);
 const float hz=.5335;float v=1.-u.y,d=max(v-hz,.0035);vec2 w=vec2((u.x-.5)*1.53,1.05)*5./d;float t=wat.x;
 vec2 s=(texture(wave,w/7.1+t*vec2(.006,.038)).rg-.5)+(texture(wave,mat2(.94,.34,-.34,.94)*w/3.1+t*vec2(-.018,.071)).rg-.5)*.7+(texture(wave,mat2(.90,-.44,.44,.90)*w/19.+t*vec2(.004,.013)).rg-.5)*.55;
 s*=wat.y*mk.x;float near=smoothstep(0.,.26,d);vec2 dv=s*vec2(.030,.034)*mix(.18,1.,near)*min(1.,d/.03);
 float f1=fract(t/22.),f2=fract(t/22.+.5);vec2 fl=vec2(-.017,.0016)*mk.y*(1.2-v)*wat.y;
 vec3 c=mix(pick(u+dv+fl*(f1-.5)),pick(u+dv+fl*(f2-.5)),abs(1.-2.*f1));
 // 水面傾斜一點，倒映的就是天空的另一處：朝遠方傾斜映出高處的暗雲，朝自己傾斜映出地平線的亮光
 float el=d/.47*.86;vec3 s0=texture(sky,vec2(u.x,el)).rgb,s1=texture(sky,vec2(u.x+s.x*.16,clamp(el+s.y*mix(.55,1.05,near),.01,.99))).rgb;
 vec3 r=(s1+.03)/(s0+.03);c*=mix(vec3(1.),r,mk.x*mix(.28,.80,near));return c*(1.-s.y*mk.x*.55*near);}` : ""}
void main(){vec2 h=vec2(cU[id].w,cV[id].w),e=h-abs(l);if(min(e.x,e.y)>hole)discard;                  // 被上面那張蓋住的部分不用算
 float fw=max(length(vec2(dFdx(l.x),dFdy(l.x))),length(vec2(dFdx(l.y),dFdy(l.y)))),cp=max(0.,lens.y*abs(lens.x/max(dot(P-eye.xyz,fwd.xyz),.5)-1.)-.35),b=fw*(.72+cp),al=edge(e.x/b)*edge(e.y/b);if(al<.003)discard;   // cp：落下時離鏡頭近的會失焦
 vec2 hi=h-${EDGE.toFixed(2)},u=l/hi*crop.xy*.5+.5+crop.zw;float ins=edge((hi.x-abs(l.x))/b)*edge((hi.y-abs(l.y))/b);
 vec3 c;${water ? "c=scene(u);" : `if(cp>1.2){c=vec3(0.);vec2 r=cp*fw/hi*crop.xy*.42;float lod=log2(max(1.,cp*.55));for(int i=0;i<9;i++){float a=float(i)*2.4,k=sqrt(float(i)/8.);c+=texture(pic,u+r*k*vec2(cos(a),sin(a)),lod).rgb;}c/=9.;}else c=texture(pic,u,-.35).rgb;`}
 vec3 V=normalize(eye.xyz-P),n=normalize(N);bool back=dot(n,V)<0.;if(back)n=-n;
 vec3 tx=texture(noise,l*.055).rgb-.5,paper=vec3(.905,.890,.860)*(1.+tx.b*.02);if(back){c=paper*.96;ins=1.;}
 vec3 raw=c;c=mix(paper,c*.965+.006,ins);vec3 nn=normalize(n+cU[id].xyz*tx.r*.045+cV[id].xyz*tx.g*.045);
 vec2 s=cover(P+n*.004);float d=pane(P)*s.x*max(dot(n,L),0.)/L.z;
 vec3 li=c*(amb()*s.y*(.82+.18*n.z)+vec3(.20,.175,.150)*HI*(1.-n.z)+day()*d);                       // 立起來時，白色桌面會把光反上來
 // 紙的厚度：靠光的一側有一線亮邊，另一側是暗邊
 float rim=min(e.x,e.y);vec2 en=e.x<e.y?vec2(sign(l.x),0.):vec2(0.,sign(l.y));vec3 on=cU[id].xyz*en.x+cV[id].xyz*en.y;float side=dot(on,L);li*=1.+smoothstep(.045,.012,rim)*(side>0.?.30*d:-.34);
 if(pile>0.){float k=fract(sin(float(id)*12.9898)*43758.5453);li=mix(li,paper*(.84+.16*k)*(amb()*mix(.50,.74,HI)+vec3(.20,.17,.14)*(1.+HI*.3)+day()*pane(P)*max(side,0.)/L.z),pile*smoothstep(.06,.035,rim));}
 float F=.045+.955*pow(1.-max(dot(nn,V),0.),5.);vec3 R=reflect(-V,nn),gl=room(P,R,.10)*F*(back?.25:1.)*mix(1.,.8,1.-ins)*(.35+.65*s.y);float rl=max(dot(R,L),0.);gl+=day()*d*(pow(rl,900.)*9.+pow(rl,90.)*.9)*.10;li+=gl;
${water ? ` vec3 c0=mix(vec3(.93,.925,.91),raw,ins),q=enc(mix(tone(li),c0,bare));q+=(1.-q)*flash*(.62+.38*ins);` : ` vec3 q=enc(tone(li));`}
 o=vec4(q+grain(),al);}`;

  // 霧藍蠟筆線：一條貼在相紙上的帶子，用紙紋決定哪裡沾得到蠟；收照片時擦掉
  const WAX = [BEND + `in vec2 a;in vec3 b;uniform int id;out vec3 q;out vec2 l;out vec3 N,P;void main(){l=a;q=b;P=bend(id,a,N)+vec3(0.,0.,.004);gl_Position=VP*vec4(P,1.);gl_Position.z=(.89-.09*float(id))*gl_Position.w;}`, LIGHT + `
in vec3 q;in vec2 l;in vec3 N,P;uniform float upto,wipe;out vec4 o;
void main(){float t=q.y,w=.17;if(q.x>upto-w*(1.-sqrt(max(0.,1.-t*t))))discard;
 float tooth=texture(noise,l*.13).a*.55+texture(noise,l*.31+.4).a*.45,body=q.z*(1.-pow(abs(t),2.6))+(texture(noise,l*.05).b-.5)*.10,c=smoothstep(tooth-.14,tooth+.16,body*1.04+.02-wipe*1.3);if(c<.01)discard;
 vec3 n=normalize(N);vec2 s=cover(P);float d=pane(P)*s.x*max(dot(n,L),0.)/L.z;vec3 K=mix(vec3(.158,.297,.405),vec3(.107,.201,.274),c*(1.-abs(t))),V=normalize(eye.xyz-P);
 o=vec4(enc(tone(K*(amb()*s.y+day()*d)+room(P,reflect(-V,n),.5)*.02)),c*.96);}`];

  // 霧藍木桿蠟筆：蠟芯、削出來的木頭、六角漆桿。形狀和法線都用算的，削出來的波浪邊才會自然
  const PEN_F = `
const float SX=1.0471976;float hexr(float t){float f=mod(t,SX)-SX*.5;return min(.352/cos(f),.392);}
float cone(float z){return z<.0573?sqrt(max(0.,.0049-(.07-z)*(.07-z))):.0688+(z-.0573)*.185;}`;
  const PENCIL = [PEN_F + `in vec3 a;uniform mat3 ax;uniform vec3 org;out vec3 q,P;void main(){q=vec3(vec2(cos(a.x),sin(a.x))*min(cone(a.y),hexr(a.x))*a.z,a.y);P=org+ax*q;gl_Position=VP*vec4(P,1.);}`, LIGHT + PEN_F + `
in vec3 q,P;uniform mat3 ax;out vec4 o;
void main(){float th=atan(q.y,q.x),f=mod(th,SX)-SX*.5,z=q.z,r=length(q.xy),cn=cone(z),fz=fwidth(z)*.8+.0005;
 float s=smoothstep(.20,SX*.5,abs(f)),an=th-f+sign(f)*SX*.5*s*s,wood=smoothstep(-.185*fz,.185*fz,hexr(th)-cn),tail=smoothstep(-fz,fz,z-14.7),cap=step(${(17.2).toFixed(1)}-.002,z);
 vec3 n=mix(vec3(cos(an),sin(an),0.),z<.0573?q-vec3(0.,0.,.07):vec3(cos(th),sin(th),-.185),wood);n=ax*normalize(mix(n,vec3(0.,0.,1.),cap));
 vec3 V=normalize(eye.xyz-P);float nv=dot(n,V),al=clamp(nv/(fwidth(nv)*1.4+.0001),0.,1.);if(al<.01)discard;
 float g1=texture(noise,vec2(th*.55,z*.035)).a,g2=texture(noise,vec2(th*1.9,z*.02+.4)).a;
 vec3 grainy=vec3(.70,.465,.260)*(.70+.34*g1+.26*g2),wax=vec3(.112,.210,.286)*(.92+.16*texture(noise,q.xy*.9+z*.7).a),K=mix(vec3(.079,.148,.203),vec3(.050,.024,.015),tail);
 K=mix(K,vec3(.78,.69,.55),smoothstep(-fz,fz,z-14.46)*smoothstep(-fz,fz,14.58-z));K*=1.-.45*(1.-smoothstep(0.,.05,abs(hexr(th)-cn)))*(1.-wood);
 float lead=max(1.-smoothstep(-.185*fz,.185*fz,cn-.195-.008*sin(th*3.+1.)),cap*(1.-smoothstep(.185,.205,r)));K=mix(K,grainy,max(wood,cap*(1.-smoothstep(.325,.345,r))));K=mix(K,wax,lead);
 float raw=max(wood,cap),gl=mix(.05,.012,raw),ro=mix(.07,.5,raw);
 vec2 c2=cover(P);float dl=max(dot(n,L),0.)/L.z,d=pane(P)*c2.x,ao=mix(.42,1.,smoothstep(-.12,.60,P.z+n.z*.32));vec3 R=reflect(-V,n);
 vec3 c=K*(amb()*(.66+.34*n.z)*ao*c2.y+mix(vec3(.26,.18,.11),vec3(.36,.34,.31),HI)*max(-n.z,0.)*ao+day()*d*dl);
 c+=room(P,R,ro)*(gl+(1.-gl)*pow(1.-max(nv,0.),5.)*.6*(1.-raw))*ao;c+=day()*d*pow(max(dot(R,L),0.),mix(160.,12.,raw))*mix(1.1,.05,raw);o=vec4(enc(tone(c)),al);}`];

  const P = { hide: make(...HIDE), harbor: make(PRINT_V, printF(true)), table: make(...TABLE), print: make(PRINT_V, printF(false)), wax: make(...WAX), pencil: make(PENCIL[0], PENCIL[1], "#define NOPEN\n") };

  /* ---------- 網格 ---------- */
  const mesh = (v, q, na, nb, back) => {   // a：前 na 個數；b：後面 nb 個數；back：反過來的三角形順序
    const a = g.createVertexArray(), S = (na + nb) * 4; g.bindVertexArray(a); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array(v), g.STATIC_DRAW);
    g.enableVertexAttribArray(0); g.vertexAttribPointer(0, na, g.FLOAT, false, S, 0); if (nb) { g.enableVertexAttribArray(1); g.vertexAttribPointer(1, nb, g.FLOAT, false, S, na * 4); }
    const r = []; if (back) for (let i = q.length - 3; i >= 0; i -= 3) r.push(q[i], q[i + 1], q[i + 2]);
    g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint16Array(q.concat(r)), g.STATIC_DRAW); return { a, n: q.length };
  };
  const grid = (nx, ny) => { const v = [], q = []; for (let y = 0; y <= ny; y++) for (let x = 0; x <= nx; x++) v.push(x / nx * 2 - 1, y / ny * 2 - 1); for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const i = y * (nx + 1) + x; q.push(i, i + 1, i + nx + 1, i + nx + 1, i + 1, i + nx + 2); } return mesh(v, q, 2, 0); };
  const show = (m, rev) => { g.bindVertexArray(m.a); g.drawElements(g.TRIANGLES, m.n, g.UNSIGNED_SHORT, rev ? m.n * 2 : 0); };
  const curve = (P, n) => { const o = []; for (let i = 0; i < P.length - 1; i++) { const a = P[max(0, i - 1)], b = P[i], c = P[i + 1], d = P[min(P.length - 1, i + 2)]; for (let j = 0; j < n; j++) { const t = j / n, f = (k) => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); o.push([f(0), f(1)]); } } o.push(P[P.length - 1]); return o; };
  const SHEET = grid(26, 18), PLANE = grid(1, 1), PENLEN = 17.2, PENR = .37;
  const PEN = (() => {   // 每一圈是 [離筆尖多遠, 半徑比例]
    const R = [[0, 1], [.004, 1], [.015, 1], [.035, 1], [.0573, 1], [.3, 1], [.7, 1], [1.1, 1], [1.4, 1], [1.56, 1], [1.6, 1], [1.64, 1], [1.68, 1], [1.72, 1], [1.76, 1], [1.8, 1], [1.86, 1], [4, 1], [9, 1], [14, 1], [PENLEN - .03, 1], [PENLEN, .95], [PENLEN, .5], [PENLEN, 0]], n = 96, v = [], q = [];
    R.forEach(([z, k], i) => { for (let j = 0; j <= n; j++) { v.push(j / n * 2 * PI, z, k); if (i && j < n) { const a = (i - 1) * (n + 1) + j; q.push(a, a + 1, a + n + 1, a + n + 1, a + 1, a + n + 2); } } }); return mesh(v, q, 3, 0, true);
  })();
  // 蠟筆線在相紙上的走法（公分，照片中心是原點）
  const stroke = (pts, wide, seed) => {
    const o = []; let s = 0; pts.forEach((c, i) => { if (i) s += hypot(c[0] - pts[i - 1][0], c[1] - pts[i - 1][1]); o.push([c[0] + (rnd(i >> 2, seed) - .5) * .05, c[1] + (rnd(i >> 2, seed + 1) - .5) * .05, s]); });
    const v = [], q = []; o.forEach((c, i) => { const a = o[max(0, i - 1)], b = o[min(o.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], k = hypot(dx, dy) || 1, u = c[2] / s, w = wide * (.86 + .22 * sin(i * .31 + seed) * sin(i * .13)) * .5, pr = (.80 + .16 * sin(u * 9 + seed)) * min(1, .55 + u * 12) * (1 - .35 * clamp((u - .82) / .18)); for (const t of [-1, 1]) v.push(c[0] - dy / k * w * t, c[1] + dx / k * w * t, c[2], t, pr); if (i) { const j = i * 2; q.push(j - 2, j - 1, j, j, j - 1, j + 1); } });
    return { ...mesh(v, q, 2, 3), len: s, pts: o };
  };
  const loop = (cx, cy, rx, ry, a0, turn, tilt) => { const o = []; for (let i = 0; i <= 90; i++) { const t = i / 90, a = a0 + turn * t * 2 * PI, k = 1 + .035 * sin(2 * a + 1) + .10 * (t - .45) * (t > .8 ? 1.4 : .5), x = rx * k * cos(a), y = ry * k * sin(a); o.push([cx + x * cos(tilt) - y * sin(tilt), cy + x * sin(tilt) + y * cos(tilt)]); } return o; };
  const tick = (x, y, k) => curve([[-1.05, .32], [-.72, .02], [-.38, -.52], [-.22, -.72], [.02, -.30], [.62, .62], [1.38, 1.42]].map(([a, b]) => [x + a * k, y + b * k]), 9);

  /* ---------- 貼圖 ---------- */
  const aniso = g.getExtension("EXT_texture_filter_anisotropic"), AN = aniso ? min(8, g.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)) : 0;
  const tex = (src, { srgb = true, wrap = g.CLAMP_TO_EDGE, w = 0, h = 0, flip = true } = {}) => {
    const t = g.createTexture(); g.activeTexture(g.TEXTURE8); g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, flip); g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.NONE);
    const f = srgb ? g.SRGB8_ALPHA8 : g.RGBA8; if (w) g.texImage2D(g.TEXTURE_2D, 0, f, w, h, 0, g.RGBA, g.UNSIGNED_BYTE, src); else g.texImage2D(g.TEXTURE_2D, 0, f, g.RGBA, g.UNSIGNED_BYTE, src);
    g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, wrap); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, wrap); if (AN) g.texParameterf(g.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, AN); return t;
  };
  const bind = (n, t) => { g.activeTexture(g.TEXTURE0 + n); g.bindTexture(g.TEXTURE_2D, t); };
  const load = (s) => new Promise((ok, no) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().catch(() => 0) : Promise.resolve()).then(() => ok(i)); i.onerror = no; i.src = s; });
  // 能的話請瀏覽器在背景解圖，主畫面才不會停住；不支援或結果上下顛倒的瀏覽器照舊用圖片元件
  const OPT = { imageOrientation: "flipY", premultiplyAlpha: "none", colorSpaceConversion: "none" };
  let canBmp = null; const bmpOK = () => canBmp ||= (async () => { try { const c = document.createElement("canvas"); c.width = 1; c.height = 2; const x = c.getContext("2d"); x.fillStyle = "#f00"; x.fillRect(0, 0, 1, 1); x.fillStyle = "#00f"; x.fillRect(0, 1, 1, 1); const b = await createImageBitmap(await new Promise((r) => c.toBlob(r)), OPT); x.clearRect(0, 0, 1, 2); x.drawImage(b, 0, 0); return x.getImageData(0, 0, 1, 1).data[2] > 200; } catch { return false; } })();
  const quick = async (s) => { if (await bmpOK()) try { const b = atob(s.slice(s.indexOf(",") + 1)), a = new Uint8Array(b.length); for (let i = 0; i < a.length; i++) a[i] = b.charCodeAt(i); return await createImageBitmap(new Blob([a], { type: s.slice(5, s.indexOf(";")) }), OPT); } catch { /* 改用下面的方法 */ } return load(s); };
  const flat = (r, gg, b, a = 255) => tex(new Uint8Array([r, gg, b, a]), { srgb: false, w: 1, h: 1, flip: false });
  // 光影三層原本左右排在同一張灰階圖，併進紅綠藍三個色版；葉影那層四周補白，平移時才不會拖出線條
  const packGobo = async (im) => {
    const n = im.height, c = document.createElement("canvas"); c.width = im.width; c.height = n; const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, c.width, n).data, o = new Uint8Array(n * n * 4);
    for (let y = 0; y < n; y++) { if (y % 96 === 95) await next(); for (let i = 0; i < n; i++) { const k = ((n - 1 - y) * n + i) * 4; for (let c = 0; c < 3; c++) o[k + c] = d[(y * n * 3 + i + c * n) * 4]; const e = min(i, y, n - 1 - i, n - 1 - y); if (e < 10) o[k + 1] = 255 - (255 - o[k + 1]) * max(0, e - 2) / 8; o[k + 3] = 255; } } return tex(o, { srgb: false, w: n, h: n, flip: false });
  };
  // 可以無縫重複的雜訊：r、g 是紙面起伏的斜率，b 是細顆粒，a 是蠟筆用的紙紋
  const makeNoise = () => {
    const n = 256, H = new Float32Array(n * n), F = new Float32Array(n * n), o = new Uint8Array(n * n * 4); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const add = (A, c, amp) => { const m = n / c, v = new Float32Array(c * c).map(r); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = x / m, Y = y / m, i = floor(X), j = floor(Y), a = soft(X - i), b = soft(Y - j), q = (I, J) => v[(J % c) * c + I % c]; A[y * n + x] += amp * mix(mix(q(i, j), q(i + 1, j), a), mix(q(i, j + 1), q(i + 1, j + 1), a), b); } };
    add(H, 5, 1); add(H, 11, .45); add(H, 26, .16); add(F, 64, .5); add(F, 128, .5);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = y * n + x, X = H[y * n + (x + 1) % n] - H[y * n + (x + n - 1) % n], Y = H[((y + 1) % n) * n + x] - H[((y + n - 1) % n) * n + x]; o.set([clamp(128 + X * 900, 0, 255), clamp(128 + Y * 900, 0, 255), r() * 255, F[k] * 255], k * 4); }
    return tex(o, { srgb: false, wrap: g.REPEAT, w: n, h: n, flip: false });
  };
  // 港內小波浪的斜率圖：把很多道方向不同的正弦波加起來，可以無縫重複
  const makeWave = async () => {
    const n = 256, X = new Float32Array(n * n), Y = new Float32Array(n * n), c = new Float32Array(n), s = new Float32Array(n), c2 = new Float32Array(n), s2 = new Float32Array(n);
    for (let i = 0; i < 72; i++) {
      if (i % 12 === 11) await next();
      const m = 4 * exp(rnd(i, 1) * 2.4), an = PI / 2 + (rnd(i, 2) + rnd(i, 4) - 1) * 1.05, kx = round(m * cos(an)), ky = round(m * sin(an)), k = hypot(kx, ky); if (!k) continue;
      const A = 1 / sqrt(1 + (k / 16) ** 2) * min(1, k / 7), ph = rnd(i, 3) * 6.2832;
      for (let x = 0; x < n; x++) { const q = kx * x / n * 2 * PI + ph, w = ky * x / n * 2 * PI; c[x] = cos(q); s[x] = sin(q); c2[x] = cos(w); s2[x] = sin(w); }
      for (let y = 0, j = 0; y < n; y++) for (let x = 0; x < n; x++, j++) { const v = A * (c[x] * c2[y] - s[x] * s2[y]); X[j] += v * kx / k; Y[j] += v * ky / k; }
    }
    let e = 0; for (let j = 0; j < n * n; j++) e += X[j] ** 2 + Y[j] ** 2; e = 40 / sqrt(e / (n * n)); const o = new Uint8Array(n * n * 4); for (let j = 0; j < n * n; j++) { o[j * 4] = clamp(128 + X[j] * e, 0, 255); o[j * 4 + 1] = clamp(128 + Y[j] * e, 0, 255); o[j * 4 + 3] = 255; }
    return tex(o, { srgb: false, wrap: g.REPEAT, w: n, h: n, flip: false });
  };

  /* ---------- 時間表（捲動進度 0–1） ---------- */
  const FREEZE = .118;                                   // 白邊出現，水面停住
  const FALL = [.138, .0135, .098];                      // 照片落下：第一張開始、每張間隔、各花多久
  const SORT = [.395, .0065, .095];                      // 排整齊
  const GATHER = [.664, .0085, .058];                    // 收攏
  const TAP = .792, TAPTIME = 1.5;                       // 過了這裡就立起來敲齊，照真實時間演 1.5 秒
  const LIGHTEN = [.700, .845];                          // 桌面提亮成紙白

  /* ---------- 版面：依畫面比例決定構圖 ---------- */
  // 散落在桌上：x、y（公分，第一張在原點）、角度、彎曲量、彎曲方向、疊放順序 1–9
  const WIDE = [[0, 0, 0, .0030, .3, 5], [6.8, -8.9, 6, .0040, .9, 9], [15.9, 3.2, -9, .0050, 2.2, 6], [5.4, 11.5, 4, .0044, 1.0, 2], [-7.6, -12.9, -4, .0040, 2.5, 7], [20.6, 13.6, 8, .0046, .4, 4], [-24.2, -11.8, 8, .0050, 1.9, 3], [21.4, -7.2, 12, .0044, .7, 1], [-14.9, -3.6, -5, .0034, 2.8, 8]];
  const TALL = [[0, 0, 0, .0030, .3, 5], [2.6, -10.4, 7, .0040, .9, 9], [10.8, 6.8, -10, .0050, 2.2, 6], [-9.2, 8.6, 7, .0044, 1.0, 3], [-10.6, -6.4, -8, .0040, 2.5, 7], [-7.0, -17.2, -6, .0046, .4, 8], [9.8, -19.6, 9, .0050, 1.9, 4], [12.8, -4.2, 12, .0044, .7, 1], [-1.0, -26.0, -3, .0034, 2.8, 2]];
  const CELL = [[1, 0], [2, 1], [0, 1], [0, 0], [1, 1], [1, 2], [2, 0], [0, 2], [2, 2]];   // 排整齊時在第幾欄、第幾列
  const RANK = [6, 8, 4, 5, 0, 2, 7, 3, 1];              // 收攏的先後：從中間開始順時針繞一圈，柴犬最後，疊在最上面
  const GAP = 1, GX = 1, GY = -2, LEAF = .066;            // 照片間隔、格子中心、一張相紙佔的高度（略誇大，看得出是一疊）
  let W = 0, H = 0, asp = 1, dpr = 1, quality = 1, tall = false, K = [], scat = WIDE, BX = 0, BY = GY;
  const spot = (c) => { const e = box.querySelector(c); return { l: e.offsetLeft, t: e.offsetTop, r: e.offsetLeft + e.offsetWidth, b: e.offsetTop + e.offsetHeight }; };
  const layout = () => {
    const r = stage.getBoundingClientRect(); W = max(1, round(r.width)); H = max(1, round(r.height)); asp = W / H; tall = asp < .95; scat = tall ? TALL : WIDE;
    dpr = min(devicePixelRatio || 1, 2); const cap = lite ? 1.0e6 : tall ? 2.0e6 : 3.6e6; if (W * H * dpr * dpr > cap) dpr = sqrt(cap / (W * H)); dpr *= quality; cv.width = round(W * dpr); cv.height = round(H * dpr);
    const t1 = spot(".st-1"), t2 = spot(".st-2"), t3 = spot(".st-3"), nav = W < 768 ? 62 : 78;
    // 把桌上的點 (gx, gy) 放到畫面的 (px, py)，每公分 s 像素；lg 是窗光和葉影的位移
    const at = (gx, gy, px, py, s, th, yaw, lg) => ({ gx, gy, gz: 0, nx: px / W * 2 - 1, ny: 1 - py / H * 2, ls: log(s), th: th * DEG, yaw: yaw * DEG, wx: lg[0], wy: lg[1], lx: lg[2], ly: lg[3] });
    if (tall) {
      const A = [16, 30, -18, -34], B = [30, 34, -20, -40], C = [30, 40, -26, -44];
      const s1 = W / 24, top = t1.b + 14, s2 = min(W / 25, (t2.t - nav - 16) / (3 * PH + 2 * GAP)), mid = (nav + t2.t) / 2, s3 = min(W * .88 / PW, (t3.t - nav) / 17), m3 = (nav + t3.t) / 2;
      BX = GX; const k0 = at(0, 0, W / 2, H / 2, max(W / IW, H / IH), 0, 0, A);
      K = [[0, k0], [.10, k0], [.325, at(0, 0, W * .5, top + s1 * 14.4, s1, 18, -5, A)], [.395, at(0, -1.2, W * .5, top + s1 * 15.2, s1 * 1.03, 18, -3.5, A)], [.525, at(GX, GY, W * .5, mid, s2 * .985, 3, 0, B)], [.655, at(GX, GY, W * .5, mid, s2 * 1.01, 3, 0, B)], [.79, at(BX, BY, W * .5, m3, s3 * .92, 12, 2, C)], [.90, at(BX, BY, W * .5, m3, s3, 18, 3, C)], [1, at(BX, BY, W * .5, m3, s3 * 1.03, 18, 3.4, C)]];
    } else {
      const A = [12, 26, -20, -48], B = [40, 32, 10, -42], s1 = min(W / 46.5, H / 28.8), cx = max(W * .625, t1.r - s1 * 1.2 + s1 * 7.6), cy = max(H * .54, t1.b + s1 * 5.2);
      const s2 = min((H - nav - 34) / (3 * PH + 2 * GAP), (t2.l - W * .04) / (2.52 * (PW + GAP))), c2 = t2.l - W * .034 - s2 * (1.5 * PW + GAP), m2 = nav * .75 + (H - nav * .75) / 2, x3 = (t3.r + W * .05 + W * .955) / 2, s3 = min((W * .955 - t3.r - W * .05) / (PW + .9), H / 19.5);
      BX = GX + (x3 - c2) / s2; const C = [BX - 4, 34, BX - 34, -46], k0 = at(0, 0, W / 2, H / 2, max(W / IW, H / IH), 0, 0, A), k5 = at(GX, GY, c2 + 4, m2, s2 * 1.012, 4, 0, B), k6 = at(BX, BY, c2 + 4 + (BX - GX) * s2 * 1.012, m2, s2 * 1.012, 4, 0, B);
      K = [[0, k0], [.10, k0], [.325, at(0, 0, cx, cy, s1, 24, -4, A)], [.395, at(.3, -.3, cx, cy, s1 * 1.04, 23, -2.6, A)], [.525, at(GX, GY, c2, m2, s2 * .985, 4, 0, B)], [.655, k5], [.655, k6], [.79, at(BX, BY, x3, H * .525, s3 * .90, 16, 2, C)], [.90, at(BX, BY, x3, H * .515, s3, 22, 4, C)], [1, at(BX, BY, x3, H * .515, s3 * 1.03, 22, 4.6, C)]];
    }
  };

  /* ---------- 攝影機 ---------- */
  const FL = 44, UB = new Float32Array(FL + N * 16), ubo = g.createBuffer(); g.bindBuffer(g.UNIFORM_BUFFER, ubo); g.bufferData(g.UNIFORM_BUFFER, UB.byteLength, g.DYNAMIC_DRAW); g.bindBufferBase(g.UNIFORM_BUFFER, 0, ubo);
  const eye = [0, 0, 0], fw = [0, 0, -1]; let focus = 50;
  const aim = (k) => {
    const t = tan(FOV / 2), D = H / (2 * t * exp(k.ls)), cy = cos(k.yaw), sy = sin(k.yaw), st = sin(k.th), ct = cos(k.th), r = [cy, sy, 0], f = [-st * sy, st * cy, -ct], u = [-ct * sy, ct * cy, st], ax = k.nx * t * asp, ay = k.ny * t;
    for (let i = 0; i < 3; i++) { eye[i] = [k.gx, k.gy, k.gz][i] - D * (f[i] + r[i] * ax + u[i] * ay); fw[i] = f[i]; } focus = D;
    const n = 1, F = 900, X = 1 / (t * asp), Y = 1 / t, A = (F + n) / (n - F), B = 2 * F * n / (n - F), dr = -dot(r, eye), du = -dot(u, eye), df = -dot(f, eye);
    UB.set([X * r[0], Y * u[0], -A * f[0], f[0], X * r[1], Y * u[1], -A * f[1], f[1], X * r[2], Y * u[2], -A * f[2], f[2], X * dr, Y * du, -A * df + B, df], 0);
  };
  const view = (p) => { let i = 0; while (i < K.length - 2 && p > K[i + 1][0]) i++; const [a, A] = K[i], [b, B] = K[i + 1], t = ease(seg(p, a, b)), o = {}; for (const k in A) o[k] = mix(A[k], B[k], t); return o; };

  /* ---------- 每張照片在每個進度的姿勢 ---------- */
  const turn = (roll, tx, ty) => { const c = cos(roll), s = sin(roll), a = cos(tx), b = sin(tx), d = cos(ty), e = sin(ty); return [[c * d, s * d, -e], [-s * a + c * e * b, c * a + s * e * b, d * b]]; };   // roll 平面旋轉；tx、ty 繞長軸、短軸翻起
  // 敲齊：整疊拿起來立著，在桌上敲三下，照片一次比一次齊，再放平
  const STAND = 60 * DEG, LIE = 1.2 * DEG;
  const tapping = (s) => {
    const t = s * TAPTIME, hit = (a) => out3(seg(t, a, a + .07)), arc = (a, b, h) => { const u = seg(t, a, b); return 4 * h * u * (1 - u); }, a = hit(.50), b = hit(.72), c = hit(.88);
    return { up: soft(seg(t, 0, .40)) * (1 - ease(seg(t, 1.0, 1.47))), hop: t < .40 ? 1.6 * soft(seg(t, .08, .40)) : t < .50 ? 1.6 * (1 - seg(t, .40, .50) ** 2) : arc(.50, .72, .95) + arc(.72, .88, .5), my: (1 - .72 * a) * (1 - .8 * b) * (1 - c), mx: (1 - .4 * a) * (1 - .75 * b) * (1 - c) };
  };
  const piled = (i, tp) => {   // 疊起來以後：mx、my 是還沒對齊的程度
    const [, V1] = turn(LIE, 0, 0), foot = add3([BX, BY, 0], V1, -PH / 2), [U0, V0] = turn(LIE + tp.up * 3 * DEG, tp.up * STAND, 0), q = (rnd(i, 6) - .5) * .15 * tp.mx, c = cos(q), s = sin(q);
    let C = add3(foot, U0, (rnd(i, 4) - .5) * 2.1 * tp.mx); C = add3(C, V0, PH / 2 + rnd(i, 5) * 1.25 * tp.my); C = add3(C, cross(U0, V0), .03 + RANK[i] * LEAF); C[2] += tp.hop;
    return { C, U: add3(U0.map((v) => v * c), V0, s), V: add3(V0.map((v) => v * c), U0, -s) };
  };
  const pose = (i, p, tp) => {
    const S = scat[i], c = CELL[i], rk = RANK[i]; let x = S[0], y = S[1], z = .03 * S[5], roll = S[2] * DEG, k = S[3], tx = 0, ty = 0;
    if (!i) k *= soft(seg(p, .13, .30));
    else {   // 一張張落下：左右飄，越接近桌面越慢
      const a = FALL[0] + FALL[1] * (S[5] > 5 ? S[5] - 2 : S[5] - 1), u = seg(p, a, a + FALL[2]), q = 1 - u, v = q * q * (1 + .6 * u), f = i * 1.7, sway = sin(u * 7.2 + f) * q; if (u <= 0) return null;
      z += 50 * v; x += (S[0] * .30 + 5 * sin(i * 2.1)) * v + sway * 2.4 * (1 - v); y += (S[1] * .26 + 3) * v; roll += (rnd(i, 1) - .5) * 1.4 * v + sway * .12; tx = .50 * sin(u * 8 + f) * q; ty = -.62 * cos(u * 7.2 + f) * q; k += .012 * sin(u * 9 + i) * q;
    }
    const s0 = SORT[0] + SORT[1] * (9 - S[5]), a = ease(seg(p, s0, s0 + SORT[2]));      // 自己滑成整齊的格子
    if (a > 0) { const h = sin(PI * a), gx = GX + (c[0] - 1) * (PW + GAP), gy = GY + (1 - c[1]) * (PH + GAP); ty -= clamp((gx - x) * .011, -.2, .2) * h; tx += clamp((gy - y) * .012, -.2, .2) * h; x = mix(x, gx, a); y = mix(y, gy, a); z = mix(z, .02, a) + h * (.8 + .16 * S[5]); roll = mix(roll, (rnd(i, 3) - .5) * .008, a); k = mix(k, .0016, a) + h * .0016; }
    const g0 = GATHER[0] + GATHER[1] * rk, b = ease(seg(p, g0, g0 + GATHER[2])); let C = [x, y, z], [U, V] = turn(roll, tx, ty);
    if (b > 0) {   // 一張張收過去疊好
      const q = piled(i, tp), h = sin(PI * b); [U, V] = turn(roll + h * (rnd(i, 7) - .5) * .5, tx + clamp((q.C[1] - y) * .02, -.3, .3) * h, ty - clamp((q.C[0] - x) * .02, -.3, .3) * h);
      C = mix3(C, q.C, b); C[2] += h * (1.6 + .3 * rk); U = unit(mix3(U, q.U, b)); V = mix3(V, q.V, b); V = unit(add3(V, U, -dot(U, V))); k = mix(k, .0004, b) + h * .003;
    }
    return { i, C, U, V, k, k2: k * .18, an: S[4], b, z: tp.up > 0 ? rk : C[2] };
  };

  // 蠟筆：在三張照片上打勾、圈選，畫完放在桌上
  const MARKS = [{ i: 0, a: .532, b: .550, m: stroke(tick(4.9, -2.75, 1.35), .44, 3) }, { i: 1, a: .565, b: .603, m: stroke(loop(.55, 1.30, 3.05, 2.75, .15, 1.10, .12), .42, 5) }, { i: 5, a: .618, b: .636, m: stroke(tick(-5.0, 2.55, 1.3), .44, 8) }];
  const WRITE = unit([.47, -.40, .79]), QUIET = tapping(0), AWAY = [GX + 5, GY - 40, 18];
  const tipAt = (m, t) => { const q = pose(m.i, .645, QUIET), l = m.m.pts[round(t * (m.m.pts.length - 1))]; return add3(add3(add3(q.C, q.U, l[0]), q.V, l[1]), [0, 0, 1], .03); };
  const pencil = (p) => {
    if (p < .492 || p > .71) return null; let from = AWAY, t0 = .492, pos = null, dir = WRITE; const last = MARKS[2], w = seg(p, MARKS[1].a, MARKS[1].b);
    for (const m of MARKS) { if (p < m.a) { const t = ease(seg(p, t0, m.a)); pos = mix3(from, tipAt(m, 0), t); pos[2] += sin(PI * t) * 2.2; break; } if (p <= m.b) { pos = tipAt(m, soft(seg(p, m.a, m.b))); break; } from = tipAt(m, 1); t0 = m.b; }
    if (!pos) { const t = ease(seg(p, last.b, .71)); pos = mix3(from, AWAY, t); pos[2] += sin(PI * t) * 3; }
    if (w > 0 && w < 1) dir = unit([WRITE[0] + .06 * cos(w * 7), WRITE[1] + .06 * sin(w * 7), WRITE[2]]);
    return { pos, dir };
  };
  const axes = (d) => { const X = unit(cross(abs(d[2]) > .98 ? [1, 0, 0] : [0, 0, 1], d)); return [...X, ...cross(d, X), ...d]; };

  /* ---------- 畫一格 ---------- */
  const M = { p: 0, clock: 0, sway: [0, 0, 0, 0], sea: 0, amp: 0, run: 0, flash: 0, sq: 0, mx: 0, my: 0 };   // 目前狀態；sq 是敲齊的進度
  let T = {}, own = [], full = false, ok = false;
  const cut = (r) => { const R = IW / IH, y = min(1, r / R); return [min(1, R / r), y, 0, (1 - y) * .18]; };   // 直的照片裁成橫的時，偏上面一點，比較不會切到頭
  const use = (P, id, from) => { g.useProgram(P.p); if (P.u.id) g.uniform1i(P.u.id, id); if (P.u.from) g.uniform1i(P.u.from, from); if (P.u.sway) g.uniform4f(P.u.sway, ...M.sway); return P.u; };
  const draw = () => {
    const c = M.clock; if (lite) M.sway = [(sin(c * .61) + .5 * sin(c * 1.13)) * .0042, (cos(c * .47) + .4 * sin(c * .97)) * .0042, sin(c * .23) * .0133, cos(c * .19) * .0133];
    const p = M.p, cam = view(p), sway = soft(seg(p, .16, .32)), tp = tapping(M.sq), hi = soft(seg(p, ...LIGHTEN)); cam.yaw += (M.mx * 1.3 - tp.up * 5) * DEG * sway; cam.th += (M.my * 1.1 + tp.up * 17) * DEG * sway; cam.gy -= tp.up * 2.2; cam.gz = tp.up * 4; aim(cam);
    const Q = []; for (let i = 0; i < (full ? N : 1); i++) { const q = pose(i, p, tp); if (q) Q.push(q); } Q.sort((a, b) => a.z - b.z);
    const pn = full ? pencil(p) : null, blur = H * dpr / 900 * 11 * (1 - seg(p, .40, .46)), pen = pn ? [...add3(pn.pos, pn.dir, 1.2), PENR, ...add3(pn.pos, pn.dir, PENLEN), 0] : [0, 0, 0, 0, 0, 0, 0, 0];
    UB.set([...eye, hi, ...fw, cv.height, ...SUN, 0, cam.wx, cam.wy, M.clock, Q.length, focus, blur, cam.lx, cam.ly, ...pen], 16);
    Q.forEach((q, j) => { UB.set([...q.C, 0], FL + j * 4); UB.set([...q.U, PW / 2], FL + (N + j) * 4); UB.set([...q.V, PH / 2], FL + (N * 2 + j) * 4); UB.set([q.k, q.k2, cos(q.an), sin(q.an)], FL + (N * 3 + j) * 4); });
    g.bindBuffer(g.UNIFORM_BUFFER, ubo); g.bufferSubData(g.UNIFORM_BUFFER, 0, UB); g.viewport(0, 0, cv.width, cv.height); g.enable(g.BLEND); g.blendFuncSeparate(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA, g.ONE, g.ONE); g.disable(g.CULL_FACE);
    bind(0, T.gobo); bind(1, T.noise); bind(3, T.hd || T.noise); bind(4, T.mask); bind(5, T.wave); bind(6, T.sky);
    const px = exp(cam.ls) * dpr, soften = (q, k) => { const near = max(4, focus - q.C[2]); return (blur * abs(focus / near - 1) + 2) / px * near / focus * k; };   // 邊緣模糊的寬度（公分）
    g.disable(g.DEPTH_TEST); if (full && p > .1001) {
      g.enable(g.DEPTH_TEST); g.depthMask(true); g.depthFunc(g.LEQUAL); g.clearDepth(1); g.clear(g.DEPTH_BUFFER_BIT); g.colorMask(false, false, false, false); g.disable(g.BLEND);
      Q.forEach((q, j) => { const m = soften(q, 1.5) + .06; if (m < 2.5) { g.uniform1f(use(P.hide, j, 0).marg, m); show(SHEET); } });
      g.colorMask(true, true, true, true); g.depthMask(false); g.enable(g.BLEND);
    }
    if (p > .1001 && full) { use(P.table, 0, 0); bind(2, T.wood); show(PLANE); }
    const drawPen = () => { const u = use(P.pencil, 0, 0); g.enable(g.CULL_FACE); g.uniformMatrix3fv(u.ax, false, axes(pn.dir)); g.uniform3f(u.org, ...pn.pos); g.disable(g.DEPTH_TEST); show(PEN, dot(add3(eye, pn.pos, -1), pn.dir) < 0); g.disable(g.CULL_FACE); };
    Q.forEach((q, j) => {
      const h = !q.i, s = h ? T.harbor : own.length ? own[(q.i - 1) % own.length] : T[NAMES[q.i]], over = Q[j + 1], u = use(h ? P.harbor : P.print, j, j + 1);
      g.uniform1f(u.marg, soften(q, 1.3)); g.uniform4f(u.crop, ...cut(s.r)); const low = q.b >= 1 && over && over.b >= 1; g.uniform1f(u.hole, low ? 1.9 : 99); g.uniform1f(u.pile, low ? 1 : 0); bind(2, s.t);
      if (h) { g.uniform1f(u.bare, 1 - soft(seg(p, .112, .155))); g.uniform1f(u.flash, M.flash); g.uniform2f(u.wat, M.sea, M.amp); g.uniform4f(u.hdr, ...(T.rect || [0, 0, 1, 1])); g.uniform1f(u.solo, T.hd ? (T.rect[2] > .99 || !full ? 2 : 1) : 0); }
      show(SHEET);
      for (const w of MARKS) if (w.i === q.i && p > w.a && q.b < .6) { const v = use(P.wax, j, j + 1); g.uniform1f(v.upto, w.m.len * soft(seg(p, w.a, w.b)) + (p >= w.b ? 1 : 0)); g.uniform1f(v.wipe, soft(seg(q.b, .02, .6))); show(w.m); }
    });
    if (pn) drawPen();
  };

  /* ---------- 文字 ---------- */
  const copy = [...box.querySelectorAll("[data-from]")].map((e) => ({ e, a: +e.dataset.from, b: +e.dataset.to }));
  const veil = box.querySelector(".veil"); let shade = "";
  const words = () => {
    for (const w of copy) { const { e, a, b } = w; const i = a <= 0 ? 1 : soft(seg(M.p, a, a + .05)), o = b >= 1 ? 0 : soft(seg(M.p, b, b + .035)), v = i * (1 - o); const k = v.toFixed(3) + i; if (k === w.k) continue; w.k = k; e.style.opacity = v.toFixed(3); e.style.transform = `translate3d(0,${((1 - i) * 34 - o * 30).toFixed(1)}px,0)`; e.style.visibility = v < .02 ? "hidden" : "visible"; }
    const o = (1 - soft(seg(M.p, .09, .13))).toFixed(3); if (o !== shade) { shade = o; veil.style.opacity = o; veil.style.visibility = +o ? "" : "hidden"; }
  };

  /* ---------- 動畫迴圈 ---------- */
  let on = false, raf = 0, last = 0, tx = 0, ty = 0, gaps = [], before = 0, steady = false, calmly = 0;
  const target = () => { const r = box.getBoundingClientRect(), len = box.offsetHeight - stage.offsetHeight, p = len > 40 ? clamp(-r.top / len) : 0; return full ? p : min(p, .1); };
  const pace = (gap) => {   // 連續跑不到 45 格就降一點解析度；降了也沒變快（例如手機省電模式鎖 30 格）就調回來，不再動
    if (steady || gap > .12) return; if (gaps.push(gap) < (lite ? 24 : 50)) return; const t = gaps.sort((a, b) => a - b)[gaps.length >> 1]; gaps = [];   // 取中位數，偶爾一格慢不算
    if (before) { if (t > before * .9) { quality /= .82; steady = true; layout(); } before = 0; if (steady) return; }
    if (t > .0222 && quality > .56) { before = t; quality = max(.55, quality * (t > .034 ? .68 : .82)); layout(); }
  };

  const frame = (now) => {
    raf = 0;
    // 手機：120Hz 的螢幕也只畫 60 格；停下來看的時候葉影很慢，30 格就夠，省電也不發燙
    if (lite && now - last < (calmly > 20 ? 31 : 10) && !calm.matches) { raf = requestAnimationFrame(frame); return; }
    const gap = min(.4, (now - last) / 1000 || .016), dt = min(.05, gap), idle = calm.matches, to = target(), was = M.p; last = now; calmly = abs(to - was) < .0004 && was > FREEZE && (M.sq === 0 || M.sq === 1) ? calmly + 1 : 0; if (calmly < 20) pace(gap);
    M.p = idle || abs(to - was) < .0002 ? to : mix(was, to, 1 - exp(-gap * 8.5)); M.clock += idle ? 0 : dt; const k = 1 - exp(-gap * 5); M.mx += (tx - M.mx) * k; M.my += (ty - M.my) * k;
    if (!idle && was < FREEZE && M.p >= FREEZE && to - was < .35) M.flash = .85; M.flash = M.flash < .004 ? 0 : M.flash * exp(-dt * 6.5);        // 快門
    const go = !idle && M.p < FREEZE; M.run += ((go ? 1 : 0) - M.run) * (1 - exp(-dt * (go ? 2.2 : 16))); M.sea += dt * M.run; if (go) M.amp += (1 - M.amp) * (1 - exp(-dt * 1.1));
    const up = M.p > TAP; M.sq = idle ? +up : clamp(M.sq + (up ? dt / TAPTIME : -dt / .5));
    draw(); if (full) words(); if (on && !document.hidden && (!idle || abs(to - M.p) > .0002)) raf = requestAnimationFrame(frame);
  };
  const kick = () => { if (ok && !raf && on && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  addEventListener("scroll", kick, { passive: true }); document.addEventListener("visibilitychange", kick); calm.addEventListener("change", kick);
  addEventListener("pointermove", (e) => { if (e.pointerType === "mouse" && !calm.matches) { tx = e.clientX / innerWidth * 2 - 1; ty = 1 - e.clientY / innerHeight * 2; } }, { passive: true });
  new IntersectionObserver((e) => { on = e[e.length - 1].isIntersecting; kick(); }).observe(box);   // 快速捲走又捲回時會一次收到好幾筆，以最後一筆為準
  const resize = () => { layout(); if (ok) { draw(); if (full) words(); kick(); } };
  new ResizeObserver(() => { const r = stage.getBoundingClientRect(); if (round(r.width) !== W || round(r.height) !== H) resize(); }).observe(stage);
  cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); ok = false; give(); });

  window.STORY = {
    at: () => M.p, draw,
    set(list = []) { own.forEach((x) => g.deleteTexture(x.t)); own = list.map((q) => { let c = q.canvas; const k = 1280 / max(c.width, c.height); if (k < 1) { const d = document.createElement("canvas"); d.width = round(c.width * k); d.height = round(c.height * k); d.getContext("2d").drawImage(c, 0, 0, d.width, d.height); c = d; } return { t: tex(c), r: c.width / c.height }; }); kick(); },
  };

  /* ---------- 開機：先讓水面動起來，照片到齊後再開放捲動 ---------- */
  // 首屏大圖和網頁上那張是同一個檔案，才能無縫接手；直接開檔案時瀏覽器不准讀，就等內嵌的那張
  const fresh = async () => { if (location.protocol.startsWith("http") && await bmpOK()) try { return await createImageBitmap(await (await fetch(still.currentSrc)).blob(), OPT); } catch { /* 改用圖片元件 */ } return still; };
  const useStill = (im = still) => { if (!still.complete || !still.naturalWidth) return false; try { const r = (im.naturalWidth || im.width) / (im.naturalHeight || im.height), w = min(1, r / (IW / IH)), t = tex(im); im.close?.(); if (T.hd) g.deleteTexture(T.hd); T.hd = t; T.rect = [(1 - w) / 2, 0, w, 1]; return true; } catch { return false; } };
  const photos = () => new Promise((r, no) => { if (window.STORY_TEX) return r(window.STORY_TEX); addEventListener("story-tex", () => r(window.STORY_TEX), { once: true }); const end = () => setTimeout(() => window.STORY_TEX ? r(window.STORY_TEX) : no(Error("story-photos.js 沒有載入")), 1500); document.readyState === "complete" ? end() : addEventListener("load", end, { once: true }); });

  (async () => {
 await next(); layout(); document.fonts?.ready.then(resize);
    const [mask, sky] = await Promise.all([load("data:image/webp;base64,UklGRgwHAABXRUJQVlA4IAAHAADQbwCdASrAAzoBPj0cikUpIYjfpEgB4lpbvGAxPcOAwVYCU3QHGavvDnqdgn6GsSb8T/N5td5Xc0gGlZ+VZ+VZ+VZ+VZ+VZ3Xtn5Vn5Vn5Vn5Vn5Vn5Vn5Vn5Vn5Vn5Vn5Vnde2flWflWflWflWflWflWflWflWflWflWflWd17Z+VZ+VZ+VZ+VZ+VZ+VZ+VZ+VZ+VZ+VZ+VZ3Xtn5Vn5WHmtl+cxNZ+VZ+VZ+VZ+VZ+VZ+VZ+VZ+SZLNQmeT5eVX39S0VdxG+lL1Twr80YUxhGQ4/NiJXUQdC4dTyR3sjC/5QMK+eg5sQ5sQ5sQ5sQ5sQ2pLNQmeS7fkp9BogFndYCzMDe8x5KV71+9rZ/0Ls5EoZ1ljSpGUgn1oj6+InP2yKQTJ1eH4QU31Z1/Omh5M1CZ5P8LprPyrPuE3fl/icOTiIcA4EAKYWqO66A3pO8FrpAeOOkWcqzTk9+8oMJ2UK7pTRYXzjN66ZySzF6MZz9sc/bHP2xz+xj4qWYXIhCbRBJOAo35EeVIc2Ic2Ic2Ic2Ic2Ic1ZpcxnR0Dils0z8kCPDI9R08Ms/CCcjQbP8Gz/BtEBEDuR+NCz8WxbnyS83M0NopOI3ziROhHF+o6KnWJJ+d5Xn5/woogkkwfrNQmeT/C6az8qz8qz7aplfK+iAcS7QGqnnWliOoabfE04UJ7zXEbS4tsFQkhkVHkIh6e4xNoiC6QMBFMuGqBi8yzHigF01n5Vn5Vn5Vn5Vn5Vn5aCaJ5M1CZ5P8LprPyrE4Y3Wfl+/wkAflRYtrlqgkkIIPvHplzKaVl6Zm0FEpwJjqQjiCUzIES49MuZTrG7PavSLO0yIrX8dY6J5P8LprPyrPyrPyrPyrPyrPy0NjoGlXSdXaCWZnjOVluBGmcJmoTPJ/hdNZ+VZ+VZ+VZ+VZ+VZ+VZ+VZ+VYqe1n5Vn5Vn5Vn5Vn5Vn5Vn5Vn5Vn5Vn5Vn5Vip7WflWflWflWflWflWflWflWflWflWflWflWKntZ+VZ+VZ+VZ+VZ+VZ+VZ+VZ+VZ+VZ+VZ+VYqe1n5Vn5Vn5Vn5Vn5Vn5Vn5Vn5Vn5Vn5Vn5Vip7WflWflWflWflWflWflWflWflWflWflWflWKntZ+VZ+VZ+VZ+VZ+VZ+VZ+VZ+VZ+VZ+VZ+VYqe1n5Vn5Vn5Vn5Vn5Vn5Vn5Vn5Vn5Vn5Vn5Vip7WflWflWflWflWflWIAA/v/jd5V//A4AAAAAADq/3CVZSQzkys98ApPDBFZMj5CfXvwwEUaB49ZmtAQO8CE+DOrsHW/s1st66/5aAIChuXWl6M8SqXxOAGRydxBf+VE6NgnFZfQgVIk29RGL1DPOUytvomMT5YVB/jULf4ou2Tv2JzaAVXW879VIVPzcaF3lhmrzF0vICuQch/K053twx9FruAeipY5MEG3Z8DaResPmdeIpSL0jB8YN1lak0JpYDwCOMqI74aGsCGFbnKUn4aeqnhgmzIu+FTv24W0iE0Ms8N7qCi8s1IVrGnyOIChS5C/sC/0yA3mu6SwFgcSQWeYbegbgRXG5HsMyLYamrQc3dyCmlDPq33qqECOQNG/cBK3tWc/3VDtjGHunvyJIrDnGmcR/NiAGeT9qCnsf+cIGAFiXZEWOgssSnwBN6CrpUJvpPUhkVywBqHWl5bzdGJ0BZu2fy2hxsCDgF5JpW2FT0m7jvonvpJy240/5dKE8Sn9xUWvUugfuqulpOnxN8OZ0Pu3GXB88YWSbfz1g6/oxaojhzZ0WdZiIIKxszZSSMisAQdqG38VgnX/TPg9oaEgkGnYFH8YZnFC639BceWqV7Gm+FkbHOpqwoa+aTFkRQ/CbljWsF8ckroYk0LMMSNGOGlAFFal9uiAU5rU8hoawvCtwnbjPmo4jlr2bo/Z/hFDMQOmXt0LlpEXMVvChYfVk2Wufwc31fzcOAb46ErVF8016axovQbPs4GLpofXSysdKABcun/gTcsql4/1RzYVIyAAAAAAATwojOkn/h9Fmux/4Bf/NP/4eav8dt8+ixWdPWyqewkbaUDq7MIhqj3fqP/y2hyd+5+68//tR16L8TE4BWbt9DEiOgSIWiu7jhGFUr9+ck8xcFzIZkqo+Irg25/XmO9nHp/5Jc2hek+GTzuvf51m7tA8JmUX/WdVau8/23dd8tEx50ssKjp82skO34+D1sDXp1fR3sQOoIB35bl7GamWnXnNBseQvKHMMekvyBk1//q/YWwaZ430lawVbXSJ0LPSe17ALDQAz/7Z1wzStVA/AAAEd7f+pxh0f9/+YF++VM6v+Yjedir0HNvQqMgMaPe2XeCXT9Sq1t5Yi1HbzSdvFB15AT95Zq4z9np14/RxywaqVDRKfHv5+QmiJK+Xj5A2wAAAAAAAAAAAAAAAAAAAA"), load("data:image/webp;base64,UklGRlIDAABXRUJQVlA4IEYDAABQFwCdASpgADwAPjEUh0KiIQxV2roQAYJQBOnKCo/x+/GeafYP8x/TdtMKDYh9VfMN9On8y8qL1tPPXvodJbO1KOMm4OXshIx34UriO8l8D4vVODAv4FV0qDrjva8YvC7wM+4Z+817qZDSAIlTuLVMSG4TznS6eI5SliT5+fCCOB1OJtlrmfvw3JF79G8nD8MtlrV1Sh8devDpn5ShHWJ0dMajJJS3CGLplu52Ucb6EG9GLplbGy4XrevfXUJkMs3fsAAA/v2dtDbcQcnGl7qsPeaoS4AIOVcR+o1G8lFm4HP3px1r0O1Qb10OvaH+twVotewy45Ibso+0wQDNIrf8BT0IjoRXnC6M8A7bVY1Y7fG4dW7mRztvS8dcCdCCv5NLfmtlsEIW+TGUzrYFduNVH5Srzg9WhG3ckBv+bk7lbBlzcRrLSLlVi9CW4cIFi25ECut97ih20gi0huAF9k34yUsmw5oNABO2HetQ09wbccwgCwDZHIWz8pjX9yLDz7dhoVNjGsZ5TUamJzwGURWphnzT/NOZU4+4i0uwGQU43+tSUn6dXyHW8jciz3KiuqQ4L+CFM6ruZ7pikFna2Evrk+4fFUB0NXbnmsrYgfU1i2hS+lW+0RYXj2iRr6VUYInAftg0xK+fBTzVEgyXMt2/mPffC9VaZDTwh5hN8Kfq6ITJAkByK0fnoGINCHt4DkDWH50HKb430g/AVqMXqORljuyz0i9kzVAnxLpruf6H98LbHUz35RtNs39b/Ly3b48rbT3nvzZ5UXumpzcgjh2SiqTTqVqqa7zqqdgQmX1AkvIM7xVkNFxIf8dvsPqV/BH9BlwMiRQAa6WjLZp0nPZc3x0Q7e9Jt/fVNi6AG0dmzVUFnsX4UdHQ40/dxyGbblhDzKHPChesNUqJphNSj3O9sDzsXmmfJLS7+3Fcnta6Xw3UoJ/10/8IjOdGjn4fUXDq752WM2O3xaxG91174I6q4zR9aQFSLyvKLm8E51w0SkzqScgiF6eQSXHZjZkUcuCjBbS1SL2+wwhXq6lFLJf0DRlwMIbXFE4+LPBOajWujxc3GoI/T6ZIfK8c/G8m+wlgn5m7WDcbmLodIDSFkHbHynPwAAAA")]); T.mask = tex(mask, { srgb: false }); T.sky = tex(sky); T.noise = makeNoise(); T.wave = await makeWave(); T.gobo = flat(255, 255, 255);
    P.harbor = await link(P.harbor); if (!still.complete) await new Promise((r) => { still.addEventListener("load", r, { once: true }); still.addEventListener("error", r, { once: true }); }); await still.decode?.().catch(() => 0);
    still.addEventListener("load", async () => { if (useStill(await fresh())) kick(); });                               // 手機轉向時會換一張圖
    if (useStill(await fresh())) { T.harbor = { t: T.hd, r: IW / IH }; ok = true; M.p = target(); draw(); box.classList.add("sea"); kick(); }
 const X = await photos(); const im = Object.fromEntries(await Promise.all(Object.entries(X).map(async ([k, s]) => [k, await (k === "gobo" ? load : quick)(s)])));
 for (const n of NAMES) { T[n] = { t: tex(im[n]), r: im[n].width / im[n].height }; im[n].close?.(); await next(); }
    T.wood = tex(im.wood, { wrap: g.REPEAT }); await next(); T.gobo = await packGobo(im.gobo); for (const k of ["hide", "table", "print", "wax", "pencil"]) P[k] = await link(P[k]);
    if (g.isContextLost()) return; full = ok = true; if (!box.classList.contains("sea")) M.p = target(); draw(); words(); box.classList.add("live"); kick();
  })().catch((e) => { console.warn("story", e); ok = false; give(); });
})();
