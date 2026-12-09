/* ---------- 04 爬升：沿着那面墙往上，穿过四道门（四个理由），直到白屏 ---------- */
const GATE = Prog('gate', `
layout(location=0) in vec2 aQ; uniform mat4 uVP; uniform vec3 uO,uX,uN; uniform vec2 uSize; out vec2 vP;
void main(){ vP=(aQ-.5)*uSize; vec3 w=uO+uX*vP.x+uN*(vP.y+uSize.y*.5+.4); gl_Position=uVP*vec4(w,1.); }`, `
in vec2 vP; uniform vec2 uSize; uniform vec3 uCol; uniform float uK;
void main(){ vec2 d=abs(vP)-uSize*.5+vec2(1.6); float sd=length(max(d,0.))+min(max(d.x,d.y),0.)-1.2; float a=exp(-abs(sd)*2.6)*.9+smoothstep(.12,.0,abs(sd))*2.4; o=vec4(mix(uCol,vec3(1.),smoothstep(.2,0.,abs(sd)))*a*uK,0.); }`);
const FORM = Prog('form', `
uniform mat4 uVP; uniform int uForm; uniform float uFT,uT,uPx,uK; uniform vec3 uO,uX,uN,uTn; out vec3 vCol;
void main(){
  float i=float(gl_VertexID); vec3 r=h13(i+1.), r2=h13(i*1.37+11.); vec3 p=vec3(0.); vec3 col=vec3(1.); float sz=.3, a=1.;
  if(uForm==0){ // 一个人，带着 1、10、100、1000 个 agent
    float nv=pow(10.,clamp((uFT-1.2)*.8,0.,3.)); a=i<.5?1.:smoothstep(0.,.6,nv-i+1.);
    float rad=i<.5?0.:.8+.4*sqrt(i); float th=i*2.39996+uT*.5/(1.+rad*.25); float y=1.-2.*fract(i*.61803); float rr=sqrt(max(1.-y*y,0.));
    p=vec3(cos(th)*rr,y*.8,sin(th)*rr)*rad+vec3(-8.,9.,0.); col=i<.5?vec3(3.):lane(floor(r.x*6.))*1.2; sz=i<.5?.8:.22+.2*r.y; }
  else if(uForm==1){ // 一个越转越快的圈
    float ph=uFT*.35+uFT*uFT*.09; float th=r.x*6.2832+ph*(.75+.5*r.y); float R=6.+ (r.z-.5)*(.4+2.4*r2.x*r2.x);
    p=vec3(cos(th)*R,sin(th)*R,(r2.y-.5)*1.4)+vec3(-8.,9.,0.); float head=pow(fract(th/6.2832*3.-ph*.15),6.);
    col=rainbow(fract(th/6.2832))*(.5+2.2*head); sz=.16+.3*r2.z*head+.1; a=smoothstep(0.,1.5,uFT-.4-r.x*1.2); }
  else if(uForm==2){ // 灯火铺到天边：每一点光是一个头脑
    float ix=mod(i,130.), iz=floor(i/130.); float lx=(ix-65.+r.x*.6)*1.5; lx+=sign(lx+.001)*6.5; float lz=iz*2.4+r.y*1.6-24.;
    float tall=step(.86,r2.x); p=vec3(lx,.5+tall*r2.y*r2.y*14.+r.z*.6,lz);
    float bl=.45+.55*sin(uT*(1.5+r2.z*7.)+r.z*50.); col=mix(vec3(1.,.82,.55),lane(floor(r.x*6.)),step(.72,r2.y))*(.6+1.3*bl); sz=.2+.16*r.z;
    a=smoothstep(0.,6.,(uFT-.6)*46.-length(vec2(lx*.5,lz))); }
  else { // 一百年的刻度，压成十年
    float j=floor(r.x*100.); float k=eio((uFT-2.2)/2.6); float W=mix(27.,2.7,k); float major=step(mod(j,10.),.5);
    W=mix(27.,4.2,k); p=vec3(-8.+(.5-j/100.)*W,6.+r.y*(2.4+2.6*major)+k*r.y*2.,0.);
    col=mix(vec3(.85,.9,1.),rainbow(j/100.),.25+.75*k)*(.8+k*1.6); sz=.15+.1*major; a=smoothstep(0.,.8,uFT-.5-j*.008); }
  vec3 w=uO+uX*p.x+uN*p.y+uTn*p.z; gl_Position=uVP*vec4(w,1.);
  float s=sz*uPx/max(gl_Position.w,.01); gl_PointSize=clamp(s,1.5,80.); vCol=col*a*uK*min(1.,s/1.5);
}`, `
in vec3 vCol; void main(){ vec2 d=gl_PointCoord-.5; float a=exp(-dot(d,d)*20.)*1.15-.008; if(a<=0.) discard; o=vec4(vCol*a,0.); }`);
const _gateVao = gl.createVertexArray();
gl.bindVertexArray(_gateVao); gl.bindBuffer(gl.ARRAY_BUFFER, _quadBuf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
const _noVao = gl.createVertexArray();
const GATES = [{ yr: '01', h: 700, col: PALRGB[1], n: 1001 }, { yr: '02', h: 1900, col: PALRGB[2], n: 7000 }, { yr: '03', h: 3700, col: PALRGB[4], n: 15600 }, { yr: '04', h: 6200, col: PALRGB[5], n: 5000 }];
GATES.forEach((g) => { g.s = CURVE.sOfHeight(g.h); });
scene({
  id: 'climb', title: '为什么会疯狂：四个理由', beats: 6, tx: { mode: TX.tilt, dur: 1.6 },
  notes: [
    '为什么我敢说墙是真的？下面四件事，每一件单独拿出来都讲得通，没有一件需要奇迹。但把它们合在一起，结论听上去就很离谱。请大家记住：离谱的结论，不等于错的结论。',
    '第一，它能被复制。爱因斯坦只有一个，培养下一个要二十年。而一个模型学会了一件事，下一秒就可以有一千个它同时在做。你身边不再是一个助手，是一支不下班的队伍。',
    '第二，它开始研究它自己。最聪明的模型，拿去做什么最划算？拿去造下一代模型。各家实验室都把「自动化的 AI 研究员」写进了公开路线图。到那一步，这条曲线开始自己推自己，每转一圈，下一圈更快。',
    '第三，把前两件事乘起来。一座数据中心里，跑着几百万个顶尖水平的头脑，速度是人的几十倍，不睡觉。Anthropic 的 CEO 管这个叫「数据中心里的天才之国」。大家看到的每一点光，可以想成一位研究者。',
    '第四，时间会被压缩。科学进步的快慢，很大程度上取决于有多少聪明人在做实验。人手多一千倍，本来要一百年的事，可能十年就做完。癌症、衰老、能源，这些「下个世纪的事」，可能发生在我们这代人眼前。',
    '再往上呢？我看不清。没有人看得清，做模型的人也看不清。这是今天我最想说的一句实话。',
  ],
  init(S) {
    S.text('为什么墙是真的', TAG({ x: 150, y: 150, on: 0 }));
    S.text('下面四件事，\n每一件都{r:讲得通}。', H({ x: 146, y: 196, size: 118, on: 0, delay: 0.5 }));
    S.text('合在一起，听上去就很离谱。\n离谱的结论，不等于错的结论。', P({ x: 152, y: 520, on: 0, delay: 1.8 }));
    const body = [
      ['它能被{r:复制}。', '爱因斯坦只有一个。\n一个模型学会一件事，下一秒就有一千个它在做。', ''],
      ['它开始研究\n{r:它自己}。', '最聪明的模型，最划算的用法是去造下一代模型。\n曲线开始自己推自己。', 'OpenAI 2025 年 10 月公布的路线图里，目标是 2028 年 3 月做出全自动的 AI 研究员。'],
      ['一座数据中心，\n{r:一个国家的天才}。', '几百万个顶尖头脑，几十倍于人的速度，不眠不休。\n每一点光，是一位研究者。', '「a country of geniuses in a datacenter」：Dario Amodei，《Machines of Loving Grace》，2024。'],
      ['一百年，\n{r:压进十年}。', '癌症、衰老、能源、新材料。\n「下个世纪的事」，可能发生在我们这代人眼前。', 'Amodei 估计，生物学 50 到 100 年的进展可能在 5 到 10 年内完成。这是他的判断，不是既成事实。'],
    ];
    GATES.forEach((g, i) => {
      S.text(g.yr, NUM({ x: 140, y: 124, size: 200, w: 200, track: -0.02, on: i + 1, delay: 1.9, stagger: 0.08, dur: 1.2 }));
      S.text('理由', TAG({ x: 420, y: 286, on: i + 1, delay: 2.4 }));
      S.text(body[i][0], H({ x: 146, y: 420, size: 100, on: i + 1, delay: 2.5 }));
      S.text(body[i][1], P({ x: 152, y: 700, size: 34, on: i + 1, delay: 3.6 }));
      if (body[i][2]) S.text(body[i][2], NOTE({ x: 152, y: 984, on: i + 1, delay: 4.6 }));
    });
    S.team = S.text('一个', P({ size: 28, color: PAPER, align: 'c', on: 1, delay: 2.6, mode: 'none' }));
    S.loop = ['更强的模型', '更多的实验', '更快的研究'].map((s, i) => S.text(s, P({ size: 28, w: 600, color: PAPER, align: 'c', on: 2, delay: 3 + i * 0.5 })));
    S.cen = [S.text('一百年', P({ size: 30, w: 600, color: PAPER, align: 'c', on: 4, delay: 2.6 })), S.text('十年', P({ size: 30, w: 600, color: PAPER, align: 'c', on: 4, delay: 5.2 }))];
    S.text('再往后——', H({ x: 960, y: 420, size: 132, align: 'c', on: 5, delay: 0.3 }));
    S.text('没有人看得清。', H({ x: 960, y: 420, size: 132, align: 'c', color: INK, on: 5, delay: 3.0 }));
    S.text('这是今天我最想说的一句实话。', P({ x: 960, y: 640, size: 40, align: 'c', color: INK2, on: 5, delay: 4.6 }));
    const r = rng(5); S.dust = PointCloud(700); S.dustSeed = [];
    for (let i = 0; i < 700; i++) { S.dustSeed.push([(r() - 0.5) * 150, r() * 70 - 14, r() * 520]); const c = 0.4 + r() * 0.9; S.dust.col.set([0.7 * c, 0.8 * c, 1.0 * c, 0.16 + r() * 0.3], i * 4); }
    S.dust.flush('col');
  },
  draw(S) {
    const L = LOOK.night, c = S.cam, sN = CURVE.sNow, b = S.beat;
    // 每一步飞到下一道门前停住；最后一步冲出去
    const stop = (i) => GATES[i].s - 52;
    let s = sN, fly = 0;
    for (let i = 1; i <= Math.min(b, 4); i++) { const k = E.io5(S.since(i) / 3.6), from = i === 1 ? sN + 60 : stop(i - 2); s = lerp(from, stop(i - 1), k); if (i === 1) fly = E.io5(S.since(1) / 2.4); }
    const t5 = S.since(5); if (b >= 5) s += Math.pow(Math.max(t5, 0), 3) * 260;
    rideCam(c, s, 9, 0, 90, 5.5); c.fov = 54; c.pos[0] = 3; c.at[0] = 36;
    if (fly < 1) { // 第 0 步：站在今天的位置仰头看墙，然后起飞
      const base = V3.ma(CURVE.at(sN).p, CURVE.at(sN).N, 2.1); base[0] = 0.9;
      const at0 = V3.lerp(CURVE.at(sN + 55).p, CURVE.at(sN + 520).p, 1), up0 = V3.norm(V3.lerp(CURVE.at(sN).N, [0, 1, 0], 0.3));
      c.pos = V3.lerp(base, c.pos, fly); c.at = V3.lerp(at0, c.at, fly); c.up = V3.norm(V3.lerp(up0, c.up, fly)); c.fov = lerp(58, 54, fly);
    }
    c.update(VIEW.w / VIEW.h);
    drawSky(S, L, { glow: [0.22, -1200, 262, ROAD_HW], stars: 1.3 });
    drawRoad(S, CURVE.rb, L, { fog: 0.25, pulse: 1.4, minPx: 3.2, dim: 1.15 });
    // 身边掠过的尘埃，给速度一个参照
    const fr = CURVE.at(s + 120), d = S.dust;
    for (let i = 0; i < 700; i++) { const q = S.dustSeed[i], z = ((q[2] - s) % 520 + 520) % 520 - 60; const w = V3.add(V3.ma(V3.ma(fr.p, fr.N, q[1]), fr.T, z - 120), [q[0], 0, 0]); d.pos.set(w, i * 3); }
    d.flush('pos'); d.draw(S, { gain: fly, min: 1.2 });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.disable(gl.DEPTH_TEST);
    GATES.forEach((g, i) => {
      const q = CURVE.at(g.s), dist = g.s - s; if (dist < -40 || dist > 2600) return;
      const vis = remap(dist, 2600, 1500) * (dist < 0 ? remap(dist, -40, 0) : 1);
      GATE.use().set({ uVP: c.vp, uO: q.p, uX: [1, 0, 0], uN: q.N, uSize: [34, 19], uCol: g.col, uK: vis * 1.5 });
      gl.bindVertexArray(_gateVao); gl.drawArrays(gl.TRIANGLES, 0, 6);
      if (b === i + 1 || (b === i + 2 && S.since(b) < 2)) {
        FORM.use().set({ uVP: c.vp, uForm: i, uFT: S.since(i + 1) - 2.6, uT: S.t, uPx: VIEW.h / (2 * c.tan), uK: b === i + 1 ? 1 : 1 - sat(S.since(b) / 1.2), uO: q.p, uX: [1, 0, 0], uN: q.N, uTn: q.T });
        gl.bindVertexArray(_noVao); gl.drawArrays(gl.POINTS, 0, g.n);
      }
    });
    gl.bindVertexArray(null); gl.disable(gl.BLEND);
    // 跟着图形走的小字
    const loc = (i, x, y) => { const q = CURVE.at(GATES[i].s); return c.project(V3.add(V3.ma(q.p, q.N, y), [x, 0, 0])); };
    if (b === 1) { const n = Math.pow(10, Math.max(0, Math.min(3, Math.floor((S.since(1) - 3.8) * 0.8 + 0.001)))), pr = loc(0, -8, 16.4); S.team.set(S.since(1) < 3.8 ? '一个' : n.toLocaleString('en-US') + ' 个它，同时在做'); S.team.p = { x: pr.x, y: pr.y }; }
    S.loop.forEach((t, i) => { const a = Math.PI / 2 + i * Math.PI * 2 / 3, pr = loc(1, -8 - Math.cos(a) * 8.6, 9 + Math.sin(a) * 8.4); t.p = { x: pr.x, y: pr.y - 20 }; });
    { const k = E.io((S.since(4) - 4.8) / 2.6), a = loc(3, -8, 13.2), z = loc(3, -8, 5.2); S.cen[0].p = { x: a.x, y: a.y - 30, alpha: 1 - k }; S.cen[1].p = { x: z.x, y: z.y }; }
    const w = b >= 5 ? E.i2((t5 - 0.9) / 1.9) : 0;
    Object.assign(S.post, { bloom: 1.0 + w * 3, thr: 0.8, vig: 0.5 * (1 - w), grain: 0.04, exp: 1 + w * 2, fade: [1, 1, 1, w] });
  },
  over(S) { cornerLogo(S, true, S.beat >= 5 ? 1 - sat(S.since(5) / 1.2) : 1); },
});
