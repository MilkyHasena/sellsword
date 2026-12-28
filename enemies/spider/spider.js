// The spider: drops in on a thread, skitters around him in bursts, rears up, leaps. No clips: every foot is placed live and the legs are solved to reach it.
import * as THREE from 'three';
import {clamp,wrap,damp} from '../../contract/math.js';
import * as L from '../../environment/level.js';
import {flesh} from '../shared/flesh.js';
import {moves} from '../shared/moves.js';
const V=THREE.Vector3,Q=THREE.Quaternion,X=new V(1,0,0),Y=new V(0,1,0),Z=new V(0,0,1);
// ---- every number that shapes how it fights
export const SPIDER={hp:30,damage:15,takes:{cold:1.4}, // takes: how much more or less it suffers from a kind of damage
  speed:4.5,turn:9,ring:2.8,near:.9,far:4.2,tell:.46,air:.36,leap:3.8,bite:.78,arc:1.1,rest:1.0,lead:.40,first:11,again:7,recover:.85};
const HZ=.36,L1=.37,L2=.41,LEASH=19;
const va=new V,vb=new V,vc=new V,vd=new V,ve=new V,qa=new Q,qb=new Q,qc=new Q,ma=new THREE.Matrix4;
const sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};

export class Spider{
  constructor(gltf,o){Object.assign(this,o);this.root=new THREE.Group();this.root.add(gltf.scene);this.root.visible=false;this.scene.add(this.root);this.b={};gltf.scene.traverse(q=>{if(q.isBone)this.b[q.name]=q});
    this.gone={value:0};this.sting={value:0};this.cold={value:0};const M=flesh(this.gone,this.sting,{cold:this.cold,roughness:.5,gain:.95,grain:.4});this.eyeM=new THREE.MeshBasicMaterial();
    gltf.scene.traverse(m=>{if(m.isMesh){const eye=m.material.name==='spider_eyes';m.material=eye?this.eyeM:M;m.castShadow=!eye;m.receiveShadow=!eye;m.frustumCulled=false;if(eye)this.eyes=m;else this.skin=m}});
    this.root.updateMatrixWorld(true);
    // legs, front to back; two sets of four step in turn
    this.legs=[];for(let i=1;i<=4;i++)for(const s of'lr'){const n=`leg_${s}${i}_`,a=this.b[n+'a'],b=this.b[n+'b'],c=this.b[n+'c'],H=a.getWorldPosition(new V),K=b.getWorldPosition(new V),A=c.getWorldPosition(new V),F=this.b[n+'tip'].getWorldPosition(new V),nr=va.copy(F).sub(H).setY(0).normalize().cross(Y).normalize().clone();
      const seg=(b,p,q)=>({b,fix:this.basis(vb.copy(q).sub(p).normalize(),nr,new Q).invert().multiply(b.getWorldQuaternion(new Q))});
      this.legs.push({s,i,g:(i+(s==='l'?0:1))%2,seg:[seg(a,H,K),seg(b,K,A),seg(c,A,F)],a,home:F.clone().setY(0),L3:A.distanceTo(F),p:F.clone(),from:new V,to:new V,t:-1,d:.12,hip:H.clone()})}
    this.rest0={};for(const k of['abdomen','head','jaw_l','jaw_r','fang_l','fang_r','palp_l_1','palp_r_1'])this.rest0[k]=this.b[k].quaternion.clone();
    this.thread=new THREE.Mesh(new THREE.CylinderGeometry(.0032,.0032,1,5,1,true).translate(0,.5,0),new THREE.MeshBasicMaterial({color:0xaab4bd,transparent:true,opacity:.5}));this.thread.visible=false;this.scene.add(this.thread);
    this.pos=new V;this.vel=new V;this.push=new V;this.d=new V;this.goal=new V;this.yaw=0;this.h=HZ;this.hop=0;this.pitch=0;this.rollA=0;this.abd=new V;this.abdV=new V;this.pv=new V;this.state='off';this.t=0;this.wait=0;this.rest=0;this.hp=0;this.max=SPIDER.hp;this.kills=0;this.burst=0;this.pause=0;this.lost=0;this.turnDir=1;this.taps=0;this.time=0;this.rise=0;this.curl=0;this.path=[]}
  get alive(){return this.state==='stalk'||this.state==='tell'||this.state==='leap'||this.state==='recover'||(this.state==='drop'&&this.t>.95)}
  get top(){return this.hop+.62}
  // for aiming at it: how wide it is, how low it starts, and the height a shot should go for
  get girth(){return .52}
  get low(){return this.hop+.1}
  get aimY(){return .38+this.hop}
  say(name,more){this.bus.emit(name,{by:'spider',pos:this.pos,...more})}
  show(on){this.root.visible=on&&this.state!=='off'&&this.state!=='wait';if(!on)this.thread.visible=false}
  wake(){if(this.state==='off'){this.state='wait';this.wait=SPIDER.first}}
  clear(){this.root.visible=this.thread.visible=false;if(this.loop){this.state='wait';this.wait=SPIDER.again}else{this.state='off';this.left(this)}}
  basis(d,n,out){ve.copy(n).addScaledVector(d,-n.dot(d)).normalize();vd.crossVectors(ve,d);ma.makeBasis(d,vd,ve);return out.setFromRotationMatrix(ma)}
  spawn(p,at){const s=at||L.spot(p,2.8,5);if(!s){this.wait=1;return}this.lost=0;this.pos.set(s[0],0,s[1]);this.yaw=Math.atan2(p.x-this.pos.x,p.z-this.pos.z);
    this.hp=this.max;this.state='drop';this.t=0;this.vel.set(0,0,0);this.push.set(0,0,0);this.pv.set(0,0,0);this.gone.value=0;this.hop=7;this.pitch=this.rollA=this.curl=this.rise=0;this.h=HZ;this.root.visible=true;this.rest=1.1;this.landed=false;for(const l of this.legs)l.t=-1;this.say('spawn')}
  hurt(dir,amount=1,type){if(!this.alive)return false;this.hp-=amount*(SPIDER.takes[type]??1);this.sting.value=1;this.push.copy(dir).multiplyScalar(4.2);
    if(this.hp<=0){this.state='dead';this.t=0;this.kills++;this.hop0=this.hop}else{if(this.state==='tell'){this.state='stalk';this.rest=.7;this.pause=.12}}
    const dead=this.hp<=0;this.say('damage',{to:'spider',by:'player',dir,amount,type,dead,height:this.hop});if(dead)this.say('death',{to:'spider',who:this});return true}
  solids(p){const q=this.state==='leap'?{x:99,z:99}:p;for(let i=0;i<3;i++)moves.solids.call(this,q)} // a few passes, because some obstacles overlap
  room(x,z,m=.36){return L.room(x,z,m)}
  open(ax,az,bx,bz,m){return L.open(ax,az,bx,bz,m)}
  // how far to jump from x,z to land beside him with room to stand, or 0 if there is none
  jump(x,z,p){const dx=p.x-x,dz=p.z-z,far=Math.hypot(dx,dz);if(far<SPIDER.near||far>SPIDER.far||!this.open(x,z,p.x,p.z,.12))return 0;for(const gap of[.62,.70,.54,.75]){const l=clamp(far-gap,.3,SPIDER.leap),k=l/far;if(far-l<.77&&this.room(x+dx*k,z+dz*k,.34))return l}return 0}
  reachOut(far){for(let l=Math.min(SPIDER.leap,far-.62);l>.8;l-=.2)if(this.room(this.pos.x+Math.sin(this.yaw)*l,this.pos.z+Math.cos(this.yaw)*l,.34))return l;return 0}
  // next spot to circle to: somewhere it can jump from, if there is one
  pick(p){if(Math.random()<.35)this.turnDir*=-1;const a=Math.atan2(this.pos.x-p.x,this.pos.z-p.z);let bs=-1,bx=this.pos.x,bz=this.pos.z;
    for(let i=0;i<18;i++){const b=a+this.turnDir*(.45+Math.random()*.6)+(i<4?0:(i-3)*.42*(i%2?1:-1)),r=SPIDER.ring*(.85+Math.random()*.3)*(i>10?.62:1),x=p.x+Math.sin(b)*r,z=p.z+Math.cos(b)*r;if(!this.room(x,z,.40))continue;const s=(this.jump(x,z,p)?20:0)+18-i;if(s>bs){bs=s;bx=x;bz=z}if(s>=20&&i<4)break}
    this.goal.set(bx,0,bz);this.burst=.45+Math.random()*.45;this.route()}
  route(){this.path=L.route(this.pos.x,this.pos.z,this.goal.x,this.goal.z)}
  update(dt,p,rolling){
    if(this.state==='off')return;if(this.state==='wait'){this.wait-=dt;if(this.wait<=0)this.spawn(p);return}
    moves.watch.call(this,dt,p,rolling);this.t+=dt;this.time+=dt;this.rest-=dt;this.sting.value*=1-damp(9,dt);const dx=p.x-this.pos.x,dz=p.z-this.pos.z,far=Math.hypot(dx,dz),off=wrap(Math.atan2(dx,dz)-this.yaw);
    let wx=0,wz=0,ht=HZ+.012*Math.sin(this.time*2.6),pt=0,air=0,gone=0,front=0,acc=20;const face=k=>{this.yaw+=clamp(off*damp(14,dt),-SPIDER.turn*k*dt,SPIDER.turn*k*dt)};
    if(this.state==='drop'){const u=this.t;this.hop=u<.80?7*Math.pow(1-u/.80,1.6)+1.05*Math.min(1,u/.6):u<1.0?1.05:Math.max(0,1.05-.5*22*(u-1)*(u-1));pt=u<1?.55:0;air=1;this.rollA=u<1?.10*Math.sin(u*9):0;if(u<1)this.yaw+=wrap(off)*damp(3,dt);
      if(u>1&&this.hop<=0&&!this.landed){this.landed=true;this.h=.20;this.say('land',{after:'thread'});this.plant()}if(this.landed)air=0;if(u>1.5){this.state='stalk';this.pick(p)}}
    else if(this.state==='stalk'){face(1);if((this.lost=far>LEASH?this.lost+dt:0)>1.5){this.clear();if(this.loop)this.wait=2.5;return}
      if(this.pause>0){this.pause-=dt;if(this.pause<=0)this.pick(p)}
      else{this.burst-=dt;const n=L.follow(this.path,this.pos.x,this.pos.z,this.goal.x,this.goal.z),gx=this.goal.x-this.pos.x,gz=this.goal.z-this.pos.z,g=Math.hypot(gx,gz),a=n?Math.atan2(n[0]-this.pos.x,n[1]-this.pos.z):Math.atan2(gx,gz),s=SPIDER.speed*clamp(g/.5,.3,1);wx=Math.sin(a)*s;wz=Math.cos(a)*s;if(g<.2||this.burst<=0){this.pause=far>SPIDER.far+1?.04:.12+Math.random()*.38;wx=wz=0}}
      if(this.rest<=0&&this.turnTo.t<=0&&Math.abs(off)<.4&&this.jump(this.pos.x,this.pos.z,p)){this.state='tell';this.t=0;this.turnTo.t=1.5*this.turnTo.pace;this.say('attack.start')}}
    else if(this.state==='tell'){const k=sm(0,.22,this.t);const q=this.mark_??=new V;q.set(p.x+this.pv_.x*SPIDER.lead,0,p.z+this.pv_.z*SPIDER.lead);if(this.t<SPIDER.tell-.06)this.yaw+=clamp(wrap(Math.atan2(q.x-this.pos.x,q.z-this.pos.z)-this.yaw)*damp(18,dt),-8*dt,8*dt);ht=HZ-.10*k;pt=-.42*k;front=k;acc=30;if(this.t>=SPIDER.tell&&!(this.len=this.jump(this.pos.x,this.pos.z,q)||this.jump(this.pos.x,this.pos.z,p)||(far>=SPIDER.far?this.reachOut(far):0))){this.state='stalk';this.rest=.3;this.pick(p)}
      else if(this.t>=SPIDER.tell){this.state='leap';this.t=0;this.did=false;this.say('attack.dash')}} // the aim is set just before it jumps
    else if(this.state==='leap'){const u=clamp(this.t/SPIDER.air,0,1),s=this.len*dt/SPIDER.air;this.pos.x+=Math.sin(this.yaw)*s;this.pos.z+=Math.cos(this.yaw)*s;this.hop=(.32+.14*this.len)*4*u*(1-u);air=1;pt=-.45+.8*u;front=1-u;
      if(!this.did&&u>.55&&far<SPIDER.bite&&Math.abs(off)<SPIDER.arc&&!rolling){this.did=true;this.say('attack.hit',{to:'player',amount:SPIDER.damage,type:'physical',dir:this.d.set(dx/(far||1),0,dz/(far||1))})}
      if(u>=1){this.state='recover';this.t=0;this.hop=0;this.h=.20;this.vel.set(0,0,0);this.say('land',{after:'leap'});this.plant()}}
    else if(this.state==='recover'){if(!this.did&&this.t<.07&&far<SPIDER.bite&&Math.abs(off)<SPIDER.arc&&!rolling){this.did=true;this.say('attack.hit',{to:'player',amount:SPIDER.damage,type:'physical',dir:this.d.set(dx/(far||1),0,dz/(far||1))})}if(this.t>.35)face(.4);if(this.t>SPIDER.recover){this.state='stalk';this.rest=SPIDER.rest*(.8+Math.random()*.6);this.pick(p)}}
    else if(this.state==='dead'){const u=clamp(this.t/.42,0,1);air=1;this.rollA=Math.PI*sm(0,1,u);this.hop=Math.max(0,this.hop0*(1-u)+.55*Math.sin(Math.PI*u))-.10*sm(.7,1,u);this.curl=sm(.15,.95,this.t);ht=HZ;gone=clamp((this.t-1.2)/1.2,0,1);if(u>=1&&this.t-dt<.42){this.say('fall')}if(this.t>1.2&&this.t-dt<=1.2)this.say('burn.start');if(this.t>2.45){this.clear();return}}
    // body
    const s=vb.set(wx,0,wz).sub(this.vel),m=s.length(),st=acc*dt;if(m>st)s.multiplyScalar(st/m);if(!air)this.vel.add(s);else this.vel.multiplyScalar(1-damp(20,dt));
    this.pos.x+=(this.vel.x+this.push.x)*dt;this.pos.z+=(this.vel.z+this.push.z)*dt;this.push.multiplyScalar(1-damp(10,dt));if(this.state!=='dead')this.solids(p);if(!air&&this.state!=='drop')this.hop=0;
    this.h+=(ht-this.h)*damp(this.state==='tell'?20:13,dt);this.pitch+=(pt-this.pitch)*damp(air?24:16,dt);if(this.state!=='dead'&&this.state!=='drop')this.rollA*=1-damp(14,dt);
    qa.setFromAxisAngle(Y,this.yaw);const q=this.root.quaternion.copy(qa).multiply(qb.setFromAxisAngle(X,this.pitch)).multiply(qc.setFromAxisAngle(Z,this.rollA));this.root.position.set(0,-HZ,0).applyQuaternion(q);this.root.position.x+=this.pos.x;this.root.position.z+=this.pos.z;this.root.position.y+=this.h+this.hop;
    // the heavy abdomen swings behind the body
    if(dt>0){va.copy(this.vel).addScaledVector(this.push,.5);vb.copy(va).sub(this.pv).divideScalar(dt);this.pv.copy(va);vb.applyQuaternion(qc.copy(qa).invert());for(let n=2,h=dt/2;n--;){this.abdV.x+=(clamp(vb.x,-30,30)*.9-this.abd.x*190)*h;this.abdV.y+=((this.state==='tell'?.30:0)*190-this.abd.y*190+clamp(-vb.z,-30,30)*.25)*h;this.abdV.multiplyScalar(Math.exp(-13*h));this.abd.addScaledVector(this.abdV,h)}}
    const B=this.b,R=this.rest0,rot=(k,ax,a)=>B[k].quaternion.copy(R[k]).premultiply(qc.setFromAxisAngle(ax,a)),bite=this.state==='tell'?sm(0,.2,this.t):this.state==='leap'?1-sm(.7,1,this.t/SPIDER.air):0,w=this.time;
    // bones hang from an unrotated chain, so parent axes are only needed for these small motions
    B.abdomen.quaternion.copy(R.abdomen);this.swing(B.abdomen,q,Y,clamp(this.abd.x,-.35,.35));this.swing(B.abdomen,q,X,clamp(this.abd.y+.03*Math.sin(w*2.6),-.2,.4));
    for(const[s,g]of[['l',1],['r',-1]]){B['jaw_'+s].quaternion.copy(R['jaw_'+s]);this.swing(B['jaw_'+s],q,X,-.55*bite);this.swing(B['jaw_'+s],q,Y,g*.28*bite);B['fang_'+s].quaternion.copy(R['fang_'+s]);const k=`palp_${s}_1`;B[k].quaternion.copy(R[k]);this.swing(B[k],q,X,-.6*bite+.16*Math.sin(w*5.2+g*1.4)*(this.state==='dead'?0:1))}
    this.root.updateMatrixWorld(true);
    // feet
    const dead=this.state==='dead';let busy=[0,0];for(const l of this.legs)if(l.t>=0)busy[l.g]++;const sp=va.copy(this.vel).add(this.push).length(),dur=clamp(.155-.022*sp,.085,.155);
    for(const l of this.legs){const raised=front>0&&l.i===1,sx=l.s==='l'?1:-1;
      if(air||raised){l.t=-1; // legs follow the body: reaching ahead in the leap, folded in death
        if(dead)vc.copy(l.home).multiplyScalar(1-.80*this.curl).setY(-.02+(-.05+.12*(l.i%2))*this.curl);else if(raised)vc.set(sx*(.30+.05*Math.sin(w*23+sx)),.36+.44*front,.44+.18*front);else vc.copy(l.home).multiplyScalar(this.state==='drop'?.72:.92).setY(this.state==='drop'?(.02+.05*Math.sin(w*7+l.i*2+sx)):.05-(l.i>2?.10:0));
        vc.applyMatrix4(this.root.matrixWorld);if(!dead&&vc.y<.0)vc.y=0;l.p.lerp(vc,damp(raised||air?30:20,dt));if(this.state==='drop'&&this.t<.05)l.p.copy(vc);if(this.hop>.4||dead)l.p.copy(vc.lerp(l.p,dead&&this.t<.12?.5:0));continue}
      const hm=vc.copy(l.home).applyQuaternion(qa);hm.x+=this.pos.x;hm.z+=this.pos.z;
      if(l.t>=0){l.t+=dt/l.d;l.to.set(hm.x+(this.vel.x+this.push.x)*l.d*.75,0,hm.z+(this.vel.z+this.push.z)*l.d*.75);const k=clamp(l.t,0,1),e=k*k*(3-2*k);l.p.lerpVectors(l.from,l.to,e);l.p.y=(.05+.035*Math.min(1,sp))*Math.sin(Math.PI*k);if(l.t>=1){l.t=-1;l.p.y=0;if((this.taps=(this.taps+1)%2)===0)this.say('step',{pos:l.p,speed:sp})}}
      else{l.p.y*=1-damp(30,dt);const e=Math.hypot(l.p.x-hm.x,l.p.z-hm.z);if((e>.13&&!busy[1-l.g])||e>.40){l.t=0;l.d=dur;l.from.copy(l.p);busy[l.g]++}}}
    for(const l of this.legs)this.solve(l,q);
    if(this.thread.visible=this.state==='drop'||(this.state==='stalk'&&this.t<0)){this.thread.position.set(this.pos.x,this.hop+this.h+.1,this.pos.z);this.thread.scale.set(1,12,1);this.thread.material.opacity=.5*clamp((1.35-this.t)/.35,0,1)}
    this.gone.value=gone;this.skin.castShadow=gone<.55;const k=dead?Math.max(0,1-this.t*2.2):1+1.4*bite;this.eyes.visible=k>.02&&gone<.3;this.eyeM.color.setRGB(1.5*k,2.0*k,.45*k)}
  // turn a bone about one of the body's own axes
  swing(b,q,ax,a){if(Math.abs(a)<1e-4)return;b.parent.updateWorldMatrix(true,false);b.parent.getWorldQuaternion(qb);vd.copy(ax).applyQuaternion(q).applyQuaternion(qb.invert());b.quaternion.premultiply(qc.setFromAxisAngle(vd,a))}
  plant(){qa.setFromAxisAngle(Y,this.yaw);for(const l of this.legs){l.t=-1;l.p.copy(l.home).applyQuaternion(qa).add(this.pos).setY(0)}}
  // hip, knee, ankle and foot lie in one upright plane; the last segment always comes down steeply
  solve(l,q){const H=l.a.getWorldPosition(this.H??=new V),up=(this.U??=new V).set(0,1,0).applyQuaternion(q),F=l.p,o=(this.O??=new V).copy(F).sub(H);o.addScaledVector(up,-o.dot(up));if(o.lengthSq()<1e-6)o.copy(l.home).applyQuaternion(q);o.normalize();const n=(this.N??=new V).crossVectors(o,up).normalize();
    const f=this.state==='dead'?this.curl:0,A=(this.A??=new V).copy(F).addScaledVector(up,.28*(1-1.2*f)).addScaledVector(o,-.15+.42*f),D=(this.D??=new V).copy(A).sub(H);let L=D.length();
    // too far or too close: tilt the last segment instead of letting the foot miss its spot
    if(!f&&(L>.765||L<.20)){const g=L>.765?1:-1;for(let k=1;k<=14&&(g>0?L>.765:L<.20);k++){const a=.49+g*k*.09;A.copy(F).addScaledVector(up,l.L3*Math.cos(a)).addScaledVector(o,-l.L3*Math.sin(a));L=D.copy(A).sub(H).length()}}
    D.divideScalar(L||1);const c=clamp(L,.14,(L1+L2)*.998);if(c!==L){A.copy(H).addScaledVector(D,c);L=c}
    const x=(L1*L1-L2*L2+L*L)/(2*L),y=Math.sqrt(Math.max(0,L1*L1-x*x)),pl=(this.P??=new V).crossVectors(n,D).normalize();if(pl.dot(up)<0)pl.negate();const K=(this.K??=new V).copy(H).addScaledVector(D,x).addScaledVector(pl,y);let pq=l.a.parent.getWorldQuaternion(this.q0??=new Q);
    const pts=[H,K,A,F],w=this.qw??=[new Q,new Q,new Q];for(let i=0;i<3;i++){va.copy(pts[i+1]).sub(pts[i]).normalize();this.basis(va,n,w[i]).multiply(l.seg[i].fix);l.seg[i].b.quaternion.copy(qb.copy(pq).invert().multiply(w[i]));pq=w[i]}}
}
