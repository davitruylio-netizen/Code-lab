// v08 historinha: a viagem da Lumi (foton) do centro do Sol ate o seu olho
const {renderer, scene, cam, BASE, toWorld} = B3.setup("gl");
const starsP = B3.stars(scene, 81, 2000);
scene.add(new THREE.AmbientLight(0x8890aa, .7));
const key = new THREE.DirectionalLight(0xfff1dd, 2.0); key.position.set(-5,4,8); scene.add(key);
const P0 = toWorld(504, 860);
const lumi = B3.character(0xfff1a0, "255,235,140", .35); scene.add(lumi.group);
// plasma do centro do Sol
const plasma = new THREE.Mesh(new THREE.SphereGeometry(30,64,32), new THREE.MeshBasicMaterial({map:B3.planetTex(82,[[60,18,0],[140,60,5],[200,120,30],[235,175,80]],5,10), side:THREE.BackSide})); scene.add(plasma);
// particulas apertadas (o "transito" no centro do Sol)
const N = 520, pr = B3.rng(83), pSeed = Array.from({length:N},()=>[pr()*8-4, pr()*8-4, pr()*6-4.5, pr()*6.28]);
const parts = new THREE.InstancedMesh(new THREE.SphereGeometry(.07,10,6), new THREE.MeshBasicMaterial({color:0xffb347}), N); scene.add(parts);
const m4 = new THREE.Matrix4();
// caminho aleatorio (seed) com leve deriva para fora
const path = [new THREE.Vector3()]; {const r=B3.rng(84); for(let i=0;i<70;i++){ const d=new THREE.Vector3(r()*2-1,r()*2-1,(r()*2-1)*.4).normalize().multiplyScalar(.38); d.x+=.035; d.y+=.02; path.push(path[i].clone().add(d)); }}
const lineGeo = new THREE.BufferGeometry().setFromPoints(path); const walk = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({color:0xfff6c0, transparent:true, opacity:.85})); scene.add(walk);
const bump = B3.glow("255,255,255", .9, 0); scene.add(bump);
function along(p){ const i=Math.min(path.length-2, Math.floor(p)), f=p-i; return path[i].clone().lerp(path[i+1], f); }
// Sol (vista de fora) e Terra
const sun = new THREE.Group(); scene.add(sun);
sun.add(new THREE.Mesh(new THREE.SphereGeometry(1,64,32), new THREE.MeshBasicMaterial({color:0xffcf5a})), B3.glow("255,190,80", 4.5, .9));
const sunPath = new THREE.Line(new THREE.BufferGeometry().setFromPoints(path.map(v=>v.clone().multiplyScalar(.075))), new THREE.LineBasicMaterial({color:0xffffff})); sun.add(sunPath); sunPath.position.z = 1.02;
const earth = B3.sphere(.35, B3.planetTex(85,[[18,55,130],[28,85,165],[70,135,75],[150,150,90]],0,0,{blobs:true,ice:true})); scene.add(earth); earth.add(B3.glow("110,170,255", 1.1, .6));
const streak = Array.from({length:12},(_,i)=>{const s=B3.glow("255,240,170", .55*(1-i/14), .7*(1-i/12)); scene.add(s); return s;});
// nuvens
const clouds = new THREE.Group(); scene.add(clouds); {const r=B3.rng(86), mat=new THREE.MeshStandardMaterial({color:0xffffff, roughness:1});
  for(let c=0;c<9;c++){ const g=new THREE.Group(); for(let i=0;i<6;i++){const m=new THREE.Mesh(new THREE.SphereGeometry(.35+r()*.35,20,12),mat); m.position.set((i-2.5)*.38, r()*.25, r()*.3); g.add(m);} g.userData={x:(r()*2-1)*1.6, y:(c-4)*1.5, z:-r()*2-1.5}; g.scale.setScalar(.45+r()*.35); clouds.add(g);} }
