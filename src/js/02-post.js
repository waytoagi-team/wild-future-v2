/* ============================================================
   后期：泛光、曝光、暗角、颗粒；以及场景之间的转场
   ============================================================ */
const Post = (() => {
  const LV = 6;
  const down = [], up = [];
  for (let i = 0; i < LV; i++) { down.push(RT({ hdr: true })); up.push(RT({ hdr: true })); }
  const pBright = Pass('bright', `uniform sampler2D uTex; uniform float uThr; uniform vec2 uPx;
    void main(){ vec3 c=(texture(uTex,vUv+uPx*vec2(-.5,-.5)).rgb+texture(uTex,vUv+uPx*vec2(.5,-.5)).rgb+texture(uTex,vUv+uPx*vec2(-.5,.5)).rgb+texture(uTex,vUv+uPx*vec2(.5,.5)).rgb)*.25;
      c=min(c,vec3(24.)); float m=max(c.r,max(c.g,c.b)); float k=max(m-uThr,0.); k=k*k/(k+.35); o=vec4(c*(k/max(m,1e-4)),1.); }`);
  const pDown = Pass('down', `uniform sampler2D uTex; uniform vec2 uPx;
    void main(){ vec3 c=texture(uTex,vUv).rgb*4.; c+=texture(uTex,vUv+uPx*vec2(-1,-1)).rgb+texture(uTex,vUv+uPx*vec2(1,-1)).rgb+texture(uTex,vUv+uPx*vec2(-1,1)).rgb+texture(uTex,vUv+uPx*vec2(1,1)).rgb; o=vec4(c/8.,1.); }`);
  const pUp = Pass('up', `uniform sampler2D uTex,uAdd; uniform vec2 uPx;
    void main(){ vec3 c=texture(uTex,vUv+uPx*vec2(-2,0)).rgb+texture(uTex,vUv+uPx*vec2(2,0)).rgb+texture(uTex,vUv+uPx*vec2(0,-2)).rgb+texture(uTex,vUv+uPx*vec2(0,2)).rgb;
      c+=2.*(texture(uTex,vUv+uPx*vec2(-1,1)).rgb+texture(uTex,vUv+uPx*vec2(1,1)).rgb+texture(uTex,vUv+uPx*vec2(-1,-1)).rgb+texture(uTex,vUv+uPx*vec2(1,-1)).rgb);
      o=vec4(c/12.+texture(uAdd,vUv).rgb,1.); }`);
  const pComp = Pass('comp', `uniform sampler2D uScene,uBloom; uniform float uBloomK,uExp,uVig,uGrain,uT,uCA,uSatK; uniform vec4 uFade; uniform vec3 uLift;
    void main(){ vec2 d=vUv-.5; vec3 c;
      if(uCA>0.){ vec2 off=d*dot(d,d)*uCA; c=vec3(texture(uScene,vUv+off).r,texture(uScene,vUv).g,texture(uScene,vUv-off).b); } else c=texture(uScene,vUv).rgb;
      c+=texture(uBloom,vUv).rgb*uBloomK; c*=uExp;
      float m=max(c.r,max(c.g,c.b)); if(m>1.){ c=mix(c/m,vec3(1.),(1.-exp(-(m-1.)*.45))*.85); }
      float l=dot(c,vec3(.299,.587,.114)); c=mix(vec3(l),c,uSatK); c+=uLift*(1.-l);
      c*=1.-uVig*smoothstep(.25,1.05,length(d*vec2(1.15,1.))*1.35);
      c+=(h21(gl_FragCoord.xy+fract(uT*7.3)*311.)-.5)*uGrain;
      c=mix(c,uFade.rgb,uFade.a);
      o=vec4(c,1.); }`);
  const DEF = { bloom: 0.8, thr: 0.85, exp: 1, vig: 0.4, grain: 0.035, ca: 0, sat: 1, fade: [0, 0, 0, 0], lift: [0, 0, 0] };
  function run(src, target, q, time) {
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    let w = src.w >> 1, h = src.h >> 1;
    for (let i = 0; i < LV; i++) { down[i].resize(w, h); up[i].resize(w, h); w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); }
    const useBloom = q.bloom > 0.001;
    if (useBloom) {
      bindTarget(down[0]); pBright.run({ uTex: src, uThr: q.thr, uPx: [1 / src.w, 1 / src.h] });
      for (let i = 1; i < LV; i++) { bindTarget(down[i]); pDown.run({ uTex: down[i - 1], uPx: [1 / down[i - 1].w, 1 / down[i - 1].h] }); }
      let prev = down[LV - 1];
      for (let i = LV - 2; i >= 0; i--) { bindTarget(up[i]); pUp.run({ uTex: prev, uAdd: down[i], uPx: [0.5 / prev.w, 0.5 / prev.h] }); prev = up[i]; }
    }
    bindTarget(target);
    pComp.run({ uScene: src, uBloom: up[0], uBloomK: useBloom ? q.bloom / (LV - 1) * 1.6 : 0, uExp: q.exp, uVig: q.vig, uGrain: q.grain, uT: time, uCA: q.ca, uSatK: q.sat, uFade: q.fade, uLift: q.lift });
  }
  return { run, DEF };
})();

