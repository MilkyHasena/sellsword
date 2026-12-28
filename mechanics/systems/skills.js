import {Vector3 as V} from 'three';
import {clamp} from '../../contract/math.js';
import {CLIPS} from '../../character/export/clips.js';
import {MANA} from '../numbers.js';
import {STYLES} from '../../weapons/data/styles.js';
import {Projectiles,blocked} from './projectiles.js';
// Runs every skill from its data file in mechanics/skills/. The file names the clip, effects and sounds; this only keeps the rules:
// what it costs, when it may be used, when it leaves the hand and what it hurts. Each moment is announced (see contract/events.md).
export function createSkills({bus,player,enemies},defs){
  const list=defs.map(def=>({def,cool:0,ask:0,held:false,n:0})),waves=[],mana={now:MANA.max,max:MANA.max},away=new V;let id=0;
  const say=(name,def,more)=>bus.emit(name,{by:'player',skill:def,...more});
  function strike(b,hit,foes){const def=b.def,D=def.damage;
    if(hit&&hit!=='stone')hit.hurt(b.d,D.amount,D.type);
    // whoever else stands close is caught by the burst
    if(D.splash)for(const f of foes)if(f!==hit&&f.alive&&away.copy(f.pos).sub(b.p).setY(0).length()<D.splash+.3)f.hurt(away.lengthSq()>1e-6?away.normalize():away.copy(b.d),D.splashAmount,D.type);
    say('skill.hit',def,{pos:b.p,dir:b.d,what:hit==='stone'?'stone':hit?'flesh':'air'})}
  const shots=new Projectiles(bus,{count:6,strike,fade:b=>strike(b,null,enemies.list)});
  // a name, or a list of names to take in turn: that is how he throws with one hand and then the other
  const pick=(x,n)=>Array.isArray(x)?x[n%x.length]:x;
  // everyone in front of him within reach is struck as the wave gets to them. Stone gives shelter
  function sweep(def,dir){const A=def.area,from=player.pos.clone();for(const f of enemies.list){if(!f.alive)continue;away.copy(f.pos).sub(from).setY(0);const d=away.length();if(d>A.reach+f.girth*.6)continue;away.normalize();if(d>.7&&away.dot(dir)<Math.cos(A.angle*Math.PI/360))continue;if(blocked(from,away,d))continue;waves.push({f,def,t:d/A.speed,dir:d>.05?away.clone():dir.clone()})}}
  function roll(dt){for(let i=waves.length;i--;){const w=waves[i];if((w.t-=dt)>0)continue;waves.splice(i,1);if(!w.f.alive)continue;const D=w.def.damage;w.f.hurt(w.dir.clone().multiplyScalar(w.def.area.push||1),D.amount,D.type);say('skill.hit',w.def,{pos:w.f.pos,dir:w.dir,what:'flesh'})}}
  function use(s){const def=s.def,n=s.n,c=CLIPS[pick(def.clip,n)],cast=++id,at=out=>player.socket(pick((def.shot||def.area).socket,n),out);
    const ok=player.act({clip:c,move:def.move,face:def.move==='jog',
      release(){const from=at(new V),{dir,slope}=player.aimFrom(from);mana.now-=def.cost.mana;s.n++;if(def.area){sweep(def,dir);say('skill.release',def,{cast,pos:from,dir});return}const b=shots.fire(from,dir,slope,def.shot);b.def=def;say('skill.release',def,{cast,pos:from,dir,shot:b})},
      cancel(){s.cool=Math.min(s.cool,.2);say('skill.cancel',def,{cast,pos:at(new V)})}});
    if(!ok)return;s.ask=0;s.cool=def.cooldown;say('skill.start',def,{cast,pos:at(new V),at,time:c.release})}
  // only the skills of the style he is in can be used. 'alt' is the first of them, for the right mouse button
  const mine=s=>player.style.skills.includes(s.def.id)||player.style.main===s.def.id,find=k=>list.find(s=>mine(s)&&(s.def.id===k||s.def.key===k||(k==='alt'&&s.def.id===player.style.skills[0])));
  let swapAsk=0;const swap=()=>player.act({clip:CLIPS.clip_player_swap,move:'jog',release(){for(const s of list){s.held=false;s.ask=0}player.setStyle(STYLES[(STYLES.indexOf(player.style)+1)%STYLES.length])}});
  return{list,mana,shots,mine,styles:STYLES,
    // change the way he fights; asked for a moment too early, it still counts
    swap(){swapAsk=.5},
    can:s=>mana.now>=s.def.cost.mana,
    // a key or button for a skill went down or up; held down, it is used again as soon as it is ready
    press(k){const s=find(k);if(!s)return false;s.ask=.25;s.held=true;return true},release(k){for(const s of list)if(k==='alt'||s.def.id===k||s.def.key===k)s.held=false},letGo(){swapAsk=0;for(const s of list){s.held=false;s.ask=0}},
    reset(){this.letGo();shots.clear();waves.length=0},refill(){mana.now=mana.max;for(const s of list)s.cool=0},
    update(dt){mana.now=Math.min(mana.max,mana.now+MANA.regen*dt);shots.update(dt,enemies.list);roll(dt);if((swapAsk-=dt)>0&&swap())swapAsk=0;
      if(player.attacking&&player.style.main!=='shot'){const m=find(player.style.main);if(m)m.ask=Math.max(m.ask,.05)}
      for(const s of list){s.cool=Math.max(0,s.cool-dt);s.ask-=dt;if((s.held||s.ask>0)&&mine(s)&&s.cool<=0&&mana.now>=s.def.cost.mana)use(s)}}}}
