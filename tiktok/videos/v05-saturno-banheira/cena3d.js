// v05: Saturno, 700+ Terras dentro, densidade, banheira com patinho
const {renderer, scene, cam, BASE, toWorld} = B3.setup("gl");
B3.stars(scene, 51);
const key = new THREE.DirectionalLight(0xfff1dd, 2.4); key.position.set(-6,5,8); scene.add(key);
const rim = new THREE.DirectionalLight(0x88aaff, .8); rim.position.set(6,2,-6); scene.add(rim);
scene.add(new THREE.AmbientLight(0x50586e, .45));
const P0 = toWorld(504, 900), R = .6;
// Saturno
const sat = new THREE.Group(); scene.add(sat);
const satBody = B3.sphere(R, B3.planetTex(52,[[176,140,92],[214,186,134],[236,218,176],[200,160,104]],20,1.6), 96, {transparent:true});
sat.add(satBody);
const rings = new THREE.Group(); sat.add(rings); rings.rotation.x = 1.25; rings.rotation.y = -.22;
[[1.22,1.5,0xbfa676,.75],[1.52,1.92,0xe0cfa2,.9],[1.95,2.0,0x000000,0],[2.02,2.25,0xc9b48a,.7]].forEach(([a,b,c,o])=>{
  rings.add(new THREE.Mesh(new THREE.RingGeometry(a*R,b*R,128), new THREE.MeshBasicMaterial({color:c,side:THREE.DoubleSide,transparent:true,opacity:o,depthWrite:false})));});
// 760 Terras dentro (instanciadas)
const rr = B3.rng(53), N = 760, ER = R/9.45;
const earths = new THREE.InstancedMesh(new THREE.SphereGeometry(ER,12,8), new THREE.MeshStandardMaterial({color:0x3f8cff, emissive:0x10306a, roughness:.6}), N);
{const m = new THREE.Matrix4(); for(let i=0;i<N;i++){ let x,y,z; do{x=rr()*2-1;y=rr()*2-1;z=rr()*2-1}while(x*x+y*y+z*z>1);
  const k=R*.9; m.makeTranslation(x*k,y*k,z*k); earths.setMatrixAt(i,m);} }
sat.add(earths);
// banheira
const bath = new THREE.Group(); scene.add(bath);
const white = new THREE.MeshStandardMaterial({color:0xf4f1ea, roughness:.35});
const TW=3.0, TD=1.5, TH=1.0, T=.08;
[[TW,T,TD,0,-TH/2,0],[TW,TH,T,0,0,TD/2],[TW,TH,T,0,0,-TD/2],[T,TH,TD,TW/2,0,0],[T,TH,TD,-TW/2,0,0]].forEach(([w,h,d,x,y,z])=>{
  const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),white); b.position.set(x,y,z); bath.add(b);});
