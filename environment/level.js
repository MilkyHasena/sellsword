// The shape of the level: where you can stand, what is solid, and the way from one place to another.
import {PLAN} from './export/plan.js';
export const RECTS=PLAN.rects,COLS=PLAN.cols,BRAZ=PLAN.braziers,TALL=PLAN.tall,WALLS=PLAN.walls,TREES=PLAN.trees,WELL=[6.7,.7];
const X0=-10.6,Z0=-10.6,C=.4,NX=398,NZ=168; // the pathfinding grid, over both levels
export const inside=(x,z)=>{for(const r of RECTS)if(x>=r[0]&&x<=r[1]&&z>=r[2]&&z<=r[3])return true;return false};
// Keep a point on walkable ground. Returns true if it had to be moved.
export function bound(p){if(inside(p.x,p.z))return false;let b=1e9,bx=0,bz=0;for(const r of RECTS){const x=Math.min(r[1],Math.max(r[0],p.x)),z=Math.min(r[3],Math.max(r[2],p.z)),d=(x-p.x)**2+(z-p.z)**2;if(d<b){b=d;bx=x;bz=z}}p.x=bx;p.z=bz;return true}
export function room(x,z,m=.36){if(!inside(x,z))return false;for(const[a,b,r]of COLS)if((x-a)**2+(z-b)**2<(r+m)**2)return false;return true}
const ground=(ax,az,bx,bz)=>{const l=Math.hypot(bx-ax,bz-az),n=Math.ceil(l/.25);for(let i=1;i<n;i++)if(!inside(ax+(bx-ax)*i/n,az+(bz-az)*i/n))return false;return true};
// Is the straight line free of solid things (with this much room) and of walls?
export function open(ax,az,bx,bz,m){const dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz||1;for(const[x,z,r]of COLS){const t=Math.min(1,Math.max(0,((x-ax)*dx+(z-az)*dz)/l));if(Math.hypot(ax+dx*t-x,az+dz*t-z)<r+m)return false}return ground(ax,az,bx,bz)}
export const level_ground=ground;
const ok=Uint8Array.from({length:NX*NZ},(_,i)=>room(X0+(i%NX+.5)*C,Z0+((i/NX|0)+.5)*C,.37)?1:0),D=new Float32Array(NX*NZ);
const near=(x,z)=>{let b=-1,bd=1e9;const gx=Math.floor((x-X0)/C),gz=Math.floor((z-Z0)/C);for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++){const u=gx+i,v=gz+j;if(u<0||v<0||u>=NX||v>=NZ||!ok[v*NX+u])continue;const d=i*i+j*j;if(d<bd){bd=d;b=v*NX+u}}return b};
const at=n=>[X0+(n%NX+.5)*C,Z0+((n/NX|0)+.5)*C];
// Shortest way from a to b as a list of points; empty when the straight line is free or there is no way.
export function route(ax,az,bx,bz,m=.38){if(open(ax,az,bx,bz,m))return[];const a=near(ax,az),g=near(bx,bz);if(a<0||g<0)return[];D.fill(1e9);const q=[[g]];D[g]=0;
  for(let k=0;k<q.length&&k<1000&&D[a]>1e8;k++)for(const n of q[k]||[]){if(Math.round(D[n]*5)!==k)continue;const x=n%NX,z=n/NX|0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const u=x+i,v=z+j;if((!i&&!j)||u<0||v<0||u>=NX||v>=NZ||!ok[v*NX+u]||(i&&j&&!(ok[z*NX+u]&&ok[v*NX+x])))continue;const d=D[n]+(i&&j?1.4:1);if(d<D[v*NX+u]-1e-3){D[v*NX+u]=d;(q[Math.round(d*5)]??=[]).push(v*NX+u)}}}
  if(D[a]>1e8)return[];const out=[];for(let n=a,k=0;n!==g&&k<400;k++){const x=n%NX,z=n/NX|0;let b=n;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const u=x+i,v=z+j;if(u<0||v<0||u>=NX||v>=NZ||(i&&j&&!(ok[z*NX+u]&&ok[v*NX+x])))continue;if(D[v*NX+u]<D[b])b=v*NX+u}if(b===n)break;n=b;out.push(at(n))}return out}
// Drop the points already passed; returns the next one to head for, or null when the goal is in plain sight.
export function follow(P,x,z,gx,gz,m=.36){while(P.length>1&&open(x,z,P[1][0],P[1][1],m))P.shift();if(P.length&&(Math.hypot(P[0][0]-x,P[0][1]-z)<.15||open(x,z,gx,gz,m+.01)))P.length>1?P.shift():P.length=0;return P[0]||null}
// A free spot in sight of p, between two distances
export function spot(p,near_,far_,m=.55){let b=null,bs=-1;for(let i=0;i<40;i++){const a=Math.random()*6.283,r=near_+Math.random()*(far_-near_),x=p.x+Math.sin(a)*r,z=p.z+Math.cos(a)*r;if(!room(x,z,m))continue;const s=(open(p.x,p.z,x,z,.1)?2:0)+Math.random();if(s>bs){bs=s;b=[x,z]}if(bs>2.5)break}return b}
