// scripted players against the husk; nothing is drawn, so this is quick
require('./shot.cjs')(async p=>{const r=await p.evaluate(()=>{const g=game,f=g.foe,F=g.FIGHT,o={},K=['KeyW','KeyD','KeyS','KeyA'];const st=()=>g.step(1/60);
const look=()=>{const v=f.pos.clone();v.y=1;v.project(g.cam);g.mouse.set(v.x,v.y)};
const reset=(x,z)=>{g.keys.clear();g.pos.set(x,0,z);g.vel.set(0,0,0);for(let i=0;i<70;i++)st()};
const start=(x,z)=>{f.clear();reset(x,z);f.wait=0;st()};let nan=0,inside=0;const chk=()=>{if(!isFinite(g.pos.x+f.pos.x))nan++;for(const[a,b,q]of f.COLS)if(Math.hypot(f.pos.x-a,f.pos.z-b)-q-F.body<-.06)inside++};
// 1 a player who never moves is hit, and how often
f.wake();start(0,0);let w=g.wounds,t=0;for(let i=0;i<60*25;i++){st();chk()}o.still={hits_in_25s:g.wounds-w};
// 2 dodge after the arms go up: sideways roll, roll toward, sideways walk, late roll
const dodge=(name,act,delay)=>{let hit=0,n=0,mind=9;for(let k=0;k<6;k++){start(k%2?1:-1,k-2);let done=false;const w=g.wounds;for(let i=0;i<60*22&&!done;i++){st();chk();look();if(f.state==='lunge'&&f.t>=delay){act();while(f.state==='lunge'){st();chk();mind=Math.min(mind,Math.hypot(f.pos.x-g.pos.x,f.pos.z-g.pos.z))}g.keys.clear();done=true}}n+=done;hit+=g.wounds>w}o[name]={lunges:n,hit}};
const side=s=>{const a=f.yaw+s*Math.PI/2,wx=Math.sin(a),wz=Math.cos(a);let b=0,bd=-9;[[-1,-1],[1,-1],[1,1],[-1,1]].forEach((v,i)=>{const d=(v[0]*wx+v[1]*wz);if(d>bd){bd=d;b=i}});g.keys.clear();g.keys.add(K[b])};
dodge('roll_sideways',()=>{side(1);g.roll()},.30);dodge('roll_late',()=>{side(1);g.roll()},.44);dodge('roll_through',()=>{side(2);g.roll()},.40);dodge('walk_aside',()=>side(1),.15);dodge('stand',()=>{},.2);
// 3 shooting
{let sh=0,ts=[];for(let k=0;k<3;k++){start(0,2);const h0=f.kills;let i=0,b0=0;for(;i<60*30&&f.kills===h0;i++){look();if(f.alive&&!g.bolts.list.some(b=>b.l>0))g.shot();st();chk()}ts.push(+(i/60).toFixed(1))}o.kill_after_s=ts}
// 4 can he find his way round? from every rising place to six places in the yard
{const G=[[-7.5,-9],[8,8],[-9,1],[9,-5],[0,8.5],[6.7,2.6]];let bad=[],long=0;for(const[gx,gz]of G)for(let s=0;s<6;s++){f.clear();reset(gx,gz);f.wait=0;st();const S=[[-3.1,-3.1],[5.6,2.9],[-6.2,1.2],[1.2,-4.6],[-1.2,7.2],[8.2,-3.2]][s];f.pos.set(S[0],0,S[1]);let i=0;for(;i<60*22&&f.state!=='lunge';i++){st();chk()}if(f.state!=='lunge')bad.push([gx,gz,s,+f.pos.x.toFixed(1),+f.pos.z.toFixed(1)]);long=Math.max(long,i/60)}o.paths={tried:36,stuck:bad,longest_s:+long.toFixed(1)}}
// 5 planted feet while he walks a straight line
{start(6,6);f.pos.set(-1,0,-1);while(f.state!=='chase')st();for(let i=0;i<60;i++)st();const V=g.pos.constructor;let b={};f.model.traverse(q=>{if(q.isBone)b[q.name]=q});let sl=[],pr={};for(let i=0;i<150&&f.state==='chase';i++){st();for(const s of'lr'){const c=b['ball_'+s].getWorldPosition(new V);if(pr[s]&&c.y<.035&&pr[s].y<.035)sl.push(Math.hypot(c.x-pr[s].x,c.z-pr[s].z)*60);pr[s]=c}}sl.sort((a,b)=>a-b);o.foot_slide_cm_s={median:+(sl[sl.length>>1]*100).toFixed(1),p90:+(sl[Math.floor(sl.length*.9)]*100).toFixed(1)}}
o.nan=nan;o.inside=inside;return o});console.log(JSON.stringify(r).replace(/,"/g,',\n"'))},{width:320,height:240});
