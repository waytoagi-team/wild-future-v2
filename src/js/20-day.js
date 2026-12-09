/* ============================================================
   第二幕 · 天亮之后：结伴、留路标、一群人、灯
   ============================================================ */
const DH = (o) => H(Object.assign({ color: INK }, o));
const DP = (o) => P(Object.assign({ color: INK2 }, o));
const DTAG = (o) => TAG(Object.assign({ color: INK3 }, o));
const DAYPOST = { bloom: 0.12, thr: 1.3, vig: 0.1, grain: 0.022, exp: 1, fade: [1, 1, 1, 0] };

/* ---------- 05 路：俯视一条环形的彩虹路，它就是 logo ---------- */
const RING = (() => {
  const k = ROAD_HW / 13.35, Rm = 31.15 * k, n = 257;
  const rb = ribbon(n, (i) => { const a = i / (n - 1) * Math.PI * 2; return { p: [Math.cos(a) * Rm, 0.03, Math.sin(a) * Rm], side: [-Math.cos(a), 0, -Math.sin(a)], n: [0, 1, 0] }; }, ROAD_HW);
  const tile = 50 * k, off = (51.5 - 25) * k;
  return { rb, k, Rm, tile, T: [off, 0, off] };
})();
const LOGO_BOX = { x: 422, y: 445, h: 190 };
const MASK = Pass('mask', `
uniform vec2 uRes,uOff; uniform float uS,uK,uStar; uniform vec4 uBox; uniform vec3 uBg;
float star(vec2 p,float r){ p=abs(p)/r; return pow(p.x,.62)+pow(p.y,.62)-1.; }
void main(){
  vec2 d=vec2(gl_FragCoord.x-uOff.x,(uRes.y-gl_FragCoord.y)-uOff.y)/uS;
  vec2 c=uBox.xy+uBox.z*.5; vec2 q=abs(d-c)-uBox.z*.5+uBox.w; float sd=length(max(q,0.))+min(max(q.x,q.y),0.)-uBox.w;
  float outside=smoothstep(-.6,.6,sd)*uK; vec4 col=vec4(uBg*outside,outside);
  float u=uBox.z/50.; vec2 l=(d-uBox.xy)/u;
  float st=min(star(l-vec2(10.5,10.5),4.3),star(l-vec2(5.5,22.5),2.2)); float a=smoothstep(.06,-.06,st)*uStar*(1.-outside);
  col=col*(1.-a)+vec4(0.,0.,0.,a); o=col;
}`);
scene({
  id: 'way', title: '看不清的时候：结伴，留路标', beats: 2, tx: { mode: TX.fade, dur: 1.4 },
  notes: [
    '看不清前面的时候，人会做一件很老的事：结伴走，然后给后面的人留下路标。不需要有人知道终点，只需要有人比你早走一步，并且愿意告诉你那一步怎么走。',
    '2023 年春天，有一群人开始做这件事，起了一个很直白的名字：通往 AGI 之路，WaytoAGI。从天上看，这条路长这样。它只有一句使命：让更多人因 AI 而强大。',
  ],
  init(S) {
    const r = rng(21); S.crowd = Crowd(46, 4); const pts = [];
    for (let i = 0; i < 46; i++) { const a = r() * Math.PI * 2, rad = RING.Rm + (r() - 0.5) * ROAD_HW * 1.7; pts.push([Math.cos(a) * rad, Math.sin(a) * rad]); }
    S.crowd.snap(pts);
    S.text('天亮之后', DTAG({ x: 150, y: 150, on: 0 }));
    S.text('看不清的时候，\n人会做一件\n很老的事。', DH({ x: 146, y: 196, size: 112, on: 0, delay: 1.2 }));
    S.text('结伴。然后给后面的人，留下路标。', DP({ x: 152, y: 650, size: 40, color: INK, on: 0, delay: 3.0 }));
    S.text('2023 年春天开始，一群人一起修的一条路。', DP({ x: 960, y: 690, size: 38, align: 'c', on: 1, delay: 4.6 }));
    S.text('让更多人因 AI 而强大。', DH({ x: 960, y: 770, size: 64, align: 'c', on: 1, delay: 5.2 }));
  },
  draw(S) {
    const L = LOOK.day, c = S.cam, k = E.io5((S.since(1) - 0.2) / 3.4), T = RING.T;
    const pxu = LOGO_BOX.h / RING.tile, H2 = RING.tile / (2 * Math.tan(10 * Math.PI / 180)) * 1080 / LOGO_BOX.h;
    const cx = T[0] - (960 - (LOGO_BOX.x + LOGO_BOX.h / 2)) / pxu, cz = T[2];
    const a = 0.5 + S.t * 0.02, low = [Math.sin(a) * 34, 8.5, -Math.cos(a) * 34];
    c.pos = V3.lerp(low, [cx, H2, cz], k); c.at = V3.lerp([-19, 0, -3], [cx, 0, cz], k); c.up = V3.norm(V3.lerp([0, 1, 0], [0, 0.02, 1], Math.pow(k, 0.6))); c.fov = lerp(40, 20, k); c.far = 20000;
    c.update(VIEW.w / VIEW.h);
    const Lk = mixLook(L, Object.assign({}, L, { fog: 0, gvar: 0, sunCol: [0, 0, 0], haze: [0, 0, 0, 5] }), k);
    drawSky(S, Lk);
    drawRoad(S, RING.rb, Lk, { pulse: 0 });
    S.crowd.draw(S, Lk, { count: k > 0.55 ? 0 : 46 });
    S.k = k;
    Object.assign(S.post, DAYPOST, { fade: [1, 1, 1, 1 - sat(S.t / 1.6)] });
  },
  over(S) {
    const k = S.k, m = sat((k - 0.82) / 0.18), f = E.io((S.since(1) - 3.9) / 1.2);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    MASK.run({ uRes: [VIEW.w, VIEW.h], uOff: [VIEW.ox, VIEW.oy], uS: VIEW.s, uK: m, uStar: E.back((S.since(1) - 3.5) / 0.7), uBox: [LOGO_BOX.x, LOGO_BOX.y, LOGO_BOX.h, LOGO_BOX.h * 8 / 50], uBg: hex('#F5F5F2') });
    drawImg(LOGO.big, LOGO_BOX.x, LOGO_BOX.y, LOGO_BOX.h, f, 0);
    cornerLogo(S, false, S.beat === 0 ? sat(S.t - 1.5) : 1 - sat(S.since(1) / 0.6));
  },
});

