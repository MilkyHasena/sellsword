import {clamp,damp} from '../../contract/math.js';
import * as L from '../../environment/level.js';
import {Vector3 as V} from 'three';
export const BODY=.36; // how much room an enemy takes up, as a radius in metres
// What every enemy on foot can do. Mixed into each enemy's class.
export const moves={
  solids(p){const b=BODY;for(const[x,z,r]of this.COLS){const dx=this.pos.x-x,dz=this.pos.z-z,d=Math.hypot(dx,dz),m=r+b;if(d<m&&d>1e-5){this.pos.x=x+dx/d*m;this.pos.z=z+dz/d*m}}
    const dx=this.pos.x-p.x,dz=this.pos.z-p.z,d=Math.hypot(dx,dz),m=b+.30;if(d<m&&d>1e-5){this.pos.x=p.x+dx/d*m;this.pos.z=p.z+dz/d*m}L.bound(this.pos)},
  // how fast he is moving, smoothed, and where he will be a moment from now (a dodge roll cannot be read)
  watch(dt,p,rolling){const v=this.pv_??=new V,o=this.pp_??=p.clone();if(dt>0){const x=(p.x-o.x)/dt,z=(p.z-o.z)/dt,l=Math.hypot(x,z),k=l>12?0:rolling?0:Math.min(1,4/(l||1));v.x+=(x*k-v.x)*damp(12,dt);v.z+=(z*k-v.z)*damp(12,dt)}o.copy(p)},
  // toward the player, bending around anything solid in between
  heading(p){const d=this.d.set(p.x-this.pos.x,0,p.z-this.pos.z),far=d.length();d.divideScalar(far||1);const ux=d.x,uz=d.z;
    for(const[x,z,r]of this.COLS){const cx=x-this.pos.x,cz=z-this.pos.z,al=cx*ux+cz*uz,R=r+BODY+.12;if(al<-.1||al>Math.min(far,R+1.3))continue;const la=cx*uz-cz*ux;if(Math.abs(la)>=R)continue;const side=la>0?-1:1,k=clamp(1.5*(1-Math.abs(la)/R)+.35,0,1.8)*clamp(1-(al-R)/1.3,0,1);d.x+=uz*side*k;d.z-=ux*side*k}
    return Math.atan2(d.x,d.z)},
  clearTo(p){const ax=this.pos.x,az=this.pos.z,dx=p.x-ax,dz=p.z-az,l=dx*dx+dz*dz;for(const[x,z,r]of this.COLS){const t=clamp(((x-ax)*dx+(z-az)*dz)/l,0,1);if(Math.hypot(ax+dx*t-x,az+dz*t-z)<r+.12)return false}return L.level_ground(ax,az,p.x,p.z)}}
