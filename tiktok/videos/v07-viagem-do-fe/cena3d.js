// v07 historinha: a viagem do Fe (atomo de ferro) da estrela ate o seu sangue
const {renderer, scene, cam, BASE, toWorld} = B3.setup("gl");
const starsP = B3.stars(scene, 71, 2200);
scene.add(new THREE.AmbientLight(0x667088, .6));
const key = new THREE.DirectionalLight(0xfff1dd, 2.2); key.position.set(-5,4,8); scene.add(key);
const P0 = toWorld(504, 860);
const fe = B3.character(0xffa040, "255,150,60", .35); scene.add(fe.group);
// plasma (dentro da estrela)
const plasma = new THREE.Mesh(new THREE.SphereGeometry(30,64,32), new THREE.MeshBasicMaterial({map:B3.planetTex(72,[[70,10,0],[160,50,5],[220,110,30],[245,170,80]],6,9), side:THREE.BackSide}));
scene.add(plasma);
// estrela gigante (casca translucida + nucleo)
const star = new THREE.Group(); scene.add(star); star.position.copy(P0);
const shell = new THREE.Mesh(new THREE.SphereGeometry(2.2,64,32), new THREE.MeshBasicMaterial({color:0xff7a2a, transparent:true, opacity:.28, depthWrite:false}));
star.add(shell, B3.glow("255,120,40", 9, .8), B3.glow("255,230,170", 2.6, 1));
// supernova: flash + casca de pontos
const flash = B3.glow("255,255,255", 30, 0); scene.add(flash); flash.position.copy(P0);
const shellPts = (()=>{const r=B3.rng(73),n=2500,p=new Float32Array(n*3);for(let i=0;i<n;i++){const a=r()*6.283,b=Math.acos(2*r()-1);p[i*3]=Math.sin(b)*Math.cos(a);p[i*3+1]=Math.sin(b)*Math.sin(a);p[i*3+2]=Math.cos(b)}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(p,3));return new THREE.Points(g,new THREE.PointsMaterial({color:0x9fd0ff,size:3,sizeAttenuation:false,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}))})();
scene.add(shellPts); shellPts.position.copy(P0);
// rastro do Fe
const trail = Array.from({length:14},(_,i)=>{const s=B3.glow("255,160,70", .5*(1-i/16), .6*(1-i/14)); scene.add(s); return s;});
// nebulosa girando -> Sol e planetas
const disk = (()=>{const r=B3.rng(74),n=4000,p=new Float32Array(n*3),c=new Float32Array(n*3),seed=[];for(let i=0;i<n;i++){const rr=.3+Math.pow(r(),.7)*3.2,a=r()*6.283;seed.push([rr,a,(r()-.5)*.12]);const k=rr/3.5;c[i*3]=1;c[i*3+1]=.55+.4*k;c[i*3+2]=.3+.6*k}
  const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(p,3));g.setAttribute("color",new THREE.BufferAttribute(c,3));
  const pts=new THREE.Points(g,new THREE.PointsMaterial({size:3,vertexColors:true,sizeAttenuation:false,transparent:true,opacity:.9,blending:THREE.AdditiveBlending,depthWrite:false}));pts.userData.seed=seed;return pts})();
const nebula = new THREE.Group(); scene.add(nebula); nebula.add(disk); nebula.position.copy(P0); nebula.rotation.x = .95;
const sunN = B3.glow("255,220,150", 3, 0); nebula.add(sunN);
const planets = [[.9,.07,0x9a8f84],[1.4,.1,0xd8b073],[2.0,.11,0x3f8cff],[2.7,.09,0xc8643a]].map(([r,s,c])=>{const m=new THREE.Mesh(new THREE.SphereGeometry(s,24,12),new THREE.MeshStandardMaterial({color:c}));m.userData.r=r;nebula.add(m);return m});
// Terra
const earth = B3.sphere(1.0, B3.planetTex(75,[[18,55,130],[28,85,165],[70,135,75],[150,150,90]],0,0,{blobs:true,ice:true})); scene.add(earth); earth.position.copy(P0);
const earthGlow = B3.glow("110,170,255", 3, .6); earth.add(earthGlow);
const fire = Array.from({length:10},(_,i)=>{const s=B3.glow(i<4?"255,240,180":"255,110,30", .9-i*.06, .8-i*.07); scene.add(s); return s;});
// rocha, agua, folha
const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.1,1), new THREE.MeshStandardMaterial({color:0x8a8178, flatShading:true, transparent:true, opacity:.55, roughness:1}));
const waterB = new THREE.Mesh(new THREE.SphereGeometry(1.1,48,24), new THREE.MeshStandardMaterial({color:0x4fb3ff, transparent:true, opacity:.45, roughness:.1}));
const leaf = new THREE.Group(); {const l=new THREE.Mesh(new THREE.SphereGeometry(1,48,24),new THREE.MeshStandardMaterial({color:0x4caf50,transparent:true,opacity:.55}));l.scale.set(1.4,.75,.12);leaf.add(l);
  const v=new THREE.Mesh(new THREE.CylinderGeometry(.02,.02,2.6,8),new THREE.MeshBasicMaterial({color:0x2e7d32}));v.rotation.z=Math.PI/2;leaf.add(v); leaf.rotation.z=.4;}
