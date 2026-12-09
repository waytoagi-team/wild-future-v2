/* ============================================================
   世界：天空与地面、六车道的彩虹路、那条指数曲线、
   以及几种到处会用到的东西：光点、方块、小人。
   ============================================================ */

/* 一天里的四种光线。场景之间可以插值，白屏之后天就亮了。 */
const LOOK = {
  night: { skyTop: hex('#020308'), skyHor: hex('#070A1A'), ground: hex('#030409'), gridCol: hex('#27304F'), haze: [0.10, 0.13, 0.34, 9], sunDir: V3.norm([0, 0.02, 1]), sunCol: [0, 0, 0], sunPow: 200, stars: 1, grid: 0.55, fog: 0.0042, gvar: 0, night: 1 },
  day: { skyTop: hex('#DFE3E6'), skyHor: hex('#F3F3F0'), ground: hex('#ECEDEA'), gridCol: hex('#C9CCC8'), haze: [0.03, 0.03, 0.02, 5], sunDir: V3.norm([-0.45, 0.62, 0.4]), sunCol: [0.05, 0.045, 0.03], sunPow: 40, stars: 0, grid: 0, fog: 0.0016, gvar: 0.035, night: 0 },
  dusk: { skyTop: hex('#0A0B26'), skyHor: hex('#B5486A'), ground: hex('#0D0A19'), gridCol: hex('#3A2A55'), haze: [0.95, 0.42, 0.16, 7], sunDir: V3.norm([0.1, 0.03, 1]), sunCol: [1.0, 0.5, 0.2], sunPow: 300, stars: 0.5, grid: 0.25, fog: 0.0035, gvar: 0, night: 0.92 },
  deep: { skyTop: hex('#010104'), skyHor: hex('#03040C'), ground: hex('#020207'), gridCol: hex('#1B2038'), haze: [0.04, 0.05, 0.14, 8], sunDir: V3.norm([0, 0.02, 1]), sunCol: [0, 0, 0], sunPow: 200, stars: 1.2, grid: 0.4, fog: 0.004, gvar: 0, night: 1 },
};
function mixLook(a, b, t) {
  const o = {};
  for (const k in a) { const x = a[k], y = b[k]; o[k] = typeof x === 'number' ? lerp(x, y, t) : x.map((v, i) => lerp(v, y[i], t)); }
  o.sunDir = V3.norm(o.sunDir); return o;
}