/* ---------- 06 起点：一页笔记，后来的人一页一页往前铺 ---------- */
scene({
  id: 'origin', title: '一页笔记，铺成一条路', beats: 2, tx: { mode: TX.slats, dur: 1.5 },
  notes: [
    '这条路的起点很小。2023 年 4 月 26 日，一份整理 AI 资料的学习笔记被公开了出来。然后有人往里补了一页教程，有人改了一个错，有人加了一个工具。',
    '三年半，一页一页，它铺成了今天中文世界最大的开源 AI 知识库之一：一千多万学习者，访问超过一亿次，六百多场活动，五十二座城市，八个国家。每一页都是一个走在前面一步的人，写给后面一步的人的。',
  ],
  init(S) {
    const r = rng(31), N = 6 * 96; S.bx = Boxes(N); S.cell = [];
    for (let i = 0; i < N; i++) { const ln = i % 6, row = Math.floor(i / 6); S.cell.push({ t: [(ln - 2.5) * 1.4, 0.03, row * 1.52], col: PALRGB[ln], d: row * 0.045 + r() * 0.5, from: [(r() - 0.5) * 26, 7 + r() * 12, (r() - 0.3) * 14], ax: V3.norm([r() - 0.5, r() - 0.5, r() - 0.5]), sp: (r() - 0.5) * 9 }); }
    S.first = 2;
    S.text('2023.04.26', DTAG({ x: 150, y: 150, on: 0 }));
    S.text('起点，\n是{a:一页}公开的笔记。', DH({ x: 146, y: 196, size: 116, accent: '#E5343F', on: 0, delay: 0.6 }));
    S.text('后来的人往里补了一页。又一页。', DP({ x: 152, y: 520, size: 40, on: 0, delay: 1.8 }));
    S.text('三年半之后', DTAG({ x: 150, y: 150, on: 1 }));
    S.text('它被铺成了\n一条路。', DH({ x: 146, y: 196, size: 116, on: 1, delay: 0.4 }));
    const nums = [['1000 万+', '学习者'], ['1 亿+', '次知识库访问'], ['600+', '场活动'], ['52 城 · 8 国', '有人在一起学']];
    nums.forEach((n, i) => { S.text(n[0], NUM({ x: 150, y: 520 + i * 104, size: 76, color: INK, on: 1, delay: 2.2 + i * 0.35 })); S.text(n[1], DP({ x: 610, y: 548 + i * 104, size: 34, on: 1, delay: 2.4 + i * 0.35 })); });
    S.text('每一页，都是走在前面一步的人，写给后面一步的人的。数字来自 WaytoAGI 官方介绍，截至 2026 年。', NOTE({ x: 152, y: 990, color: INK3, on: 1, delay: 4.2 }));
  },
  draw(S) {
    const L = LOOK.day, c = S.cam, b = S.bx, t0 = S.since(0), t1 = S.since(1);
    for (let i = 0; i < b.n; i++) {
      const q = S.cell[i], isFirst = i === S.first, e = isFirst ? E.o5((t0 - 0.2) / 1.4) : E.o5((t1 - 0.3 - q.d) / 1.5), paint = isFirst ? E.io((t1 - 0.4) / 1) : E.io((t1 - 1.6 - q.d) / 0.9);
      const p = V3.lerp(V3.add(q.t, q.from), q.t, e), sc = e > 0 ? 1 : 0;
      b.set(i, p, [1.3 * sc, 0.05, 1.42 * sc], V3.lerp([0.985, 0.985, 0.975], q.col, paint), 0, quatAxis(q.ax, (1 - e) * q.sp));
    }
    b.flush();
    const k = E.io5(t1 / 4.2);
    c.pos = V3.lerp([7.5, 3.6, -6.5], [13, 12, -22], k); c.at = V3.lerp([3.4, 0, 1.2], [9, 0, 44], k); c.up = [0, 1, 0]; c.fov = lerp(36, 46, k); c.update(VIEW.w / VIEW.h);
    drawSky(S, L);
    b.draw(S, L, { edge: 9, fog: 1.2 });
    Object.assign(S.post, DAYPOST);
  },
  over(S) { cornerLogo(S, false, 1); },
});