[rock,waterB,leaf].forEach(o=>{scene.add(o);o.position.copy(P0)});
// sangue: globulos vermelhos
const cellGeo = new THREE.TorusGeometry(.42,.24,20,48), cellMat = new THREE.MeshStandardMaterial({color:0xc62828, roughness:.5, emissive:0x3a0000});
const cells = Array.from({length:16},(_,i)=>{const m=new THREE.Mesh(cellGeo,cellMat); scene.add(m); return m});
const cellR = B3.rng(76), cellSeed = cells.map(()=>[cellR()*10-5, (cellR()-.5)*3.6, -cellR()*4, cellR()*6.28, .6+cellR()*.6]);
const o2 = Array.from({length:4},()=>{const m=new THREE.Mesh(new THREE.SphereGeometry(.09,16,8),new THREE.MeshStandardMaterial({color:0x7fd7ff,emissive:0x1a5a8a})); scene.add(m); return m});
// ceu da familia: chao + crianca + estrela piscando
const ground = new THREE.Mesh(new THREE.CircleGeometry(40,64), new THREE.MeshBasicMaterial({color:0x1a1f33})); ground.rotation.x = -Math.PI/2; scene.add(ground);
const kid = B3.kid(); scene.add(kid);
const friend = B3.character(0xfff6d8, "255,240,200", .16); scene.add(friend.group);
function only(list){ [plasma,star,flash,shellPts,nebula,earth,rock,waterB,leaf,ground,kid,friend.group].forEach(o=>o.visible=list.includes(o));
  trail.forEach(s=>s.visible=list.includes("trail")); fire.forEach(s=>s.visible=list.includes("fire")); cells.concat(o2).forEach(c=>c.visible=list.includes("cells")); }