const SKY = Pass('sky', `
uniform vec3 uCamPos,uR,uU,uF; uniform vec2 uTan; uniform float uT;
uniform vec3 uSkyTop,uSkyHor,uGround,uGridCol,uSunDir,uSunCol; uniform vec4 uHaze; uniform vec4 uGlow; // 强度, z起, z止, 半宽
uniform float uStars,uGrid,uGridSize,uFog,uSunPow,uGroundOn,uGvar;
vec3 skyCol(vec3 rd){
  float h=max(rd.y,0.); vec3 c=mix(uSkyHor,uSkyTop,1.-exp(-h*3.4));
  c+=uHaze.rgb*exp(-abs(rd.y)*uHaze.a);
  float sd=max(dot(rd,uSunDir),0.); c+=uSunCol*(pow(sd,uSunPow)+pow(sd,8.)*.16);
  return c;
}
float starLayer(vec3 d,float sc,float seed){
  vec3 a=abs(d); vec2 uv; float f;
  if(a.x>a.y&&a.x>a.z){ uv=d.yz/a.x; f=d.x>0.?0.:1.; } else if(a.y>a.z){ uv=d.xz/a.y; f=d.y>0.?2.:3.; } else { uv=d.xy/a.z; f=d.z>0.?4.:5.; }
  vec2 q=uv*sc, id=floor(q), fr=fract(q)-.5; vec2 rnd=h22(id+f*71.3+seed); float b=h21(id*1.7+f*13.1+seed);
  float dist=length(fr-(rnd-.5)*.7); float tw=.72+.28*sin(uT*(.8+b*2.6)+b*50.);
  return pow(b,7.)*smoothstep(.075,0.,dist)*tw*3.2;
}
void main(){
  vec2 n=vUv*2.-1.; vec3 rd=normalize(uF+uR*n.x*uTan.x+uU*n.y*uTan.y);
  vec3 col=skyCol(rd);
  if(uStars>0.){ float s=starLayer(rd,70.,0.)+starLayer(rd,150.,9.)*.6; col+=vec3(.85,.9,1.)*s*uStars*smoothstep(-.02,.12,rd.y+ (uGroundOn>.5?0.:1.)); }
  if(uGroundOn>.5&&rd.y<-1e-5){
    float t=-uCamPos.y/rd.y; vec3 p=uCamPos+rd*t;
    vec3 g=uGround*(1.+(fbm(p.xz*.03)-.5)*uGvar);
    if(uGrid>0.){ vec2 q=p.xz/uGridSize; vec2 w=fwidth(q); vec2 gg=abs(fract(q-.5)-.5)/max(w,vec2(1e-5)); float ln=1.-min(min(gg.x,gg.y),1.); ln*=exp(-t*.005)*sat(1.-max(w.x,w.y)*1.6); g+=uGridCol*ln*uGrid; }
    if(uGlow.x>0.){ float m=smoothstep(uGlow.y-30.,uGlow.y,p.z)*smoothstep(uGlow.z+30.,uGlow.z,p.z); g+=rainbow(p.x/(uGlow.w*2.)+.5)*exp(-max(abs(p.x)-uGlow.w,0.)*.3)*uGlow.x*m*step(uGlow.w,abs(p.x)+.001); }
    float fog=1.-exp(-t*uFog);
    col=mix(g,skyCol(normalize(vec3(rd.x,0.,rd.z))),fog);
  }
  o=vec4(col,1.);
}`);
function drawSky(S, L, o) {
  o = o || {};
  gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
  SKY.run(Object.assign(S.cam.uniforms(), {
    uT: S.t, uSkyTop: L.skyTop, uSkyHor: L.skyHor, uGround: L.ground, uGridCol: L.gridCol, uSunDir: L.sunDir, uSunCol: L.sunCol, uHaze: L.haze,
    uStars: L.stars * (o.stars == null ? 1 : o.stars), uGrid: L.grid * (o.grid == null ? 1 : o.grid), uGridSize: o.gridSize || 10, uFog: L.fog * (o.fog == null ? 1 : o.fog), uSunPow: L.sunPow,
    uGroundOn: o.ground === false ? 0 : 1, uGvar: L.gvar, uGlow: o.glow || [0, 0, 0, 3],
  }));
}
function fogColor(L) { return [L.skyHor[0] + L.haze[0], L.skyHor[1] + L.haze[1], L.skyHor[2] + L.haze[2]]; }