/* ---------- 07 一群人：一千四百个小人，排出他们一起做过的事 ---------- */
scene({
  id: 'crowd', title: '走的人多了', beats: 3, tx: { mode: TX.bands, dur: 1.7 },
  notes: [
    '「其实地上本没有路，走的人多了，也便成了路。」这句话放在今天特别贴切。屏幕上每一个小人，是社区里的一个人。',
    '一群人一起走，能走出什么？2024 年，三百多个互不相识的人，用 AI 从零做出了一台春晚。2025 年接近一千人。今年，央视网联合出品。',
    '还有离谱村：九百个人共创的一个原创 IP，拿到了 MIT AI 电影黑客松的 Best Video。没有人给他们发工资。他们只是在同一条路上。',
  ],
  init(S) {
    const N = 1500, r = rng(41); S.crowd = Crowd(N, 9); S.N = N;
    const g = (s, w) => glyphPoints(s, N, w, FONTS.sans, 5).map((p) => [-p[0] - 24, p[1] + 2]);
    S.forms = [g('路', 30), g('春晚', 46), g('离谱村', 52)];
    S.scatter = []; for (let i = 0; i < N; i++) S.scatter.push([(r() - 0.5) * 150, (r() - 0.35) * 110]);
    S.text('鲁迅《故乡》', DTAG({ x: 150, y: 150, on: 0 }));
    S.text('走的人多了，\n也便成了{a:路}。', DH({ x: 146, y: 196, size: 116, accent: '#E5343F', on: 0, delay: 0.5 }));
    S.text('每一个小人，是社区里的一个人。', DP({ x: 152, y: 520, size: 38, on: 0, delay: 2.4 }));
    S.text('AI 春晚', DTAG({ x: 150, y: 150, on: 1 }));
    S.text('互不相识的人，\n做了一台{a:春晚}。', DH({ x: 146, y: 196, size: 108, accent: '#E5343F', on: 1, delay: 0.4 }));
    S.text('2024 年，300 多位共创者，50 多个节目。\n2025 年，近 1000 位。\n2026 年，央视网联合出品。', DP({ x: 152, y: 510, size: 34, lead: 1.7, on: 1, delay: 1.8 }));
    S.text('离谱村', DTAG({ x: 150, y: 150, on: 2 }));
    S.text('九百个人，\n造了一座{a:村子}。', DH({ x: 146, y: 196, size: 108, accent: '#E5343F', on: 2, delay: 0.4 }));
    S.text('900 人共创的原创 IP，\nMIT AI 电影黑客松 Best Video。\n没有人给他们发工资。他们只是在同一条路上。', DP({ x: 152, y: 510, size: 34, lead: 1.7, on: 2, delay: 1.8 }));
    S.text('数字来自 WaytoAGI 公开介绍与三周年文章，上台前请与团队再核对一遍。', NOTE({ x: 152, y: 990, color: INK3, on: [1, 2], delay: 3.4 }));
  },
  enter(S, settled) { S.crowd.snap(S.scatter); S.formed = -1; if (settled) { S.crowd.snap(S.forms[S.beat]); S.formed = S.beat; } },
  draw(S) {
    const L = LOOK.day, c = S.cam;
    if (S.formed !== S.beat) { S.crowd.form(S.forms[S.beat], S.beatAt[S.beat] + 0.5, 1.6); S.formed = S.beat; }
    c.pos = [0, 74 + Math.sin(S.t * 0.1) * 1.5, -56]; c.at = [0, 0, 3]; c.up = [0, 1, 0]; c.fov = 42; c.update(VIEW.w / VIEW.h);
    drawSky(S, L);
    S.crowd.draw(S, L, { dur: 2.6 });
    Object.assign(S.post, DAYPOST);
  },
  over(S) { cornerLogo(S, false, 1); },
});

