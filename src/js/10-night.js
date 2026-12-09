/* ============================================================
   第一幕 · 夜路：封面、三十步、曲线、成本、资本
   ============================================================ */
const INK = '#0B0C10', PAPER = '#F5F6F8', DIM = 'rgba(245,246,248,.66)', FAINT = 'rgba(245,246,248,.4)';
const INK2 = 'rgba(11,12,16,.68)', INK3 = 'rgba(11,12,16,.42)';
/* 四种字：大标题（黑体，逐字从行底升起）、正文、小标签、来源 */
const H = (o) => Object.assign({ font: 'sans', w: 600, size: 132, lead: 1.2, track: -0.01, mode: 'rise', stagger: 0.05, dur: 1.15, color: PAPER }, o);
const P = (o) => Object.assign({ font: 'sans', w: 400, size: 38, lead: 1.6, color: DIM, mode: 'fade', stagger: 0.012, dur: 0.8 }, o);
const TAG = (o) => Object.assign({ font: 'sans', w: 500, size: 23, track: 0.16, color: FAINT, mode: 'fade', stagger: 0.012, dur: 0.7 }, o);
const NOTE = (o) => Object.assign({ font: 'sans', w: 400, size: 19, track: 0.02, color: 'rgba(245,246,248,.34)', mode: 'fade', stagger: 0.004, dur: 0.8 }, o);
const NUM = (o) => Object.assign({ font: 'num', w: 700, size: 120, mode: 'fade', stagger: 0.03, color: PAPER }, o);

const LOGO = { dark: Img(ASSET.logoDark, 64), light: Img(ASSET.logoLightDark, 64), big: Img(ASSET.logoLight, 320), bigDark: Img(ASSET.logoDark, 200), qr: ASSET.qr ? Img(ASSET.qr, 420) : null };
function cornerLogo(S, dark, alpha) { drawImg(dark ? LOGO.dark : LOGO.light, 150, 78, 40, (alpha == null ? 1 : alpha) * 0.92, 0); }

/* ---------- 01 封面 ---------- */
scene({
  id: 'cover', title: '事情会变得很疯狂', beats: 1,
  notes: ['大家好，我是 AJ。今天我不打算讲得四平八稳。我想直接说结论：事情会变得很疯狂，因为它们确实会。先给大家看一条路。'],
  init(S) {
    S.text('事情会变得\n很{r:疯狂}。', H({ x: 146, y: 250, size: 216, delay: 0.9 }));
    S.text('因为它们确实会。', P({ x: 156, y: 800, size: 46, color: PAPER, delay: 2.3 }));
    S.text('AJ · WaytoAGI　通往 AGI 之路', TAG({ x: 156, y: 972, delay: 2.8 }));
  },
  draw(S) {
    const L = LOOK.night, s = CURVE.sOfYear(2019) - 520 + S.t * 1.6, c = S.cam;
    rideCam(c, s, 1.3, 0, 70, 1.0);
    c.pos[0] = 1.6 + Math.sin(S.t * 0.21) * 0.25; c.at[0] = 30; c.fov = 46; c.update(VIEW.w / VIEW.h);
    drawSky(S, L, { glow: [0.22, -1200, 260, ROAD_HW] });
    drawRoad(S, CURVE.rb, L, { fog: 0.3, pulse: 1, dim: sat(S.t / 2.5) });
    Object.assign(S.post, { bloom: 0.9, thr: 0.8, vig: 0.55, grain: 0.04, fade: [0, 0, 0, 1 - sat(S.t / 1.6)] });
  },
  over(S) { cornerLogo(S, true, sat((S.t - 2.4) / 1.2)); },
});

/* ---------- 02 三十步：一个镜头，从一步路拉到月球之外 ----------
   侧面看。行走的人沿地面的切线往右走，于是走远之后地面会弯下去，露出整个地球。
   画面宽度始终跟着走过的距离缩放。 */