/* ---------- 彩虹路 ---------- */
const ROAD_HW = 4.2; // 半宽：六条车道，每条 1.4
const ROAD_HW_GLSL = ROAD_HW.toFixed(2);
const ROAD = Prog('road', `
in vec3 aPos; in vec3 aN; in vec2 aUV; uniform mat4 uVP; uniform vec4 uWiden; out vec2 vUV; out vec3 vP; out vec3 vN;
void main(){ vUV=aUV; vP=aPos; vN=aN; vec4 q=uVP*vec4(aPos,1.);
  // 离得很远时，路在屏幕上至少保持几个像素宽，否则那面墙会细得看不见
  if(uWiden.w>0.){ float want=uWiden.w*max(q.w,0.)-{HW}; if(want>0.){ vec3 p=aPos+uWiden.xyz*aUV.x*want; vP=p; q=uVP*vec4(p,1.); } }
  gl_Position=q; }`.replace('{HW}', ROAD_HW_GLSL), `
in vec2 vUV; in vec3 vP; in vec3 vN;
uniform vec3 uCamPos,uFogCol,uSunDir; uniform float uFog,uT,uNight,uReveal,uPulse,uDim,uFrom; uniform float uMarks[10]; uniform float uMarkK;
void main(){
  if(vUV.y>uReveal||vUV.y<uFrom) discard;
  float li=(vUV.x*.5+.5)*6., id=floor(li), f=fract(li); vec3 c=lane(id);
  float aa=fwidth(li); float gap=smoothstep(.015,.015+aa*1.5,min(f,1.-f));
  vec3 V=uCamPos-vP; float dist=length(V); float facing=dot(V,vN);
  float pulse=pow(.5+.5*sin(vUV.y*.16-uT*2.4+id*1.7),12.);
  float rim=smoothstep(.16,.03,min(f,1.-f))*gap; float far=smoothstep(4.,140.,dist);
  vec3 night=c*(.13+.30*far+.34*rim)*(1.+uPulse*pulse*3.2)+c*c*.05; if(facing<0.) night*=.3;
  float tex=vn(vec2(vUV.y*2.5,li*9.))*.05;
  vec3 day=c*(.97-tex)*(.86+.14*gap)*(.9+.1*max(dot(normalize(vN),uSunDir),0.)); if(facing<0.) day*=.6;
  vec3 col=mix(day,night,uNight)*uDim;
  float mk=0.; for(int i=0;i<10;i++){ mk+=exp(-abs(vUV.y-uMarks[i])*3.5); } col+=vec3(1.4)*mk*uMarkK;
  col+=vec3(1.6)*exp(-(uReveal-vUV.y)*.5)*step(uReveal,1e5);
  col=mix(col,uFogCol,1.-exp(-dist*uFog));
  o=vec4(col,1.);
}`);
/* 沿一条中心线铺出带子。center(i) 返回 { p, side, n }，side 是横向单位向量 */
function ribbon(n, center, halfW) {
  const pos = new Float32Array(n * 6), nor = new Float32Array(n * 6), uv = new Float32Array(n * 4), idx = new Uint32Array((n - 1) * 6);
  let len = 0, prev = null; const S = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const c = center(i); if (prev) len += V3.len(V3.sub(c.p, prev)); prev = c.p; S[i] = len;
    for (let k = 0; k < 2; k++) {
      const sgn = k ? 1 : -1, j = (i * 2 + k);
      pos[j * 3] = c.p[0] + c.side[0] * halfW * sgn; pos[j * 3 + 1] = c.p[1] + c.side[1] * halfW * sgn; pos[j * 3 + 2] = c.p[2] + c.side[2] * halfW * sgn;
      nor[j * 3] = c.n[0]; nor[j * 3 + 1] = c.n[1]; nor[j * 3 + 2] = c.n[2];
      uv[j * 2] = sgn; uv[j * 2 + 1] = len;
    }
    if (i < n - 1) { const a = i * 2, q = i * 6; idx[q] = a; idx[q + 1] = a + 1; idx[q + 2] = a + 2; idx[q + 3] = a + 1; idx[q + 4] = a + 3; idx[q + 5] = a + 2; }
  }
  const mesh = Mesh({ attrs: { aPos: { data: pos, size: 3 }, aN: { data: nor, size: 3 }, aUV: { data: uv, size: 2 } }, index: idx });
  return { mesh, S, len };
}
const NOMARKS = new Float32Array(10).fill(-1e6);
function drawRoad(S, rb, L, o) {
  o = o || {};
  gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
  ROAD.use().set({
    uVP: S.cam.vp, uCamPos: S.cam.pos, uFogCol: fogColor(L), uSunDir: L.sunDir, uFog: L.fog * (o.fog == null ? 1 : o.fog), uT: S.t, uNight: L.night,
    uReveal: o.reveal == null ? 1e6 : o.reveal, uFrom: o.from == null ? -1e6 : o.from, uPulse: o.pulse == null ? 1 : o.pulse, uDim: o.dim == null ? 1 : o.dim,
    uMarks: o.marks || NOMARKS, uMarkK: o.markK == null ? 0 : o.markK,
    uWiden: o.minPx ? [1, 0, 0, o.minPx * 2 * S.cam.tan / VIEW.h] : [0, 0, 0, 0],
  });
  rb.mesh.draw(ROAD);
}
/* ---------- 那条曲线：METR 的任务时长，线性纵轴 ----------
   横向 z：一年 40 个单位。纵向 y：一小时 1.7 个单位。
   2026 年 4 月之后按「每 4 个月翻一倍」往上画，于是路变成了墙。 */
