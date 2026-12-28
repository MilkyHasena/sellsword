import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {damp} from '../contract/math.js';
import {COLS,bound} from '../environment/level.js';
import {Husk} from './husk/husk.js';
import {Spider} from './spider/spider.js';
import {Mourner} from './mourner/mourner.js';
import {King,KING} from './king/king.js';
import {createPacks} from './packs.js';
// All enemies in the level. Bodies are made once and used again: POOL is how many of each can be about at the same time.
// To add a kind: give it a folder like husk/, add it to KINDS and POOL, and to the packs in environment/encounters.js.
const KINDS={husk:Husk,spider:Spider,mourner:Mourner,king:King},POOL={husk:14,spider:7,mourner:4,king:1};
const CHILLED=.45; // how fast one struck by cold still moves
export function createEnemies({scene,bus},models){
  // turnTo.t counts down to the next moment one of them may attack. The more there are, the shorter the breaks.
  const turnTo={t:0,pace:1},list=[],o={scene,bus,COLS,turnTo,loop:false,pack:null,left:e=>packs.lost(e),
    // one that is called into a fight that is already going on. It belongs to no pack, and goes when its master does
    summon(kind,at,p){const e=list.find(e=>e.kind===kind&&e.state==='off');if(e){e.pack=null;e.called_=true;e.spawn(p,at)}}};
  for(const kind in KINDS)for(let i=0;i<POOL[kind];i++)list.push(new KINDS[kind]({scene:clone(models[kind].scene),animations:models[kind].animations},{...o,kind}));
  const husk=list.find(e=>e.kind==='husk'),spider=list.find(e=>e.kind==='spider'),mourner=list.find(e=>e.kind==='mourner'),king=list.find(e=>e.kind==='king'),packs=createPacks(bus,list);let practice=false;
  // how close two may stand, and who gives way: a spider makes room for a husk, equals share it
  function crowd(dt){const k=damp(14,dt),up=list.filter(e=>e.alive&&e.state!=='leap'&&e.kind!=='mourner'&&e.kind!=='king');for(let i=0;i<up.length;i++)for(let j=i+1;j<up.length;j++){const a=up[i],b=up[j],x=b.pos.x-a.pos.x,z=b.pos.z-a.pos.z,d=Math.hypot(x,z),m=a.kind===b.kind?(a.kind==='husk'?.82:.90):.95;if(d>=m||d<1e-4)continue;const q=(m-d)/d*k,s=a.kind===b.kind?.5:a.kind==='husk'?1:0;b.pos.x+=x*q*s;b.pos.z+=z*q*s;a.pos.x-=x*q*(1-s);a.pos.z-=z*q*(1-s);bound(a.pos);bound(b.pos)}
    if(king.big)for(const e of list)if(e!==king&&e.alive&&e.state!=='leap'){const x=e.pos.x-king.pos.x,z=e.pos.z-king.pos.z,d=Math.hypot(x,z)||1;if(d<1.35){e.pos.x=king.pos.x+x/d*1.35;e.pos.z=king.pos.z+z/d*1.35;bound(e.pos)}}}
  bus.on('death',e=>{if(e.to==='king')for(const f of list)if(f.alive&&f.called_)f.hurt(f.pos.clone().sub(king.pos).setY(0).normalize(),999,'fire')});
  return{list,husk,spider,mourner,king,packs,
    // practice: one husk and one spider that keep coming back, for the tests and for trying things out
    practice(){practice=true;packs.reset();husk.loop=spider.loop=true},
    wake(){if(practice){husk.wake();spider.wake()}else packs.start()},
    reset(){if(!practice)packs.reset();for(const f of list)f.quiet?.();turnTo.t=0},
    show(on){for(const f of list)f.show(on)},
    // p is the player; dodging means nothing can touch him right now, down means he has fallen
    update(dt,p,dodging,down){let n=0;for(const f of list)if(f.alive)n++;turnTo.pace=n<=2?1:Math.max(.26,1.7/n);turnTo.t=down?1:turnTo.t-dt;if(!practice&&!down)packs.update(dt,p);
      for(const f of list){f.chill=f.alive?Math.max(0,(f.chill||0)-dt):0;f.cold.value+=((f.chill>0?1:0)-f.cold.value)*damp(10,dt);f.update(f.chill>0?dt*(f===king?.78:CHILLED):dt,p,dodging,down,dt)}crowd(dt);
      if(!practice)for(const f of list)if(f.state!=='off'&&f.state!=='wait')f.root.visible=Math.hypot(f.pos.x-p.x,f.pos.z-p.z)<17}}} // too far off to be on screen
