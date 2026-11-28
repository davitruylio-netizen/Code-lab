// v10 "E se trocassemos a Lua por outros planetas?" — 3D cinema com lago espelhado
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
// ================= CENA: anoitecer, lago, olhando para o leste =================
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(50, W/H, .5, 80000);
const LAT = THREE.MathUtils.degToRad(-23.5);
function dirAz(altDeg, azDeg){ const e=THREE.MathUtils.degToRad(altDeg), a=THREE.MathUtils.degToRad(azDeg); return new THREE.Vector3(Math.sin(a)*Math.cos(e), Math.sin(e), -Math.cos(a)*Math.cos(e)).normalize(); }
const Lsun = dirAz(-6,-95);                    // Sol acabou de se por a oeste -> planeta a leste aparece "cheio"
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
    gl_FragColor=vec4(c,1.); }`})); scene.add(sky);
const mwG = new THREE.Mesh(new THREE.SphereGeometry(45000,64,32), new THREE.MeshBasicMaterial({map:mwTex, side:THREE.BackSide, transparent:true, opacity:.25, blending:THREE.AdditiveBlending, depthWrite:false}));
mwG.rotation.set(1.1,.4,.2); scene.add(mwG);
// terreno com bacia do lago a leste (+x)
const sm=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
const lakeE=(x,z)=>Math.pow((x-1150)/1170,2)+Math.pow(z/1600,2);
const terr = (()=>{ const g=new THREE.PlaneGeometry(7000,7000,420,420); g.rotateX(-Math.PI/2); const n=noise3(66), pos=g.attributes.position, col=[];
  for(let i=0;i<pos.count;i++){ const x=pos.getX(i), z=pos.getZ(i), dist=Math.hypot(x,z);
    let y = (fbm3(n,x*.004,0,z*.004,5)-.4)*70*sm(20,300,dist) + (fbm3(n,x*.035,7,z*.035,3)-.5)*4 + 2;
    const ridge = 1-Math.abs(fbm3(n,x*.0008+4,1,z*.0008,5)*2-1);
    y += sm(1900,3200,dist)*Math.pow(ridge,2)*260;
    const e=lakeE(x,z), m=sm(.93,1.0,e); y = y*m + (-18)*(1-m);
    pos.setY(i,y); const k=fbm3(n,x*.02,3,z*.02,3), f=fbm3(n,x*.11,5,z*.11,3);
    col.push((.03+.04*k)*(.7+.6*f), (.045+.05*k)*(.7+.6*f), (.025+.02*k)*(.7+.6*f)); }
  g.setAttribute("color",new THREE.Float32BufferAttribute(col,3)); g.computeVertexNormals();
  return new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true, roughness:1})); })(); scene.add(terr);
const rcT = new THREE.Raycaster();
function heightAt(x,z){ rcT.set(new THREE.Vector3(x,4000,z), new THREE.Vector3(0,-1,0)); const h=rcT.intersectObject(terr)[0]; return h?h.point.y:0; }
const trees = new THREE.Group(); scene.add(trees); {const r=B3.rng(67), mF=new THREE.MeshStandardMaterial({color:0x060a05, roughness:1}), mT=new THREE.MeshStandardMaterial({color:0x0a0705, roughness:1});
  const coneG=new THREE.ConeGeometry(1,1,9), trunkG=new THREE.CylinderGeometry(.12,.18,1,6); let placed=0, tries=0;
  while(placed<320 && tries<3000){ tries++; const a=r()*6.283, d=25+Math.pow(r(),.6)*1400, x=Math.cos(a)*d, z=Math.sin(a)*d; if(lakeE(x,z)<1.12) continue;
    const hgt=7+r()*14, wid=hgt*(.24+r()*.1), t=new THREE.Group(); const tr=new THREE.Mesh(trunkG,mT); tr.scale.set(wid*.5,hgt*.3,wid*.5); tr.position.y=hgt*.15; t.add(tr);
    for(let k=0;k<3;k++){ const c=new THREE.Mesh(coneG,mF); const s=1-k*.25; c.scale.set(wid*s,hgt*.42,wid*s); c.position.y=hgt*(.32+k*.22); t.add(c);}
    t.position.set(x,heightAt(x,z)-.3,z); t.rotation.y=r()*6; trees.add(t); placed++; } }
const kidG = B3.kid(0x010102); kidG.scale.setScalar(1.1); scene.add(kidG);
// pier de madeira entrando no lago (primeiro plano)
const dock = new THREE.Group(); scene.add(dock); { const wood=new THREE.MeshStandardMaterial({color:0x22170f, roughness:.9}), r=B3.rng(91);
  for(let i=0;i<34;i++){ const pl=new THREE.Mesh(new THREE.BoxGeometry(1.35,.12,2.1),wood); pl.position.set(8+i*1.45,.62+(r()-.5)*.04,0); pl.rotation.y=(r()-.5)*.03; dock.add(pl); }
  for(let i=0;i<9;i++) for(const zz of [-.95,.95]){ const po=new THREE.Mesh(new THREE.CylinderGeometry(.13,.15,3.2,8),wood); po.position.set(9+i*6,-.8,zz); dock.add(po); } }
const gHemi = new THREE.HemisphereLight(0x5566aa, 0x101008, .25); scene.add(gHemi);
const pLight = new THREE.DirectionalLight(0xffffff, 0); scene.add(pLight);   // luz refletida pelo planeta (cresce com o tamanho dele)
scene.fog = new THREE.Fog(0x2a2a44, 600, 6500);
// ----- lago com reflexo planar real -----
const rtRefl = new THREE.WebGLRenderTarget(W/2,H/2,{type:THREE.HalfFloatType});
const reflCam = new THREE.PerspectiveCamera(); const texMat = new THREE.Matrix4();
const waterMat = new THREE.ShaderMaterial({uniforms:{tRefl:{value:rtRefl.texture}, texMat:{value:texMat}, time:{value:0}, camP:{value:new THREE.Vector3()}, deep:{value:new THREE.Color(.006,.01,.02)}, amp:{value:1}},
  vertexShader:`uniform mat4 texMat; varying vec4 vR; varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vR=texMat*w; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader:`uniform sampler2D tRefl; uniform float time,amp; uniform vec3 camP,deep; varying vec4 vR; varying vec3 vW;
  vec2 wave(vec2 p){ vec2 g=vec2(0.);
    g+=vec2(.8,.6)*cos(dot(p,vec2(.8,.6))*.9+time*1.3)*.5; g+=vec2(-.4,.9)*cos(dot(p,vec2(-.4,.9))*1.7+time*1.9)*.3;
    g+=vec2(.95,-.3)*cos(dot(p,vec2(.95,-.3))*3.1+time*2.6)*.16; g+=vec2(.2,.98)*cos(dot(p,vec2(.2,.98))*6.3+time*3.4)*.08; return g; }
  void main(){ vec3 V=normalize(camP-vW); float dist=length(camP-vW);
    vec2 g=wave(vW.xz*.35)*amp; vec3 N=normalize(vec3(-g.x*.06,1.,-g.y*.06));
    vec4 uv=vR; uv.xy += N.xz*uv.w*.55/(1.+dist*.03);
    vec2 q=clamp(uv.xy/uv.w,.001,.999); vec3 r=texture2D(tRefl,q).rgb;
    float fr=.02+.98*pow(1.-max(dot(N,V),0.),5.);
    vec3 c=mix(deep, r, clamp(fr*1.35+.45,0.,1.));
    gl_FragColor=vec4(c,1.); }`});
