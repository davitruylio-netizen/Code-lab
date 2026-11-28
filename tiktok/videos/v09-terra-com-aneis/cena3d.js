// v09 "E se a Terra tivesse aneis?" — 3D de alta qualidade
// Pipeline proprio: cena em HDR (render target MSAA) -> bloom em 2 niveis -> ACES + vinheta + grao + aberracao cromatica.
const W = 1080, H = 1920;
const renderer = new THREE.WebGLRenderer({canvas:document.getElementById("gl"), antialias:false, preserveDrawingBuffer:true, powerPreference:"high-performance"});
renderer.setPixelRatio(1); renderer.setSize(W,H,false); renderer.toneMapping = THREE.NoToneMapping; renderer.autoClear = true;
const HF = THREE.HalfFloatType;
const rtScene = new THREE.WebGLRenderTarget(W,H,{type:HF, samples:4});
const rtA1 = new THREE.WebGLRenderTarget(W/2,H/2,{type:HF}), rtB1 = rtA1.clone();
const rtA2 = new THREE.WebGLRenderTarget(W/4,H/4,{type:HF}), rtB2 = rtA2.clone();
const rtA3 = new THREE.WebGLRenderTarget(W/8,H/8,{type:HF}), rtB3 = rtA3.clone();
const quadCam = new THREE.OrthographicCamera(-1,1,1,-1,0,1), quadScene = new THREE.Scene();
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2,2)); quadScene.add(quad);
const VS = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const brightMat = new THREE.ShaderMaterial({uniforms:{tex:{value:null}, thr:{value:1.0}}, vertexShader:VS,
  fragmentShader:`uniform sampler2D tex; uniform float thr; varying vec2 vUv; void main(){ vec3 c=texture2D(tex,vUv).rgb; float l=max(max(c.r,c.g),c.b); gl_FragColor=vec4(c*smoothstep(thr,thr*1.8,l),1.); }`});
const blurMat = new THREE.ShaderMaterial({uniforms:{tex:{value:null}, dir:{value:new THREE.Vector2()}}, vertexShader:VS,
  fragmentShader:`uniform sampler2D tex; uniform vec2 dir; varying vec2 vUv; void main(){ vec3 c=texture2D(tex,vUv).rgb*.227;
    c+=(texture2D(tex,vUv+dir*1.384).rgb+texture2D(tex,vUv-dir*1.384).rgb)*.316; c+=(texture2D(tex,vUv+dir*3.230).rgb+texture2D(tex,vUv-dir*3.230).rgb)*.070; gl_FragColor=vec4(c,1.); }`});
const finalMat = new THREE.ShaderMaterial({uniforms:{sceneT:{value:null}, b1:{value:null}, b2:{value:null}, b3:{value:null}, exposure:{value:1}, bloom:{value:.8}, time:{value:0}, fade:{value:0}, fadeCol:{value:new THREE.Color(0,0,0)}},
  vertexShader:VS, fragmentShader:`uniform sampler2D sceneT,b1,b2,b3; uniform float exposure,bloom,time,fade; uniform vec3 fadeCol; varying vec2 vUv;
  vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
  float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
  void main(){ vec2 d=vUv-.5; float r2=dot(d,d);
    vec2 off=d*r2*.012;                                     // aberracao cromatica so nas bordas
    vec3 c=vec3(texture2D(sceneT,vUv+off).r, texture2D(sceneT,vUv).g, texture2D(sceneT,vUv-off).b);
    vec3 bl=texture2D(b1,vUv).rgb*.55+texture2D(b2,vUv).rgb*.75+texture2D(b3,vUv).rgb*.9;
    c=(c+bl*bloom)*exposure;
    c=aces(c);
    c*=mix(1.,smoothstep(.95,.18,length(d*vec2(.75,1.))),.55);   // vinheta
    c=pow(c,vec3(1./2.2));
    c+= (hash(vUv*vec2(1080.,1920.)+fract(time*7.13)*100.)-.5)*.035; // grao de filme
    c=mix(c,fadeCol,fade);
    gl_FragColor=vec4(c,1.); }`});
function pass(mat, target){ quad.material = mat; renderer.setRenderTarget(target); renderer.render(quadScene, quadCam); }
function blur(src, a, b, w, h, n){ let s=src; for(let i=0;i<n;i++){ blurMat.uniforms.tex.value=s.texture; blurMat.uniforms.dir.value.set(1/w,0); pass(blurMat,a);
  blurMat.uniforms.tex.value=a.texture; blurMat.uniforms.dir.value.set(0,1/h); pass(blurMat,b); s=b; } return b; }