const STEPS_FS = Pass('steps', `
uniform vec2 uRes,uOff; uniform float uS,uT,uMpp,uLen,uCount,uLin,uHuman;
const float R=6.371e6;
float sdSeg(vec2 p,vec2 a,vec2 b){ vec2 pa=p-a,ba=b-a; return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.)); }
void main(){
  vec2 d=vec2(gl_FragCoord.x-uOff.x,(uRes.y-gl_FragCoord.y)-uOff.y)/uS;
  float X=(d.x-300.)*uMpp, Y=(700.-d.y)*uMpp;
  float h=(X*X+Y*Y+2.*R*Y)/(sqrt(X*X+(Y+R)*(Y+R))+R);
  float lw=log(uMpp*1920.)/2.302585;
  vec3 col=vec3(.006,.009,.024);
  vec2 sq=d/24.,id=floor(sq),fr=fract(sq)-.5; float b=h21(id+7.);
  float st=pow(b,8.)*smoothstep(.1,0.,length(fr-(h22(id)-.5)*.7))*3.*(.75+.25*sin(uT*(1.+b*3.)+b*40.));
  float space=1.-exp(-max(h,0.)/9e4);
  col+=vec3(.8,.87,1.)*st*(.2+.8*space);
  col+=vec3(.025,.05,.15)*exp(-max(h,0.)/7e4);
  col+=vec3(.12,.34,.95)*exp(-max(h,0.)/2.4e4)*smoothstep(4.8,6.2,lw)*.8;
  // 月球
  vec2 M=vec2(3.62e8,6.4e7); float mr=max(1.737e6,uMpp*6.); float md=length(vec2(X,Y)-M); float mk=smoothstep(7.3,8.,lw);
  vec2 mn=(vec2(X,Y)-M)/mr; float ml=sat(.55+dot(mn,normalize(vec2(-.6,.6)))*.6);
  col=mix(col,vec3(.86,.85,.8)*ml,smoothstep(uMpp,-uMpp,md-mr)*mk);
  col+=vec3(.5,.55,.7)*exp(-max(md-mr,0.)/(uMpp*14.))*.12*mk;
  float rk=smoothstep(8.3,8.8,lw); float er=length(vec2(X,Y+R))/uMpp, mrr=md/uMpp;
  col+=vec3(.75,.82,1.)*(smoothstep(1.4,.2,abs(er-20.))+smoothstep(1.4,.2,abs(mrr-17.)))*.55*rk;
  // 珠峰（给十公里这个尺度一个参照）
  float ek=smoothstep(3.7,4.3,lw)*smoothstep(6.4,5.6,lw);
  if(ek>0.&&h>0.){ float ax=abs(X-5.2e4); float top=8848.*(1.-ax/1.9e4)+(fbm(vec2(X/2600.,1.))-.5)*2600.*sat(1.-ax/2.2e4); float m=smoothstep(uMpp,-uMpp,h-top);
    vec3 rock=mix(vec3(.05,.06,.1),vec3(.75,.8,.9),smoothstep(5200.,7600.,h)); col=mix(col,rock,m*ek); }
  // 地球
  if(h<0.){
    float big=smoothstep(5.2,6.3,lw);
    vec2 q=vec2(X,Y+R)/R; float z=sqrt(max(1.-dot(q,q),0.)); vec3 n=vec3(q,z);
    float land=smoothstep(.48,.55,fbm(q*2.7+3.));
    float lit=sat(dot(n,normalize(vec3(-.5,.62,.6))));
    vec3 e=mix(vec3(.015,.06,.2),vec3(.04,.11,.08),land)*(.12+1.7*lit)+vec3(1.,.72,.36)*land*pow(h21(floor(q*240.)),16.)*2.4*(1.-lit)*smoothstep(6.7,7.3,lw);
    e+=vec3(.14,.4,1.)*pow(1.-z,2.5)*.55;
    vec3 g=vec3(.014,.018,.036)+vec3(.05,.06,.1)*exp(h/(uMpp*10.));
    col=mix(g,e,big);
  }
  col+=vec3(.3,.36,.6)*exp(-abs(h)/(uMpp*1.1))*.55*(1.-smoothstep(5.,6.2,lw));
  // 人和门，只在人的尺度下看得见
  if(uHuman>0.){
    vec2 p=vec2(X,Y); float pd=min(sdSeg(p,vec2(0.,.3),vec2(0.,1.08))-.2,length(p-vec2(0.,1.5))-.17);
    col=mix(col,vec3(.93,.95,1.),smoothstep(uMpp,-uMpp,pd)*uHuman);
  }
  // 走过的路：六色细带，沿切线
  float sx=X/uMpp, ex=uLen/uMpp; float bandY=d.y-700.; float inX=smoothstep(-1.,1.,sx)*smoothstep(1.,-1.,sx-ex);
  float li=(bandY+9.)/3.; float inB=step(0.,li)*step(li,6.);
  vec3 pc=lane(5.-floor(li));
  col=mix(col,pc*1.25,inB*inX);
  col+=rainbow(sat(1.-li/6.))*exp(-max(abs(bandY)-9.,0.)/7.)*.55*inX*(1.-inB);
  // 每一步的刻度
  for(int k=1;k<=30;k++){ float fk=float(k); if(fk>uCount+.001) break; float xk=uLin>.5?fk:exp2(fk)-1.; float xp=uLin>.5?fk-1.:exp2(fk-1.)-1.;
    float gapPx=(xk-xp)/uMpp; float a=smoothstep(5.,14.,gapPx); float tx=abs(d.x-300.-xk/uMpp);
    col+=vec3(.95)*smoothstep(1.3,.3,tx)*step(-34.,bandY)*step(bandY,-13.)*a*.8; }
  // 走在最前面的那个点
  vec2 hp=vec2(d.x-300.-ex,bandY); float hd=length(hp);
  col+=vec3(1.)*smoothstep(8.,5.,hd)*1.6+vec3(.9,.95,1.)*exp(-hd/16.)*.9+vec3(.6,.75,1.)*exp(-abs(hp.y)/3.)*exp(-abs(hp.x)/90.)*.5;
  o=vec4(col,1.);
}`);
/* 每一次翻倍走 0.5 秒 */
function stepsAt(t) { if (t <= 0) return 0; const k = Math.floor(t / 0.5); return k + E.o3(sat((t / 0.5 - k) * 1.35)); }
/* 任务时长：2 秒起步，翻 n 次。按连续时间换算成人话 */
function fmtTask(n) {
  const sec = 2 * Math.pow(2, n);
  if (sec < 60) return [String(Math.round(sec)), '秒'];
  if (sec < 3600) return [String(Math.round(sec / 60)), '分钟'];
  if (sec < 86400) return [String(Math.round(sec / 3600)), '小时'];
  if (sec < 86400 * 365) return [String(Math.round(sec / 86400)), '天'];
  const y = sec / 86400 / 365; return [y < 10 ? y.toFixed(1) : String(Math.round(y)), '年'];
}
function fmtDist(m) {
  if (m < 1000) return [String(Math.round(m)), '米'];
  const km = m / 1000;
  if (km < 100) return [km.toFixed(1), '公里'];
  if (km < 10000) return [Math.round(km).toLocaleString('en-US'), '公里'];
  return [(km / 10000).toFixed(1), '万公里'];
}
scene({
  id: 'double', title: '再翻十五次', beats: 3, tx: { mode: TX.burn, dur: 1.6, col: [0.5, 0.7, 1.6] },
  notes: [
    '换一种方式看这条线。从 2 秒到今天的十几个小时，其实只是连续翻了 15 次倍。我们把每一次翻倍画成一步，每一步都比上一步远一倍。走了 15 步，大约 33 公里，刚出城。',
    '那就再翻 15 次。任务的长度从十几个小时，变成几天、几个月、几年。第 30 次翻倍：68 年。一个人一辈子的工作量。按现在的速度，翻 15 次需要五到九年。而这条路，已经越过了月球。',
    '这就是为什么我说会很疯狂。我们的直觉是一步一步走的，这条线是一倍一倍走的。前 15 步和后 15 步，步数一样，走出去的距离差了三万倍。',
  ],
  init(S) {
    S.text('换一种方式看这条线', TAG({ x: 150, y: 150 }));
    S.text('七年，\n只是翻了 {a:15} 次。', H({ x: 146, y: 196, size: 116, accent: '#FFB045', on: 0, delay: 0.3 }));
    S.text('把每一次翻倍画成一步，每一步比上一步远一倍。', P({ x: 152, y: 500, size: 34, on: 0, delay: 1.3 }));
    S.text('那就\n{r:再翻 15 次}。', H({ x: 146, y: 196, size: 116, on: 1, delay: 0.2 }));
    S.text('按现在的速度，这需要五到九年。', P({ x: 152, y: 500, size: 34, on: 1, delay: 1.3 }));
    S.cnt = S.text('第 1 次翻倍', TAG({ x: 1770, y: 150, size: 28, align: 'r', color: DIM, on: [0, 1], delay: 1.6, mode: 'none' }));
    S.big = S.text('4', NUM({ x: 1690, y: 196, size: 170, align: 'r', on: [0, 1], delay: 1.6, mode: 'none' }));
    S.unit = S.text('秒', P({ x: 1712, y: 292, size: 46, color: PAPER, on: [0, 1], delay: 1.6, mode: 'none' }));
    S.cap = S.text('', P({ x: 1770, y: 396, size: 32, align: 'r', color: DIM, on: [0, 1], mode: 'none' }));
    S.everest = S.text('珠峰 8,848 米', TAG({ x: 0, y: 0, size: 22, align: 'c', on: [0, 1] }));
    S.moon = S.text('月球', TAG({ x: 0, y: 0, size: 24, align: 'c', color: PAPER, on: [1, 2] }));
    S.earth = S.text('地球', TAG({ x: 0, y: 0, size: 24, align: 'c', color: PAPER, on: [1, 2] }));
    S.text('直觉是一步一步走的。\n这条线，是{r:一倍一倍}走的。', H({ x: 146, y: 160, size: 104, on: 2, delay: 0.2 }));
    S.text('前 15 步：2 秒到 18 小时，走了 33 公里。\n后 15 步：18 小时到 68 年，走到月球之外。', P({ x: 152, y: 850, size: 34, on: 2, delay: 1.5 }));
    S.text('以 2 秒为起点、每步翻一倍的示意；时长按连续时间换算。翻倍速度取每 4 到 7 个月一次（METR）。', NOTE({ x: 152, y: 990, on: [1, 2], delay: 2.4 }));
  },
  draw(S) {
    const tA = S.since(0) - 1.9, tB = S.since(1) - 1.0;
    const n = Math.min(15, stepsAt(tA)) + (S.beat >= 1 ? Math.min(15, stepsAt(tB)) : 0), len = Math.pow(2, n) - 1;
    const mpp = Math.max(len * 1.13, 34) / 1150, lw = Math.log10(mpp * 1920);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    STEPS_FS.run({ uRes: [VIEW.w, VIEW.h], uOff: [VIEW.ox, VIEW.oy], uS: VIEW.s, uT: S.t, uMpp: mpp, uLen: Math.max(len, 0.001), uCount: Math.floor(n + 1e-6), uLin: 0, uHuman: 1 - remap(lw, 2.3, 3.3) });
    const done = Math.floor(n + 1e-6), f = fmtTask(done);
    S.cnt.set('第 ' + Math.max(1, done) + ' 次翻倍'); S.big.set(f[0]); S.unit.set(f[1]);
    S.big.o.x = 1770 - (f[1].length * 46 + 14); S.unit.o.x = 1770 - f[1].length * 46;
    S.cap.set(done === 15 ? '今天，大约在这里' : done >= 30 ? '一个人一辈子的工作量' : '');
    const at = (X, Y) => ({ x: 300 + X / mpp, y: 700 - Y / mpp });
    let a = at(5.2e4, 8848); S.everest.p = { x: a.x, y: a.y - 52, alpha: remap(lw, 4.0, 4.4) * (1 - remap(lw, 5.5, 6.0)) };
    a = at(3.62e8, 6.4e7); S.moon.p = { x: a.x, y: a.y - 58, alpha: remap(lw, 7.7, 8.2) };
    a = at(0, 0); S.earth.p = { x: a.x - 6, y: a.y + 36, alpha: remap(lw, 8.2, 8.6) };
    Object.assign(S.post, { bloom: 0.75, thr: 0.9, vig: 0.45, grain: 0.035 });
  },
  over(S) { cornerLogo(S, true, 1); },
});