[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([sx,sz])=>{const f=new THREE.Mesh(new THREE.SphereGeometry(.12,16,8),new THREE.MeshStandardMaterial({color:0xd9a441,metalness:.6,roughness:.4}));f.position.set(sx*(TW/2-.25),-TH/2-.1,sz*(TD/2-.2));bath.add(f);});
const water = new THREE.Mesh(new THREE.BoxGeometry(TW-T*1.5,.02,TD-T*1.5), new THREE.MeshStandardMaterial({color:0x5fb8ff,transparent:true,opacity:.62,roughness:.15})); water.position.y = .22; bath.add(water);
// patinho
const duck = new THREE.Group(); bath.add(duck);
const yel = new THREE.MeshStandardMaterial({color:0xffd23a, roughness:.5});
const body = new THREE.Mesh(new THREE.SphereGeometry(.2,24,16), yel); body.scale.set(1.25,.85,1); duck.add(body);
const head = new THREE.Mesh(new THREE.SphereGeometry(.12,24,16), yel); head.position.set(.15,.2,0); duck.add(head);
const beak = new THREE.Mesh(new THREE.ConeGeometry(.05,.12,12), new THREE.MeshStandardMaterial({color:0xff7a1a})); beak.rotation.z = -Math.PI/2; beak.position.set(.3,.19,0); duck.add(beak);
[.06,-.06].forEach(z=>{const e=new THREE.Mesh(new THREE.SphereGeometry(.022,8,6),new THREE.MeshBasicMaterial({color:0x111111}));e.position.set(.22,.25,z);duck.add(e)});
duck.position.set(1.0,.3,.25);
// gotas do splash
const drops = []; {const r=B3.rng(54); for(let i=0;i<40;i++){const d=new THREE.Mesh(new THREE.SphereGeometry(.035,8,6),new THREE.MeshStandardMaterial({color:0x8fd0ff,transparent:true,opacity:.85})); d.userData={a:r()*6.283,v:1.2+r()*1.6,up:2+r()*2}; bath.add(d); drops.push(d);} }
function bathPose(t, tDrop){ // Saturno caindo e boiando; tDrop = instante do mergulho
  const k = t - tDrop, s = .55;
  sat.scale.setScalar(s); sat.position.copy(bath.position);
  const yFloat = .22 + R*s*.25;  // boia com ~1/3 submerso (densidade 0,69 -> parte afunda)
  const y = k < 0 ? yFloat + 3.2 : (k < .45 ? lerp(yFloat+3.2, yFloat-.12, (k/.45)**2) : yFloat + .1*Math.exp(-(k-.45)*2.2)*Math.sin((k-.45)*7));
  sat.position.y += y; sat.position.x -= .3;
  drops.forEach(d=>{const u=k-.45; d.position.set(-.3+Math.cos(d.userData.a)*d.userData.v*u*.6, .25+d.userData.up*u-4.5*u*u, Math.sin(d.userData.a)*d.userData.v*u*.35); d.visible = u>0 && u<1.1 && d.position.y>.15;});
  duck.position.y = .3 + (k>.45? .06*Math.exp(-(k-.45)*1.5)*Math.sin((k-.45)*6):0) + .015*Math.sin(t*2);
}
function render(t){
  const sc = t<S.terras?"bath0":t<S.gases?"terras":t<S.dens?"gases":t<S.boiar?"dens":"bath";
  let camPos = BASE.clone(), look = new THREE.Vector3();
  const inBath = sc==="bath0"||sc==="bath"; bath.visible = inBath;
  satBody.material.opacity = 1; earths.visible = false; sat.rotation.y = t*.15; satBody.rotation.y = t*.25;
  bath.position.copy(P0).add(new THREE.Vector3(0,-.35,0)); bath.rotation.y = -.35;
  if(inBath){
    const tDrop = sc==="bath0" ? -1 : S.boiar + .5;
    bathPose(t, tDrop);
    camPos.copy(P0).add(new THREE.Vector3(0, 2.6, 8.4)); look.copy(P0).add(new THREE.Vector3(0, .75, 0));
    if(sc==="bath" && t > S.achar){ const k = ss((t-S.achar)/2.2); camPos.lerp(P0.clone().add(new THREE.Vector3(0,4.2,19)), k); look.lerp(P0.clone().add(new THREE.Vector3(0,2.6,0)), k); }
  } else {
    sat.scale.setScalar(1); sat.position.copy(P0);
    drops.forEach(d=>d.visible=false);
    if(sc==="terras"){ const k = (t-S.terras)/(S.gases-S.terras); satBody.material.opacity = .22; earths.visible = true; earths.count = Math.max(1, Math.floor(N*ss(k*1.25))); }
    if(sc==="dens"){ const k = ss((t-S.dens)/.8); sat.position.y -= .25*k; sat.scale.setScalar(1-.25*k); }
    camPos.z = 7;
  }
  cam.position.copy(camPos); cam.lookAt(look); cam.updateMatrixWorld();
  renderer.render(scene, cam);
}
