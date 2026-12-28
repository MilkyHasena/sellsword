import * as THREE from 'three';
import {TALL,WALLS} from '../../environment/level.js';
import {CROSSBOW} from '../../weapons/data/crossbow.js';
const V=THREE.Vector3;
// Shots in the air: where they are and what they hit. Tall stone and walls stop them. Drawn by fx/vfx/streaks.js.
const cut=(p,d,x,z,r,m)=>{const cx=x-p.x,cz=z-p.z,a=cx*d.x+cz*d.z,h=r*r-(cx*cx+cz*cz-a*a);if(h<0)return null;const t=a-Math.sqrt(h);return t<=m&&a+Math.sqrt(h)>=0?Math.max(0,t):null}
const slab=(p,d,w)=>{let a=0,b=1e9;for(const[o,v,lo,hi]of[[p.x,d.x,w[0],w[2]],[p.z,d.z,w[1],w[3]]]){if(Math.abs(v)<1e-6){if(o<lo||o>hi)return null;continue}let s=(lo-o)/v,e=(hi-o)/v;if(s>e)[s,e]=[e,s];a=Math.max(a,s);b=Math.min(b,e)}return a<=b?a:null}
export class Projectiles{
  constructor(bus){this.bus=bus;this.list=Array.from({length:6},()=>({l:0,p:new V,d:new V,s:0,y:0}))} // l: time left, p: place, d: direction, s: distance flown, y: slope
  fire(from,dir,slope=0){const b=this.list.reduce((a,b)=>b.l<a.l?b:a);b.l=CROSSBOW.life;b.s=0;b.p.copy(from);b.d.copy(dir);b.y=slope}
  clear(){for(const b of this.list)b.l=0}
  update(dt,foes){for(const b of this.list){if(b.l<=0)continue;b.l-=dt;const m=CROSSBOW.speed*dt;let hit=null,at=m;
      for(const foe of foes)if(foe.alive){const t=cut(b.p,b.d,foe.pos.x,foe.pos.z,CROSSBOW.hitRadius,m);if(t!==null&&t<=at){hit=foe;at=t}}
      for(const[x,z,r]of TALL){const t=cut(b.p,b.d,x,z,r,m);if(t!==null&&t<at){hit='stone';at=t}}
      for(const w of WALLS){const t=slab(b.p,b.d,w);if(t!==null&&t<at){hit='stone';at=t}}
      b.p.addScaledVector(b.d,at);b.p.y+=b.y*at;if(b.p.y<.03&&!hit){hit='stone';b.p.y=.05}b.s+=at;
      if(hit){b.l=0;if(hit!=='stone'){hit.hurt(b.d);this.bus.emit('shot.hit',{by:'shot',what:'flesh',pos:b.p,dir:b.d})}else this.bus.emit('shot.hit',{by:'shot',what:'stone',pos:b.p,dir:b.d})}}}
}