// olho gigante
const eye = new THREE.Group(); scene.add(eye);
const irisTex = (()=>{const cv=document.createElement("canvas");cv.width=cv.height=512;const g=cv.getContext("2d");const gr=g.createRadialGradient(256,256,40,256,256,256);gr.addColorStop(0,"#3b2208");gr.addColorStop(.45,"#7a4a1a");gr.addColorStop(.8,"#4f7a3a");gr.addColorStop(1,"#1d2a12");g.fillStyle=gr;g.fillRect(0,0,512,512);
  const r=B3.rng(87);g.strokeStyle="rgba(255,230,160,.25)";for(let i=0;i<220;i++){const a=r()*6.283;g.lineWidth=1+r()*2;g.beginPath();g.moveTo(256+Math.cos(a)*70,256+Math.sin(a)*70);g.lineTo(256+Math.cos(a)*(180+r()*70),256+Math.sin(a)*(180+r()*70));g.stroke()}
  const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;return t})();
const sclera = new THREE.Mesh(new THREE.SphereGeometry(2.0,64,32), new THREE.MeshStandardMaterial({color:0xf6f2ec, roughness:.35})); eye.add(sclera);
const iris = new THREE.Mesh(new THREE.CircleGeometry(.95,64), new THREE.MeshBasicMaterial({map:irisTex})); iris.position.z = 2.005; eye.add(iris);
const pupil = new THREE.Mesh(new THREE.CircleGeometry(.42,64), new THREE.MeshBasicMaterial({color:0x050505})); pupil.position.z = 2.01; eye.add(pupil);
const gleam = new THREE.Mesh(new THREE.CircleGeometry(.13,24), new THREE.MeshBasicMaterial({color:0xffffff})); gleam.position.set(.35,.38,2.015); eye.add(gleam);
// final: crianca no sol
const ground = new THREE.Mesh(new THREE.CircleGeometry(40,64), new THREE.MeshBasicMaterial({color:0x3a2a1a})); ground.rotation.x = -Math.PI/2; scene.add(ground);
const kid = B3.kid(0x1a120c); scene.add(kid); const bigSun = B3.glow("255,210,120", 7, 1); scene.add(bigSun);
function only(list){ [plasma,parts,walk,bump,sun,earth,clouds,eye,ground,kid,bigSun].forEach(o=>o.visible=list.includes(o)); streak.forEach(s=>s.visible=list.includes("streak")); }
function render(t){
  const sc = Object.keys(S).filter(k=>S[k]<=t).sort((a,b)=>S[b]-S[a])[0] || "intro";
  let camPos = BASE.clone(), look = new THREE.Vector3(), sz = 1, o = {};
  scene.background.set(0x03040a); starsP.visible = true; lumi.group.visible = true; lumi.group.position.copy(P0); lumi.group.rotation.set(0,0,0);
  const crowd = (center, jit)=>{ for(let i=0;i<N;i++){const s=pSeed[i]; m4.makeTranslation(center.x+s[0]+Math.sin(t*3+s[3])*jit, center.y+s[1]+Math.cos(t*2.6+s[3])*jit, center.z+s[2]); parts.setMatrixAt(i,m4);} parts.instanceMatrix.needsUpdate=true; };
  if(sc==="intro"){ only([plasma]); starsP.visible=false; sz=1.6; o.happy=true; plasma.rotation.y=t*.05; camPos.copy(P0).add(new THREE.Vector3(0,0,7)); look.copy(P0); }
  if(sc==="centro"){ only([plasma,parts]); starsP.visible=false; crowd(P0, .08); sz=.55; const k=ss((t-S.centro)/2); camPos.copy(P0).add(new THREE.Vector3(0,0,lerp(4,6.5,k))); look.copy(P0); }
  if(sc==="esbarra"){ only([plasma,parts,walk,bump]); starsP.visible=false; const k=t-S.esbarra, p=Math.min(path.length-1.01, k*3.2);
    const pos = along(p).add(P0); lumi.group.position.copy(pos); walk.position.copy(P0); lineGeo.setDrawRange(0, Math.floor(p)+1);
    const fr = p%1; bump.position.copy(path[Math.floor(p)]).add(P0); bump.material.opacity = Math.max(0,.9-fr*3); o.wide = fr<.25;
    crowd(P0, .05); sz=.45; camPos.copy(pos).add(new THREE.Vector3(0,0,6)); look.copy(pos); }
  if(sc==="milhares"){ only([sun]); const k=ss((t-S.milhares)/1.2); sun.position.copy(P0); sun.scale.setScalar(lerp(.5,1.15,k)); sun.position.y -= .35; sun.rotation.set(0,0,0);
    const end = path[path.length-1].clone().multiplyScalar(.075*sun.scale.x); lumi.group.position.copy(sun.position).add(end).add(new THREE.Vector3(0,0,1.3)); sz=.28; o.happy=true;
    camPos.copy(P0).add(new THREE.Vector3(0,0,7)); look.copy(P0); }
  if(sc==="rapido"){ only([sun,earth,"streak"]); const k=cl((t-S.rapido-.5)/2.6); sun.scale.setScalar(.85); sun.position.copy(P0).add(new THREE.Vector3(-1.35,.95,0)); sunPath.visible=false;
    earth.position.copy(P0).add(new THREE.Vector3(.95,-1.0,0)); earth.rotation.y=t*.3;
    const a = sun.position.clone().add(new THREE.Vector3(.9,-.55,0)), b = earth.position.clone().add(new THREE.Vector3(-.35,.22,0));
    lumi.group.position.lerpVectors(a,b,ss(k)); streak.forEach((s,i)=>s.position.lerpVectors(a,b,Math.max(0,ss(k)-.03*i))); sz=.32; o.happy=k>.95;
    camPos.copy(P0).add(new THREE.Vector3(0,0,7)); look.copy(P0); }
  else sunPath.visible = true;
  if(sc==="ceu"){ only([clouds]); scene.background.set(0x7cc0ff); starsP.visible=false; const k=t-S.ceu;
    clouds.children.forEach(g=>{g.position.set(P0.x+g.userData.x, P0.y+g.userData.y + k*1.6 - 1, P0.z+g.userData.z)}); clouds.position.y = 0;
    sz=.45; o.happy=true; lumi.group.position.copy(P0).add(new THREE.Vector3(Math.sin(k*2)*.3,0,.5)); camPos.copy(P0).add(new THREE.Vector3(0,0,7)); look.copy(P0); }
  if(sc==="olho"){ only([eye]); scene.background.set(0x2a1a14); starsP.visible=false; const k=(t-S.olho)/(S.lembra-S.olho);
    eye.position.copy(P0); eye.rotation.set(0,0,0); eye.scale.setScalar(.62); const kk=ss(k*1.3);
    lumi.group.position.copy(P0).add(new THREE.Vector3(lerp(1.2,0,kk), lerp(1.1,0,kk), lerp(4.2,1.3,kk))); sz=lerp(.45,.06,kk); lumi.group.visible = kk<.97;
    pupil.scale.setScalar(lerp(1.15,.55,ss((k-.55)*3))); camPos.copy(P0).add(new THREE.Vector3(0,0,lerp(7,5.2,kk))); look.copy(P0); }
  if(sc==="lembra"||sc==="cta"){ only([ground,kid,bigSun]); scene.background.set(0xf0a35e); starsP.visible=false;
    const gy=P0.y-1.9; ground.position.set(P0.x,gy,P0.z); kid.position.set(P0.x-.7,gy,P0.z-.3); kid.rotation.y=0;
    bigSun.position.copy(P0).add(new THREE.Vector3(1.2,1.3,-3)); bigSun.scale.setScalar(6+.3*Math.sin(t*2));
    lumi.group.visible = sc==="cta"; sz=.6; lumi.group.position.copy(P0).add(new THREE.Vector3(.8,-.4+.12*Math.sin(t*3),1)); lumi.group.rotation.z=.25*Math.sin(t*4); o.happy=true;
    camPos.copy(P0).add(new THREE.Vector3(0,.2,7)); look.copy(P0).add(new THREE.Vector3(0,.2,0)); }
  lumi.group.scale.setScalar(sz);
  cam.position.copy(camPos); cam.lookAt(look); cam.updateMatrixWorld();
  lumi.update(t, cam, o);
  renderer.render(scene, cam);
}
