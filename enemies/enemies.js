import {damp} from '../contract/math.js';
import {COLS} from '../environment/level.js';
import {Husk} from './husk/husk.js';
import {Spider} from './spider/spider.js';
// All enemies in the level. To add one: give it a folder like husk/, then create it here.
export function createEnemies({scene,bus},models){
  const turnTo={t:0},o={scene,bus,COLS,turnTo}; // only one of them attacks at a time
  const husk=new Husk(models.husk,o),spider=new Spider(models.spider,o),list=[husk,spider];
  return{list,husk,spider,
    wake(){for(const f of list)f.wake()},
    show(on){for(const f of list)f.show(on)},
    // p is the player; dodging means nothing can touch him right now
    update(dt,p,dodging){turnTo.t-=dt;for(const f of list)f.update(dt,p,dodging);
      // the light spider gives way when the two get too close
      if(husk.alive&&spider.alive&&spider.state!=='leap'){const x=spider.pos.x-husk.pos.x,z=spider.pos.z-husk.pos.z,d=Math.hypot(x,z);if(d<.95&&d>1e-4){const k=(.95-d)/d*damp(14,dt);spider.pos.x+=x*k;spider.pos.z+=z*k}}}}}