/* ---------- 08 灯：黄昏，路上全是提灯的人，一直排到墙上 ---------- */
scene({
  id: 'lights', title: '没有人需要一个人去', beats: 2, tx: { mode: TX.burn, dur: 2.0, col: [1.6, 0.7, 0.3] },
  notes: [
    '回到那条路上。墙还在，还是那么陡。但是天黑下来以后你会发现，路上全是灯。每一盏灯是一个人，有的比你早出发一年，有的只早一天。未来不等任何人，但没有人需要一个人去。',
    '欢迎大家上路。通往 AGI 之路，waytoagi.com。谢谢。',
  ],
  init(S) {
    const r = rng(51), N = 5200; S.pc = PointCloud(N); S.seed = [];
    for (let i = 0; i < N; i++) {
      const u = r(); S.seed.push([u * u * 2300 + r() * 40, (r() - 0.5) * 7.4, 0.5 + r() * 0.9, 2.2 + r() * 2.6]);
      const warm = r() < 0.8, col = warm ? [1, 0.66 + r() * 0.12, 0.3] : PALRGB[Math.floor(r() * 6)], g = 1.5 + r() * 1.8;
      S.pc.col.set([col[0] * g, col[1] * g, col[2] * g, 0.34 + r() * 0.3], i * 4);
    }
    S.pc.flush('col');
    S.text('未来不等任何人。', H({ x: 146, y: 180, size: 120, on: 0, delay: 1.0 }));
    S.text('但没有人需要\n{r:一个人去}。', H({ x: 146, y: 180 + 120 * 1.3, size: 120, on: 0, delay: 3.2 }));
    S.text('每一盏灯，是一个比你早出发一点的人。', P({ x: 152, y: 720, size: 38, on: 0, delay: 5.0 }));
    S.text('上路吧。', H({ x: 146, y: 250, size: 150, on: 1, delay: 0.4 }));
    S.text('waytoagi.com', NUM({ x: 150, y: 640, size: 54, w: 500, track: 0.02, on: 1, delay: 1.8 }));
    S.text('谢谢 · AJ', TAG({ x: 152, y: 972, on: 1, delay: 2.4 }));
    S.text('这份演示的每一帧都是实时算出来的：' + ASSET.loc + ' 行代码，除了 logo 没有用一张现成的图。Claude Fable 5.2，2026 年 11 月。', NOTE({ x: 1770, y: 984, align: 'r', on: 1, delay: 3.4 }));
  },
  draw(S) {
    const L = mixLook(LOOK.dusk, LOOK.night, E.io(S.since(1) / 4) * 0.55), c = S.cam;
    const s = CURVE.sNow - 330 + S.t * 1.1;
    rideCam(c, s, 2.4, 0, 80, 9); c.pos[0] = 2.4; c.at[0] = 34; c.fov = 50; c.update(VIEW.w / VIEW.h);
    drawSky(S, L, { glow: [0.14, -1200, 262, ROAD_HW] });
    drawRoad(S, CURVE.rb, L, { fog: 0.3, pulse: 0.6, minPx: 2.6, dim: 0.8 });
    const pc = S.pc, on = sat((S.t - 0.6) / 5);
    for (let i = 0; i < pc.n; i++) { const q = S.seed[i], ss = s - 40 + (q[0] + S.t * q[3]) % 2340, f = CURVE.at(ss); pc.pos[i * 3] = f.p[0] + q[1]; pc.pos[i * 3 + 1] = f.p[1] + f.N[1] * q[2]; pc.pos[i * 3 + 2] = f.p[2] + f.N[2] * q[2]; }
    pc.flush('pos'); pc.draw(S, { gain: 1.1, min: 1.5, fog: 0.00035, count: Math.floor(pc.n * on) });
    Object.assign(S.post, { bloom: 1.25, thr: 0.8, vig: 0.5, grain: 0.04, exp: 1, fade: [0, 0, 0, 0] });
  },
  over(S) {
    const k = E.io((S.since(1) - 1.0) / 1.2);
    drawImg(LOGO.bigDark, 150, 500, 92, k, 0);
    if (LOGO.qr) drawImg(LOGO.qr, 1770, 300, 300, E.io((S.since(1) - 1.6) / 1.2), 1);
    cornerLogo(S, true, S.beat === 0 ? 1 : 1 - sat(S.since(1) / 0.6));
  },
});
