// v06: paisagem 3D (Terra x Marte), ceu em shader, halo azul no por do sol, poeira, robo
const {renderer, scene, cam} = B3.setup("gl", 0x000000);
// ---- ceu (shader com gradiente + halo do Sol) ----
const skyU = {uZen:{value:new THREE.Color()}, uHor:{value:new THREE.Color()}, uGlow:{value:new THREE.Color()},
  uSun:{value:new THREE.Vector3(0,.3,-1).normalize()}, uGlowAmt:{value:1}, uGlowPow:{value:8}, uHalo:{value:new THREE.Color()}, uHaloAmt:{value:0}};
const sky = new THREE.Mesh(new THREE.SphereGeometry(150,64,32), new THREE.ShaderMaterial({side:THREE.BackSide, depthWrite:false, uniforms:skyU,
  vertexShader:`varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader:`uniform vec3 uZen,uHor,uGlow,uSun,uHalo; uniform float uGlowAmt,uGlowPow,uHaloAmt; varying vec3 vDir;
  void main(){ vec3 d=normalize(vDir); float h=max(d.y,0.); vec3 c=mix(uHor,uZen,pow(h,.55));
    float s=max(dot(d,normalize(uSun)),0.);
    c+=uGlow*pow(s,uGlowPow)*uGlowAmt;                 // brilho largo
    c=mix(c,uHalo,clamp(pow(s,700.)*uHaloAmt,0.,1.));   // halo azul apertado em volta do Sol
    c+=vec3(1.,.98,.92)*smoothstep(.99975,.99988,s);    // disco do Sol
    if(d.y<0.) c=uHor*.55;
    gl_FragColor=vec4(c,1.); }`}));
scene.add(sky);
// ---- terreno ----
function terrain(seed, pal){
  const g = new THREE.PlaneGeometry(120,120,150,150); g.rotateX(-Math.PI/2);
  const fbm = B3.noise(seed), pos = g.attributes.position, col = [];
  for(let i=0;i<pos.count;i++){ const x=pos.getX(i), z=pos.getZ(i);
    const n = fbm(x*.06+50, z*.06+50), far = Math.min(1, Math.hypot(x,z+30)/45);
    const y = (n-.45)*3.2 + far*far*6*fbm(x*.02+9,z*.02);  // dunas perto, morros longe
    pos.setY(i, y); const k=Math.min(1,Math.max(0,n*1.3-.1)); const a=pal[0], b=pal[1];
    col.push(B3.lerp(a[0],b[0],k)/255, B3.lerp(a[1],b[1],k)/255, B3.lerp(a[2],b[2],k)/255); }
  g.setAttribute("color", new THREE.Float32BufferAttribute(col,3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({vertexColors:true, flatShading:true, roughness:1}));
  m.material.color.convertSRGBToLinear && null; scene.add(m); return m;
}
const mars = terrain(61, [[120,52,28],[196,104,58]]);
const earthT = terrain(62, [[46,82,40],[120,140,70]]);
const sunL = new THREE.DirectionalLight(0xffffff, 2.2); scene.add(sunL);
const hemi = new THREE.HemisphereLight(0xffffff, 0x332211, .9); scene.add(hemi);
scene.fog = new THREE.Fog(0x000000, 20, 110);
// ---- robo explorador ----
const rover = new THREE.Group(); scene.add(rover);
const grey = new THREE.MeshStandardMaterial({color:0xd8d4cc, roughness:.6}), dark = new THREE.MeshStandardMaterial({color:0x333438, roughness:.7});
const bx = (w,h,d,m,x,y,z)=>{const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m); b.position.set(x,y,z); rover.add(b); return b};
bx(1.6,.4,1.0,grey,0,.75,0); bx(1.9,.06,1.3,dark,0,1.0,0); bx(.12,1.0,.12,grey,.5,1.5,.3); bx(.4,.25,.3,grey,.5,2.05,.3);
for(let i=0;i<3;i++) for(const s of [-1,1]){ const w=new THREE.Mesh(new THREE.CylinderGeometry(.24,.24,.2,20), dark); w.rotation.x=Math.PI/2; w.position.set(-.65+i*.65,.25,s*.62); rover.add(w); }
// ---- poeira ----
const dustN = 1400, dr = B3.rng(63), dp = new Float32Array(dustN*3), seedD = [];
for(let i=0;i<dustN;i++){ seedD.push([dr()*24-12, dr()*6, -dr()*30+4, dr()*6.28]); }
const dustG = new THREE.BufferGeometry(); dustG.setAttribute("position", new THREE.BufferAttribute(dp,3));
const dust = new THREE.Points(dustG, new THREE.PointsMaterial({color:0xffc89a, size:3, sizeAttenuation:false, transparent:true, opacity:0, blending:THREE.AdditiveBlending, depthWrite:false})); scene.add(dust);
const C = (h)=>new THREE.Color(h);
function setSky(z,hz,gl,ga,gp,halo,ha){ skyU.uZen.value.copy(z); skyU.uHor.value.copy(hz); skyU.uGlow.value.copy(gl); skyU.uGlowAmt.value=ga; skyU.uGlowPow.value=gp; skyU.uHalo.value.copy(halo); skyU.uHaloAmt.value=ha; }
const mix = (a,b,k)=>a.clone().lerp(b,k);
const rc = new THREE.Raycaster(new THREE.Vector3(1.6,30,-2.6), new THREE.Vector3(0,-1,0)); const hit = rc.intersectObject(mars)[0]; const roverY = hit ? hit.point.y + .02 : 0;
function render(t){
  const sc = t<S.terra?"hook":t<S.caramelo?"terra":t<S.azul?"caramelo":t<S.poeira?"azul":t<S.robos?"poeira":t<S.cta?"robos":"cta";
  const onEarth = sc==="terra"; earthT.visible = onEarth; mars.visible = !onEarth;
  let elev, az = -.12;  // elevacao do Sol (rad)
  let camPos = new THREE.Vector3(0, 1.6, 8), look = new THREE.Vector3(0, 2.2, -20);
  dust.material.opacity = 0;
  // pores do sol de Marte: ceu escuro caramelo, halo azul
  const marsSunset = (k)=>{ setSky(mix(C(0x241812),C(0x0c0b10),k), mix(C(0x7a5238),C(0x3b2a22),k), C(0x4f7dff), 1.0, 110, C(0xbcd6ff), lerp(.7,1,k)); };
  if(sc==="hook"||sc==="cta"){ elev = .035; marsSunset(.3); }
  if(sc==="terra"){ const k = ss((t-S.terra)/(S.caramelo-S.terra)); elev = lerp(.55,.02,k);
    setSky(mix(C(0x3d7fd6),C(0x2a3e7a),k), mix(C(0xa9d2f5),C(0xff8a3c),k), mix(C(0xffffff),C(0xff6a1a),k), lerp(.35,1.1,k), lerp(6,4,k), C(0xffb070), 0); }
  if(sc==="caramelo"){ elev = .6; setSky(C(0xb98a5e), C(0xe0b98a), C(0xfff0d8), .5, 6, C(0xffffff), 0); }
  if(sc==="azul"){ const k = ss((t-S.azul)/(S.poeira-S.azul)); elev = lerp(.45,.035,k);
    setSky(mix(C(0xb98a5e),C(0x241812),k), mix(C(0xe0b98a),C(0x7a5238),k), mix(C(0xfff0d8),C(0x4f7dff),k), lerp(.5,1.0,k), lerp(6,110,k), C(0xbcd6ff), lerp(0,.8,k)); }
  if(sc==="poeira"){ elev = .035; marsSunset(.45); dust.material.opacity = .85;
    for(let i=0;i<dustN;i++){ const s=seedD[i]; dp[i*3]=s[0]+Math.sin(t*.3+s[3])*.6+t*.15; dp[i*3+1]=s[1]+.5+Math.sin(t*.5+s[3]*2)*.3; dp[i*3+2]=s[2]; }
    dustG.attributes.position.needsUpdate = true; camPos.set(0,1.4,6); }
  if(sc==="robos"){ elev = .035; marsSunset(.4); const k=(t-S.robos);
    camPos.set(3.6+k*.12, 1.15, 3.4); look.set(.4,1.9,-12); }
  if(sc==="cta"){ camPos.set(0,1.6,8+.0); }
  const sunDir = new THREE.Vector3(Math.sin(az)*Math.cos(elev), Math.sin(elev), -Math.cos(az)*Math.cos(elev)).normalize();
  skyU.uSun.value.copy(sunDir); sunL.position.copy(sunDir).multiplyScalar(50);
  sunL.color.copy(onEarth? mix(C(0xffffff),C(0xff9a50),1-elev/.55) : C(0xffe2c0)); sunL.intensity = lerp(.6, 2.4, Math.min(1, elev/.4));
  hemi.color.copy(skyU.uZen.value); hemi.groundColor.copy(skyU.uHor.value).multiplyScalar(.4);
  scene.fog.color.copy(skyU.uHor.value).multiplyScalar(.85);
  rover.position.set(1.6 - (sc==="robos"?(t-S.robos)*.18:0), roverY, -2.6); rover.rotation.y = .4; rover.scale.setScalar(.8); rover.visible = !onEarth;
  cam.position.copy(camPos); cam.lookAt(look); cam.updateMatrixWorld();
  sky.position.copy(cam.position);
  renderer.render(scene, cam);
}
