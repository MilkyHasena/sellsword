require('./shot.cjs')(async p=>{const r=await p.evaluate(()=>{
const out={},g=game,D=Math.PI/180;const V=g.pos.constructor;
// place cursor by world direction: override mouse through projection
const aimAt=(x,z)=>{const v=new V(x,0,z).project(g.cam);g.mouse.set(v.x,v.y)};
const run=(keys,rel,n=240)=>{g.keys.clear();g.pos.set(0,0,0);for(let i=0;i<40;i++){aimAt(g.pos.x+3*Math.sin(rel),g.pos.z+3*Math.cos(rel));g.step(1/60)}
 keys.forEach(k=>g.keys.add(k));let slide=0,cn=0,aimErr=0,m=0,maxc=0,spd=0;const prev={};let P0;
 for(let i=0;i<n;i++){aimAt(g.pos.x+3*Math.sin(rel),g.pos.z+3*Math.cos(rel));g.step(1/60);if(i<60){continue}
  if(i%60==0)g.pos.x*=1;
  for(const f of g.rig.feet){const u=(g.rig.phase+f.off)%1,b=f.ba.getWorldPosition(new V);if(u>.06&&u<.55){if(prev[f.s]){slide+=Math.hypot(b.x-prev[f.s].x,b.z-prev[f.s].z);cn++}prev[f.s]=b}else prev[f.s]=null;maxc=Math.max(maxc,f.corr.length())}
  const w=g.rig.b.weapon,q=new V(0,1,0).transformDirection(w.matrixWorld);aimErr+=Math.abs(((Math.atan2(q.x,q.z)-g.s.aimYaw+9.42477)%6.28318-3.14159))/D;m++;spd+=g.vel.length()}
 g.keys.clear();return{slide_cm_s:+(slide/cn*60*100).toFixed(1),maxFix_cm:+(maxc*100).toFixed(1),aimErr_deg:+(aimErr/m).toFixed(1),speed:+(spd/m).toFixed(2)}};
for(const[n,k]of[['up',['KeyW']],['left',['KeyA']],['down',['KeyS']],['upright',['KeyW','KeyD']]])out[n]=run(k,-2.356,180);
// stop & turn in place
g.pos.set(0,0,0);for(let i=0;i<90;i++){aimAt(3,3);g.step(1/60)}let mx=0,both=0,pr={};for(let i=0;i<120;i++){aimAt(g.pos.x-3,g.pos.z-3);g.step(1/60);let mv=0;for(const f of g.rig.feet){const b=f.ba.getWorldPosition(new V);if(pr[f.s]&&Math.hypot(b.x-pr[f.s].x,b.z-pr[f.s].z)>.004)mv++;pr[f.s]=b}if(mv==2)both++;}
out.turn180={bothFeetMovingFrames:both,remaining_deg:+(Math.abs(g.s.aimYaw-g.s.yaw)/D%360).toFixed(1)};
// roll
g.pos.set(0,0,0);aimAt(3,0);g.keys.add('KeyD');g.roll();let y=9,n=0;const s=g.pos.clone();for(let i=0;i<60;i++){g.step(1/60);n=Math.max(n,0);let lo=9;for(const k in g.rig.b)if(!/coat|scarf|Root/.test(k))lo=Math.min(lo,g.rig.b[k].getWorldPosition(new V).y);y=Math.min(y,lo);if(!g.s.roll&&i>5)break}
out.roll={dist:+g.pos.distanceTo(s).toFixed(2),lowestJoint_m:+y.toFixed(3)};let bad=0;g.scene.traverse(o=>{if(!isFinite(o.matrixWorld.elements[12]))bad++});out.nan=bad;return out});
console.log(JSON.stringify(r,null,0).replace(/\},/g,'},\n'))});
