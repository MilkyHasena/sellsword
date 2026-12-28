// The husk: rises, follows, raises its arms, lunges. Decisions here; poses come from the clips in husk.glb.
import * as THREE from 'three';
import {clamp,wrap,damp} from '../../contract/math.js';
import * as L from '../../environment/level.js';
import {flesh} from '../shared/flesh.js';
import {moves} from '../shared/moves.js';
const V=THREE.Vector3;
// ---- every number that shapes the fight
export const HUSK={hp:40,damage:22,takes:{fire:1.25}, // takes: how much more or less it suffers from a kind of damage
  speed:2.75,vary:[1,1.45],turn:5,reach:2.9,dash:2.3,hit:.98,arc:1.05,rest:.45,lead:.16,first:3.2,again:4.5,knock:.42};
const WALK_V=1.30,RUN_V=2.75; // ground speeds the walk and run clips were made for
const T0=.46,T1=.70,H0=.54,H1=.78; // lunge clip: dash from T0 to T1, claws can land from H0 to H1
const FIRST=[-3.1,-3.1],LEASH=19; // the first one rises by the statue; one left this far behind comes up again nearer to him

export class Husk{
  constructor(gltf,o){Object.assign(this,o);this.root=new THREE.Group();this.model=gltf.scene;this.root.add(this.model);this.root.visible=false;this.scene.add(this.root);
    this.mixer=new THREE.AnimationMixer(this.model);this.act={};for(const c of gltf.animations){const a=this.mixer.clipAction(c);a.play();a.setEffectiveWeight(0);this.act[c.name]=a}
    this.gone={value:1};this.sting={value:0};this.cold={value:0};
    const M=flesh(this.gone,this.sting,{cold:this.cold});
    this.eyeM=new THREE.MeshBasicMaterial({color:new THREE.Color(1.1,2.3,3.2)});
    this.model.traverse(m=>{if(m.isMesh){const eye=m.material.name==='husk_eyes';m.material=eye?this.eyeM:M;m.castShadow=!eye;m.receiveShadow=!eye;m.frustumCulled=false;if(eye)this.eyes=m;else this.skin=m}});
    this.pos=new V;this.vel=new V;this.push=new V;this.d=new V;this.yaw=0;this.phase=0;this.state='off';this.t=0;this.cur='Idle';this.ct=0;this.old=null;this.oldT=0;this.mixT=1;this.wait=0;this.rest=0;this.hp=0;this.kills=0;this.steady=0;this.moan=0;this.step=0;this.path=[];this.think=0;this.lost=0}
  get top(){return 1.75}
  // for aiming at it: how wide it is, and how low it starts
  get girth(){return .40}
  get low(){return .1}
  say(name,more){this.bus.emit(name,{by:'husk',pos:this.pos,...more})}
  show(on){this.root.visible=on&&this.state!=='off'&&this.state!=='wait'}
  get max(){return HUSK.hp}
  get alive(){return this.state==='chase'||this.state==='lunge'||this.state==='hit'||(this.state==='rise'&&this.t>1.9)}
  // the first one comes a moment after you start to play
  wake(){if(this.state==='off'){this.state='wait';this.wait=HUSK.first}}
  // gone for now: in practice it comes back by itself, otherwise its body is free for the next one
  clear(){this.root.visible=false;if(this.loop){this.state='wait';this.wait=HUSK.again}else{this.state='off';this.left(this)}}
  go(c,t=0){if(c===this.cur&&t)return;this.old=this.cur;this.oldT=this.ct;this.mixT=0;this.cur=c;this.ct=t}
  // at: where, if a pack decides that
  spawn(p,at){const f=Math.hypot(FIRST[0]-p.x,FIRST[1]-p.z),s=at||(!this.kills&&f>2&&f<12?FIRST:L.spot(p,4,7.5));if(!s){this.wait=1;return}this.pos.set(s[0],0,s[1]);this.path=[];this.think=this.lost=0;this.yaw=Math.atan2(p.x-this.pos.x,p.z-this.pos.z);this.push.set(0,0,0);this.hp=HUSK.hp;this.state='rise';this.t=0;this.old=null;this.mixT=1;this.cur='Rise';this.ct=0;this.root.visible=true;this.quick=at?HUSK.vary[0]+(HUSK.vary[1]-HUSK.vary[0])*Math.random():1;this.rest=.4;this.moan=2.4;this.say('spawn')}
  // dir: unit vector the bolt travels along
  hurt(dir,amount=1,type){if(!this.alive)return false;this.hp-=amount*(HUSK.takes[type]??1);this.sting.value=1;this.push.copy(dir).multiplyScalar(HUSK.knock*9);
    if(this.hp<=0){this.state='dead';this.t=0;this.go('Death');this.kills++}
    else{const mid=this.state==='lunge'&&this.t>T0&&this.t<T1;if(!mid&&this.state!=='rise'&&this.steady<=0){this.steady=1.7;this.state='hit';this.t=0;this.go('Hit');this.rest=Math.max(this.rest,.15)}}
    const dead=this.hp<=0;this.say('damage',{to:'husk',by:'player',dir,amount,type,dead});if(dead)this.say('death',{to:'husk',who:this});return true}
  update(dt,p,rolling){
    if(this.state==='off')return;if(this.state==='wait'){this.wait-=dt;if(this.wait<=0)this.spawn(p);return}
    this.watch(dt,p,rolling);this.t+=dt;this.rest-=dt;this.steady-=dt;this.sting.value*=1-damp(9,dt);const dx=p.x-this.pos.x,dz=p.z-this.pos.z,far=Math.hypot(dx,dz),to=Math.atan2(dx,dz),off=wrap(to-this.yaw);let sp=0,gone=0;
    if(this.state==='rise'){gone=1-clamp((this.t-.05)/1.25,0,1);if(this.t<1.1&&(this.step+=dt)>.09){this.step=0;this.say('rising')}this.yaw+=clamp(off*damp(3,dt),-dt,dt);if(this.t>=2.55){this.state='chase';this.go('Idle')}}
    else if(this.state==='chase'){
      if((this.think-=dt)<0){this.think=.45;const o=this.was_??=new V;if(far>1.4&&this.cur!=='Idle'&&o.distanceTo(this.pos)<.25)this.jam=3;o.copy(this.pos);this.jam=(this.jam||0)-.45; // caught on something: plan a way around it
        this.path=this.jam<=0&&L.level_ground(this.pos.x,this.pos.z,p.x,p.z)?[]:L.route(this.pos.x,this.pos.z,p.x,p.z)}
      const n=this.path.length?L.follow(this.path,this.pos.x,this.pos.z,p.x,p.z):null,w=wrap(this.heading(n?{x:n[0],z:n[1]}:p)-this.yaw);if((this.lost=far>LEASH?this.lost+dt:0)>1.5){this.clear();if(this.loop)this.wait=1.5;return}
this.yaw+=clamp(w*damp(9,dt),-HUSK.turn*dt,HUSK.turn*dt);const near=far<.95;sp=near?0:HUSK.speed*this.quick*clamp(1.25-Math.abs(w),.15,1);
      this.go(sp>(this.cur==='Run'?1.5:1.9)?'Run':sp>.2?'Walk':'Idle',1e-6);if((this.moan-=dt)<0){this.moan=3.5+Math.random()*4;this.say('call')}
      if(this.rest<=0&&this.turnTo.t<=0&&far<HUSK.reach&&Math.abs(off)<.6&&this.clearTo(p)){this.state='lunge';this.t=0;this.turnTo.t=1.2*this.turnTo.pace;this.did=false;this.whoosh=false;this.go('Lunge');this.dash=Math.min(HUSK.dash,Math.max(.1,far-.78));this.say('attack.start')}}
    else if(this.state==='lunge'){
      if(this.t<T0-.06){const lx=dx+this.pv_.x*HUSK.lead,lz=dz+this.pv_.z*HUSK.lead;this.yaw+=clamp(wrap(Math.atan2(lx,lz)-this.yaw)*damp(18,dt),-6.5*dt,6.5*dt);this.dash=Math.min(HUSK.dash,Math.max(.1,Math.hypot(lx,lz)-.78))} // then it commits: step aside or roll
      if(this.t>T0&&this.t-dt<T1){const e=x=>{x=clamp((x-T0)/(T1-T0),0,1);return x*(2-x)},s=(e(this.t)-e(this.t-dt))*this.dash;this.pos.x+=Math.sin(this.yaw)*s;this.pos.z+=Math.cos(this.yaw)*s;if(!this.whoosh){this.whoosh=true;this.say('attack.dash')}}
      if(!this.did&&this.t>H0&&this.t<H1&&far<HUSK.hit&&Math.abs(off)<HUSK.arc&&!rolling){this.did=true;this.say('attack.hit',{to:'player',amount:HUSK.damage,type:'physical',dir:this.d.set(dx/(far||1),0,dz/(far||1))})}
      if(this.t>=1.42){this.state='chase';this.rest=HUSK.rest;this.go('Idle')}}
    else if(this.state==='hit'){if(this.t>=.5){this.state='chase';this.go('Idle')}}
    else if(this.state==='dead'){gone=clamp((this.t-1.35)/1.5,0,1);if(this.t>.62&&this.t-dt<=.62){this.say('fall')}if(this.t>1.4&&this.t<2.6&&(this.step+=dt)>.1){this.step=0;this.say('burning')}if(this.t>1.35&&this.t-dt<=1.35)this.say('burn.start');if(this.t>=2.9){this.clear();return}}
    this.pos.x+=Math.sin(this.yaw)*sp*dt+this.push.x*dt;this.pos.z+=Math.cos(this.yaw)*sp*dt+this.push.z*dt;this.push.multiplyScalar(1-damp(9,dt));if(this.state!=='dead')this.solids(p);
    const dur=n=>this.act[n].getClip().duration;
    if(this.cur==='Walk'||this.cur==='Run'){const c=this.cur,was=this.phase;this.phase=(this.phase+dt*sp/(c==='Run'?RUN_V:WALK_V)/dur(c))%1;this.ct=this.phase*dur(c);for(const[a,g]of[[.02,1],[.52,.7]])if(was<=this.phase?was<a&&this.phase>=a:was<a||this.phase>=a)this.say('step',{drag:g!==1})}
    else this.ct=this.cur==='Idle'?(this.ct+dt)%dur('Idle'):Math.min(this.ct+dt,dur(this.cur)-1e-3);
    this.mixT=Math.min(1,this.mixT+dt/(this.cur==='Lunge'||this.cur==='Hit'||this.cur==='Death'?.09:.2));
    for(const k in this.act)this.act[k].setEffectiveWeight(0);const k=this.mixT*this.mixT*(3-2*this.mixT);if(this.old&&this.old!==this.cur&&k<1){const a=this.act[this.old];a.setEffectiveWeight(1-k);a.time=this.oldT}const a=this.act[this.cur];a.setEffectiveWeight(this.old&&this.old!==this.cur?k:1);a.time=this.ct;
    this.mixer.update(0);this.root.position.copy(this.pos);this.root.rotation.y=this.yaw;this.gone.value=gone;this.skin.castShadow=gone<.55;this.eyes.visible=gone<.35&&!(this.state==='dead'&&this.t>1.1);const tell=this.state==='lunge'&&this.t<.6?1+1.3*Math.min(1,this.t/.3):1;this.eyeM.color.setRGB(1.1*tell,2.3*tell,3.2*tell)}
}
Object.assign(Husk.prototype,moves);
