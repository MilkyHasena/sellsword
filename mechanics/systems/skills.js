import {Vector3 as V} from 'three';
import {clamp} from '../../contract/math.js';
import {CLIPS} from '../../character/export/clips.js';
import {MANA,GEAR} from '../numbers.js';
import {STYLES} from '../../weapons/data/styles.js';
import {Projectiles,blocked} from './projectiles.js';
// Runs every skill from its data file in mechanics/skills/. The file names the clip, effects and sounds; this only keeps the rules:
// what it costs, when it may be used, when it leaves the hand and what it hurts. Each moment is announced (see contract/events.md).
export function createSkills({bus,player,enemies,stats},defs){
  const list=defs.map(def=>({def,cool:0,ask:0,held:false,n:0,full:def.cooldown})),waves=[],mana={now:MANA.max,max:MANA.max},away=new V;let id=0;
  const say=(name,def,more)=>bus.emit(name,{by:'player',skill:def,...more});
  function strike(b,hit,foes){const def=b.def,D=def.damage;
    if(hit&&hit!=='stone')hit.hurt(b.d,D.amount*b.power,D.type);
    // whoever else stands close is caught by the burst
    if(D.splash)for(const f of foes)if(f!==hit&&f.alive&&away.copy(f.pos).sub(b.p).setY(0).length()<D.splash+.3)f.hurt(away.lengthSq()>1e-6?away.normalize():away.copy(b.d),D.splashAmount*b.power,D.type);
    say('skill.hit',def,{pos:b.p,dir:b.d,what:hit==='stone'?'stone':hit?'flesh':'air'})}
  const shots=new Projectiles(bus,{count:12,strike,fade:b=>strike(b,null,enemies.list)});
  // a name, or a list of names to take in turn: that is how he throws with one hand and then the other
  const free=def=>stats.free&&def.cost.mana>0,cost=def=>free(def)?0:def.cost.mana;
  const pick=(x,n)=>Array.isArray(x)?x[n%x.length]:x;
  // everyone in front of him within reach is struck as the wave gets to them. Stone gives shelter
  function sweep(def,dir,power){const A=def.area,from=player.pos.clone();for(const f of enemies.list){if(!f.alive)continue;away.copy(f.pos).sub(from).setY(0);const d=away.length();if(d>A.reach+f.girth*.6)continue;away.normalize();if(d>.7&&away.dot(dir)<Math.cos(A.angle*Math.PI/360))continue;if(blocked(from,away,d))continue;waves.push({f,def,power,t:d/A.speed,dir:d>.05?away.clone():dir.clone()})}}
  function roll(dt){for(let i=waves.length;i--;){const w=waves[i];if((w.t-=dt)>0)continue;waves.splice(i,1);if(!w.f.alive)continue;const D=w.def.damage;w.f.hurt(w.dir.clone().multiplyScalar(w.def.area.push||1),D.amount*w.power,D.type);if(w.def.chill)w.f.chill=w.def.chill;say('skill.hit',w.def,{pos:w.f.pos,dir:w.dir,what:'flesh'})}}
  // fire from above: drops fall on a circle around the cursor, one after another
  const drops=[];
  function pour(def,power,cast){const A=def.rain,p=player.pos,to=player.aim.clone().setY(0).sub(p).setY(0),d=to.length();if(d>A.reach)to.multiplyScalar(A.reach/d);const mid=to.add(p).setY(0);for(let i=0;i<A.drops;i++){const a=i*2.4+Math.random()*.8,r=A.radius*Math.sqrt((i+.5*Math.random())/A.drops);drops.push({def,power,cast,t:A.after+A.over*i/A.drops,at:new V(mid.x+Math.sin(a)*r,0,mid.z+Math.cos(a)*r),told:false})}return mid}
  function shower(dt){for(let i=drops.length;i--;){const d=drops[i],A=d.def.rain;d.t-=dt;if(!d.told&&d.t<=A.fall){d.told=true;say('skill.fall',d.def,{cast:d.cast,pos:d.at,time:d.t})}if(d.t>0)continue;drops.splice(i,1);let hit=false;for(const f of enemies.list)if(f.alive&&away.copy(f.pos).sub(d.at).setY(0).length()<A.hits+f.girth*.4){hit=true;f.hurt(away.lengthSq()>1e-6?away.normalize().clone().multiplyScalar(.5):new V(.5,0,0),d.def.damage.amount*d.power,d.def.damage.type)}say('skill.hit',d.def,{pos:d.at,dir:new V(0,-1,0),what:hit?'flesh':'stone'})}}
  function use(s){const def=s.def,n=s.n,c=CLIPS[pick(def.clip,n)],cast=++id,at=out=>player.socket(pick((def.shot||def.area||def.rain).socket,n),out);
    const ok=player.act({clip:c,rate:stats.haste,move:def.move,face:def.move==='jog',
      release(){const from=at(new V),{dir,slope}=player.aimFrom(from);mana.now-=cost(def);s.n++;const power=player.power(def.damage.type);if(def.area){sweep(def,dir,power);say('skill.release',def,{cast,pos:from,dir,from:player.pos.clone()});return}if(def.rain){say('skill.release',def,{cast,pos:from,dir,at:pour(def,power,cast)});return}const throw_=d=>{const b=shots.fire(from,d,slope,def.shot);b.def=def;b.power=power;return b};if(player.style.main!==def.id){say('skill.release',def,{cast,pos:from,dir,shot:throw_(dir)});return}
        let first=true;player.spread(dir,(d,share)=>{const b=throw_(d);b.power*=share;say(first?'skill.release':'skill.split',def,{cast,pos:from,dir:d,shot:b});first=false})},
      cancel(){s.cool=Math.min(s.cool,.2);say('skill.cancel',def,{cast,pos:at(new V)})}});
    if(!ok)return;s.ask=0;s.cool=s.full=def.cooldown*(free(def)?GEAR.free.slower:1)/stats.haste;say('skill.start',def,{cast,pos:at(new V),at,time:c.release/stats.haste})}
  // only the skills of the style he is in can be used. 'alt' is the first of them, for the right mouse button
  const mine=s=>player.style.skills.includes(s.def.id)||player.style.main===s.def.id,find=k=>list.find(s=>mine(s)&&(s.def.id===k||s.def.key===k||(k==='alt'&&s.def.id===player.style.skills[0])));
  bus.on('death',e=>{if(e.to!=='player')mana.now=Math.min(mana.max,mana.now+stats.manakill)});
  // a dodge that leaves fire behind
  bus.on('dodge.start',e=>{if(!stats.cinder||e.preview)return;const at=player.pos.clone();for(const f of enemies.list)if(f.alive&&away.copy(f.pos).sub(at).setY(0).length()<GEAR.cinder.reach+.3)f.hurt(away.lengthSq()>1e-6?away.normalize().clone():new V(1,0,0),GEAR.cinder.damage*stats.fire,'fire');bus.emit('gear.burst',{by:'player',pos:at.setY(.5),dir:new V(0,0,1),what:'air'})});
  let swapAsk=0;const swap=()=>player.act({clip:CLIPS.clip_player_swap,move:'jog',release(){for(const s of list){s.held=false;s.ask=0}player.setStyle(STYLES[(STYLES.indexOf(player.style)+1)%STYLES.length])}});
  return{list,mana,shots,mine,styles:STYLES,
    // change the way he fights; asked for a moment too early, it still counts
    swap(){swapAsk=.5},
    can:s=>mana.now>=cost(s.def),
    // a key or button for a skill went down or up; held down, it is used again as soon as it is ready
    press(k){const s=find(k);if(!s)return false;s.ask=.25;s.held=true;return true},release(k){for(const s of list)if(k==='alt'||s.def.id===k||s.def.key===k)s.held=false},letGo(){swapAsk=0;for(const s of list){s.held=false;s.ask=0}},
    reset(){this.letGo();shots.clear();waves.length=drops.length=0},refill(){mana.max=MANA.max+stats.mana;mana.now=mana.max;for(const s of list)s.cool=0},
    update(dt){mana.max=MANA.max+stats.mana;mana.now=Math.min(mana.max,mana.now+MANA.regen*stats.regen*dt);shots.update(dt,enemies.list);roll(dt);shower(dt);if((swapAsk-=dt)>0&&swap())swapAsk=0;
      if(player.attacking&&player.style.main!=='shot'){const m=find(player.style.main);if(m)m.ask=Math.max(m.ask,.05)}
      for(const s of list){s.cool=Math.max(0,s.cool-dt);s.ask-=dt;if((s.held||s.ask>0)&&mine(s)&&s.cool<=0&&mana.now>=cost(s.def))use(s)}}}}