const CURVE = (() => {
  const A = [[2019.12, 2 / 60], [2020.38, 0.15], [2022.2, 0.6], [2023.2, 4], [2024.37, 9], [2024.95, 38.8], [2025.6, 203], [2026.27, 1045]];
  const ZS = 40, YS = 1.7, NOW = 2026.27;
  const minutes = (yr) => {
    if (yr <= A[0][0]) return A[0][1] * Math.pow(2, (yr - A[0][0]) * 2);
    if (yr >= NOW) return 1045 * Math.pow(8, yr - NOW);
    for (let i = 1; i < A.length; i++) if (yr <= A[i][0]) { const u = (yr - A[i - 1][0]) / (A[i][0] - A[i - 1][0]); return Math.exp(lerp(Math.log(A[i - 1][1]), Math.log(A[i][1]), u)); }
    return 1045;
  };
  const Y = (yr) => minutes(yr) / 60 * YS, Z = (yr) => (yr - 2019) * ZS;
  const pts = [], yrs = [];
  for (let z = -900; z < Z(2018.5); z += 12) { pts.push([0, 0, z]); yrs.push(2019 + z / ZS); }
  let yr = 2018.5;
  while (true) {
    const y = Y(yr); pts.push([0, y, Z(yr)]); yrs.push(yr);
    if (y > 9500) break;
    const dy = (Y(yr + 1e-4) - y) / 1e-4, sp = Math.hypot(ZS, dy);
    yr += Math.min(0.06, 2.4 / sp);
  }
  // 抹平折线拼接处的小折角
  for (let pass = 0; pass < 3; pass++) for (let i = 1; i < pts.length - 1; i++) { pts[i][1] = (pts[i - 1][1] + pts[i][1] * 2 + pts[i + 1][1]) / 4; pts[i][2] = (pts[i - 1][2] + pts[i][2] * 2 + pts[i + 1][2]) / 4; }
  const n = pts.length, tan = (i) => V3.norm(V3.sub(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]));
  const rb = ribbon(n, (i) => { const T = tan(i); return { p: pts[i], side: [1, 0, 0], n: [0, T[2], -T[1]] }; }, ROAD_HW);
  const S = rb.S;
  function at(s) {
    s = Math.max(0, Math.min(rb.len - 1e-3, s));
    let lo = 0, hi = n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m; }
    const u = (s - S[lo]) / Math.max(1e-6, S[hi] - S[lo]); const p = V3.lerp(pts[lo], pts[hi], u);
    const T = V3.norm(V3.lerp(tan(lo), tan(hi), u));
    return { p, T, N: [0, T[2], -T[1]] };
  }
  function sOfYear(y) { let lo = 0, hi = n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (yrs[m] <= y) lo = m; else hi = m; } return lerp(S[lo], S[hi], sat((y - yrs[lo]) / Math.max(1e-9, yrs[hi] - yrs[lo]))); }
  function sOfHeight(h) { let lo = 0, hi = n - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (pts[m][1] <= h) lo = m; else hi = m; } return lerp(S[lo], S[hi], sat((h - pts[lo][1]) / Math.max(1e-9, pts[hi][1] - pts[lo][1]))); }
  return { rb, at, sOfYear, sOfHeight, minutes, NOW, YS, ZS, sNow: 0, len: rb.len, init() { this.sNow = sOfYear(NOW); return this; } }.init();
})();
/* 骑在曲线上的相机：站在弧长 s 处、离路面 h 高，看向前方 ahead 处 */
function rideCam(cam, s, h, back, ahead, lookH) {
  const a = CURVE.at(s - back), b = CURVE.at(s + ahead), c = CURVE.at(s);
  cam.pos = V3.ma(a.p, a.N, h); cam.at = V3.ma(b.p, b.N, lookH == null ? h * 0.5 : lookH); cam.up = c.N;
}

