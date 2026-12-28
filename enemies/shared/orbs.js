import {Vector3 as V} from 'three';
import {TALL,WALLS,inside} from '../../environment/level.js';
// Slow things an enemy throws. They fly straight, stop at stone, and can be stepped around or rolled through. Drawn by fx/ from the events.
export class Orbs{
  constructor(owner,count=9){this.owner=owner;this.list=Array.from({length:count},()=>({l:0,p:new V,d:new V}))} // l: time left
  throw(from,dir,k){const o=this.list.reduce((a,b)=>b.l<a.l?b:a);o.l=k.life;o.k=k;o.p.copy(from);o.d.copy(dir);this.owner.say('orb.throw',{pos:o.p,dir:o.d,orb:o});return o}
  clear(){for(const o of this.list)o.l=0}
  get any(){return this.list.some(o=>o.l>0)}
  update(dt,p,dodging,down){for(const o of this.list){if(o.l<=0)continue;o.l-=dt;const s=o.k.speed*dt;o.p.addScaledVector(o.d,s);o.p.y+=(1.0-o.p.y)*Math.min(1,dt*3);let what=null;const dx=p.x-o.p.x,dz=p.z-o.p.z;
      if(!down&&!dodging&&Math.hypot(dx,dz)<o.k.radius){what='flesh';this.owner.say('attack.hit',{to:'player',amount:o.k.damage,type:o.k.type,chill:o.k.chill,dir:o.d})}
      else if(TALL.some(([x,z,r])=>Math.hypot(x-o.p.x,z-o.p.z)<r+.1)||WALLS.some(w=>o.p.x>w[0]&&o.p.x<w[2]&&o.p.z>w[1]&&o.p.z<w[3]))what='stone';else if(o.l<=0)what='air';
      if(what){o.l=0;this.owner.say('orb.hit',{pos:o.p,dir:o.d,what})}}}}
