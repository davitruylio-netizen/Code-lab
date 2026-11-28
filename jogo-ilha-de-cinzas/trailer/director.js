(() => {
const g=window.__game, G=g.G, pp=g.pp, cine=g.cine, V=THREE.Vector3;
const S={A:0,B:2.75,C:6.0,D:8.17,E:10.4,F:12.85,G:15.7,H:19.0,I:22.2,END:27.6};
const ss=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}, L=(a,b,k)=>a+(b-a)*k, LV=(a,b,k)=>a.clone().lerp(b,k);
const H=(x,z)=>g.heightAt(x,z);
const front=new V(), tailPart=g.ITEMS[0], lavaI=60;
let cur=null, st={};
function put(x,z,yaw){ pp.pos.set(x,H(x,z),z); pp.vel.set(0,0,0); if(yaw!=null) pp.yaw=yaw; }
function follow(dir,dist=6,pitch=.24){ cine.cam=null; G.camYaw=Math.atan2(-dir.x,-dir.z); G.camPitch=pitch; G.camDist=dist; }
function walkTo(tx,tz,run){ const d=new V(tx-pp.pos.x,0,tz-pp.pos.z); const n=d.length(); if(n<1.2){ cine.input={x:0,z:0}; return d; } d.normalize(); G.camYaw=L(G.camYaw,Math.atan2(-d.x,-d.z),.15); cine.input={x:0,z:1,run:!!run}; return d; }
window.__dirWarm=()=>{ g.startGame(); for(let i=0;i<240;i++) g.update(1/24); };
window.__dir=(T,want)=>{
  const shot=Object.keys(S).filter(k=>S[k]<=T).sort((a,b)=>S[b]-S[a])[0], k=(T-S[shot])/((S[String.fromCharCode(shot.charCodeAt(0)+1)]||S.END)-S[shot]);
  const enter=shot!==cur; cur=shot; pp.hp=100; G.hurt=0;
  if(shot==="A"){ if(enter){ put(g.CRASH.x-14,g.CRASH.y+10,1.2); cine.input={x:0,z:0}; }
    cine.cam={pos:LV(new V(330,72,135),new V(175,34,128),ss(k)),look:new V(L(30,45,k),L(14,9,k),L(30,52,k))}; }
  if(shot==="B"){ if(enter){ put(g.CRASH.x-20,g.CRASH.y+14,-.6); cine.input={x:0,z:0}; }
    const c=new V(g.CRASH.x+4,H(g.CRASH.x,g.CRASH.y)+2,g.CRASH.y-4), a=L(-.9,-.1,k); cine.cam={pos:new V(c.x+Math.cos(a)*30,c.y+L(15,11,k),c.z+Math.sin(a)*30),look:c.clone().add(new V(0,1,0))}; }
  if(shot==="C"){ if(enter){ const tx=tailPart.x, tz=tailPart.z; put(tx-13,tz+7,0); G.camYaw=Math.atan2(13,-7); }
    const d=walkTo(tailPart.x,tailPart.z,false); cine.cam=null; G.camPitch=.22; G.camDist=6.5; if(k>.85&&!tailPart.taken){ tailPart.taken=true; tailPart.g.visible=false; } }
  if(shot==="D"){ const P=g.LAVA[lavaI], Q=g.LAVA[lavaI+4], t=new V(Q.x-P.x,0,Q.y-P.y).normalize(), n=new V(-t.z,0,t.x);
    if(enter){ put(P.x+n.x*8.5,P.y+n.z*8.5,Math.atan2(t.x,t.z)); }
    cine.input={x:0,z:1,run:false}; G.camYaw=Math.atan2(-t.x,-t.z);
    const cp=new V(P.x-n.x*13-t.x*6+t.x*k*6,0,P.y-n.z*13-t.z*6+t.z*k*6); cp.y=Math.max(H(cp.x,cp.z),H(P.x,P.y))+5.5; cine.cam={pos:cp,look:pp.pos.clone().add(new V(0,1.2,0))}; }
  if(shot==="E"){ const a=-1.9, R=new V(g.VC.x+Math.cos(a)*25,0,g.VC.y+Math.sin(a)*25), out=new V(Math.cos(a),0,Math.sin(a));
    if(enter){ put(R.x,R.z,Math.atan2(-out.x,-out.z)); cine.input={x:0,z:0}; G.bombs.forEach(b=>{ b.m.visible=false; b.ring.visible=false; }); } G.nextBomb=99;
    const cp=R.clone().add(out.clone().multiplyScalar(L(7,10,k))); cp.y=H(R.x,R.z)+L(9,13,ss(k)); const lake=new V(g.VC.x,H(g.VC.x,g.VC.y)+3,g.VC.y); cine.cam={pos:cp,look:LV(pp.pos.clone().add(new V(0,1,0)),lake,.55)}; }
  if(shot==="F"){ const ca=Math.cos(-.55), sa=Math.sin(-.55), side=new V(-sa,0,ca); if(enter){ G.nextBomb=99; put(g.COCKPIT.x+side.x*6.5,g.COCKPIT.z+side.z*6.5,0); pp.yaw=Math.atan2(-side.x,-side.z); cine.input={x:0,z:0}; G.phase="explore"; }
    if(k>.25&&G.phase!=="rescue"){ pp.parts=4; g.startRescue(); G.nextBomb=1.2; }
    const c=pp.pos.clone().add(new V(0,1.4,0)), ax=new V(ca,0,sa); cine.cam={pos:c.clone().add(side.clone().multiplyScalar(L(5,4,k))).add(ax.clone().multiplyScalar(L(-3,3,k))).add(new V(0,.8,0)),look:LV(c,new V(g.COCKPIT.x,c.y+.5,g.COCKPIT.z),.4)}; }
  if(shot==="G"){ if(enter){ put(g.LZ.x+70,g.LZ.y-40,0); G.rescueT=30; G.erupt=.9; }
    G.rescueT=Math.max(G.rescueT,25); G.nextBomb=Math.min(G.nextBomb,.45); const d=walkTo(g.LZ.x,g.LZ.y,true).normalize(); const c=pp.pos.clone().add(new V(0,1.3,0)); cine.cam={pos:c.clone().add(d.clone().multiplyScalar(L(14,11,k))).add(new V(-d.z*4,L(15,12,k),d.x*4)),look:c.clone().addScaledVector(d,-3)}; }
  if(shot==="H"){ if(enter){ put(g.LZ.x+24,g.LZ.y-16,0); }
    G.rescueT=L(4.2,.35,k); G.nextBomb=Math.min(G.nextBomb,1.2); walkTo(g.LZ.x+3,g.LZ.y,true);
    const cp=new V(g.LZ.x+34,0,g.LZ.y+20); cp.y=H(cp.x,cp.z)+3; cine.cam={pos:cp,look:new V(g.LZ.x-4,H(g.LZ.x,g.LZ.y)+L(9,3.5,ss(k)),g.LZ.y-4)}; }
  if(shot==="I"){ if(enter){ cine.input={x:0,z:0}; G.rescueT=.2; }
    G.rescueT=.2; G.nextBomb=Math.min(G.nextBomb,.8);
    cine.cam={pos:LV(new V(g.LZ.x+40,18,g.LZ.y+45),new V(g.LZ.x+230,150,g.LZ.y+300),ss(k)),look:LV(new V(g.LZ.x,6,g.LZ.y),new V(g.VC.x,50,g.VC.y),ss(k))}; }
  g.update(1/24); if(want) g.draw();
  return want ? document.getElementById("gl").toDataURL("image/jpeg",.9) : null;
};
})();
