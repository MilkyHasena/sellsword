require('./shot.cjs')(async p=>{const r=await p.evaluate(()=>{const g=game,V=g.pos.constructor,o={},st=n=>{for(let i=0;i<n;i++)g.step(1/60)};
const w=n=>g.rig.b[n].getWorldPosition(new V);
const aim=()=>{const v=new V(g.pos.x+3,0,g.pos.z-3).project(g.cam);g.mouse.set(v.x,v.y)};
const reset=()=>{g.keys.clear();g.pos.set(-1,0,1);g.vel.set(0,0,0);for(let i=0;i<120;i++){aim();g.step(1/60)}};
reset();g.keys.add('KeyD');let t90=0,s0=null;const start=g.pos.clone();for(let i=1;i<60;i++){aim();g.step(1/60);if(!t90&&g.vel.length()>.9*1.85)t90=i/60}o.t90_start=+t90.toFixed(2);
let p0=g.pos.clone();g.keys.clear();let ts=0;for(let i=1;i<60;i++){aim();g.step(1/60);if(!ts&&g.vel.length()<.03)ts=i/60}o.stop_s=+ts.toFixed(2);o.stop_m=+g.pos.distanceTo(p0).toFixed(2);
// reversal
reset();g.keys.add('KeyD');st(50);g.keys.clear();g.keys.add('KeyA');let tr=0;for(let i=1;i<80;i++){aim();g.step(1/60);if(!tr&&(g.vel.x-g.vel.z)<-1.8)tr=i/60}o.reverse_s=+tr.toFixed(2);
for(const mode of['stand','walk']){reset();if(mode=='walk'){g.keys.add('KeyD');for(let i=0;i<50;i++){aim();g.step(1/60)}}const a=g.pos.clone();g.roll();let prev=g.pos.clone(),pf={l:w('ball_l'),r:w('ball_r')},ph=w('head'),rows=[];let end=0;
 for(let i=0;i<84;i++){aim();g.step(1/60);const sp=g.pos.distanceTo(prev)*60;prev=g.pos.clone();const f={l:w('ball_l'),r:w('ball_r')};const sl=['l','r'].map(s=>f[s].y<.075?+(Math.hypot(f[s].x-pf[s].x,f[s].z-pf[s].z)*60).toFixed(1):null);const h=w('head');if(i%4==0)rows.push([+(i/60).toFixed(2),+sp.toFixed(1),...sl,+h.y.toFixed(2)]);pf=f;if(!g.s.roll&&!end)end=(i+1)/60}
 o['roll_'+mode]={end:+end.toFixed(2),dist:+g.pos.distanceTo(a).toFixed(2),rows:rows.map(x=>x.join('|')).join('  ')}}
return o});console.log(JSON.stringify(r,null,1))});
