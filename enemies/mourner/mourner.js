// The Mourner: drifts at a distance, gathers cold between its hands and throws it, and slips away when he comes close. No clips: its bones are moved live.
import * as THREE from 'three';
import {clamp,wrap,damp} from '../../contract/math.js';
import * as L from '../../environment/level.js';
import {flesh} from '../shared/flesh.js';
import {moves} from '../shared/moves.js';
import {Orbs} from '../shared/orbs.js';
const V=THREE.Vector3,Q=THREE.Quaternion,X=new V(1,0,0),Y=new V(0,1,0),Z=new V(0,0,1);
// ---- every number that shapes how it fights
export const MOURNER={hp:36,takes:{cold:.25}, // takes: how much more or less it suffers from a kind of damage
  speed:2.3,turn:6,near:4.4,far:7.4,sight:9, // it likes to stand between near and far
  tell:.80,rest:1.5,lead:.55,fan:3,spread:.30, // every third time it throws three, this far apart
  orb:{speed:6.6,life:1.9,radius:.46,damage:13,type:'cold',chill:1.8},
  slip:2.7,again:5.5, // closer than this and it slips away, at most this often
  first:16,back:8};
const LEASH=19,HIGH=.10,OUT=.28,IN=.45;
const sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const va=new V,vb=new V,vc=new V,qa=new Q,qb=new Q,qc=new Q;
export class Mourner{
  constructor(gltf,o){Object.assign(this,o);this.root=new THREE.Group();this.root.add(gltf.scene);this.root.visible=false;this.scene.add(this.root);
    this.gone={value:0};this.sting={value:0};this.cold={value:0};const M=flesh(this.gone,this.sting,{roughness:.86,gain:1.5,grain:.34,cold:this.cold});this.eyeM=new THREE.MeshBasicMaterial();
    gltf.scene.traverse(m=>{if(m.isMesh){const eye=m.material.name==='mourner_eyes';m.material=eye?this.eyeM:M;m.castShadow=!eye;m.receiveShadow=!eye;m.frustumCulled=false;if(eye)this.eyes=m;else this.skin=m}});
    // every bone with how it stands at rest, parents first. E is the turn it makes away from that, in the body's own space
    this.root.updateMatrixWorld(true);this.bones=[];this.n={};gltf.scene.traverse(b=>{if(!b.isBone)return;const c=b.children.find(q=>q.isBone&&!/sleeve|robe/.test(q.name))||b.children[0],e={b,up:this.n[b.parent?.name],W:b.getWorldQuaternion(new Q),P:b.parent.getWorldQuaternion(new Q),E:new Q,dir:Y.clone()};e.dir.applyQuaternion(e.W);this.n[b.name]=e;this.bones.push(e)});
    this.robe=[];for(let i=0;i<6;i++)this.robe.push([1,2,3].map(k=>({e:this.n[`robe_${i}_${k}`],x:0,z:0,vx:0,vz:0,k,i})));
    this.pos=new V;this.vel=new V;this.push=new V;this.d=new V;this.pv=new V;this.orbs=new Orbs(this);this.state='off';this.t=this.wait=this.rest=this.hp=this.kills=this.lost=this.time=this.slipped=this.think=this.casts=this.lift=this.reach=this.side_=this.moan=0;this.max=MOURNER.hp;this.yaw=0;this.side=1;this.path=[]}
  get alive(){return this.state==='drift'||this.state==='cast'||this.state==='hit'||(this.state==='rise'&&this.t>1.1)}
  get top(){return 1.95}
  get girth(){return .42}
  get low(){return .35}
  get aimY(){return 1.2}
  say(name,more){this.bus.emit(name,{by:'mourner',pos:this.pos,...more})}
  show(on){this.root.visible=on&&this.state!=='off'&&this.state!=='wait';if(!on)this.quiet()}
  quiet(){this.orbs.clear();this.say('orb.break',{who:this})}
  wake(){if(this.state==='off'){this.state='wait';this.wait=MOURNER.first}}
  clear(){this.root.visible=false;if(this.loop){this.state='wait';this.wait=MOURNER.back}else{this.state='off';this.left(this)}}
  // between its hands, where the cold gathers
  gather(out){this.n.hand_l.b.getWorldPosition(out);this.n.hand_r.b.getWorldPosition(vc);return out.add(vc).multiplyScalar(.5).addScaledVector(Y,.10)}
  spawn(p,at){const s=at||L.spot(p,5,8);if(!s){this.wait=1;return}this.pos.set(s[0],0,s[1]);this.path=[];this.yaw=Math.atan2(p.x-this.pos.x,p.z-this.pos.z);this.vel.set(0,0,0);this.push.set(0,0,0);this.pv.set(0,0,0);this.hp=this.max;this.state='rise';this.t=0;this.gone.value=1;this.rest=.9+Math.random();this.lost=this.reach=this.casts=0;this.slipped=1.5;this.moan=2;this.side=Math.random()<.5?1:-1;for(const c of this.robe)for(const r of c)r.x=r.z=r.vx=r.vz=0;this.root.visible=true;this.say('spawn')}
  hurt(dir,amount=1,type){if(!this.alive)return false;this.hp-=amount*(MOURNER.takes[type]??1);this.sting.value=1;this.push.copy(dir).multiplyScalar(3.4);
    if(this.hp<=0){this.state='dead';this.t=0;this.kills++;this.say('orb.break',{who:this})}
    else if(this.state==='cast'&&this.t<MOURNER.tell-.2){this.say('orb.break',{who:this});this.state='hit';this.t=0;this.rest=.7}else if(this.state==='drift'){this.state='hit';this.t=0}
    const dead=this.hp<=0;this.say('damage',{to:'mourner',by:'player',dir,amount,type,dead,height:.8});if(dead)this.say('death',{to:'mourner',who:this});return true}
  // throw at where he will be: one orb, or three side by side
  release(p){const from=this.gather(new V),run=Math.hypot(p.x-from.x,p.z-from.z)/MOURNER.orb.speed,k=Math.min(run,.9)*MOURNER.lead,a=Math.atan2(p.x+this.pv_.x*k-from.x,p.z+this.pv_.z*k-from.z),n=++this.casts%MOURNER.fan===0?[-1,0,1]:[0];this.say('orb.break',{who:this});for(const i of n){const b=a+i*MOURNER.spread;this.orbs.throw(from,va.set(Math.sin(b),0,Math.cos(b)),MOURNER.orb)}}
  update(dt,p,rolling,down,real=dt){
    this.orbs.update(real,p,rolling,down);
    if(this.state==='off')return;if(this.state==='wait'){this.wait-=dt;if(this.wait<=0)this.spawn(p);return}
    moves.watch.call(this,dt,p,rolling);this.t+=dt;this.time+=dt;this.rest-=dt;this.slipped-=dt;this.sting.value*=1-damp(9,dt);
    const dx=p.x-this.pos.x,dz=p.z-this.pos.z,far=Math.hypot(dx,dz),off=wrap(Math.atan2(dx,dz)-this.yaw);let wx=0,wz=0,gone=0,arms=0,push=0,bow=0,sink=0;const face=k=>{this.yaw+=clamp(off*damp(9,dt),-MOURNER.turn*k*dt,MOURNER.turn*k*dt)};
    if(this.state==='rise'){gone=1-sm(0,1.2,this.t);sink=.5*(1-sm(0,1.5,this.t));bow=.7*(1-sm(.5,1.6,this.t));face(.6);if(this.t>=1.7){this.state='drift';this.t=0}}
    else if(this.state==='drift'||this.state==='hit'){face(1);if((this.lost=far>LEASH?this.lost+dt:0)>1.5){this.clear();return}
      if((this.moan-=dt)<0){this.moan=5+Math.random()*5;this.say('call')}
      const sees=far<MOURNER.sight&&this.clearTo(p);
      if(this.state==='hit'){bow=-.35*Math.sin(Math.PI*Math.min(1,this.t/.35));if(this.t>.35){this.state='drift';this.t=0}}
      else if(far<MOURNER.slip&&this.slipped<=0){const s=this.away(p);if(s){this.to=s;this.state='slip';this.t=0;this.say('slip')}else this.slipped=.6}
      else if(this.rest<=0&&sees&&far>1.6&&Math.abs(off)<.5&&this.turnTo.t<=0&&!down){this.state='cast';this.t=0;this.turnTo.t=.9*this.turnTo.pace;this.say('attack.start',{who:this,at:o=>this.gather(o),time:MOURNER.tell})}
      if(this.state==='drift'){let a;if(far>MOURNER.far||!sees){if((this.think-=dt)<0){this.think=.5;this.path=L.route(this.pos.x,this.pos.z,p.x,p.z)}const n=this.path.length?L.follow(this.path,this.pos.x,this.pos.z,p.x,p.z):null;a=this.heading(n?{x:n[0],z:n[1]}:p)}
        else{const to=Math.atan2(dx,dz);if((this.side_-=dt)<0){this.side_=1.6+Math.random()*2;if(Math.random()<.5)this.side*=-1}a=far<MOURNER.near?to+Math.PI-this.side*.5:to+this.side*1.5;if(!L.room(this.pos.x+Math.sin(a)*.8,this.pos.z+Math.cos(a)*.8,.4)){this.side*=-1;this.side_=1.5;a=to+this.side*1.5;if(!L.room(this.pos.x+Math.sin(a)*.8,this.pos.z+Math.cos(a)*.8,.4))a=null}}
        if(a!==null){const s=MOURNER.speed*(sees&&far>MOURNER.near?.62:1);wx=Math.sin(a)*s;wz=Math.cos(a)*s}}}
    else if(this.state==='cast'){face(1);arms=sm(0,.35,this.t);if(this.t>=MOURNER.tell){if(this.t-dt<MOURNER.tell)this.release(p);const u=this.t-MOURNER.tell;arms=1-sm(.25,.6,u);push=sm(0,.09,u)*(1-sm(.25,.6,u));if(u>.6){this.state='drift';this.t=0;this.rest=MOURNER.rest*(.8+.5*Math.random())}}}
    else if(this.state==='slip'){gone=sm(0,OUT,this.t);bow=.3*gone;if(this.t>=OUT){this.pos.set(this.to[0],0,this.to[1]);this.vel.set(0,0,0);this.push.set(0,0,0);this.pv.set(0,0,0);this.yaw=Math.atan2(p.x-this.pos.x,p.z-this.pos.z);this.state='form';this.t=0;this.slipped=MOURNER.again;this.path=[];this.say('slip.end')}}
    else if(this.state==='form'){gone=1-sm(0,IN,this.t);if(this.t>=IN){this.state='drift';this.t=0;this.rest=Math.max(this.rest,.45)}}
    else if(this.state==='dead'){bow=1.05*sm(0,.8,this.t);sink=.95*sm(.1,1.0,this.t)**1.4;gone=sm(.55,1.7,this.t);if(this.t>.7&&this.t-dt<=.7)this.say('fall');if(this.t>1.9){this.clear();return}}
    // body
    vb.set(wx,0,wz).sub(this.vel);const m=vb.length(),st=6*dt;if(m>st)vb.multiplyScalar(st/m);this.vel.add(vb);if(this.state==='cast'||this.state==='dead')this.vel.multiplyScalar(1-damp(4,dt));
    this.pos.x+=(this.vel.x+this.push.x)*dt;this.pos.z+=(this.vel.z+this.push.z)*dt;this.push.multiplyScalar(1-damp(7,dt));if(this.state!=='dead'&&this.state!=='slip')this.solids(p);
    this.root.position.set(this.pos.x,HIGH+.045*Math.sin(this.time*1.9)-sink,this.pos.z);this.root.rotation.y=this.yaw;this.pose(dt,arms,push,bow);
    this.gone.value=gone;this.skin.castShadow=gone<.55;this.eyes.visible=gone<.35;const k=1+1.6*(this.state==='cast'?Math.min(1,this.t/.5):0);this.eyeM.color.setRGB(.9*k,2.0*k,3.0*k)}
  away(p){for(let i=0;i<4;i++){const s=L.spot(p,5,7.6);if(s&&Math.hypot(s[0]-this.pos.x,s[1]-this.pos.z)>3)return s}return null}
  // turn a bone so that it points along dir (in the body's own space)
  point(n,dir,k=1){const e=this.n[n];e.E.setFromUnitVectors(e.dir,dir.normalize());if(k<1)e.E.slerp(qc.identity(),1-k)}
  pose(dt,arms,push,bow){const w=this.time,n=this.n,c=Math.cos(this.yaw),s=Math.sin(this.yaw),lx=this.vel.x*c-this.vel.z*s,lz=this.vel.x*s+this.vel.z*c; // his drift, seen from the body
    const E=(k,x,y=0,z=0)=>n[k].E.setFromAxisAngle(X,x).multiply(qa.setFromAxisAngle(Y,y)).multiply(qb.setFromAxisAngle(Z,z));
    E('hips',.05*lz+bow*.25,0,-.06*lx);E('chest',.08*lz+.02*Math.sin(w*1.5)+bow*.7-.22*arms+.42*push,0,-.09*lx);E('head',.10*lz+.03*Math.sin(w*1.1+1)+bow-.30*arms+.45*push+.10,.05*Math.sin(w*.7),-.05*lx+.03*Math.sin(w*.9));
    for(const[k,g]of[['l',1],['r',-1]]){const f=.05*Math.sin(w*1.7+g);
      // hanging with open palms, raised around the cold, thrown forward
      va.set(g*.50,-.86+f,.05).lerp(vb.set(g*.80,.30,.52),arms).lerp(vb.set(g*.42,.05,.90),push);this.point('arm_'+k,va);va.set(g*.22,-.60+f,.72).lerp(vb.set(-g*.12,.92,.42),arms).lerp(vb.set(-g*.10,.08,1),push);this.point('fore_'+k,va);va.set(g*.10,-.25+f,.95).lerp(vb.set(-g*.50,.75,.30),arms).lerp(vb.set(0,.15,1),push);this.point('hand_'+k,va);
      va.set(-.10*lx,-1,-.12-.12*lz+.3*push);this.point('sleeve_'+k,va)}
    // the robe trails behind the drift and never hangs quite still
    if(dt>0){const h=Math.min(dt,.05);for(const ch of this.robe)for(const r of ch){const tx=.085*r.k*lz+.035*r.k*Math.sin(w*1.6+r.i*1.05-r.k*.8),tz=-.085*r.k*lx+.030*r.k*Math.sin(w*1.3+r.i*2.1-r.k*.7),q=60/r.k;r.vx+=(tx-r.x)*q*h;r.vz+=(tz-r.z)*q*h;const d=Math.exp(-6*h);r.vx*=d;r.vz*=d;r.x=clamp(r.x+r.vx*h,-.9,.9);r.z=clamp(r.z+r.vz*h,-.9,.9)}}
    for(const ch of this.robe)for(const r of ch)r.e.E.setFromAxisAngle(X,r.x+bow*.15).multiply(qa.setFromAxisAngle(Z,r.z));
    for(const e of this.bones){qa.copy(e.up?e.up.E:qc.identity()).multiply(e.P).invert();e.b.quaternion.copy(qa.multiply(qb.copy(e.E).multiply(e.W)))}this.root.updateMatrixWorld(true)}
}
const{solids,heading,clearTo}=moves;Object.assign(Mourner.prototype,{solids,heading,clearTo});