/* ---------- 03 曲线：骑着这条路，从 2019 开到今天 ---------- */
function fmtDur(min) {
  if (min < 1) return [String(Math.max(1, Math.round(min * 60))), '秒'];
  if (min < 60) return [min < 10 ? min.toFixed(1) : String(Math.round(min)), '分钟'];
  const h = min / 60; return [h < 10 ? h.toFixed(1) : String(Math.round(h)), '小时'];
}
const MILES = [['GPT-2 · 2019', 2019.12, '2 秒'], ['GPT-3.5 · 2022', 2022.2, '36 秒'], ['GPT-4 · 2023', 2023.2, '4 分钟'], ['o1 · 2024', 2024.95, '39 分钟'], ['GPT-5 · 2025', 2025.6, '3.4 小时'], ['Claude Mythos Preview · 2026', 2026.27, '17 小时']];
const WALL = [['一周的工作', 40, '2027 年前后'], ['一个月的工作', 167, '2027 – 2028'], ['一整年的工作', 2000, '2028 – 2030']];
function curveSigns(S, on) {
  S.signs = MILES.map((m) => ({ s: CURVE.sOfYear(m[1]), a: S.text(m[0], TAG({ size: 26, align: 'c', color: DIM, on, track: 0.08 })), b: S.text(m[2], H({ size: 86, align: 'c', mode: 'none', on })) }));
  S.marks = new Float32Array(10).fill(-1e6); S.signs.forEach((g, i) => { S.marks[i] = g.s; });
}
function drawSigns(S, k) {
  const c = S.cam;
  for (const g of S.signs) {
    const q = CURVE.at(g.s), w = V3.add(V3.ma(q.p, q.N, 3.3), [-(ROAD_HW + 3.6), 0, 0]), pr = c.project(w), dist = V3.len(V3.sub(w, c.pos));
    const al = pr.w > 1 ? remap(dist, 125, 80) * remap(dist, 9, 16) * k : 0, sc = Math.min(1.5, 30 / Math.max(dist, 1));
    g.a.p = { x: pr.x, y: pr.y - 80 * sc, scale: sc, alpha: al }; g.b.p = { x: pr.x, y: pr.y - 42 * sc, scale: sc, alpha: al };
  }
}
scene({
  id: 'curve', title: '曲线：AI 能独立完成多长的任务', beats: 4, tx: { mode: TX.warp, dur: 1.6, c: [0.72, 0.43] },
  notes: [
    'METR 这家机构只做一件事：每出一个新模型，就量一次，它能独自做完多长的任务。长度用人类专家做这件事要花的时间来算。我们把量出来的数字修成一条路，路面的高度就是任务的长度。',
    '2019 年的 GPT-2，2 秒。2023 年的 GPT-4，4 分钟。去年的 GPT-5，3 个多小时。今年春天的模型，17 小时，而且 METR 说他们的题库到这里已经量不准了。平均每 7 个月翻一倍，最近三年是每 4 个月。',
    '站在今天回头看，路几乎是平的，七年好像没走多远，这就是我们觉得「也就那样」的原因。然后抬头。',
    '退远一点看整面墙。我没有换坐标，纵轴还是那个纵轴。一周的工作、一个月的工作、一整年的工作，都在这面墙上，时间就在未来两三年。这是外推，可能错。但过去七年，每次预测出错，都是因为画得太矮。',
  ],
  init(S) {
    curveSigns(S, [0, 2]);
    S.text('这条路的高度，是 AI 能独立做完的事', TAG({ x: 150, y: 150, on: [0, 1] }));
    S.text('一件事，\nAI 能独自\n做多久？', H({ x: 146, y: 196, size: 124, on: 0, delay: 0.5 }));
    S.text('METR 每测一个新模型，就量一次。\n我们把量出来的时长，修成一条路。', P({ x: 152, y: 690, size: 34, on: 0, delay: 1.7 }));
    S.yr = S.text('2019', NUM({ x: 1770, y: 150, size: 34, w: 600, align: 'r', color: FAINT, track: 0.1, mode: 'none', on: [0, 2] }));
    S.val = S.text('2', NUM({ x: 1600, y: 196, size: 170, align: 'r', mode: 'none', on: [0, 2] }));
    S.unit = S.text('秒', P({ x: 1620, y: 292, size: 46, color: PAPER, mode: 'none', on: [0, 2] }));
    S.text('每 {a:7} 个月，翻一倍。', H({ x: 146, y: 770, size: 80, accent: '#FFFA6D', on: 1, delay: 3.2 }));
    S.text('2023 年之后更快：每 4 个月。', P({ x: 152, y: 884, size: 38, on: 1, delay: 8.5 }));
    S.text('回头看，好像没走多远。', H({ x: 146, y: 170, size: 100, on: 2, delay: 0.9 }));
    S.text('抬头看，路{r:立起来了}。', H({ x: 146, y: 170 + 100 * 1.24, size: 100, on: 2, delay: 5.6 }));
    S.text('退远一点，\n看整面墙。', H({ x: 146, y: 170, size: 124, on: 3, delay: 0.6 }));
    S.text('纵轴没有做任何处理。\n一周、一个月、{r:一整年}的工作，\n都在这面墙上。', P({ x: 152, y: 540, size: 44, w: 600, color: PAPER, lead: 1.5, on: 3, delay: 3.4 }));
    S.text('墙是外推出来的，可能画错。\n但过去七年，每一次画错，都是画得太矮。', P({ x: 152, y: 770, size: 30, on: 3, delay: 4.8 }));
    S.text('数据：METR Time Horizon 1.1（2026），50% 成功率口径，任务以软件工程为主。\n按每 4 个月和每 7 个月翻一倍两种速度外推。一周 / 一个月 / 一年 = 40 / 167 / 2000 工作小时。', NOTE({ x: 152, y: 950, lead: 1.6, on: 3, delay: 5.4 }));
    S.wall = WALL.map((w, i) => ({ h: w[1] * CURVE.YS, a: S.text('——  ' + w[0], P({ size: 36, w: 600, color: PAPER, on: 3, delay: 1.6 + i * 0.55 })), b: S.text(w[2], NUM({ size: 26, w: 500, color: DIM, track: 0.06, on: 3, delay: 1.9 + i * 0.55 })) }));
  },
  draw(S) {
    const L = LOOK.night, c = S.cam, sN = CURVE.sNow;
    const yr = lerp(2018.7, CURVE.NOW, E.io(S.since(1) / 16)), s = CURVE.sOfYear(yr);
    let fogK = 0.55;
    rideCam(c, s, 2.1, 0, 55, 1.5); c.pos[0] = 0.9; c.at[0] = 8; c.fov = 50;
    if (S.beat >= 2) {
      // 原地回头，再转回来、抬头
      const t = S.since(2), base = c.pos.slice(), X = [1, 0, 0];
      const uB = t < 4.3 ? E.io((t - 0.2) / 2.3) : 1 - E.io((t - 4.3) / 2.1), up = E.io((t - 5.4) / 2.6);
      const fw = V3.norm(V3.sub(V3.lerp(CURVE.at(sN + 55).p, CURVE.at(sN + 520).p, up), base)), bk = V3.norm(V3.sub(V3.add(CURVE.at(sN - 150).p, [0, 6, 0]), base));
      const dir = V3.norm(V3.add(V3.add(V3.mul(fw, 1 - uB), V3.mul(bk, uB)), V3.mul(X, -Math.sin(Math.PI * uB) * 1.1)));
      c.at = V3.ma(base, dir, 50); c.up = V3.norm(V3.lerp(CURVE.at(sN).N, [0, 1, 0], E.io(t / 1.5) * (1 - up * 0.7)));
      c.fov = lerp(50, 58, up);
    }
    if (S.beat >= 3) {
      // 退到九百米外，仰头看整面墙
      const k = E.io5(S.since(3) / 3.6), wz = CURVE.at(CURVE.sOfHeight(300)).p[2];
      c.pos = V3.lerp(c.pos, [64, 7, wz - 760], k); c.at = V3.lerp(c.at, [0, 622, wz], k); c.up = V3.norm(V3.lerp(c.up, [0, 1, 0], k)); c.fov = lerp(c.fov, 84, k);
      fogK = lerp(0.55, 0.1, k);
    }
    c.update(VIEW.w / VIEW.h);
    drawSky(S, L, { glow: [0.22, -1200, 262, ROAD_HW], fog: 1 });
    drawRoad(S, CURVE.rb, L, { fog: fogK, pulse: 1, marks: S.marks, markK: 1, minPx: 3.2, dim: S.beat >= 3 ? 1 + 1.2 * sat(S.since(3) / 3) : 1 });
    drawSigns(S, S.beat >= 3 ? 1 - sat(S.since(3) / 0.5) : 1);
    // 右上角的读数：现在骑到哪一年、能做多长的事
    const f = fmtDur(CURVE.minutes(Math.max(yr, 2019.12)));
    S.yr.set(Math.floor(Math.max(yr, 2019)) + ' 年'); S.val.set(f[0]); S.unit.set(f[1]);
    S.unit.o.x = 1770 - f[1].length * 46; S.val.o.x = S.unit.o.x - 16;
    if (S.beat >= 3) {
      const wz = CURVE.sOfHeight(1), k = sat(S.since(3) / 3);
      S.wall.forEach((w) => { const q = CURVE.at(CURVE.sOfHeight(w.h)), pr = c.project(q.p); w.a.p = { x: pr.x + 14, y: pr.y - 26, alpha: pr.w > 0 ? k : 0 }; w.b.p = { x: pr.x + 110, y: pr.y + 26, alpha: pr.w > 0 ? k : 0 }; });
    }
    Object.assign(S.post, { bloom: 0.9, thr: 0.8, vig: 0.5, grain: 0.04 });
  },
  over(S) { cornerLogo(S, true, 1); },
});