function post(scene, cam, o){
  renderer.setRenderTarget(rtScene); renderer.render(scene, cam);
  brightMat.uniforms.tex.value = rtScene.texture; brightMat.uniforms.thr.value = o.thr||1.0; pass(brightMat, rtA1);
  const r1 = blur(rtA1, rtB1, rtA1, W/2, H/2, 1);
  blurMat.uniforms.tex.value=r1.texture; blurMat.uniforms.dir.value.set(0,0); pass(blurMat, rtA2);
  const r2 = blur(rtA2, rtB2, rtA2, W/4, H/4, 2);
  blurMat.uniforms.tex.value=r2.texture; blurMat.uniforms.dir.value.set(0,0); pass(blurMat, rtA3);
  const r3 = blur(rtA3, rtB3, rtA3, W/8, H/8, 3);
  const u = finalMat.uniforms; u.sceneT.value=rtScene.texture; u.b1.value=r1.texture; u.b2.value=r2.texture; u.b3.value=r3.texture;
  u.exposure.value=o.exposure||1; u.bloom.value=o.bloom==null?.8:o.bloom; u.time.value=o.t; u.fade.value=o.fade||0; u.fadeCol.value.set(o.fadeCol||0x000000);
  pass(finalMat, null);
}

// ---------- ruido 3D com semente (texturas esfericas sem costura) ----------
function noise3(seed){
  const P = new Uint8Array(512), r = B3.rng(seed); const p = Array.from({length:256},(_,i)=>i); for(let i=255;i>0;i--){const j=Math.floor(r()*(i+1)); [p[i],p[j]]=[p[j],p[i]];} for(let i=0;i<512;i++) P[i]=p[i&255];
  const V = new Float32Array(256).map(()=>r());
  const f=t=>t*t*(3-2*t), L=(a,b,t)=>a+(b-a)*t;
  return (x,y,z)=>{ const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z), xf=x-X,yf=y-Y,zf=z-Z, u=f(xf),v=f(yf),w=f(zf);
    const h=(i,j,k)=>V[P[P[P[(X+i)&255]+((Y+j)&255)]+((Z+k)&255)]];
    return L(L(L(h(0,0,0),h(1,0,0),u),L(h(0,1,0),h(1,1,0),u),v),L(L(h(0,0,1),h(1,0,1),u),L(h(0,1,1),h(1,1,1),u),v),w); };
}
function fbm3(n, x,y,z, oct){ let a=.5, s=0, fr=1; for(let i=0;i<oct;i++){ s+=a*n(x*fr,y*fr,z*fr); a*=.5; fr*=2.03; } return s; }
function canvasTex(cv, srgb=true){ const t=new THREE.CanvasTexture(cv); if(srgb) t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; t.wrapS=THREE.RepeatWrapping; return t; }
function makeEarth(seed, w, h, ancient){
  const n = noise3(seed), nc = noise3(seed+1), nl = noise3(seed+2), nw = noise3(seed+3);
  const mk=()=>{const c=document.createElement("canvas"); c.width=w; c.height=h; return [c, c.getContext("2d")];};
  const [cA,gA]=mk(), [cR,gR]=mk(), [cL,gL]=mk(), [cC,gC]=mk(), [cB,gB]=mk();
  const iA=gA.createImageData(w,h), iR=gR.createImageData(w,h), iL=gL.createImageData(w,h), iC=gC.createImageData(w,h), iB=gB.createImageData(w,h);
  const mixc=(A,B,k)=>[A[0]+(B[0]-A[0])*k, A[1]+(B[1]-A[1])*k, A[2]+(B[2]-A[2])*k];
  const sm=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
  for(let y=0;y<h;y++){ const lat=(.5-y/h)*Math.PI, cl=Math.cos(lat), sl=Math.sin(lat), a=Math.abs(sl);
    for(let x=0;x<w;x++){ const lon=x/w*Math.PI*2, X=cl*Math.cos(lon), Y=sl, Z=cl*Math.sin(lon), o=(y*w+x)*4;
      const wx=fbm3(nw,X*1.7+3,Y*1.7+3,Z*1.7+3,4)-.5, wy=fbm3(nw,X*1.7+9,Y*1.7+9,Z*1.7+9,4)-.5;
      const e = fbm3(n, X*1.45+5+wx*1.3, Y*1.45+5+wy*1.3, Z*1.45+5-wx*1.1, 8) + (ancient?-.035:0);
      const land = e > .5, moist = fbm3(nl,X*2.6+9,Y*2.6,Z*2.6,5), det = fbm3(nl,X*18,Y*18,Z*18,3);
      const ice = a > .87 - .06*fbm3(nl,X*5,Y*5,Z*5,3) || (land && e>.735);
      let C, rough, bump;
      if(ice){ C=[228,234,242]; rough=150; bump=land?200:60; }
      else if(land){ const k=sm(.5,.66,e);
        let veg;
        if(ancient) veg = mixc([92,70,48],[128,104,78],moist);
        else { const tropical = 1-sm(.25,.5,a), dry = sm(.45,.62,moist)*(1-sm(.15,.25,Math.abs(a-.38))*0) ;
          const desert = (a>.12&&a<.48) ? sm(.52,.66,moist) : 0;
          veg = mixc(mixc([46,62,30],[22,44,18],tropical), [168,138,92], desert);
          veg = mixc(veg,[96,92,70],sm(.62,.78,a)); }
        C = mixc(veg,[112,100,86],sm(.56,.64,e)); const sh=.78+.44*det; C=[C[0]*sh,C[1]*sh,C[2]*sh];
        rough=230; bump=90+160*k; }
      else { const d=sm(.5,.42,e); C=mixc([16,54,82],[4,14,40],d); rough=60; bump=0; }
      iA.data[o]=C[0]; iA.data[o+1]=C[1]; iA.data[o+2]=C[2]; iA.data[o+3]=255;
      iR.data[o]=iR.data[o+1]=iR.data[o+2]=rough; iR.data[o+3]=255;
      iB.data[o]=iB.data[o+1]=iB.data[o+2]=bump; iB.data[o+3]=255;
      const city = land && !ice && !ancient && a<.78 ? Math.max(0,(fbm3(nl,X*40,Y*40,Z*40,2)-.55))*9*sm(.35,.6,fbm3(nl,X*6+3,Y*6,Z*6,3)) : 0;
      const cc=Math.min(1,city); iL.data[o]=255*cc; iL.data[o+1]=190*cc; iL.data[o+2]=110*cc; iL.data[o+3]=255;
      // nuvens: faixas por latitude + detalhe fino (aspecto de satelite)
      const bandK = .55+.25*Math.exp(-Math.pow(sl/.12,2))+.2*Math.exp(-Math.pow((a-.8)/.12,2));
      const cw = fbm3(nc, X*2.2+wx*2, Y*5.5, Z*2.2+wy*2, 5), cf = fbm3(nc, X*9+wy, Y*14, Z*9-wx, 4);
      const cv = (cw*.7+cf*.4)*bandK*1.25, ca = sm(.5,.78,cv)*.92;
      iC.data[o]=iC.data[o+1]=iC.data[o+2]=255*ca; iC.data[o+3]=255;
    } }
  gA.putImageData(iA,0,0); gR.putImageData(iR,0,0); gL.putImageData(iL,0,0); gC.putImageData(iC,0,0); gB.putImageData(iB,0,0);
  return {albedo:canvasTex(cA), rough:canvasTex(cR,false), lights:canvasTex(cL), clouds:canvasTex(cC,false), bump:canvasTex(cB,false)};
}
// textura radial dos aneis: faixas, divisoes e poeira
function ringTex(seed){ const w=2048, cv=document.createElement("canvas"); cv.width=w; cv.height=4; const g=cv.getContext("2d"), im=g.createImageData(w,4), n=noise3(seed);
  for(let x=0;x<w;x++){ const u=x/w;
    let d = .25+.75*fbm3(n,u*14,.5,.5,4);                 // faixas largas
    d *= .62+.38*fbm3(n,u*260,3.3,1.1,3);                  // centenas de faixinhas
    d *= .7+.3*Math.sin(u*Math.PI)*1.1;
    d *= (u<.04? u/.04 : 1) * (u>.93 ? (1-u)/.07 : 1);
    d *= (Math.abs(u-.6)<.022 ? .03 : 1) * (Math.abs(u-.27)<.006 ? .2 : 1) * (Math.abs(u-.84)<.004 ? .1 : 1);  // divisoes
    const warm = fbm3(n,u*6+30,0,0,3), inner = 1-u;
    for(let y=0;y<4;y++){ const o=(y*w+x)*4; im.data[o]=205+30*warm-20*inner; im.data[o+1]=198+22*warm-28*inner; im.data[o+2]=188+10*warm-40*inner; im.data[o+3]=255*Math.max(0,Math.min(.92,d*1.05)); } }
  g.putImageData(im,0,0); const t=canvasTex(cv); t.wrapS=THREE.ClampToEdgeWrapping; t.minFilter=THREE.LinearMipmapLinearFilter; return t; }
