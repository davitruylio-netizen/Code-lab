// v04: Terra + Lua se afastando, mare, eclipse total -> anular
const {renderer, scene, cam, BASE, toWorld} = B3.setup("gl");
B3.stars(scene, 21);
const sunDir = new THREE.DirectionalLight(0xfff1dd, 2.6); sunDir.position.set(-10,3,6); scene.add(sunDir);
scene.add(new THREE.AmbientLight(0x405070, .25));
// Terra
const earthG = new THREE.Group(); scene.add(earthG);
const PE = toWorld(300, 930);
const earth = B3.sphere(.62, B3.planetTex(31,[[18,55,130],[28,85,165],[70,135,75],[150,150,90],[120,105,80]],0,0,{blobs:true, ice:true}));
earthG.add(earth); earthG.position.copy(PE);
earthG.add(B3.glow("110,170,255", 1.9, .6));
const bulge = new THREE.Mesh(new THREE.SphereGeometry(.64,64,32), new THREE.MeshStandardMaterial({color:0x4aa3ff, emissive:0x1d6fd6, emissiveIntensity:.8, transparent:true, opacity:.0, roughness:.3, depthWrite:false}));
earthG.add(bulge);
// Lua
const moon = B3.sphere(.17, B3.planetTex(32,[[110,110,110],[150,150,150],[185,185,185]],5,6,{craters:60}));
scene.add(moon);
// regua entre Terra e Lua
const rulerM = new THREE.MeshBasicMaterial({color:0xffc861});
const ruler = new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,1,8), rulerM); scene.add(ruler);
const capA = new THREE.Mesh(new THREE.CylinderGeometry(.006,.006,.16,8), rulerM), capB = capA.clone(); scene.add(capA, capB);
// eclipse
const ecl = new THREE.Group(); scene.add(ecl); const P0 = toWorld(504, 930); ecl.position.copy(P0); const RS = .62;
ecl.add(new THREE.Mesh(new THREE.SphereGeometry(RS,64,32), new THREE.MeshBasicMaterial({color:0xfff2d0})));
const corona = B3.glow("255,190,110", 3.4, 1); ecl.add(corona);
const disc = new THREE.Mesh(new THREE.SphereGeometry(1,64,32), new THREE.MeshBasicMaterial({color:0x020205})); scene.add(disc);
function render(t){
  const sc = t<S.cm?"wide":t<S.mares?"regua":t<S.efeito?"mares":"ecl";
  earthG.visible = moon.visible = sc!=="ecl"; ecl.visible = disc.visible = sc==="ecl";
  ruler.visible = capA.visible = capB.visible = sc==="regua";
  let camPos = BASE.clone(), look = new THREE.Vector3(0,0,0);
  earth.rotation.y = t*0.25;
  // distancia Terra-Lua (exagerada): cresce devagar o video todo
  const dist = 1.3 + 0.38*ss(t/S.efeito), ang = 0.78 - t*0.012;
  const dir = new THREE.Vector3(Math.cos(ang), Math.sin(ang)*0.55, -Math.sin(ang)*0.35).normalize();
  moon.position.copy(PE).addScaledVector(dir, dist); moon.rotation.y = t*0.1;
  bulge.scale.set(1,1,1); bulge.material.opacity = 0;
  if(sc==="regua"){
    const a = PE.clone().addScaledVector(dir,.72), b = moon.position.clone().addScaledVector(dir,-.22);
    const mid = a.clone().add(b).multiplyScalar(.5), len = a.distanceTo(b)*ss((t-S.cm)/0.8);
    ruler.position.copy(mid); ruler.scale.set(1,Math.max(.001,len),1); ruler.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), dir);
    capA.position.copy(mid).addScaledVector(dir,-len/2); capB.position.copy(mid).addScaledVector(dir,len/2);
    capA.quaternion.copy(ruler.quaternion); capA.rotateZ(Math.PI/2); capB.quaternion.copy(capA.quaternion);
  }
  if(sc==="mares"){ const k = ss((t-S.mares)/1.0);
    bulge.quaternion.setFromUnitVectors(new THREE.Vector3(1,0,0), dir);
    bulge.scale.set(1+0.22*k*(1+0.15*Math.sin(t*5)),1,1); bulge.material.opacity = .42*k;
    camPos.lerp(PE.clone().add(new THREE.Vector3(-0.2,0.45,4.4)), k); look.lerp(PE.clone().add(new THREE.Vector3(0.45,0.6,0)), k); }
  if(sc==="ecl"){ const k = ss((t-S.pequena)/(S.acabou-S.pequena+0.6));
    // disco no eixo camera->Sol; tamanho aparente = cover * Sol (1.03 total -> 0.78 anular)
    const f = .5, cover = lerp(1.04, .78, k);
    disc.position.copy(BASE).lerp(P0, f); disc.scale.setScalar(RS*cover*f);
    corona.material.opacity = lerp(1, .8, k); corona.scale.setScalar(lerp(2.8, 3.6, k)); }
  cam.position.copy(camPos); cam.lookAt(look); cam.updateMatrixWorld();
  renderer.render(scene, cam);
}