function render(t){
  const sc = Object.keys(S).filter(k=>S[k]<=t).sort((a,b)=>S[b]-S[a])[0] || "intro";
  let camPos = BASE.clone(), look = new THREE.Vector3(), feScale = 1, o = {};
  scene.background.set(0x03040a); starsP.visible = true;
  fe.group.position.copy(P0); fe.group.rotation.set(0,0,0);
  if(sc==="intro"){ only([plasma]); starsP.visible=false; feScale = 1.6; plasma.rotation.y = t*.05; o.happy = true;
    camPos.copy(P0).add(new THREE.Vector3(0,0,7)); look.copy(P0); }
  if(sc==="nasceu"){ only([star]); const k = ss((t-S.nasceu)/2.4); feScale = lerp(1.2,.45,k);
    camPos.copy(P0).add(new THREE.Vector3(0,0,lerp(2.6,9,k))); look.copy(P0); shell.scale.setScalar(1); }
  if(sc==="ultimos"){ only([star]); const k = (t-S.ultimos)/(S.nova-S.ultimos); feScale=.45; o.wide = k>.45;
    const sh = .97 + .06*Math.sin(t*30)*ss(k); star.scale.setScalar(lerp(1,.62,ss(k))*sh); camPos.copy(P0).add(new THREE.Vector3(.05*Math.sin(t*41)*k,0,9)); look.copy(P0); }
  if(sc==="nova"){ only([flash,shellPts,"trail"]); const k=t-S.nova; flash.material.opacity = Math.max(0,1-k*1.6); flash.scale.setScalar(10+k*30);
    shellPts.scale.setScalar(.5+k*3.2); shellPts.material.opacity = Math.max(0,1-k*.35); o.wide=true;
    fe.group.position.copy(P0).add(new THREE.Vector3(Math.sin(k*2)*.6, k*.2, k*1.5)); fe.group.rotation.z = k*6; feScale=.7;
    camPos.copy(P0).add(new THREE.Vector3(0,0,9)); look.copy(P0); }
  if(sc==="viagem"){ only(["trail"]); const k=t-S.viagem; starsP.rotation.y = k*.08; starsP.rotation.x = k*.03; feScale=.8; o.happy=k>1.6;
    fe.group.position.copy(P0).add(new THREE.Vector3(Math.sin(k*1.3)*.35, Math.sin(k*2.1)*.18, 0)); camPos.copy(P0).add(new THREE.Vector3(0,0,7)); look.copy(P0); }
  if(sc==="nuvem"){ only([nebula]); const k=(t-S.nuvem)/(S.terra-S.nuvem), kk=ss(k);
    const pos=disk.geometry.attributes.position, seed=disk.userData.seed;
    for(let i=0;i<seed.length;i++){const s=seed[i], r=s[0]*lerp(1,.55,kk), a=s[1]+ (t-S.nuvem)*1.6/Math.pow(s[0],1.5); pos.setXYZ(i,Math.cos(a)*r,s[2],Math.sin(a)*r)} pos.needsUpdate=true;
    sunN.material.opacity = kk; sunN.scale.setScalar(.5+2.5*kk); nebula.rotation.y = t*.1;
    planets.forEach((p,i)=>{p.visible = k>.55; const a=(t-S.nuvem)*1.6/Math.pow(p.userData.r,1.5)+i*1.7; p.position.set(Math.cos(a)*p.userData.r,0,Math.sin(a)*p.userData.r)});
    feScale=.4; fe.group.position.copy(P0).add(new THREE.Vector3(lerp(1.25,.8,kk), lerp(1.05,.45,kk), .5)); camPos.copy(P0).add(new THREE.Vector3(0,1.2,7.5)); look.copy(P0); }
  if(sc==="terra"){ only([earth,"fire"]); const k=(t-S.terra)/(S.rochas-S.terra); earth.rotation.y = t*.2; feScale=.45; o.wide = k<.7;
    const start = P0.clone().add(new THREE.Vector3(1.3,2.0,1)), end = P0.clone().add(new THREE.Vector3(.45,.55,.85));
    fe.group.position.lerpVectors(start,end,ss(Math.min(1,k*1.15))); fire.forEach((s,i)=>{s.position.lerpVectors(start,end,Math.max(0,ss(Math.min(1,k*1.15))-.035*i)); s.visible = k<.9;});
    camPos.copy(P0).add(new THREE.Vector3(0,0,7)); look.copy(P0); }
  if(sc==="rochas"){ const L7 = S.sangue - S.rochas, k=(t-S.rochas)/L7, which = k<.36?rock:k<.68?waterB:leaf; only([which]);
    which.rotation.y = t*.6; which.rotation.x = .3; if(which===waterB) waterB.scale.set(1+.06*Math.sin(t*6),1-.06*Math.sin(t*6),1);
    scene.background.set(which===rock?0x14110e:which===waterB?0x04182c:0x0b1a0b); feScale=.55; o.happy=true; camPos.copy(P0).add(new THREE.Vector3(0,0,6.5)); look.copy(P0); }
  if(sc==="sangue"){ only(["cells"]); scene.background.set(0x2a0306); starsP.visible=false; const k=t-S.sangue;
    cells.forEach((c,i)=>{const s=cellSeed[i]; let x=((s[0]+k*s[4]*1.4+5)%10+10)%10-5; c.position.set(P0.x+x, P0.y+s[1], P0.z+s[2]-1); c.rotation.set(s[3]+k*.4, s[3]*1.3+k*.3, 0);});
    cells[0].position.copy(P0); cells[0].rotation.set(.2, Math.sin(k)*.3, 0); cells[0].scale.setScalar(1.6);
    o2.forEach((b,i)=>{const a=i*1.57+k*1.2; b.position.copy(P0).add(new THREE.Vector3(Math.cos(a)*.95, Math.sin(a)*.95*.6, .55));});
    feScale=.42; fe.group.position.copy(P0).add(new THREE.Vector3(0,0,.45)); o.happy=true; camPos.copy(P0).add(new THREE.Vector3(0,0,6)); look.copy(P0); }
  if(sc==="familia"||sc==="cta"){ only([ground,kid,friend.group]); scene.background.set(0x060818);
    const gy = P0.y - 1.9; ground.position.set(P0.x, gy, P0.z); kid.position.set(P0.x-1.0, gy, P0.z-.6); kid.scale.setScalar(1.0);
    friend.group.position.copy(P0).add(new THREE.Vector3(1.1, 1.5, -1.5)); friend.update(t+1.3, cam, {happy:true});
    camPos.copy(P0).add(new THREE.Vector3(0,.2,7)); look.copy(P0).add(new THREE.Vector3(0,.2,0));
    fe.group.visible = sc==="cta"; feScale=.75; fe.group.position.copy(P0).add(new THREE.Vector3(.75, -.35+.12*Math.sin(t*3), 1.2)); fe.group.rotation.z = .25*Math.sin(t*4); o.happy=true; }
  else fe.group.visible = true;
  fe.group.scale.setScalar(feScale);
  cam.position.copy(camPos); cam.lookAt(look); cam.updateMatrixWorld();
  fe.update(t, cam, o);
  renderer.render(scene, cam);
}
