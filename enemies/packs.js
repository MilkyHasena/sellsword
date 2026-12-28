import {ENCOUNTERS} from '../environment/encounters.js';
import {room} from '../environment/level.js';
// Brings the packs of environment/encounters.js to life, using the bodies in `pool` again and again.
// how many of each kind a pack holds
const kinds=d=>['mourner','husk','spider'].filter(k=>d[k]),count=d=>kinds(d).reduce((n,k)=>n+d[k],0);
export function createPacks(bus,pool){
  let packs=[],on=false,time=0,done=false;
  const reset=()=>{on=done=false;time=0;packs=ENCOUNTERS.map(def=>({def,on:false,next:0,wait:kinds(def).flatMap(k=>Array(def[k]).fill(k)),left:count(def)}));for(const e of pool){e.state='off';e.pack=null;e.show(false)}};
  // a free spot in the pack's area, not on top of him
  function place({at,r},p){for(let i=0;i<40;i++){const a=Math.random()*6.283,d=r*Math.sqrt(Math.random()),x=at[0]+Math.sin(a)*d,z=at[1]+Math.cos(a)*d;if(room(x,z,.55)&&Math.hypot(x-p.x,z-p.z)>3&&!pool.some(e=>e.state!=='off'&&Math.hypot(x-e.pos.x,z-e.pos.z)<.9))return[x,z]}return null}
  bus.on('death',e=>{const k=e.who?.pack;if(!k)return;k.left--;e.who.pack=null;if(k.left)return;bus.emit('pack.clear',{pack:k.def.id,pos:e.pos});if(!done&&packs.every(k=>!k.left)){done=true;bus.emit('level.clear',{time})}});
  reset();
  return{reset,start(){on=true},
    // the middle of the nearest area that still has enemies
    next(p){let b=null,m=1e9;for(const k of packs)if(k.left){const d=Math.hypot(k.def.at[0]-p.x,k.def.at[1]-p.z);if(d<m){m=d;b=k.def.at}}return b},
    get left(){return packs.reduce((n,k)=>n+k.left,0)},total:ENCOUNTERS.reduce((n,d)=>n+count(d),0),get time(){return time},get running(){return on&&!done},
    // one that lost sight of him goes back to waiting where it came from
    lost(e){const k=e.pack;e.pack=null;if(k){k.wait.push(e.kind);if(!pool.some(q=>q.pack===k))k.on=false}},
    update(dt,p){if(!on)return;if(!done)time+=dt;for(const k of packs){if(!k.wait.length)continue;const d=Math.hypot(p.x-k.def.at[0],p.z-k.def.at[1]);
        if(!k.on){if(d<k.def.near&&time>=(k.def.after||0)){k.on=true;k.next=0}else continue}
        if((k.next-=dt)>0)continue;const kind=k.wait[k.wait.length-1],e=pool.find(e=>e.kind===kind&&e.state==='off'),s=e&&place(k.def,p);k.next=.16+Math.random()*.22;if(!s)continue;k.wait.pop();e.pack=k;e.spawn(p,s)}}}}
