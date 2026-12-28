// Character rig at runtime: clip blending, aim twist, foot locking and cloth-bone physics.
import * as THREE from 'three';
import {clamp,wrap,damp} from '../../contract/math.js';
import {gait,jog,SPRINT,WALK_PACE} from './gaits.js';
const V=THREE.Vector3,Q=THREE.Quaternion,UP=new V(0,1,0),AY=new V(0,1,0);
const sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
export const DIRS=['F','FL','L','BL','B','BR','R','FR'];
const mix=(a,b,k)=>a+(b-a)*k;
const tv=new V,tv2=new V,tv3=new V,tv4=new V,tq=new Q,tq2=new Q,tq3=new Q;

// on his back: across the shoulders, the stock by his right one
const BACK={at:[-.10,1.45,-.225],axes:[[0,0,1],[.55,-.83,0],[.83,.55,0]]},M1=new THREE.Matrix4();
const ARMS=/^(clavicle|upperarm|lowerarm|hand|thumb|index|middle|ring|pinky)_.*quaternion$/;
export class Rig{
  constructor(gltf){
    this.root=new THREE.Group();this.model=gltf.scene;this.root.add(this.model);
    this.b={};this.model.traverse(o=>{if(o.isBone)this.b[o.name]=o});
    this.mixer=new THREE.AnimationMixer(this.model);this.act={};
    for(const c of gltf.animations){if(/^(Cast|Arms)_/.test(c.name))c.tracks=c.tracks.filter(t=>ARMS.test(t.name));const a=this.mixer.clipAction(c);a.play();a.setEffectiveWeight(0);a.paused=false;this.act[c.name]=a}
    this.over=null; // {clip, time, k}: an arms-only clip laid over the rest, k from 0 to 1
    this.walk=DIRS.map(d=>this.act['Walk_'+d]);this.jogs=DIRS.map(d=>this.act['Jog_'+d]);this.run=0;this.stance=.61;this.jogK=1;this.sprintK=1;
    this.phase=0;this.move=0;this.idleT=0;this.twist=0;this.headTwist=0;this.pitch=0;this.drop=0;
    this.feet=['l','r'].map((s,i)=>({s,off:i*.5,th:this.b['thigh_'+s],ca:this.b['calf_'+s],ft:this.b['foot_'+s],ba:this.b['ball_'+s],corr:new V,yaw:0,lock:new V,lockYaw:0,held:false,step:-1,from:new V,fromYaw:0,land:0}));
    // a second way to carry his arms ('Arms_' clips), laid over any gait; and the crossbow, in his hand (0) or on his back (1)
    this.hands=0;this.handsTo=0;this.sling=0;this.slingTo=0;const w=this.b.weapon;this.held={p:w.position.clone(),q:w.quaternion.clone()};
    this.root.updateMatrixWorld(true);this.onBack=this.b.spine_03.matrixWorld.clone().invert().multiply(new THREE.Matrix4().makeBasis(...BACK.axes.map(a=>new V(...a).normalize())).setPosition(...BACK.at));
    this.initCloth();
  }
  // hang the crossbow where it belongs, once the chest is in place
  carry(dt){const w=this.b.weapon;if(!this.sling&&!this.slingTo)return;this.sling=clamp(this.sling+(this.slingTo?dt:-dt)/.09,0,1);w.position.copy(this.held.p);w.quaternion.copy(this.held.q);
    if(this.sling){M1.copy(w.parent.matrixWorld).invert().multiply(this.b.spine_03.matrixWorld).multiply(this.onBack).decompose(tv,tq,tv2);const k=sm(0,1,this.sling);w.position.lerp(tv,k);w.quaternion.slerp(tq,k)}w.updateMatrixWorld(true)}
  // straight into a way of carrying things, with no movement in between
  settleHands(){this.hands=this.handsTo;this.sling=this.slingTo||(this.sling?1e-6:0)}
  clear(){for(const k in this.act)this.act[k].setEffectiveWeight(0)}
  // Sample a weighted set of clips at explicit times; everything is phase driven, so the mixer never free-runs.
  // the fall, taking over from whatever he was doing
  fall(t){const a=this.act.Death,k=clamp(t/.10,0,1);this.over=null;this.drop=0;this.handsK=Math.max(0,1-k);if(!t||!this.from)this.from=this.last;this.sample([...(k<1?this.from.map(([a,t,w])=>[a,t,w*(1-k)]):[]),[a,Math.min(t,a.getClip().duration-1e-3),k+1e-4]]);if(k>=1)this.from=null}
  sample(list){this.clear();if(!list.some(l=>l[0]===this.act.Death)){this.last=list;this.from=null}let s=0;for(const l of list)s+=l[2];for(const[a,t,w]of list){a.setEffectiveWeight(w/s);a.time=t}
    const o=this.over,h=Math.min(this.hands*(this.handsK??1),.9998);if(h>.001&&this.arms)for(const[n,u,w]of this.arms){const a=this.act['Arms_'+n];if(w<=0)continue;a.setEffectiveWeight(w*h/(1-h));a.time=u*(a.getClip().duration-1e-3)}
    if(o&&o.k>.001){const a=this.act[o.clip];a.setEffectiveWeight(Math.min(o.k,.9998)/(1-Math.min(o.k,.9998))/(1-(h>.001&&this.arms?h:0)));a.time=Math.min(o.time,a.getClip().duration-1e-3)}
    this.mixer.update(0);this.model.updateMatrixWorld(true)}
  locomotion(dt,speed,phi,rollT,rollW){
    const g=gait(phi),j=jog(phi),r=speed/g.v,w=clamp(r*1.7,0,1);this.move=w;
    // which gait he is in follows from how fast he is really going: 0 walk, 1 jog, 2 sprint
    const s0=g.v*WALK_PACE,s1=Math.max(s0+.3,j.v*this.jogK),s2=Math.max(s1+.5,SPRINT.v*this.sprintK),want=speed<=s0?0:speed<=s1?(speed-s0)/(s1-s0):1+Math.min(1,(speed-s1)/(s2-s1))*sm(.25,.8,Math.cos(phi));this.run+=(want-this.run)*damp(16,dt);
    const a=clamp(this.run,0,1),b=clamp(this.run-1,0,1);this.stance=mix(mix(.61,j.ds,a),SPRINT.ds,b);const L=mix(mix(g.v*g.T,j.v*j.T,a),SPRINT.v*SPRINT.T,b);
    if(w>.001)this.phase=(this.phase+dt*speed/Math.max(w,.05)/L)%1;
    this.idleT=(this.idleT+dt)%this.act.Idle.getClip().duration;
    const x=((phi/(Math.PI/4))%8+8)%8,i=Math.floor(x)%8,f=x-Math.floor(x),C=[],k=1-rollW;
    const we=w*w*(3-2*w);
    if(we<1)C.push([this.act.Idle,this.idleT,(1-we)*k+1e-5]);
    const pair=(set,q)=>{if(q<.002)return;const m=set[i],n=set[(i+1)%8];C.push([m,this.phase*m.getClip().duration,we*(1-f)*k*q+1e-6],[n,this.phase*n.getClip().duration,we*f*k*q+1e-6])};
    if(we>0){pair(this.walk,1-a);pair(this.jogs,a*(1-b));if(b>.002){const q=this.act.Sprint;C.push([q,this.phase*q.getClip().duration,we*k*b])}}
    this.hands+=(this.handsTo-this.hands)*damp(18,dt);if(Math.abs(this.handsTo-this.hands)<.002)this.hands=this.handsTo;this.handsK=k;
    if(this.hands)this.arms=[['Idle',this.idleT/this.act.Idle.getClip().duration,1-we],['Walk',this.phase,we*(1-a)],['Jog',this.phase,we*a*(1-b)],['Sprint',this.phase,we*b]];
    if(rollW>0){const a=this.act.Dodge_Roll;C.push([a,Math.min(rollT,a.getClip().duration-1e-3),rollW])}
    this.sample(C)
  }
  yawBone(b,a){ // rotate a bone about the world up axis, keeping its joint in place
    b.parent.getWorldQuaternion(tq);tq2.setFromAxisAngle(UP,a);tq3.copy(tq).invert().multiply(tq2).multiply(tq);b.quaternion.premultiply(tq3);b.updateMatrixWorld(true)}
  // Tilt the trunk along a world-space lean vector (length = angle in radians); the head stays closer to level.
  tilt(b,l,a){if(Math.abs(a)<1e-4)return;b.parent.getWorldQuaternion(tq);tq2.setFromAxisAngle(tv.set(l.z,0,-l.x).normalize(),a);tq3.copy(tq).invert().multiply(tq2).multiply(tq);b.quaternion.premultiply(tq3);b.updateMatrixWorld(true)}
  lean(l,w){const a=l.length()*w,b=this.b;this.tilt(b.spine_01,l,a*.6);this.tilt(b.spine_02,l,a*.4);this.tilt(b.neck_01,l,-a*.45)}
  // where a socket from contract/sockets.json is right now
  socket(name,out){const s=this.sockets[name],b=this.b[s.bone];return b.localToWorld(out.fromArray(s.offset||[0,0,0]))}
  // how what he wears on his back moves: weight and air drag, or nothing for the light scarf
  hang(o){const c=this.chains[this.coat.length];this.light??={grav:c.grav,drag:c.drag,k:c.k};Object.assign(c,this.light,o)}
  reset(){this.fresh=true;for(const f of this.feet){f.held=false;f.step=-1;f.corr.set(0,0,0);f.yaw=0}}
  plant(){for(const f of this.feet){f.held=false;f.step=-1}}
  aim(torso,head,pitch,w){
    const b=this.b;torso*=w;head*=w;
    this.yawBone(b.spine_01,torso*.34);this.yawBone(b.spine_02,torso*.34);this.yawBone(b.spine_03,torso*.32);
    if(Math.abs(pitch*w)>1e-4){ // tip the chest toward nearer targets, about the axis across the aim
      b.spine_02.parent.getWorldQuaternion(tq);const y=this.root.rotation.y+torso;tv.set(Math.cos(y),0,-Math.sin(y));tq2.setFromAxisAngle(tv,pitch*w);tq3.copy(tq).invert().multiply(tq2).multiply(tq);b.spine_02.quaternion.premultiply(tq3);b.spine_02.updateMatrixWorld(true)}
    this.yawBone(b.neck_01,(head-torso)*.45);this.yawBone(b.head,(head-torso)*.55)}
  // Keep planted feet still in the world. While standing, feet that drift too far take a step.
  footLock(dt,yaw,on,onStep){
    const moving=this.move>.45;let need=0;
    for(const f of this.feet){
      f.ba.getWorldPosition(f.B??=new V);f.ft.getWorldPosition(f.A??=new V);f.lift=0;
      if(on==='push'||on==='land'){ // roll take-off and landing: a foot that is down stays down until it runs out of reach
        f.step=-1;const down=on==='push'||f.B.y<.075;
        if(down&&!f.held&&!f.spent){f.held=true;if(on==='push'&&f.last)f.lock.copy(f.last);else f.lock.copy(f.B).add(f.corr);f.lockYaw=yaw+f.yaw;if(on==='land')onStep?.(f.lock,f.s)}
        if(f.held){tv.copy(f.lock).sub(f.B);tv.y=0;const dy=wrap(f.lockYaw-yaw);if(tv.length()>.34||Math.abs(dy)>1.1){f.held=false;f.spent=true}else{f.corr.copy(tv);f.yaw=dy}}
        if(!f.held){const k=1-damp(16,dt);f.corr.multiplyScalar(k);f.yaw*=k}continue}
      f.spent=false;if(!on){f.held=false;f.step=-1;f.corr.multiplyScalar(1-damp(20,dt));f.yaw*=1-damp(20,dt);continue}
      if(moving){
        f.step=-1;const u=(this.phase+f.off)%1,c=u>.015&&u<this.stance-.03;
        if(c){if(!f.held){f.held=true;f.lock.copy(f.B).add(f.corr);f.lockYaw=yaw+f.yaw;if(u<.2)onStep?.(f.lock,f.s)}
          tv.copy(f.lock).sub(f.B);tv.y=0;const dy=wrap(f.lockYaw-yaw);
          if(tv.length()>.26||Math.abs(dy)>.8)f.held=false;else{f.corr.copy(tv);f.yaw=dy}}
        else{f.held=false}
        if(!f.held){const k=1-damp(13,dt);f.corr.multiplyScalar(k);f.yaw*=k}
      }else{
        if(!f.held&&f.step<0){f.held=true;f.lock.copy(f.B).add(f.corr);f.lockYaw=yaw+f.yaw}
        if(f.step>=0){ // stepping to the ideal spot
          f.step+=dt/.27;const k=sm(0,1,f.step);tv.lerpVectors(f.from,f.B,k);f.corr.copy(tv).sub(f.B);f.corr.y=0;f.yaw=wrap(f.fromYaw-yaw)*(1-k);f.lift=.075*Math.sin(Math.PI*clamp(f.step,0,1));
          if(f.step>=1){f.step=-1;f.held=true;f.lock.copy(f.B);f.lockYaw=yaw;f.corr.set(0,0,0);f.yaw=0;onStep?.(f.lock,f.s)}
        }else{tv.copy(f.lock).sub(f.B);tv.y=0;f.corr.copy(tv);f.yaw=wrap(f.lockYaw-yaw);f.err=tv.length()/.15+Math.abs(f.yaw)/.5}
      }
    }
    if(on===true&&!moving){const[a,b]=this.feet;if(a.step<0&&b.step<0){const f=(a.err||0)>(b.err||0)?a:b;if(f.err>1){f.step=0;f.held=false;f.from.copy(f.lock);f.fromYaw=f.lockYaw;f.err=0}}}
    // lower the hips a little if a corrected foot would be out of reach
    const p=this.b.pelvis;for(const f of this.feet){f.th.getWorldPosition(tv);tv2.copy(f.A).add(f.corr);f.L1??=f.ca.position.length();f.L2??=f.ft.position.length();const mx=(f.L1+f.L2)*.992,h=Math.hypot(tv2.x-tv.x,tv2.z-tv.z),v=tv.y-tv2.y-f.lift;need=Math.max(need,v-Math.sqrt(Math.max(.01,mx*mx-h*h)))}
    if(!on)need=0;need=Math.min(Math.max(need,0)+(on?this.sink||0:0),.2);this.drop+=(need-this.drop)*damp(need>this.drop?30:9,dt);
    if(this.drop>1e-4){p.getWorldPosition(tv);tv.y-=this.drop;p.parent.worldToLocal(tv);p.position.copy(tv);p.updateMatrixWorld(true)}
    for(const f of this.feet)(f.last??=new V).copy(f.B).add(f.corr);
    for(const f of this.feet)if(f.corr.lengthSq()>1e-7||Math.abs(f.yaw)>1e-4||f.lift||this.drop>1e-4)this.legIK(f)
  }
  setW(b,q){b.parent.getWorldQuaternion(tq3);b.quaternion.copy(tq3.invert().multiply(q))}
  legIK(f){
    const H=f.th.getWorldPosition(new V),K=f.ca.getWorldPosition(new V),Fq=f.ft.getWorldQuaternion(new Q),yq=new Q().setFromAxisAngle(UP,f.yaw);
    const T=f.A.clone().sub(f.B).applyQuaternion(yq).add(f.B).add(f.corr);T.y=f.A.y+f.lift;
    const d=T.clone().sub(H),L=Math.min(d.length(),(f.L1+f.L2)*.9985);d.normalize();
    const pole=K.clone().sub(H);pole.applyQuaternion(tq.setFromAxisAngle(UP,f.yaw*.6));pole.addScaledVector(d,-pole.dot(d));if(pole.lengthSq()<1e-5){pole.set(0,0,1).applyQuaternion(this.root.quaternion)}pole.normalize();
    const x=(f.L1*f.L1-f.L2*f.L2+L*L)/(2*L),y=Math.sqrt(Math.max(0,f.L1*f.L1-x*x)),K2=H.clone().addScaledVector(d,x).addScaledVector(pole,y),T2=H.clone().addScaledVector(d,L);
    const q=f.th.getWorldQuaternion(new Q);tq2.setFromUnitVectors(tv.copy(K).sub(H).normalize(),tv2.copy(K2).sub(H).normalize());this.setW(f.th,tq2.multiply(q));f.th.updateMatrixWorld(true);
    f.ft.getWorldPosition(tv3);f.ca.getWorldPosition(tv4);f.ca.getWorldQuaternion(q);tq2.setFromUnitVectors(tv.copy(tv3).sub(tv4).normalize(),tv2.copy(T2).sub(tv4).normalize());this.setW(f.ca,tq2.multiply(q));f.ca.updateMatrixWorld(true);
    this.setW(f.ft,yq.multiply(Fq));f.ft.updateMatrixWorld(true)
  }
  // ---- cloth bones: small spring chains with leg and ground collision
  initCloth(){
    const b=this.b,mk=(pre,n,o)=>{const j=[];for(let i=1;i<=n;i++){const k=n>1?`${pre}_0${i}`:pre;j.push({b:b[k],q0:b[k].quaternion.clone()})}
      j.forEach((e,i)=>{e.len=i<n-1?j[i+1].b.position.length():(n>1?e.b.position.length():.12);e.p=new V;e.v=new V;e.rest=new V});return{j,...o}};
    const c={k:78,drag:4.2,grav:6,leg:1,bend:.10,lim:.93,lim0:.70};this.names=['fl','sl','bl','kl','kr','br','sr','fr'];
    this.coat=this.names.map(n=>mk('coat_'+n,4,c));this.chains=[...this.coat,mk('scarf',4,{k:26,drag:3.2,grav:6,back:1,bend:.05,lim:.80,lim0:.1}),mk('pouch_l',1,{k:420,drag:7,grav:3,lim0:.9}),mk('pouch_r',1,{k:420,drag:7,grav:3,lim0:.9}),mk('satchel',1,{k:520,drag:8,grav:3,lim0:.93})];
    this.root.updateMatrixWorld(true);for(const ch of this.chains)for(const e of ch.j){e.b.getWorldQuaternion(tq);e.b.getWorldPosition(tv);e.p.copy(AY).applyQuaternion(tq).multiplyScalar(e.len).add(tv)}
    this.pairs=[];const ad=(a,b,from)=>{for(let i=from;i<4;i++){const A=this.coat[a].j[i],B=this.coat[b].j[i];this.pairs.push([A,B,A.p.distanceTo(B.p)])}};
    [[0,1],[1,2],[2,3],[4,5],[5,6],[6,7]].forEach(([a,b])=>ad(a,b,0));this.pairs.push([this.coat[3].j[0],this.coat[4].j[0],this.coat[3].j[0].p.distanceTo(this.coat[4].j[0].p)]);
    this.cap=[['thigh_l','calf_l',.128,.104],['thigh_r','calf_r',.128,.104],['calf_l','foot_l',.098,.088],['calf_r','foot_r',.098,.088]].map(([a,c,r0,r1])=>({a:b[a],c:b[c],A:new V,C:new V,r0,r1}));this.acc=0;this.fresh=true;this.wind=0}
  collide(p,extra=0){for(const c of this.cap){tv3.copy(c.C).sub(c.A);const t=clamp(tv4.copy(p).sub(c.A).dot(tv3)/tv3.lengthSq(),0,1),r=c.r0+(c.r1-c.r0)*t+extra;tv3.multiplyScalar(t).add(c.A);tv4.copy(p).sub(tv3);const d=tv4.length();if(d<r&&d>1e-5)p.addScaledVector(tv4,(r-d)/d*.55)}if(p.y<.035)p.y=.035}
  // If a coat joint has slipped past a leg, to the far side from where it hangs at rest, draw it back.
  unhook(e){for(const c of this.cap){tv3.copy(c.C).sub(c.A);const l=tv3.lengthSq(),t=clamp(tv4.copy(e.p).sub(c.A).dot(tv3)/l,0,1);tv3.multiplyScalar(t).add(c.A);const ax=e.p.x-tv3.x,az=e.p.z-tv3.z,bx=e.rest.x-tv3.x,bz=e.rest.z-tv3.z;if(Math.hypot(ax,az)<.24&&ax*bx+az*bz<0){e.p.lerp(e.rest,.12);return}}}
  cloth(dt,on=true){
    this.carry(dt);
    for(const ch of this.chains)for(const e of ch.j)e.b.quaternion.copy(e.q0);
    this.b.pelvis.updateMatrixWorld(true);this.b.spine_03.updateMatrixWorld(true);if(!on){this.fresh=true;return}
    for(const c of this.cap){c.a.getWorldPosition(c.A);c.c.getWorldPosition(c.C)}
    // rest targets for this frame
    for(const ch of this.chains)for(const e of ch.j){e.b.getWorldPosition(tv);e.b.getWorldQuaternion(tq);e.rest.copy(AY).applyQuaternion(tq).multiplyScalar(e.len).add(tv);if(this.fresh){e.s=null;e.p.copy(e.rest);e.v.set(0,0,0)}}
    const anew=this.fresh;this.fresh=false;this.acc=Math.min(this.acc+dt,.05);const h=1/120;
    this.pel??=new V;this.pp??=new V;this.pv??=new V;this.b.pelvis.getWorldPosition(this.pel);if(anew)this.pp.copy(this.pel); // just laid in place, so there is no movement to follow
    this.pv.copy(this.pel).sub(this.pp);if(this.pv.length()>.4){for(const ch of this.chains)for(const e of ch.j)e.p.add(this.pv);this.pv.set(0,0,0)}else this.pv.divideScalar(Math.max(dt,.001));this.pp.copy(this.pel);
    for(const ch of this.chains){let o=ch.j[0].b.getWorldPosition(ch.o??=new V);for(const e of ch.j){(e.rd??=new V).copy(e.rest).sub(o).normalize();o=e.rest}}
    while(this.acc>=h){this.acc-=h;this.wind+=h;
      for(const ch of this.chains){const w=ch.k<100?.55*(Math.sin(this.wind*1.3)+.6*Math.sin(this.wind*2.9+1)):0;const dr=Math.exp(-ch.drag*h);
        ch.j.forEach((e,i)=>{(e.o??=new V).copy(e.p);e.v.y-=ch.grav*h;e.v.x+=w*h*(i+1)*.6;e.v.z+=w*h*(i+1)*.3;e.v.multiplyScalar(dr);const s=e.v.length(),mx=this.rolling?7:Math.max(7,this.pv.length()+3.5);if(s>mx)e.v.multiplyScalar(mx/s);e.p.addScaledVector(e.v,h);e.p.lerp(e.rest,ch.k*h*h*(1-.2*i)+(ch.leg?.13*(this.settle||0):0))})}
      for(let it=0;it<3;it++){
        for(const[A,B,r]of this.pairs){tv.copy(B.p).sub(A.p);const d=tv.length()||1e-4,lo=r*.8,hi=r*1.12;const t=d<lo?lo:d>hi?hi:0;if(t){tv.multiplyScalar((d-t)/d*.35);A.p.add(tv);B.p.sub(tv)}}
        for(const[A,B]of this.pairs){tv.copy(A.p).add(B.p).multiplyScalar(.5);const m=(A.mm??=new V).copy(tv);this.collide(m,.012);m.sub(tv);A.p.add(m);B.p.add(m)}
        for(const ch of this.chains){let prev=ch.o;tq.identity();ch.j.forEach((e,i)=>{
          // direction this segment wants: its rest direction carried along by the bend of the segment above
          const want=(e.w??=new V).copy(e.rd).applyQuaternion(tq);
          if(ch.leg){if(!it)this.unhook(e);this.collide(e.p,.006);{tv.copy(e.p).add(prev).multiplyScalar(.5);const m=(e.m??=new V).copy(tv);this.collide(m);e.p.add(m.sub(tv).multiplyScalar(.9))}}
          else if(ch.back){tv.copy(e.p).sub(e.rest);const n=tv4.set(-Math.sin(this.root.rotation.y),0,-Math.cos(this.root.rotation.y)),q=tv.dot(n);if(q<0&&!this.rolling)e.p.addScaledVector(n,-q);if(e.p.y<.03)e.p.y=.03}
          const dir=tv.copy(e.p).sub(prev).normalize();if(i&&ch.bend)dir.lerp(want,ch.bend).normalize();
          const c=dir.dot(want),mx=i?ch.lim:ch.lim0;if(c<mx){const an=Math.acos(clamp(c,-1,1)),am=Math.acos(mx);dir.multiplyScalar(Math.sin(am)).addScaledVector(want,Math.sin(an-am)).normalize()}
          e.p.copy(prev).addScaledVector(dir,e.len);tq2.setFromUnitVectors(tv2.copy(want),dir);tq.premultiply(tq2);prev=e.p})}}
      for(const ch of this.chains)for(const e of ch.j){ // velocity from the solved move, relative to the hips, with contact kicks damped out
        tv.copy(e.p).sub(e.o).divideScalar(h).sub(this.pv);const s=tv.length(),mx=ch.leg?3.2+9*(this.settle||0):4.5;if(s>mx){tv.multiplyScalar(mx/s);e.p.copy(e.o).addScaledVector(tv2.copy(tv).add(this.pv),h)}
        tv.add(this.pv);e.v.lerp(tv,.5)}
    }
    const sk=damp(26,dt);for(const ch of this.chains)for(const e of ch.j){tv.copy(e.p).sub(this.pel);if(!e.s)e.s=tv.clone();else e.s.lerp(tv,sk)}
    for(const ch of this.chains)for(const e of ch.j){const o=e.b.getWorldPosition(new V),w=e.b.getWorldQuaternion(new Q);tv.copy(AY).applyQuaternion(w);tv2.copy(e.s).add(this.pel).sub(o).normalize();tq2.setFromUnitVectors(tv,tv2).multiply(w);this.setW(e.b,tq2);e.b.updateMatrixWorld(true)}
  }
}