/* ---------- 光点（加色混合的软圆点） ---------- */
const POINTS = Prog('points', `
in vec3 aPos; in vec4 aCol; uniform mat4 uVP; uniform float uPx,uGain,uMin; uniform vec3 uCamPos; uniform float uFog; out vec4 vCol;
void main(){ gl_Position=uVP*vec4(aPos,1.); float sz=aCol.a*uPx/max(gl_Position.w,.01); float fade=min(1.,sz/uMin); gl_PointSize=clamp(sz,uMin,90.);
  vCol=vec4(aCol.rgb*uGain*fade*fade*exp(-length(aPos-uCamPos)*uFog),1.); }`, `
in vec4 vCol; void main(){ vec2 d=gl_PointCoord-.5; float r=dot(d,d)*4.; float a=exp(-r*5.)*1.15-.008; if(a<=0.) discard; o=vec4(vCol.rgb*a,0.); }`);
function PointCloud(n) {
  const pc = { n, pos: new Float32Array(n * 3), col: new Float32Array(n * 4) };
  pc.mesh = Mesh({ attrs: { aPos: { data: pc.pos, size: 3, dyn: true }, aCol: { data: pc.col, size: 4, dyn: true } }, mode: gl.POINTS, count: n });
  pc.flush = (what) => { if (what !== 'col') pc.mesh.update('aPos', pc.pos); if (what !== 'pos') pc.mesh.update('aCol', pc.col); };
  pc.draw = (S, o) => {
    o = o || {};
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.enable(gl.DEPTH_TEST); gl.depthMask(false);
    POINTS.use().set({ uVP: S.cam.vp, uPx: VIEW.h / (2 * S.cam.tan), uGain: o.gain == null ? 1 : o.gain, uMin: (o.min || 1.6) * VIEW.dpr, uCamPos: S.cam.pos, uFog: o.fog || 0 });
    pc.mesh.draw(POINTS, 0, o.count == null ? n : o.count);
    gl.depthMask(true); gl.disable(gl.BLEND);
  };
  return pc;
}

/* ---------- 方块（实例化的立方体，位置/尺寸/朝向/颜色都在 CPU 上算好） ---------- */
const CUBE = (() => {
  const P = [], N = [];
  const faces = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]];
  for (const [n, u, v] of faces) for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { P.push((n[0] + u[0] * a + v[0] * b) / 2, (n[1] + u[1] * a + v[1] * b) / 2, (n[2] + u[2] * a + v[2] * b) / 2); N.push(n[0], n[1], n[2]); }
  return { P: new Float32Array(P), N: new Float32Array(N) };
})();
const BOX = Prog('box', `
in vec3 aP; in vec3 aNn; in vec3 iPos; in vec3 iScale; in vec4 iQuat; in vec4 iCol;
uniform mat4 uVP; uniform float uMirror; out vec3 vN,vL,vS,vW; out vec4 vCol;
vec3 qr(vec4 q,vec3 v){ return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v); }
void main(){ vec3 w=iPos+qr(iQuat,aP*iScale); vN=qr(iQuat,aNn); if(uMirror>.5){ w.y=-w.y; vN.y=-vN.y; } vL=aP; vS=iScale; vW=w; vCol=iCol; gl_Position=uVP*vec4(w,1.); }`, `
in vec3 vN,vL,vS,vW; in vec4 vCol;
uniform vec3 uCamPos,uSunDir,uSunCol,uAmb,uFogCol; uniform float uFog,uNight,uMirror,uEdge,uAlpha;
void main(){
  vec3 n=normalize(vN); float dif=max(dot(n,uSunDir),0.);
  vec3 a=(.5-abs(vL))*vS; float e1=min(a.x,min(a.y,a.z)), e3=max(a.x,max(a.y,a.z)), e2=a.x+a.y+a.z-e1-e3;
  float edge=exp(-e2*uEdge);
  vec3 V=normalize(uCamPos-vW); float fr=pow(1.-max(dot(n,V),0.),3.);
  vec3 day=vCol.rgb*(uAmb+uSunCol*dif)*(1.-.10*edge);
  vec3 night=vCol.rgb*(.035+.10*dif+.22*fr)+vCol.rgb*edge*vCol.a*1.6+vCol.rgb*vCol.a*.16;
  vec3 col=mix(day,night,uNight);
  col=mix(col,uFogCol,1.-exp(-length(uCamPos-vW)*uFog));
  float al=uAlpha; if(uMirror>.5){ al*=.32*exp(-max(-vW.y,0.)*.22); }
  o=vec4(col*al,al);
}`);
function Boxes(n) {
  const b = { n, pos: new Float32Array(n * 3), scale: new Float32Array(n * 3), quat: new Float32Array(n * 4), col: new Float32Array(n * 4) };
  for (let i = 0; i < n; i++) b.quat[i * 4 + 3] = 1;
  b.mesh = Mesh({ attrs: { aP: { data: CUBE.P, size: 3 }, aNn: { data: CUBE.N, size: 3 }, iPos: { data: b.pos, size: 3, div: 1, dyn: true }, iScale: { data: b.scale, size: 3, div: 1, dyn: true }, iQuat: { data: b.quat, size: 4, div: 1, dyn: true }, iCol: { data: b.col, size: 4, div: 1, dyn: true } }, count: 36, instances: n });
  b.set = (i, p, s, c, e, q) => { b.pos.set(p, i * 3); b.scale.set(s, i * 3); b.col[i * 4] = c[0]; b.col[i * 4 + 1] = c[1]; b.col[i * 4 + 2] = c[2]; b.col[i * 4 + 3] = e == null ? 1 : e; if (q) b.quat.set(q, i * 4); };
  b.flush = () => { b.mesh.update('iPos', b.pos); b.mesh.update('iScale', b.scale); b.mesh.update('iQuat', b.quat); b.mesh.update('iCol', b.col); };
  b.draw = (S, L, o) => {
    o = o || {};
    const u = { uVP: S.cam.vp, uCamPos: S.cam.pos, uSunDir: L.sunDir, uSunCol: o.sun || [0.42, 0.40, 0.36], uAmb: o.amb || [0.66, 0.67, 0.69], uFogCol: fogColor(L), uFog: L.fog * (o.fog == null ? 1 : o.fog), uNight: L.night, uEdge: o.edge || 26, uAlpha: 1, uMirror: 0 };
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.enable(gl.CULL_FACE);
    BOX.use().set(u);
    if (o.mirror) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.cullFace(gl.FRONT); gl.depthMask(false); BOX.set({ uMirror: 1 }); b.mesh.draw(BOX, o.count == null ? n : o.count); gl.depthMask(true); gl.disable(gl.BLEND); BOX.set({ uMirror: 0 }); }
    gl.cullFace(gl.BACK); b.mesh.draw(BOX, o.count == null ? n : o.count);
    gl.disable(gl.CULL_FACE);
  };
  return b;
}
const quatAxis = (ax, ang) => { const s = Math.sin(ang / 2); return [ax[0] * s, ax[1] * s, ax[2] * s, Math.cos(ang / 2)]; };