const water = new THREE.Mesh(new THREE.PlaneGeometry(5200,5200,1,1), waterMat); water.rotation.x=-Math.PI/2; water.position.set(1300,0,0); scene.add(water);
// ----- planetas -----
function sphTex(seed, w, h, fn){ const cv=document.createElement("canvas"); cv.width=w; cv.height=h; const g=cv.getContext("2d"), im=g.createImageData(w,h), n=noise3(seed), n2=noise3(seed+5);
  for(let y=0;y<h;y++){ const lat=(.5-y/h)*Math.PI, cl=Math.cos(lat), sl=Math.sin(lat); for(let x=0;x<w;x++){ const lon=x/w*6.283, X=cl*Math.cos(lon), Y=sl, Z=cl*Math.sin(lon), o=(y*w+x)*4;
    const c=fn(X,Y,Z,lat,lon,n,n2); im.data[o]=c[0]; im.data[o+1]=c[1]; im.data[o+2]=c[2]; im.data[o+3]=255; } }
  g.putImageData(im,0,0); return canvasTex(cv); }
const mix3=(A,B,k)=>[A[0]+(B[0]-A[0])*k, A[1]+(B[1]-A[1])*k, A[2]+(B[2]-A[2])*k];
const texMoon = sphTex(201,1024,512,(X,Y,Z,lat,lon,n,n2)=>{ const m=fbm3(n,X*1.3,Y*1.3,Z*1.3,5), c=fbm3(n2,X*9,Y*9,Z*9,4); const mare=sm(.5,.58,m); const v=150-70*mare+50*(c-.5); return [v,v*.98,v*.95]; });
const texMars = sphTex(202,1024,512,(X,Y,Z,lat,lon,n,n2)=>{ const m=fbm3(n,X*1.6,Y*1.6,Z*1.6,6), d=fbm3(n2,X*7,Y*7,Z*7,4); let c=mix3([196,104,58],[110,52,30],sm(.45,.62,m)); c=mix3(c,[150,80,50],d*.4); if(Math.abs(Y)>.93-.03*d) c=[235,230,225]; return c; });
const texNep = sphTex(203,1024,512,(X,Y,Z,lat,lon,n,n2)=>{ const b=Math.sin(Y*9+fbm3(n,X*2,Y*2,Z*2,4)*3)*.5+.5; let c=mix3([46,86,200],[70,120,230],b); const sp=Math.hypot(lon-2.2,(lat+.35)*1.6); if(sp<.22) c=mix3(c,[20,36,110],sm(.22,.12,sp)); c=mix3(c,[200,220,255],sm(.6,.75,fbm3(n2,X*3,Y*12,Z*3,4))*.5); return c; });
const texJup = sphTex(204,1536,768,(X,Y,Z,lat,lon,n,n2)=>{ const tq=fbm3(n,X*3,Y*3,Z*3,5)-.5, b=Y*14+tq*2.2+fbm3(n2,X*10,Y*24,Z*10,4)*1.2;
  const pal=[[236,222,196],[196,150,110],[226,200,170],[170,110,80],[238,228,210],[186,140,100]]; const f=(Math.sin(b)*.5+.5)*(pal.length-1), i=Math.floor(f), c=mix3(pal[i],pal[Math.min(i+1,pal.length-1)],f-i);
  const sx=(lon-3.6)*1.0, sy=(lat+.38)*2.4, sp=Math.hypot(sx,sy); return sp<.2 ? mix3(c,[196,92,60],sm(.2,.08,sp)) : c; });
