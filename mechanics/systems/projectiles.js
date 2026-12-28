import * as THREE from 'three';
import {TALL,WALLS} from '../../environment/level.js';
import {CROSSBOW} from '../../weapons/data/crossbow.js';
const V=THREE.Vector3;
// Shots in the air: where they are and what they hit. Tall stone and walls stop them. The crossbow's are drawn by fx/vfx/streaks.js, a skill's by its own effect.
const cut=(p,d,x,z,r,m)=>{const cx=x-p.x,cz=z-p.z,a=cx*d.x+cz*d.z,h=r*r-(cx*cx+cz*cz-a*a);if(h<0)return null;const t=a-Math.sqrt(h);return t<=m&&a+Math.sqrt(h)>=0?Math.max(0,t):null}
const slab=(p,d,w)=>{let a=0,b=1e9;for(const[o,v,lo,hi]of[[p.x,d.x,w[0],w[2]],[p.z,d.z,w[1],w[3]]]){if(Math.abs(v)<1e-6){if(o<lo||o>hi)return null;continue}let s=(lo-o)/v,e=(hi-o)/v;if(s>e)[s,e]=[e,s];a=Math.max(a,s);b=Math.min(b,e)}return a<=b?a:null}
// is there tall stone or a wall between here and there?
export const blocked=(p,d,m)=>TALL.some(([x,z,r])=>cut(p,d,x,z,r,m)!==null)||WALLS.some(w=>{const t=slab(p,d,w);return t!==null&&t<m});
export class Projectiles{
  // strike(shot, enemy or 'stone', enemies) decides what a hit does; fade(shot) is called when one flies out of time
  constructor(bus,{count=6,strike,fade}={}){this.bus=bus;this.strike=strike||this.plain;this.fade=fade;this.list=Array.from({length:count},()=>({l:0,p:new V,d:new V,s:0,y:0,power:1,k:CROSSBOW}))} // l: time left, p: place, d: direction, s: distance flown, y: slope, k: speed, life and radius
  fire(from,dir,slope=0,k={speed:CROSSBOW.speed,life:CROSSBOW.life,radius:CROSSBOW.hitRadius},power=1){const b=this.list.reduce((a,b)=>b.l<a.l?b:a);b.k=k;b.l=k.life;b.s=0;b.p.copy(from);b.d.copy(dir);b.y=slope;b.power=power;return b}
  plain(b,hit){if(hit!=='stone'){hit.hurt(b.d,CROSSBOW.damage.amount*b.power,CROSSBOW.damage.type);this.bus.emit('shot.hit',{by:'shot',what:'flesh',pos:b.p,dir:b.d})}else this.bus.emit('shot.hit',{by:'shot',what:'stone',pos:b.p,dir:b.d})}
  clear(){for(const b of this.list)b.l=0}
  update(dt,foes){for(const b of this.list){if(b.l<=0)continue;b.l-=dt;const m=b.k.speed*dt;let hit=null,at=m;
      for(const foe of foes)if(foe.alive){const t=cut(b.p,b.d,foe.pos.x,foe.pos.z,b.k.radius,m);if(t!==null&&t<=at){hit=foe;at=t}}
      for(const[x,z,r]of TALL){const t=cut(b.p,b.d,x,z,r,m);if(t!==null&&t<at){hit='stone';at=t}}
      for(const w of WALLS){const t=slab(b.p,b.d,w);if(t!==null&&t<at){hit='stone';at=t}}
      b.p.addScaledVector(b.d,at);b.p.y+=b.y*at;if(b.p.y<.03&&!hit){hit='stone';b.p.y=.05}b.s+=at;
      if(hit){b.l=0;this.strike(b,hit,foes)}else if(b.l<=0)this.fade?.(b)}}
}