/* ---------- 小人：立着的棋子形状，带一条长影子。一群人能排出字来。 ---------- */
const CROWD = Prog('crowd', `
layout(location=0) in vec2 aQ; in vec4 iA; in vec4 iB; in vec4 iM; // A/B: x,z,到达延迟,无用   M: 随机种子,颜色序号,个头,无用
uniform mat4 uVP; uniform vec3 uR,uSun; uniform float uMorph,uT,uShadow,uDur;
out vec2 vQ; out vec3 vCol; out float vK;
void main(){
  float k=clamp((uMorph-iB.z)/uDur,0.,1.); float e=k*k*(3.-2.*k);
  vec2 xz=mix(iA.xy,iB.xy,e); vec2 dir=iB.xy-iA.xy; float dl=length(dir);
  xz+=vec2(-dir.y,dir.x)/max(dl,.001)*sin(e*PI)*min(dl*.18,4.)*(iM.x-.5)*2.;
  float walk=sin(e*PI); float bob=abs(sin(uT*9.+iM.x*40.))*.12*walk;
  float h=1.75*iM.z, w=.95*iM.z; vec3 c=vec3(xz.x,0.,xz.y); vec3 p;
  if(uShadow>.5){ vec2 sd=normalize(-uSun.xz); float len=h*min(1.9,.9/max(uSun.y,.2)); p=c+vec3(sd.x,0.,sd.y)*aQ.y*len+vec3(-sd.y,0.,sd.x)*(aQ.x-.5)*w*.8; p.y=.02; }
  else p=c+uR*(aQ.x-.5)*w+vec3(0.,aQ.y*h+bob,0.);
  gl_Position=uVP*vec4(p,1.); vQ=aQ; vK=walk;
  float ci=iM.y; vCol=ci<5.5?PAL[int(ci)]:(ci<6.5?vec3(.09,.10,.13):vec3(.97,.97,.95));
}`, `
in vec2 vQ; in vec3 vCol; in float vK; uniform float uShadow,uNight; uniform vec3 uShadowCol;
float pawn(vec2 q){ vec2 p=vec2((q.x-.5)*.95/1.75,q.y); float head=length(p-vec2(0.,.83))-.135; float y=clamp(p.y,.06,.62); float r=mix(.2,.085,smoothstep(.06,.62,y)); float body=length(p-vec2(0.,y))-r; return min(head,body); }
void main(){
  float d=pawn(vQ); float aa=fwidth(d)*1.2;
  if(uShadow>.5){ float a=smoothstep(.05,-.03,d)*.26*(1.-vQ.y*.55); o=vec4(uShadowCol*a,a); return; }
  float a=smoothstep(aa,-aa,d); if(a<.01) discard;
  vec3 c=vCol*(.80+.28*smoothstep(.7,.2,vQ.x)+.10*vQ.y); c=mix(c,vCol*.25+vec3(.9,.6,.3)*.0,uNight*.75);
  o=vec4(c*a,a);
}`);
function Crowd(n, seed) {
  const r = rng(seed || 7);
  const c = { n, A: new Float32Array(n * 4), B: new Float32Array(n * 4), M: new Float32Array(n * 4), t0: -1e3 };
  for (let i = 0; i < n; i++) { c.M[i * 4] = r(); const q = r(); c.M[i * 4 + 1] = q < 0.62 ? Math.floor(r() * 6) : q < 0.9 ? 6 : 7; c.M[i * 4 + 2] = 0.85 + r() * 0.35; }
  c.mesh = Mesh({ attrs: { aQ: { data: UNIT_QUAD, size: 2 }, iA: { data: c.A, size: 4, div: 1, dyn: true }, iB: { data: c.B, size: 4, div: 1, dyn: true }, iM: { data: c.M, size: 4, div: 1 } }, count: 6, instances: n });
  /* 换队形：pts 是 [x,z] 数组；每个人走到离自己近的空位，出发时间错开 */
  c.form = (pts, t0, spread) => {
    for (let i = 0; i < n; i++) {
      const k = i * 4, p = pts[i % pts.length];
      c.A[k] = c.B[k]; c.A[k + 1] = c.B[k + 1];
      c.B[k] = p[0]; c.B[k + 1] = p[1]; c.B[k + 2] = c.M[i * 4] * (spread == null ? 1.2 : spread);
    }
    c.mesh.update('iA', c.A); c.mesh.update('iB', c.B); c.t0 = t0;
  };
  c.snap = (pts) => { c.form(pts, -1e3); c.form(pts, -1e3); };
  c.draw = (S, L, o) => {
    o = o || {};
    const u = { uVP: S.cam.vp, uR: S.cam.R, uSun: L.sunDir, uMorph: S.t - c.t0, uT: S.t, uDur: o.dur || 2.2, uNight: L.night, uShadowCol: o.shadowCol || [0.36, 0.38, 0.46] };
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST);
    CROWD.use().set(u);
    if (L.night < 0.5) { CROWD.set({ uShadow: 1 }); c.mesh.draw(CROWD, o.count == null ? n : o.count); }
    CROWD.set({ uShadow: 0 }); c.mesh.draw(CROWD, o.count == null ? n : o.count);
    gl.disable(gl.BLEND);
  };
  return c;
}
/* 把一段文字采样成点阵：返回 [x,z]，以原点为中心、宽度约 width 个单位 */
function glyphPoints(str, count, width, font, seed) {
  const c = document.createElement('canvas'), W = 900, H = 320; c.width = W; c.height = H;
  const g = c.getContext('2d'); let px = 250;
  g.font = '900 ' + px + 'px ' + (font || FONTS.sans); let tw = g.measureText(str).width;
  if (tw > W - 40) { px = px * (W - 40) / tw; g.font = '900 ' + px + 'px ' + (font || FONTS.sans); tw = g.measureText(str).width; }
  g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(str, W / 2, H / 2);
  const d = g.getImageData(0, 0, W, H).data, cells = [];
  for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (d[(y * W + x) * 4 + 3] > 128) cells.push([x, y]);
  const r = rng(seed || 3), out = [], sc = width / tw;
  if (!cells.length) return [[0, 0]];
  // 均匀抽样：打乱后按步长取，再加一点抖动
  for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = cells[i]; cells[i] = cells[j]; cells[j] = t; }
  for (let i = 0; i < count; i++) { const p = cells[i % cells.length]; out.push([(p[0] - W / 2 + (r() - 0.5) * 2) * sc, -(p[1] - H / 2 + (r() - 0.5) * 2) * sc]); }
  return out;
}