/* 转场：拿到前后两帧完整画面，按 uMode 混合。 */
const TX = {
  fade: 0, dip: 1, warp: 2, bands: 3, burn: 4, tilt: 5, pan: 6, iris: 7, slats: 8, fall: 9,
  prog: Pass('tx', `uniform sampler2D tA,tB; uniform float uP,uAsp; uniform int uMode; uniform vec3 uCol; uniform vec2 uC;
    vec3 A(vec2 uv){ return texture(tA,clamp(uv,0.,1.)).rgb; } vec3 B(vec2 uv){ return texture(tB,clamp(uv,0.,1.)).rgb; }
    void main(){ vec2 uv=vUv; float p=uP; vec3 c; float jit=h21(gl_FragCoord.xy);
      if(uMode==0){ c=mix(A(uv),B(uv),eio(p)); }
      else if(uMode==1){ c=p<.5?mix(A(uv),uCol,eio(p*2.)):mix(uCol,B(uv),eio(p*2.-1.)); }
      else if(uMode==2){ // 俯冲：前一帧朝消失点放大拉丝，后一帧从远处收回来
        float k=eio(p); vec2 d=uv-uC; vec3 a=vec3(0.),b=vec3(0.);
        for(int i=0;i<16;i++){ float f=(float(i)+jit)/16.; a+=A(uC+d*(1.-k*(.35+.6*f)*.96)); b+=B(uC+d*(1.+(1.-k)*(1.1+1.3*f))); }
        float w=smoothstep(.38,.7,p); c=mix(a,b,w)/16.; c+=vec3(.9,.95,1.)*sin(PI*p)*sin(PI*p)*.18*exp(-length(d*vec2(uAsp,1.))*2.2); }
      else if(uMode==3){ // 六色彩虹带斜着扫过去
        float k=eio(p); float s=uv.x*.82+(1.-uv.y)*.18+sin(uv.y*3.1+1.)*.012; float bw=.055; float w=(k*(1.+bw*6.+.08)-.04-s)/bw; float aa=fwidth(w)*.9;
        vec3 band=lane(5.-floor(clamp(w,0.,5.999))); float hi=smoothstep(.0,.25,fract(w))*smoothstep(1.,.75,fract(w)); band*=.86+.14*hi;
        c=mix(A(uv+vec2(k*.03,0.)),band,smoothstep(-aa,aa,w)); c=mix(c,B(uv-vec2((1.-k)*.03,0.)),smoothstep(-aa,aa,w-6.)); }
      else if(uMode==4){ // 烧穿
        float n=fbm(uv*vec2(uAsp,1.)*3.2)*.72+(1.-uv.y)*.34; float th=eio(p)*1.3-.12; float m=smoothstep(th-.015,th+.015,n);
        c=mix(B(uv),A(uv),m); c+=uCol*exp(-abs(n-th)*46.)*sin(PI*p)*1.6; }
      else if(uMode==5||uMode==6){ // 相机甩过去：5 向上，6 向右
        float e=eio(p), sp=6.*p*(1.-p); vec3 acc=vec3(0.);
        for(int i=0;i<12;i++){ float f=(float(i)+jit)/12.-.5; float off=clamp(e+f*sp*.11,0.,1.); vec2 q=uv;
          if(uMode==5){ q.y+=off; acc+=q.y<1.?A(q):B(q-vec2(0.,1.)); } else { q.x+=off; acc+=q.x<1.?A(q):B(q-vec2(1.,0.)); } }
        c=acc/12.; }
      else if(uMode==7){ // 光圈
        vec2 d=(uv-uC)*vec2(uAsp,1.); float r=length(d); float R=eio(p)*(length(vec2(uAsp,1.))+.1); float aa=fwidth(r)*1.5;
        c=mix(B(uv),A(uv),smoothstep(-aa,aa,r-R)); c+=uCol*exp(-abs(r-R)*38.)*sin(PI*p)*1.4; }
      else if(uMode==8){ // 百叶翻转
        float N=14.; float ix=floor(uv.x*N), fx=fract(uv.x*N); float q=clamp(p*1.75-ix/N*.75,0.,1.); q=eio(q); float ang=q*PI; float cs=cos(ang);
        float x=(fx-.5)/max(abs(cs),1e-3)+.5; vec2 suv=vec2((ix+x)/N,uv.y+(fx-.5)*sin(ang)*.035*(uv.y-.5));
        vec3 face=cs>0.?A(suv):B(vec2((ix+1.-x)/N,suv.y)); float sh=.35+.65*abs(cs); sh+=(cs>0.?-1.:1.)*(fx-.5)*sin(ang)*.35;
        float inside=step(0.,x)*step(x,1.); c=mix(mix(A(uv),B(uv),step(.5,q))*.12,face*sh,inside); }
      else { // 整块板子向后倒下
        float k=p*p*(3.-2.*p); k=k*k; float ang=k*1.5708; float cs=cos(ang),sn=sin(ang); vec2 q=uv; float persp=1.+ (uv.y)*sn*1.4;
        float y=uv.y/max(cs,1e-3)/ (1.+uv.y*sn*.0) ; q.y=uv.y/max(cs,1e-3); q.x=(uv.x-.5)*(1.+q.y*sn*.55)+.5;
        float ins=step(q.y,1.)*step(0.,q.x)*step(q.x,1.); vec3 b=B(uv); float shadow=smoothstep(.0,.5,uv.y-cs)*.0; b*=1.-.45*(1.-k)*smoothstep(1.2,0.,uv.y);
        c=mix(b,A(q)*(1.-.75*k),ins); }
      o=vec4(c,1.); }`),
};