const texSat = sphTex(205,1024,512,(X,Y,Z,lat,lon,n,n2)=>{ const b=Y*12+fbm3(n,X*3,Y*3,Z*3,4)*1.1; const pal=[[232,214,170],[214,186,134],[238,226,190],[200,170,120]]; const f=(Math.sin(b)*.5+.5)*(pal.length-1), i=Math.floor(f); return mix3(pal[i],pal[Math.min(i+1,pal.length-1)],f-i); });
function planetMat(tex, atmo, amt, limb){ return new THREE.ShaderMaterial({transparent:true, depthWrite:true, uniforms:{map:{value:tex}, L:{value:Lsun.clone()}, opacity:{value:1}, atmo:{value:new THREE.Color(...atmo)}, amt:{value:amt}, limb:{value:limb}, camP:{value:new THREE.Vector3()}},
  vertexShader:`varying vec3 vN; varying vec3 vW; varying vec2 vUv; void main(){ vUv=uv; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader:`uniform sampler2D map; uniform vec3 L,atmo,camP; uniform float opacity,amt,limb; varying vec3 vN; varying vec3 vW; varying vec2 vUv;
  void main(){ vec3 N=normalize(vN), V=normalize(camP-vW); float d=max(dot(N,L),0.), mu=max(dot(N,V),0.);
    vec3 c=texture2D(map,vUv).rgb*(.015+1.35*d)*mix(1.,.55+.45*mu,limb);
    c+=atmo*pow(clamp(1.-mu,0.,1.),3.)*(.2+d)*amt;
    gl_FragColor=vec4(c,opacity); }`}); }
const PL = [
  {nome:"lua", tex:texMoon, ang:.52, atmo:[0,0,0], amt:0, limb:0},
  {nome:"marte", tex:texMars, ang:1.01, atmo:[.9,.5,.3], amt:.3, limb:.2},
  {nome:"netuno", tex:texNep, ang:7.34, atmo:[.4,.7,1.4], amt:.9, limb:.8},
  {nome:"jupiter", tex:texJup, ang:20.6, atmo:[1.,.9,.8], amt:.35, limb:.8},
  {nome:"saturno", tex:texSat, ang:17.3, atmo:[1.,.9,.7], amt:.3, limb:.8}];
const DIST = 9000, PCEN = dirAz(21,92).multiplyScalar(DIST);
const meshes = PL.map(p=>{ const m=new THREE.Mesh(new THREE.SphereGeometry(1,128,64), planetMat(p.tex,p.atmo,p.amt,p.limb)); m.position.copy(PCEN); m.rotation.set(.35,0,.18); scene.add(m); m.visible=false; return m; });
const glowP = B3.glow("220,225,255", 1, .5); scene.add(glowP); glowP.position.copy(PCEN); glowP.material.fog=false;
const RIN=1.24, ROUT=2.27, rTex=ringTex(88);
const satRing = new THREE.Mesh(new THREE.RingGeometry(RIN,ROUT,1024,4), ringMaterial(rTex,RIN,ROUT)); satRing.position.copy(PCEN); scene.add(satRing);
satRing.quaternion.setFromEuler(new THREE.Euler(-1.15,.25,.42)); meshes[4].quaternion.copy(satRing.quaternion); meshes[4].rotateX(Math.PI/2);
const radiusOf = a => DIST*Math.tan(THREE.MathUtils.degToRad(a)/2);
const keys = ["lua","marte","netuno","jupiter","saturno"];
function render(t){
  const sc = Object.keys(S).filter(k=>S[k]<=t).sort((a,b)=>S[b]-S[a])[0] || "intro";
  let idx = Math.max(0, keys.indexOf(sc)); if(sc==="intro") idx=0; if(sc==="mares"||sc==="cta") idx=4;
  const tStart = sc==="intro"?-9 : S[keys[idx]]; const k = idx===0 ? 1 : ss((t - tStart - .15)/1.0);
  const prev = Math.max(0, idx-1), ang = lerp(PL[prev].ang, PL[idx].ang, k), R = radiusOf(ang);
  meshes.forEach((m,i)=>{ m.visible = (i===idx || (i===prev && k<1)); m.material.uniforms.opacity.value = i===idx ? (idx===0?1:k) : 1-k; m.scale.setScalar(R); m.rotation.y = t*.03; m.material.uniforms.camP.value.copy(cam.position); });
  if(idx===4){ meshes[4].rotation.set(0,0,0); meshes[4].quaternion.copy(satRing.quaternion); meshes[4].rotateX(Math.PI/2); meshes[4].rotateY(t*.03); }
  satRing.visible = idx===4; satRing.scale.setScalar(R);
  glowP.scale.setScalar(R*(idx<=1?7:3.0)); glowP.material.opacity = idx<=1 ? .3 : .14;
  // tamanho real no ceu: so Saturno pede abrir o enquadramento (aneis ~39 graus)
  const fov = lerp(62, 82, idx===4 ? k : 0) + (sc==="mares"||sc==="cta" ? 2.5*ss((t-S.mares)/4) : 0);
  if(cam.fov!==fov){ cam.fov=fov; cam.updateProjectionMatrix(); }
  const half = fov/2, limit = .56*half;                       // topo do planeta abaixo dos textos (~y 420)
  const rAng = ang/2*(idx===4 ? lerp(1,1.35,k) : 1);           // Saturno: considerar os aneis inclinados
  const alt = Math.min(9.5, limit - rAng) + .25*Math.sin(t*.2);
  const P = dirAz(alt, 92).multiplyScalar(DIST);
  meshes.forEach(m=>m.position.copy(P)); satRing.position.copy(P); glowP.position.copy(P);
  const yaw = THREE.MathUtils.degToRad(92 + 1.5*Math.sin(t*.1)), pitch = THREE.MathUtils.degToRad(.4 + .15*Math.sin(t*.13));
  const camP = new THREE.Vector3(14, 2.9, .35); cam.position.copy(camP);
  const dir = new THREE.Vector3(Math.sin(yaw)*Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw)*Math.cos(pitch)); cam.lookAt(camP.clone().add(dir)); cam.updateMatrixWorld();
  meshes.forEach(m=>m.material.uniforms.camP.value.copy(camP));
  pLight.position.copy(P).normalize().multiplyScalar(100); pLight.intensity = Math.min(1.1, .02*Math.pow(ang/.52,2)*.03 + (ang>5?.25:0) + .9*ss((ang-5)/15));
  pLight.color.setRGB(...[[.8,.85,1],[1,.6,.45],[.55,.7,1],[1,.88,.7],[1,.92,.75]][idx]);
  // anel de Saturno: sombra do proprio Saturno
  setRingLightMesh(satRing, Lsun, P, R, new THREE.Color(1.5,1.4,1.25), 1.15*k, camP);
  // ceu do anoitecer (hora azul) + crianca na margem
  skyU.L.value.copy(Lsun); skyU.night.value=.5; skyU.sunset.value=1;
  kidG.position.set(52, .68, -.9); kidG.rotation.y = -Math.PI/2;
  waterMat.uniforms.time.value=t; waterMat.uniforms.camP.value.copy(camP); waterMat.uniforms.amp.value = sc==="mares"||sc==="cta" ? lerp(1,2.6,ss((t-S.mares)/2)) : 1;
  // reflexo: camera espelhada no plano y=0, recortando o que fica abaixo da agua
  reflCam.copy(cam); reflCam.position.set(camP.x,-camP.y,camP.z); const tgt=camP.clone().add(dir); tgt.y=-tgt.y; reflCam.up.set(0,-1,0); reflCam.lookAt(tgt); reflCam.updateMatrixWorld();
  texMat.set(.5,0,0,.5, 0,.5,0,.5, 0,0,.5,.5, 0,0,0,1); texMat.multiply(reflCam.projectionMatrix).multiply(reflCam.matrixWorldInverse);
  water.visible=false; renderer.clippingPlanes=[new THREE.Plane(new THREE.Vector3(0,1,0),0)]; renderer.setRenderTarget(rtRefl); renderer.render(scene, reflCam); renderer.clippingPlanes=[]; water.visible=true;
  post(scene, cam, {t, exposure:1.15, bloom:.9, fade: Math.max(0,1-t*2.5)});
}
function setRingLightMesh(mesh, L, C, R, col, gain, camP){ const u=mesh.material.uniforms; u.L.value.copy(L); u.C.value.copy(C); u.R.value=R; u.sunCol.value.copy(col); u.gain.value=gain; u.camP.value.copy(camP); u.haze.value=0; mesh.updateMatrixWorld(); u.N.value.set(0,0,1).transformDirection(mesh.matrixWorld); }
