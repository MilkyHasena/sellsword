import {LEVELS} from '../environment/encounters.js';
import {room} from '../environment/level.js';
// Brings the packs of environment/encounters.js to life, using the bodies in `pool` again and again.
// how many of each kind a pack holds
const kinds=d=>['mourner','husk','spider'].filter(k=>d[k]),count=d=>kinds(d).reduce((n,k)=>n+d[k],0);
export function createPacks(bus,pool){
  // a pack gets its wave when he first comes near, so the fights build up the same way whatever route he takes
  let level=LEVELS[0],packs=[],met=0,on=false,time=0,done=false;
  const reset=()=>{on=done=false;time=0;met=0;packs=level.areas.map(def=>({def,on:false,next:0,wave:null,wait:[],left:0,over:false}));for(const e of pool){e.state='off';e.pack=null;e.called_=false;e.show(false)}
    // whoever rules the level is there from the start, asleep
    for(const k of packs)if(k.def.boss){const e=pool.find(e=>e.kind===k.def.boss);if(e){k.boss=e;e.pack=k;k.left=1;k.wave={};e.sleep(k.def.at,k.def.face||0)}}};
  const ahead=()=>level.waves.slice(met).reduce((n,w)=>n+count(w),0);
  // a free spot in the pack's area, not on top of him
  function place({at,r},p){for(let i=0;i<40;i++){const a=Math.random()*6.283,d=r*Math.sqrt(Math.random()),x=at[0]+Math.sin(a)*d,z=at[1]+Math.cos(a)*d;if(room(x,z,.55)&&Math.hypot(x-p.x,z-p.z)>3&&!pool.some(e=>e.state!=='off'&&Math.hypot(x-e.pos.x,z-e.pos.z)<.9))return[x,z]}return null}
  bus.on('death',e=>{const k=e.who?.pack;if(!k)return;k.left--;e.who.pack=null;if(k.left)return;k.over=true;bus.emit('pack.clear',{pack:k.def.id,pos:e.pos});if(!done&&packs.every(k=>k.over)){done=true;bus.emit('level.clear',{time})}});
  reset();
  const calm=k=>packs.every(q=>q===k||q.over); // has everything else been dealt with?
  return{reset,start(){on=true},get boss(){const k=packs.find(k=>k.boss);return k&&k.on?k.boss:null},use(n){level=LEVELS[n];reset()},get level(){return level},
    // the middle of the nearest area that still has enemies
    next(p){let b=null,m=1e9;for(const k of packs)if(!k.over&&(!k.boss||calm(k))){const d=Math.hypot(k.def.at[0]-p.x,k.def.at[1]-p.z);if(d<m){m=d;b=k.def.at}}return b},
    get left(){return packs.reduce((n,k)=>n+k.left,ahead())},get total(){return level.waves.reduce((n,w)=>n+count(w),0)+level.areas.filter(a=>a.boss).length},get done(){return done},get time(){return time},get running(){return on&&!done},
    // one that lost sight of him goes back to waiting where it came from
    lost(e){const k=e.pack;e.pack=null;if(k){k.wait.push(e.kind);if(!pool.some(q=>q.pack===k))k.on=false}},
    update(dt,p){if(!on)return;if(!done)time+=dt;for(const k of packs){if(k.boss){if(k.on||k.over)continue;const d=Math.hypot(p.x-k.def.at[0],p.z-k.def.at[1]);if(d<k.def.near){if(calm(k)){k.on=true;k.boss.spawn(p)}else if(!k.told){k.told=true;bus.emit('boss.sleeps',{by:k.def.boss,pos:k.boss.pos})}}else if(d>k.def.near+4)k.told=false;continue}
      if(k.over||(k.wave&&!k.wait.length))continue;const d=Math.hypot(p.x-k.def.at[0],p.z-k.def.at[1]);
        if(!k.on){if(d<k.def.near&&time>=(k.def.after||0)){k.on=true;k.next=0;if(!k.wave){k.wave=level.waves[met++];k.wait=kinds(k.wave).flatMap(n=>Array(k.wave[n]).fill(n));k.left=count(k.wave)}}else continue}
        if((k.next-=dt)>0)continue;const kind=k.wait[k.wait.length-1],e=pool.find(e=>e.kind===kind&&e.state==='off'),s=e&&place(k.def,p);k.next=.16+Math.random()*.22;if(!s)continue;k.wait.pop();e.pack=k;e.spawn(p,s)}}}}