function ringMaterial(tex, inner, outer){ return new THREE.ShaderMaterial({transparent:true, depthWrite:false, side:THREE.DoubleSide,
  uniforms:{tex:{value:tex}, inner:{value:inner}, outer:{value:outer}, N:{value:new THREE.Vector3(0,1,0)}, L:{value:new THREE.Vector3(1,0,0)}, C:{value:new THREE.Vector3()}, R:{value:1}, sunCol:{value:new THREE.Color(1,1,1)}, gain:{value:1}, camP:{value:new THREE.Vector3()}, haze:{value:0}, hazeCol:{value:new THREE.Color()}},
  vertexShader:`varying vec3 vW; varying vec2 vL; void main(){ vL=position.xy; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader:`uniform sampler2D tex; uniform float inner,outer,R,gain,haze; uniform vec3 N,L,C,sunCol,camP,hazeCol; varying vec3 vW; varying vec2 vL;
  void main(){ float r=length(vL); float u=(r-inner)/(outer-inner); if(u<0.||u>1.) discard;
    vec4 s=texture2D(tex,vec2(u,.5));
    vec3 p=vW-C; float d=dot(p,L); float perp=length(p-d*L);
    float sh = d<0. ? smoothstep(R*.985,R*1.03,perp) : 1.;            // sombra da Terra nos aneis
    float a = s.a; vec3 v=normalize(vW-camP);
    float lit = sign(dot(N,L))==sign(dot(N,camP-vW)) ? 1. : (1.-a*.65);   // lado escuro: so luz que atravessa
    float fwd = pow(max(dot(v,L),0.),6.)*.8*(1.-a);                    // contra o Sol: poeira acende
    vec3 col = s.rgb*sunCol*sh*gain*(lit+fwd); float alt=max(v.y,0.);
    col = mix(col, hazeCol, haze*(1.-smoothstep(0.,.35,alt)));         // neblina perto do horizonte
    a *= mix(1., smoothstep(-.02,.25,alt), haze);
    gl_FragColor=vec4(col, a); }`}); }

// ================= CENA ESPACO =================
const space = new THREE.Scene();
const camS = new THREE.PerspectiveCamera(30, W/H, .05, 500); camS.setViewOffset(W,H,0,-40,W,H);
const tilt = new THREE.Group(); tilt.rotation.z = THREE.MathUtils.degToRad(23.4); space.add(tilt);
const E = makeEarth(901, 1536, 768, false), EA = makeEarth(907, 768, 384, true);
const earthMat = new THREE.MeshStandardMaterial({map:E.albedo, roughnessMap:E.rough, roughness:1, metalness:0, bumpMap:E.bump, bumpScale:3.0, emissiveMap:E.lights, emissive:new THREE.Color(1,.78,.45), emissiveIntensity:1.7});
const sunView = {value:new THREE.Vector3(1,0,0)};
earthMat.onBeforeCompile = sh => { sh.uniforms.sunView = sunView;
  sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 sunView;")
    .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance *= smoothstep(.05,-.25,dot(normal,sunView));"); };
const earth = new THREE.Mesh(new THREE.SphereGeometry(1,256,128), earthMat); tilt.add(earth);
const clouds = new THREE.Mesh(new THREE.SphereGeometry(1.012,192,96), new THREE.MeshStandardMaterial({color:0xffffff, alphaMap:E.clouds, transparent:true, depthWrite:false, roughness:1})); tilt.add(clouds);
const atmoIn = new THREE.Mesh(new THREE.SphereGeometry(1.015,128,64), new THREE.ShaderMaterial({transparent:true, depthWrite:false, blending:THREE.AdditiveBlending,
  uniforms:{L:{value:new THREE.Vector3()}}, vertexShader:`varying vec3 vN; varying vec3 vV; varying vec3 vWN; void main(){ vec4 w=modelMatrix*vec4(position,1.); vWN=normalize(mat3(modelMatrix)*normal); vN=normalize(normalMatrix*normal); vV=normalize(-(viewMatrix*w).xyz); gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader:`uniform vec3 L; varying vec3 vN; varying vec3 vV; varying vec3 vWN; void main(){ float f=pow(1.-max(dot(vN,vV),0.),3.2); float day=smoothstep(-.35,.45,dot(vWN,L));
    vec3 c=mix(vec3(.25,.5,1.2), vec3(1.2,.55,.25), smoothstep(.25,-.05,dot(vWN,L))*day); gl_FragColor=vec4(c*f*day*1.6,1.); }`})); tilt.add(atmoIn);
const atmoOut = new THREE.Mesh(new THREE.SphereGeometry(1.07,128,64), new THREE.ShaderMaterial({transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, side:THREE.BackSide,
  uniforms:{L:{value:new THREE.Vector3()}}, vertexShader:`varying vec3 vN; varying vec3 vV; varying vec3 vWN; void main(){ vec4 w=modelMatrix*vec4(position,1.); vWN=normalize(mat3(modelMatrix)*normal); vN=normalize(normalMatrix*normal); vV=normalize(-(viewMatrix*w).xyz); gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader:`uniform vec3 L; varying vec3 vN; varying vec3 vV; varying vec3 vWN; void main(){ float f=pow(max(dot(vN,vV)+.42,0.)/1.0,5.); float day=smoothstep(-.45,.4,dot(vWN,L)); gl_FragColor=vec4(vec3(.3,.6,1.3)*f*day*1.2,1.); }`})); tilt.add(atmoOut);
const RIN = 1.55, ROUT = 2.65, rTex = ringTex(77);
const ringS = new THREE.Mesh(new THREE.RingGeometry(RIN,ROUT,1024,4), ringMaterial(rTex,RIN,ROUT)); ringS.rotation.x = -Math.PI/2; tilt.add(ringS);
// anel antigo de detritos (particulas)
const debris = (()=>{ const n=90000, r=B3.rng(78), p=new Float32Array(n*3), seed=[]; for(let i=0;i<n;i++){ const rr=1.35+Math.pow(r(),1.6)*.9, a=r()*6.283; seed.push([rr,a,(r()-.5)*.012]); }
  const g=new THREE.BufferGeometry(); g.setAttribute("position",new THREE.BufferAttribute(p,3));
  const m=new THREE.Points(g,new THREE.PointsMaterial({color:new THREE.Color(1.6,1.45,1.25), size:1.0, sizeAttenuation:false, transparent:true, opacity:.32, depthWrite:false, blending:THREE.AdditiveBlending})); m.userData.seed=seed; return m; })();
tilt.add(debris);
const earthOld = new THREE.Mesh(new THREE.SphereGeometry(1,192,96), new THREE.MeshStandardMaterial({map:EA.albedo, roughnessMap:EA.rough, roughness:1, bumpMap:EA.bump, bumpScale:2})); tilt.add(earthOld);
// estrelas + via lactea
function starField(scene, n, R, seed){ const r=B3.rng(seed), p=new Float32Array(n*3), c=new Float32Array(n*3);
  for(let i=0;i<n;i++){ const a=r()*6.283, b=Math.acos(2*r()-1); p[i*3]=R*Math.sin(b)*Math.cos(a); p[i*3+1]=R*Math.cos(b); p[i*3+2]=R*Math.sin(b)*Math.sin(a);
    const m=Math.pow(r(),6)*3+.15, t=r(); c[i*3]=m*(t<.2?1.:t<.5?.9:.8); c[i*3+1]=m*(t<.2?.85:.9); c[i*3+2]=m*(t<.2?.7:t<.5?.95:1.1); }
  const g=new THREE.BufferGeometry(); g.setAttribute("position",new THREE.BufferAttribute(p,3)); g.setAttribute("color",new THREE.BufferAttribute(c,3));
  const pts=new THREE.Points(g,new THREE.PointsMaterial({size:2.2, sizeAttenuation:false, vertexColors:true, depthWrite:false})); scene.add(pts); return pts; }
function milkyWay(seed){ const w=1024,h=512, cv=document.createElement("canvas"); cv.width=w; cv.height=h; const g=cv.getContext("2d"), im=g.createImageData(w,h), n=noise3(seed);
  for(let y=0;y<h;y++){ const lat=(.5-y/h)*Math.PI; for(let x=0;x<w;x++){ const lon=x/w*6.283, X=Math.cos(lat)*Math.cos(lon), Y=Math.sin(lat), Z=Math.cos(lat)*Math.sin(lon);
    const band=Math.exp(-Math.pow((Y*.9+X*.44)/.2,2)), dust=fbm3(n,X*3,Y*3,Z*3,5), k=band*Math.max(0,dust-.32)*1.6, o=(y*w+x)*4;
    im.data[o]=255*Math.min(1,k*.75); im.data[o+1]=255*Math.min(1,k*.72); im.data[o+2]=255*Math.min(1,k*.85); im.data[o+3]=255; } }
  g.putImageData(im,0,0); return canvasTex(cv); }
const mwTex = milkyWay(55);
space.add(new THREE.Mesh(new THREE.SphereGeometry(300,64,32), new THREE.MeshBasicMaterial({map:mwTex, side:THREE.BackSide, color:new THREE.Color(.35,.35,.4)})));
starField(space, 9000, 280, 31);
const sunLight = new THREE.DirectionalLight(0xfff4e6, 3.2); space.add(sunLight);
space.add(new THREE.AmbientLight(0x223355, .06));
const sunSprite = B3.glow("255,235,200", 30, 1); space.add(sunSprite); sunSprite.material.color.setRGB(4,3.6,3);
const sunCore = new THREE.Mesh(new THREE.SphereGeometry(1.2,32,16), new THREE.MeshBasicMaterial({color:new THREE.Color(30,26,20)})); space.add(sunCore);

// ================= CENA CHAO (Sao Paulo, ~23,5 S) =================
const ground = new THREE.Scene();
const camG = new THREE.PerspectiveCamera(58, W/H, .5, 60000);
const RE = 6371, EC = new THREE.Vector3(0,-RE,0), LAT = THREE.MathUtils.degToRad(-23.5);
const axis = new THREE.Vector3(0, Math.sin(LAT), -Math.cos(LAT)).normalize();      // eixo da Terra no referencial local (norte = -z)
const skyU = {L:{value:new THREE.Vector3()}, night:{value:0}, sunset:{value:0}};
const sky = new THREE.Mesh(new THREE.SphereGeometry(50000,64,32), new THREE.ShaderMaterial({side:THREE.BackSide, depthWrite:false, uniforms:skyU,
  vertexShader:`varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z=gl_Position.w; }`,
  fragmentShader:`uniform vec3 L; uniform float night,sunset; varying vec3 vD;
  float h(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453); }
  void main(){ vec3 d=normalize(vD); float y=max(d.y,0.); float s=max(dot(d,L),0.);
    vec2 dh=normalize(d.xz+1e-5), lh=normalize(L.xz+1e-5); float az=dot(dh,lh)*.5+.5;          // 1 = lado do Sol
    vec3 dayZ=vec3(.035,.13,.42), dayH=vec3(.62,.78,1.0);
    vec3 setZ=vec3(.03,.045,.16), setHsun=vec3(1.35,.42,.1), setHanti=vec3(.32,.2,.34);
    vec3 nZ=vec3(.003,.006,.018), nH=vec3(.012,.02,.045);
    vec3 setH=mix(setHanti,setHsun,pow(az,2.5));
    vec3 z=mix(mix(dayZ,setZ,sunset),nZ,night), hz=mix(mix(dayH,setH,sunset),nH,night);
    vec3 c=mix(hz,z,pow(y,mix(.42,.3,sunset)));
    c+= vec3(1.6,.62,.2)*pow(s,7.)*sunset*(1.-night)*1.1;            // halo do por do sol
    c+= vec3(1.,.95,.85)*pow(s,40.)*(1.-sunset)*(1.-night)*.6;       // brilho em volta do Sol de dia
    c+= vec3(1.,.9,.75)*smoothstep(.99955,.9997,s)*30.*(1.-night);     // disco do Sol
    vec3 q=floor(d*520.); float st=step(.9972,h(q)); c+= vec3(st)*night*smoothstep(0.,.15,y)*(.4+2.2*pow(h(q+3.),3.));
    gl_FragColor=vec4(c,1.); }`})); ground.add(sky);
const mwG = new THREE.Mesh(new THREE.SphereGeometry(45000,64,32), new THREE.MeshBasicMaterial({map:mwTex, side:THREE.BackSide, transparent:true, opacity:0, blending:THREE.AdditiveBlending, depthWrite:false}));
mwG.rotation.set(1.2,.6,.3); ground.add(mwG);
const ringG = new THREE.Mesh(new THREE.RingGeometry(RIN*RE,ROUT*RE,2048,8), ringMaterial(rTex,RIN*RE,ROUT*RE));
ringG.position.copy(EC); ringG.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1), axis); ground.add(ringG);
// terreno: colinas perto, cordilheira ao fundo (perspectiva atmosferica pela neblina)
const terr = (()=>{ const g=new THREE.PlaneGeometry(6000,6000,360,360); g.rotateX(-Math.PI/2); const n=noise3(66), pos=g.attributes.position, col=[];
  const sm=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
  for(let i=0;i<pos.count;i++){ const x=pos.getX(i), z=pos.getZ(i), dist=Math.hypot(x,z);
    let y = (fbm3(n,x*.004,0,z*.004,5)-.45)*90*sm(30,300,dist) + (fbm3(n,x*.035,7,z*.035,3)-.5)*5;
    const ridge = 1-Math.abs(fbm3(n,x*.0009+4,1,z*.0009,5)*2-1);
    y += sm(700,1800,dist)*Math.pow(ridge,2)*620;
    pos.setY(i,y); const k=fbm3(n,x*.02,3,z*.02,3), rock=sm(60,200,y);
    const f=fbm3(n,x*.11,5,z*.11,3); col.push((.03+.045*k+.05*rock)*(.7+.6*f), (.05+.055*k+.04*rock)*(.7+.6*f), (.02+.02*k+.04*rock)*(.7+.6*f)); }
  g.setAttribute("color",new THREE.Float32BufferAttribute(col,3)); g.computeVertexNormals();
  return new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true, roughness:1})); })(); ground.add(terr);
const rcT = new THREE.Raycaster();
function heightAt(x,z){ rcT.set(new THREE.Vector3(x,3000,z), new THREE.Vector3(0,-1,0)); const h=rcT.intersectObject(terr)[0]; return h?h.point.y:0; }
// arvores em camadas (tronco + 3 copas), espalhadas em todas as direcoes
const trees = new THREE.Group(); ground.add(trees); {const r=B3.rng(67), mF=new THREE.MeshStandardMaterial({color:0x0a1407, roughness:1}), mT=new THREE.MeshStandardMaterial({color:0x140d08, roughness:1});
  const coneG=[new THREE.ConeGeometry(1,1,9)], trunkG=new THREE.CylinderGeometry(.12,.18,1,6);
  for(let i=0;i<260;i++){ const a=r()*6.283, d=35+Math.pow(r(),.7)*650, x=Math.cos(a)*d, z=Math.sin(a)*d, hgt=7+r()*12, wid=hgt*(.26+r()*.1);
    const t=new THREE.Group(); const tr=new THREE.Mesh(trunkG,mT); tr.scale.set(wid*.5,hgt*.3,wid*.5); tr.position.y=hgt*.15; t.add(tr);
    for(let k=0;k<3;k++){ const c=new THREE.Mesh(coneG[0],mF); const s=1-k*.25; c.scale.set(wid*s,hgt*.42,wid*s); c.position.y=hgt*(.32+k*.22); t.add(c);}
    t.position.set(x,heightAt(x,z)-.3,z); t.rotation.y=r()*6; trees.add(t);} }
const kidG = B3.kid(0x010102); kidG.scale.setScalar(1.05); ground.add(kidG);
const gSun = new THREE.DirectionalLight(0xffffff, 2); ground.add(gSun); const gHemi = new THREE.HemisphereLight(0x88aaff, 0x223311, .6); ground.add(gHemi);
ground.fog = new THREE.Fog(0x8899aa, 350, 4200);

// ================= controle por cena =================
const sunDirSpace = new THREE.Vector3(-1,.18,.55).normalize();
// Sol no equador celeste por angulo horario H (0 = meio-dia; 90 = por do sol a oeste; 180 = meia-noite)
function sunHour(Hdeg){ const H=THREE.MathUtils.degToRad(Hdeg), e1=new THREE.Vector3(0,Math.cos(LAT),Math.sin(LAT)).normalize(), w=new THREE.Vector3(-1,0,0); return e1.multiplyScalar(Math.cos(H)).add(w.multiplyScalar(Math.sin(H))).normalize(); }
function sunGround(elevDeg, azDeg){ const e=THREE.MathUtils.degToRad(elevDeg), a=THREE.MathUtils.degToRad(azDeg); return new THREE.Vector3(Math.sin(a)*Math.cos(e), Math.sin(e), -Math.cos(a)*Math.cos(e)).normalize(); }
const tmpN = new THREE.Vector3();
function setRingLight(mesh, L, C, R, col, gain, camP, haze, hazeCol){ const u=mesh.material.uniforms; u.L.value.copy(L); u.C.value.copy(C); u.R.value=R; u.sunCol.value.copy(col); u.gain.value=gain; u.camP.value.copy(camP); u.haze.value=haze; u.hazeCol.value.copy(hazeCol);
  mesh.updateMatrixWorld(); u.N.value.set(0,0,1).transformDirection(mesh.matrixWorld); }
function spaceShot(t, camPos, look, L, old){
  sunLight.position.copy(L).multiplyScalar(50); sunSprite.position.copy(L).multiplyScalar(140); sunCore.position.copy(sunSprite.position);
  earth.visible=clouds.visible=ringS.visible=!old; earthOld.visible=debris.visible=!!old; ringS.visible = true;
  earth.rotation.y = t*.045; clouds.rotation.y = t*.06; earthOld.rotation.y = t*.045;
  atmoIn.material.uniforms.L.value.copy(L); atmoOut.material.uniforms.L.value.copy(L);
  camS.position.copy(camPos); camS.lookAt(look); camS.updateMatrixWorld();
  sunView.value.copy(L).transformDirection(camS.matrixWorldInverse);
  setRingLight(ringS, L, new THREE.Vector3(0,0,0), 1.0, new THREE.Color(1.55,1.48,1.38), old?.22:1, camS.position, 0, new THREE.Color());
  if(old){ const pos=debris.geometry.attributes.position, sd=debris.userData.seed; for(let i=0;i<sd.length;i++){ const s=sd[i], a=s[1]+t*.5/Math.pow(s[0],1.5); pos.setXYZ(i,Math.cos(a)*s[0],s[2],Math.sin(a)*s[0]); } pos.needsUpdate=true; }
}
function groundShot(t, L, night, sunset, yawDeg, pitchDeg, kidSide){
  const yaw=THREE.MathUtils.degToRad(yawDeg), pitch=THREE.MathUtils.degToRad(pitchDeg);
  skyU.L.value.copy(L); skyU.night.value=night; skyU.sunset.value=sunset; mwG.material.opacity = night*.75;
  gSun.position.copy(L).multiplyScalar(100); gSun.intensity = Math.max(0, L.y*5+.3)*(1-night)*lerp(1,.8,sunset);
  gSun.color.setRGB(1, lerp(.97,.55,sunset), lerp(.92,.28,sunset));
  gHemi.intensity = lerp(lerp(.55,.35,sunset),.06,night); gHemi.color.setRGB(lerp(lerp(.6,.9,sunset),.3,night), lerp(lerp(.75,.5,sunset),.32,night), lerp(lerp(1,.55,sunset),.45,night));
  gHemi.groundColor.setRGB(.06,.07,.04);
  const fogC = new THREE.Color().setRGB(lerp(lerp(.6,1.25,sunset),.012,night), lerp(lerp(.75,.52,sunset),.02,night), lerp(lerp(1,.32,sunset),.045,night)); ground.fog.color.copy(fogC);
  const camP = new THREE.Vector3(0,1.7,0); camG.position.copy(camP);
  const dir = new THREE.Vector3(Math.sin(yaw)*Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw)*Math.cos(pitch)); camG.lookAt(camP.clone().add(dir)); camG.updateMatrixWorld();
  // crianca na frente da camera, de costas para nos, olhando o ceu
  const fx=Math.sin(yaw), fz=-Math.cos(yaw), kx=fx*15+(-fz)*(kidSide||3.2), kz=fz*15+fx*(kidSide||3.2);
  kidG.position.set(kx, heightAt(kx,kz), kz); kidG.rotation.y = -yaw;
  const rc = new THREE.Color(lerp(lerp(1.45,2.4,sunset),1.2,night), lerp(lerp(1.42,1.38,sunset),1.16,night), lerp(lerp(1.36,.6,sunset),1.12,night));
  setRingLight(ringG, L, EC, RE, rc, lerp(1,.85,night), camP, lerp(lerp(.7,.18,sunset),.3,night), fogC);
}
function render(t){
  const sc = Object.keys(S).filter(k=>S[k]<=t).sort((a,b)=>S[b]-S[a])[0] || "espaco";
  let o = {t, exposure:1, bloom:.8, fade:0};
  if(sc==="espaco"){ const k=t/(S.baixo), a=lerp(-.5,.32,ss(k)), d=lerp(12.5,11.2,k);
    const L = sunDirSpace.clone().applyAxisAngle(new THREE.Vector3(0,1,0), lerp(0,-1.45,ss((t-2.2)/3.6)));   // o Sol "nasce" atras do limbo
    spaceShot(t, new THREE.Vector3(Math.sin(a)*d, lerp(1.9,2.6,k), Math.cos(a)*d), new THREE.Vector3(0,0,0), L, false);
    o.exposure = 1.1; o.bloom=.9; post(space, camS, o); return; }
  if(sc==="baixo"){ const k=(t-S.baixo)/(S.arco-S.baixo);
    if(k<.6){ const kk=ss(k/.6); const L=sunDirSpace.clone().applyAxisAngle(new THREE.Vector3(0,1,0),-1.45);
      spaceShot(t, new THREE.Vector3(lerp(3.5,1.3,kk), lerp(1.4,.35,kk), lerp(10.6,1.9,kk)), new THREE.Vector3(lerp(0,.35,kk),lerp(0,.1,kk),lerp(0,.6,kk)), L, false);
      o.fade = Math.max(0,(kk-.55)/.45); o.fadeCol = 0xe8f2ff; o.exposure=1.1; post(space, camS, o); return; }
    const kk=(k-.6)/.4; groundShot(t, sunGround(50,-30), 0, 0, 78, lerp(4,7,kk), 3.4); o.fade=Math.max(0,1-kk*2.4); o.fadeCol=0xe8f2ff; o.bloom=.5; post(ground, camG, o); return; }
  if(sc==="arco"){ const k=ss((t-S.arco)/(S.dourado-S.arco)); groundShot(t, sunGround(50,-30), 0, 0, lerp(78,12,k), lerp(7,38,k), 3.4); o.bloom=.5; post(ground, camG, o); return; }
  if(sc==="dourado"){ const k=(t-S.dourado)/(S.noite-S.dourado); groundShot(t, sunGround(lerp(3.2,.6,k),-92), 0, 1, lerp(-76,-66,k), lerp(12,15,k), -3.6); o.bloom=.85; o.exposure=.82; post(ground, camG, o); return; }
  if(sc==="noite"||sc==="cta"){ const k=(t-S.noite); groundShot(t, sunHour(147), 1, 0, -4+k*.9, 26, 3.0); o.bloom=1.0; o.exposure=1.05; post(ground, camG, o); return; }
  if(sc==="passado"){ const k=(t-S.passado)/(S.cta-S.passado), a=lerp(.55,1.15,k);
    spaceShot(t, new THREE.Vector3(Math.sin(a)*11, 1.2, Math.cos(a)*11), new THREE.Vector3(0,0,0), sunDirSpace.clone().applyAxisAngle(new THREE.Vector3(0,1,0),.5), true);
    o.fade = Math.max(0, 1-(t-S.passado)*2.5); o.fadeCol=0x000000; o.exposure=1.15; post(space, camS, o); return; }
}
