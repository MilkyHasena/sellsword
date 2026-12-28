// The Tallow King: sleeps at the altar until the rest of the crypts is quiet. He walks on feet and fists, and nothing is a clip:
// feet and fists are placed on the ground, arms and legs are solved to reach them, and his attacks move the fists somewhere else.
import * as THREE from 'three';
import {clamp,wrap,damp} from '../../contract/math.js';
import * as L from '../../environment/level.js';
import {flesh} from '../shared/flesh.js';
import {moves} from '../shared/moves.js';
import {Orbs} from '../shared/orbs.js';
const V=THREE.Vector3,Q=THREE.Quaternion,X=new V(1,0,0),Y=new V(0,1,0),Z=new V(0,0,1);
// ---- every number that shapes the fight. fixed: how long before the blow its place no longer follows him. tell: how long he shows what is coming, open: how long he is stuck afterwards
export const KING={name:'The Tallow King',hp:600,takes:{fire:.8,cold:.8},speed:1.75,turn:1.9,rest:[1.35,.85], // rest: before and after half his health
  slam:{tell:1.0,fixed:.48,hit:1.10,open:2.3,end:2.75,reach:3.7,radius:1.6,damage:18},
  wave:{speed:5.6,reach:5.6,width:.38,damage:9}, // the ring of fire that runs out from a slam once he is below half
  sweep:{tell:.70,hit:.84,end:1.75,reach:3.05,arc:1.15,damage:13},
  throw:{tell:.95,end:1.75,count:[3,5],spread:.24,orb:{speed:6.8,life:1.8,radius:.50,damage:9,type:'fire'}},
  calls:[[.66,['husk']],[.33,['husk','husk']]],
  hidden:2.5}; // seconds he puts up with someone behind a pillar before he brings his fists down anyway, with the ring of fire // at this share of his health he calls these
const sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},HIP=1.18;
const va=new V,vb=new V,vc=new V,qa=new Q,qb=new Q,qc=new Q;
export class King{
  constructor(gltf,o){Object.assign(this,o);this.root=new THREE.Group();this.root.add(gltf.scene);this.root.visible=false;this.scene.add(this.root);
    this.gone={value:0};this.sting={value:0};this.cold={value:0};const M=flesh(this.gone,this.sting,{roughness:.62,gain:1.25,grain:.30,cold:this.cold});this.glowM=new THREE.MeshBasicMaterial();
    gltf.scene.traverse(m=>{if(m.isMesh){const g=m.material.name==='king_glow';m.material=g?this.glowM:M;m.castShadow=!g;m.receiveShadow=!g;m.frustumCulled=false;if(g)this.glow=m;else this.skin=m}});
    this.root.updateMatrixWorld(true);this.bones=[];this.n={};gltf.scene.traverse(b=>{if(!b.isBone)return;const e={b,up:this.n[b.parent?.name],W:b.getWorldQuaternion(new Q),P:b.parent.getWorldQuaternion(new Q),E:new Q,at:b.getWorldPosition(new V),p0:b.position.clone()};this.n[b.name]=e;this.bones.push(e)});
    const limb=(up,low,end,g,fist)=>{const A=this.n[up],B=this.n[low],C=this.n[end];return{up:A,low:B,end:C,g,fist,s:end.slice(-1),L1:A.at.distanceTo(B.at),L2:B.at.distanceTo(C.at),d1:B.at.clone().sub(A.at).normalize(),d2:C.at.clone().sub(B.at).normalize(),home:C.at.clone(),pole:fist?new V(g*.75,.15,-.65):new V(g*.45,.1,1),p:C.at.clone(),from:new V,to:new V,t:-1,free:0}};
    this.limbs=[limb('arm_l','fore_l','fist_l',1,true),limb('thigh_r','shin_r','foot_r',-1),limb('arm_r','fore_r','fist_r',-1,true),limb('thigh_l','shin_l','foot_l',1)];this.limbs.forEach((l,i)=>l.g2=i>>1);
    this.pos=new V;this.vel=new V;this.push=new V;this.d=new V;this.mark=new V;this.orbs=new Orbs(this,12);this.max=this.hp=KING.hp;this.state='off';this.t=this.rest=this.kills=this.yaw=this.time=this.think=this.called=this.chill=0;this.pitch=this.twist=this.sink=this.bend=0;this.jaw=0;this.path=[];this.wave=null;this.last='';this.sway=0}
  get alive(){return this.state==='walk'||this.state==='slam'||this.state==='sweep'||this.state==='throw'||this.state==='roar'||(this.state==='wake'&&this.t>1.4)}
  get top(){return 2.95}
  get girth(){return .95}
  get low(){return .3}
  get aimY(){return 1.45}
  get body(){return .95} // how much room he takes up
  get big(){return this.state!=='off'&&this.state!=='dead'}
  get hurtHalf(){return this.hp<this.max*.5}
  say(name,more){this.bus.emit(name,{by:'king',pos:this.pos,...more})}
  show(on){this.root.visible=on&&this.state!=='off';if(!on)this.quiet()}
  quiet(){this.orbs.clear();this.wave=null;this.say('orb.break',{who:this})}
  // he waits here, bent over the altar steps
  sleep(at,yaw){this.pos.set(at[0],0,at[1]);this.yaw=yaw;this.vel.set(0,0,0);this.push.set(0,0,0);this.hp=this.max;this.state='sleep';this.t=0;this.called=this.hid=0;this.force=false;this.wave=null;this.gone.value=0;this.root.visible=true;this.pitch=.55;this.sink=.42;this.twist=0;this.plant()}
  wake(){}
  spawn(p){this.state='wake';this.t=0;this.rest=.5;this.roared=false;this.say('spawn')}
  clear(){this.root.visible=false;this.state='off';this.left(this)}
  plant(){qa.setFromAxisAngle(Y,this.yaw);for(const l of this.limbs){l.t=-1;l.free=0;l.p.copy(l.home).applyQuaternion(qa).add(this.pos)}}
  go(s){this.state=s;this.t=0;this.did=false}
  hurt(dir,amount=1,type){if(!this.alive)return false;this.hp-=amount*(KING.takes[type]??1);this.sting.value=.7;const dead=this.hp<=0;
    if(dead){this.hp=0;this.go('dead');this.quiet();this.vel.set(0,0,0)}
    this.say('damage',{to:'king',by:'player',dir,amount,type,dead,height:1.1});return true}
  // which attack comes next: by distance, and seldom the same one twice
  choose(far){const w={slam:far<KING.slam.reach?3:0,sweep:far<KING.sweep.reach-.2?3:0,throw:far>2.6?far>4.4?4:1.6:0};if(w[this.last])w[this.last]*=.3;let n=Math.random()*(w.slam+w.sweep+w.throw);for(const k in w)if(w[k]&&(n-=w[k])<=0)return k;return null}
  update(dt,p,rolling,down,real=dt){this.orbs.update(real,p,rolling,down);if(this.wave)this.ripple(real,p,rolling||down);if(this.state==='off')return;
    this.time+=dt;this.t+=dt;this.rest-=dt;this.sting.value*=1-damp(9,dt);moves.watch.call(this,dt,p,rolling);
    const dx=p.x-this.pos.x,dz=p.z-this.pos.z,far=Math.hypot(dx,dz),off=wrap(Math.atan2(dx,dz)-this.yaw),t=this.t,face=k=>{this.yaw+=clamp(off*damp(7,dt),-KING.turn*k*dt,KING.turn*k*dt)};
    let sp=0,pitch=.04*Math.sin(this.time*1.3),twist=0,sink=.03*Math.sin(this.time*1.3),jaw=.08+.05*Math.sin(this.time*1.3),gone=0,quick=6;const pose={}; // pose: where a fist should be, in his own space, while it is not walking
    const hit=(amount,type)=>{this.did=true;this.say('attack.hit',{to:'player',amount,type,dir:this.d.set(dx/(far||1),0,dz/(far||1))})};
    if(this.state==='sleep'){pitch=.55+.02*Math.sin(this.time*.9);sink=.42;jaw=.02}
    else if(this.state==='wake'){const u=sm(.2,1.5,t);pitch=.55*(1-u)-.42*sm(1.2,1.6,t)*(1-sm(2.5,3,t));sink=.42*(1-u);jaw=.06+.6*sm(1.35,1.6,t)*(1-sm(2.5,2.9,t));face(.7);if(t>1.45&&!this.roared){this.roared=true;this.say('roar')}if(t>3)this.go('walk')}
    else if(this.state==='walk'){const next=KING.calls[this.called];
      if(next&&this.hp<this.max*next[0]&&!down){this.go('roar');this.roared=false}
      else{face(1);if((this.think-=dt)<0){this.think=.4;this.path=this.clearTo(p)?[]:L.route(this.pos.x,this.pos.z,p.x,p.z,.8)}
        const n=this.path.length?L.follow(this.path,this.pos.x,this.pos.z,p.x,p.z,.75):null,a=n?Math.atan2(n[0]-this.pos.x,n[1]-this.pos.z):Math.atan2(dx,dz);if(n)this.yaw+=clamp(wrap(a-this.yaw)*damp(6,dt),-KING.turn*dt,KING.turn*dt);
        if(far>1.9||n)sp=KING.speed*(this.hurtHalf?1.25:1)*clamp(1.2-Math.abs(wrap(a-this.yaw)),.1,1);
        const sees=this.clearTo(p);this.hid=sees?0:(this.hid||0)+dt;
        if(this.hid>KING.hidden&&far<5.4&&!down&&Math.abs(off)<.7){this.hid=0;this.last='slam';this.go('slam');this.force=true;this.say('attack.start',{who:this,what:'slam',time:KING.slam.tell})}
        else if(this.rest<=0&&!down&&Math.abs(off)<.55&&sees){const k=this.choose(far);if(k){this.last=k;this.go(k);this.turnTo.t=Math.max(this.turnTo.t,1.1);this.arm=off>0?0:2;this.say('attack.start',{who:this,what:k,time:KING[k].tell})}else this.rest=.2}}}
    else if(this.state==='slam'){const S=KING.slam,up=sm(0,.55,t)*(1-sm(S.tell,S.hit,t)),dn=sm(S.tell,S.hit,t),back=sm(S.open,S.end,t);
      if(t<S.tell-S.fixed){face(1.6);const k=clamp(Math.hypot(dx+this.pv_.x*.25,dz+this.pv_.z*.25),1.5,2.5),a=this.yaw+clamp(off,-.3,.3);this.mark.set(this.pos.x+Math.sin(a)*k,0,this.pos.z+Math.cos(a)*k)}
      if(t>=S.tell-S.fixed&&t-dt<S.tell-S.fixed)this.say('slam.mark',{pos:this.mark,radius:S.radius,time:S.hit-t});
      pitch=-.50*up+.52*dn*(1-back);sink=-.10*up+.34*dn*(1-back);jaw=.1+.45*up;quick=t<S.tell?7:34;this.root.updateMatrixWorld();const m=this.root.worldToLocal(vc.copy(this.mark));for(const i of[0,2]){const g=i?-1:1;pose[i]=t<S.tell?new V(g*.50,3.05,.20):new V(m.x+g*.24,.20,m.z);if(back>.2)delete pose[i]}
      if(t>=S.hit&&t-dt<S.hit){this.say('slam.hit',{pos:this.mark,radius:S.radius});const d=Math.hypot(p.x-this.mark.x,p.z-this.mark.z);if(d<S.radius+.1&&!rolling&&!down)hit(S.damage,'physical');if(this.hurtHalf||this.force){this.force=false;this.wave={x:this.mark.x,z:this.mark.z,r:S.radius*.6,hit:this.did};this.say('slam.wave',{pos:this.mark,speed:KING.wave.speed,reach:KING.wave.reach,from:S.radius*.6})}}
      if(t>=S.end)this.done()}
    else if(this.state==='sweep'){const S=KING.sweep,i=this.arm,g=i?-1:1,wind=sm(0,.5,t)*(1-sm(S.tell,S.hit+.10,t)),go=sm(S.tell,S.hit+.12,t),back=sm(S.hit+.35,S.end,t);if(t<S.tell-.12)face(1.8);
      twist=g*(.75*wind-.85*go*(1-back));pitch=.10*wind+.22*go*(1-back);sink=.10*go*(1-back);jaw=.1+.3*go*(1-back);quick=t<S.tell?8:26;const a=g*(1.75-2.75*go);if(back<.35)pose[i]=new V(Math.sin(a)*1.75,.95-.35*go,Math.cos(a)*1.75);
      if(t>=S.tell&&t-dt<S.tell)this.say('attack.dash');if(t>=S.hit&&!this.did&&t<S.hit+.14&&far<S.reach&&Math.abs(off)<S.arc&&!rolling&&!down)hit(S.damage,'physical');if(t>=S.end)this.done()}
    else if(this.state==='throw'){const S=KING.throw,wind=sm(0,.6,t)*(1-sm(S.tell-.08,S.tell+.05,t)),go=sm(S.tell-.08,S.tell+.05,t)*(1-sm(S.tell+.3,S.end,t));if(t<S.tell)face(1.6);twist=-(.65*wind-.55*go);pitch=-.22*wind+.25*go;jaw=.1+.4*go;quick=t<S.tell-.08?7:24;if(t<S.tell+.35)pose[2]=t<S.tell-.08?new V(-1.15,2.35,-.55):new V(-.35,1.55,1.45);
      if(t>=S.tell&&t-dt<S.tell){const from=this.limbs[2].p.clone().setY(1.6),n=S.count[this.hurtHalf?1:0],k=Math.min(far/S.orb.speed,.8)*.5,a=Math.atan2(p.x+this.pv_.x*k-from.x,p.z+this.pv_.z*k-from.z);for(let i=0;i<n;i++){const b=a+(i-(n-1)/2)*S.spread;this.orbs.throw(from,va.set(Math.sin(b),0,Math.cos(b)),S.orb)}}
      if(t>=S.end)this.done()}
    else if(this.state==='roar'){pitch=-.45*sm(0,.4,t)*(1-sm(1.3,1.8,t));jaw=.08+.62*sm(.2,.45,t)*(1-sm(1.3,1.7,t));sink=-.06*sm(0,.4,t)*(1-sm(1.3,1.8,t));if(t>.4&&!this.roared){this.roared=true;this.say('roar');const c=KING.calls[this.called++];for(const k of c[1]){const s=L.spot(p,3,5.5);if(s)this.summon(k,s,p)}}if(t>=1.8)this.done(.4)}
    else if(this.state==='dead'){pitch=-.35*sm(0,.35,t)*(1-sm(.5,1.2,t))+1.0*sm(.5,1.4,t);sink=.82*sm(.45,1.35,t)**1.6;twist=.35*sm(.2,1.3,t);jaw=.7*sm(0,.3,t)*(1-sm(1,1.6,t));gone=sm(1.7,3.4,t);if(t>1.2&&t-dt<=1.2)this.say('fall');if(t>1.8&&t-dt<=1.8){this.kills++;this.say('death',{to:'king',who:this})}if(t>3.6){this.clear();return}}
    // body
    const a=this.path.length?Math.atan2(this.path[0][0]-this.pos.x,this.path[0][1]-this.pos.z):this.yaw,wx=Math.sin(a)*sp,wz=Math.cos(a)*sp,k=damp(5,dt);this.vel.x+=(wx-this.vel.x)*k;this.vel.z+=(wz-this.vel.z)*k;this.pos.x+=this.vel.x*dt;this.pos.z+=this.vel.z*dt;if(this.state!=='dead'&&this.state!=='sleep')this.solids();
    const e=damp(quick,dt);this.pitch+=(pitch-this.pitch)*e;this.twist+=(twist-this.twist)*e;this.sink+=(sink-this.sink)*e;this.jaw+=(jaw-this.jaw)*damp(14,dt);
    this.root.position.set(this.pos.x,-this.sink,this.pos.z);this.root.rotation.y=this.yaw;this.step(dt,pose,quick);this.pose(dt,off,p);
    this.gone.value=gone;this.skin.castShadow=gone<.55;const lit=this.state==='dead'?1-sm(.6,1.5,t):this.state==='sleep'?.42:this.state==='wake'?.42+.58*sm(.4,1.5,t):1,fl=(1+.10*Math.sin(this.time*13)+.07*Math.sin(this.time*23))*lit*(this.hurtHalf?1.35:1);this.glow.visible=lit>.03&&gone<.4;this.glowM.color.setRGB(3.4*fl,1.45*fl,.36*fl)}
  done(rest){this.go('walk');this.rest=rest??KING.rest[this.hurtHalf?1:0]*(.8+.5*Math.random())}
  // the ring of fire: rolled through or outrun, it does nothing
  ripple(dt,p,safe){const w=this.wave,W=KING.wave;w.r+=W.speed*dt;if(!w.hit&&!safe&&Math.abs(Math.hypot(p.x-w.x,p.z-w.z)-w.r)<W.width){w.hit=true;const dx=p.x-w.x,dz=p.z-w.z,l=Math.hypot(dx,dz)||1;this.say('attack.hit',{to:'player',amount:W.damage,type:'fire',dir:va.set(dx/l,0,dz/l)})}if(w.r>W.reach)this.wave=null}
  solids(){for(let n=0;n<2;n++)for(const[x,z,r]of this.COLS){const dx=this.pos.x-x,dz=this.pos.z-z,d=Math.hypot(dx,dz),m=r+.62;if(d<m&&d>1e-5){this.pos.x=x+dx/d*m;this.pos.z=z+dz/d*m}}L.bound(this.pos)}
  clearTo(p){const ax=this.pos.x,az=this.pos.z,dx=p.x-ax,dz=p.z-az,l=dx*dx+dz*dz;for(const[x,z,r]of this.COLS){const t=clamp(((x-ax)*dx+(z-az)*dz)/l,0,1);if(t>.02&&t<.98&&Math.hypot(ax+dx*t-x,az+dz*t-z)<r+.45)return false}return L.level_ground(ax,az,p.x,p.z)}
  // feet and fists: each stays where it was put until its place has moved too far away. Two sets of two take turns
  step(dt,pose,quick){qa.setFromAxisAngle(Y,this.yaw);const busy=[0,0],sp=this.vel.length();for(const l of this.limbs)if(l.t>=0)busy[l.g2]++;
    this.root.updateMatrixWorld(true);this.limbs.forEach((l,i)=>{const h=va.copy(l.home).applyQuaternion(qa).add(this.pos),want=pose[i];
      if(want){l.t=-1;l.free=1;vb.copy(want);vb.y+=this.sink;this.root.localToWorld(vb);l.p.lerp(vb,damp(quick*1.15,dt));return}
      if(l.free){l.free=0;l.t=0;l.d=.38;l.from.copy(l.p);busy[l.g2]++}
      if(l.t>=0){l.t+=dt/l.d;l.to.set(h.x+this.vel.x*l.d*.8,h.y,h.z+this.vel.z*l.d*.8);const k=clamp(l.t,0,1),e=k*k*(3-2*k);l.p.lerpVectors(l.from,l.to,e);l.p.y+=(l.fist?.26:.20)*Math.sin(Math.PI*k);if(l.t>=1){l.t=-1;l.p.y=l.home.y;if(this.state!=='dead')this.say('step',{pos:l.p,fist:l.fist})}}
      else{l.p.y=l.home.y;const e=Math.hypot(l.p.x-h.x,l.p.z-h.z);if(this.state!=='dead'&&this.state!=='sleep'&&((e>.34&&!busy[1-l.g2])||e>.85)){l.t=0;l.d=clamp(.46-.07*sp,.30,.46);l.from.copy(l.p);busy[l.g2]++}}})}
  pose(dt,off,p){const n=this.n,E=(k,x,y=0,z=0)=>n[k].E.setFromAxisAngle(Y,y).multiply(qb.setFromAxisAngle(X,x)).multiply(qc.setFromAxisAngle(Z,z)),w=this.time,P=this.pitch,lz=this.vel.length(),look=this.state==='sleep'||this.state==='dead'?0:clamp(off,-.9,.9);
    this.bend+=((this.state==='sleep'?.5:0)-this.bend)*damp(4,dt);
    E('hips',P*.40,this.twist*.30,.03*Math.sin(w*1.1));E('chest',P,this.twist,.02*Math.sin(w*1.1+1));E('head',P*.35+this.bend+.05*Math.sin(w*1.3+.6),this.twist*.4+look*.75);n.jaw.E.copy(n.head.E).multiply(qb.setFromAxisAngle(X,this.jaw));
    this.sway+=(lz-this.sway)*damp(3,dt);E('shroud_b',P*.15+.16*this.sway+.04*Math.sin(w*1.7),this.twist*.2,.03*Math.sin(w*1.2));E('shroud_f',P*.10+.08*this.sway+.05*Math.sin(w*1.5+1),this.twist*.2,.03*Math.sin(w*1.4));E('cowl',P*.55+.13*this.sway+.04*Math.sin(w*1.4+2),this.twist*.7,.025*Math.sin(w*1.3));
    const set=e=>{qa.copy(e.up?e.up.E:qc.identity()).multiply(e.P).invert();e.b.quaternion.copy(qa.multiply(qb.copy(e.E).multiply(e.W)))};
    for(const e of this.bones)if(!/^(arm|fore|fist|thigh|shin|foot)/.test(e.b.name))set(e);this.root.updateMatrixWorld(true);
    // arms and legs: two bones that reach from shoulder or hip to where the fist or foot is
    for(const l of this.limbs){const S=this.root.worldToLocal(l.up.b.getWorldPosition(this.S_??=new V)),T=this.root.worldToLocal((this.T_??=new V).copy(l.p)),D=(this.D_??=new V).copy(T).sub(S),L_=clamp(D.length(),.25,(l.L1+l.L2)*.995);D.normalize();const x=(l.L1*l.L1-l.L2*l.L2+L_*L_)/(2*L_),y=Math.sqrt(Math.max(0,l.L1*l.L1-x*x)),o=(this.O_??=new V).copy(l.pole);if(l.fist&&l.p.y>1.6)o.set(l.g*.9,-.2,-.25);o.addScaledVector(D,-o.dot(D)).normalize();
      const K=(this.K_??=new V).copy(D).multiplyScalar(x).addScaledVector(o,y),d2=(this.d2_??=new V).copy(D).multiplyScalar(L_).sub(K).normalize();l.up.E.setFromUnitVectors(l.d1,K.normalize());l.low.E.setFromUnitVectors(l.d2,d2);const up=clamp((l.p.y-l.home.y)/.7,0,1);l.end.E.identity().slerp(l.low.E,l.fist?up:0);set(l.up);set(l.low);set(l.end)}
    this.root.updateMatrixWorld(true)}
}
