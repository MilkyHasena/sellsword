import {LIFE} from '../numbers.js';
// His health and the healing flask. In practice he can be hit but not killed.
export function createLife({bus,player,stats}){
  const life={now:LIFE.max,max:LIFE.max,charges:LIFE.flask.charges,most:LIFE.flask.charges,practice:false,kills:0,get dead(){return player.fallen},
    drink(){if(player.fallen||!life.charges||life.now>=life.max||heal>0)return false;life.charges--;heal=LIFE.flask.heals*stats.flask;bus.emit('heal',{to:'player',pos:player.pos});return true},
    // his gear may raise or lower how much he can have
    fit(){life.max=LIFE.max+stats.health;life.now=Math.min(life.now,life.max)},
    update(dt){if(heal>0&&!player.fallen){const n=Math.min(heal,LIFE.flask.heals*stats.flask/LIFE.flask.time*dt);heal-=n;life.now=Math.min(life.max,life.now+n)}},
    reset(){life.now=life.max;life.charges=life.most;life.kills=0;heal=0}};let heal=0;
  bus.on('damage',e=>{if(e.to!=='player'||life.practice||player.fallen)return;life.now=Math.max(0,life.now-e.amount);if(life.now>0)return;heal=0;player.fall();bus.emit('death',{to:'player',by:e.by,pos:player.pos})});
  bus.on('spawn',e=>{if(e.by==='king'&&life.charges<life.most){life.charges=life.most;bus.emit('flask.fill',{to:'player',pos:player.pos})}}); // a full flask for the fight that matters
  bus.on('death',e=>{if(e.to==='player')return;if(stats.lifekill&&!player.fallen)life.now=Math.min(life.max,life.now+stats.lifekill);if(++life.kills%LIFE.flask.everyKills===0&&life.charges<life.most){life.charges++;bus.emit('flask.fill',{to:'player',pos:player.pos})}});
  return life}
