import {Vector3 as V} from 'three';
import {clamp} from '../../contract/math.js';
import {CLIPS} from '../../character/export/clips.js';
import {MANA} from '../numbers.js';
import {Projectiles} from './projectiles.js';
// Runs every skill from its data file in mechanics/skills/. The file names the clip, effects and sounds; this only keeps the rules:
// what it costs, when it may be used, when it leaves the hand and what it hurts. Each moment is announced (see contract/events.md).
export function createSkills({bus,player,enemies},defs){
  const list=defs.map(def=>({def,cool:0,ask:0,held:false})),mana={now:MANA.max,max:MANA.max},away=new V;let id=0;
  const say=(name,def,more)=>bus.emit(name,{by:'player',skill:def,...more});
  function strike(b,hit,foes){const def=b.def,D=def.damage;
    if(hit&&hit!=='stone')hit.hurt(b.d,D.amount,D.type);
    // whoever else stands close is caught by the burst
    if(D.splash)for(const f of foes)if(f!==hit&&f.alive&&away.copy(f.pos).sub(b.p).setY(0).length()<D.splash+.3)f.hurt(away.lengthSq()>1e-6?away.normalize():away.copy(b.d),D.splashAmount,D.type);
    say('skill.hit',def,{pos:b.p,dir:b.d,what:hit==='stone'?'stone':hit?'flesh':'air'})}
  const shots=new Projectiles(bus,{count:6,strike,fade:b=>strike(b,null,enemies.list)});
  function use(s){const def=s.def,c=CLIPS[def.clip],cast=++id,at=out=>player.socket(def.shot.socket,out);
    const ok=player.act({clip:c,move:def.move,
      release(){const from=at(new V),{dir,slope}=player.aimFrom(from);mana.now-=def.cost.mana;const b=shots.fire(from,dir,slope,def.shot);b.def=def;say('skill.release',def,{cast,pos:from,dir,shot:b})},
      cancel(){s.cool=Math.min(s.cool,.2);say('skill.cancel',def,{cast,pos:at(new V)})}});
    if(!ok)return;s.ask=0;s.cool=def.cooldown;say('skill.start',def,{cast,pos:at(new V),at,time:c.release})}
  const find=k=>list.find(s=>s.def.id===k||s.def.key===k);
  return{list,mana,shots,
    can:s=>mana.now>=s.def.cost.mana,
    // a key or button for a skill went down or up; held down, it is used again as soon as it is ready
    press(k){const s=find(k);if(!s)return false;s.ask=.25;s.held=true;return true},release(k){const s=find(k);if(s)s.held=false},letGo(){for(const s of list){s.held=false;s.ask=0}},
    reset(){this.letGo();shots.clear()},refill(){mana.now=mana.max;for(const s of list)s.cool=0},
    update(dt){mana.now=Math.min(mana.max,mana.now+MANA.regen*dt);shots.update(dt,enemies.list);
      for(const s of list){s.cool=Math.max(0,s.cool-dt);s.ask-=dt;if((s.held||s.ask>0)&&s.cool<=0&&mana.now>=s.def.cost.mana)use(s)}}}}
