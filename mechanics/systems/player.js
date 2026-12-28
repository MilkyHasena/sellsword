import * as THREE from 'three';
import {clamp,wrap,damp} from '../../contract/math.js';
import {gait,jog,SPRINT} from '../../character/export/gaits.js';
import {COLS,bound,inside} from '../../environment/level.js';
import {CROSSBOW} from '../../weapons/data/crossbow.js';
import {STYLES} from '../../weapons/data/styles.js';
import {FEEL,ROLL,HURT,BODY,GEAR,CHILL} from '../numbers.js';
import {Projectiles} from './projectiles.js';
const V=THREE.Vector3,RD=ROLL.length,CLIP=ROLL.clip,PROFILE=ROLL.profile;
// The player: movement, aiming, dodging, shooting and being hit. It moves the rig and announces what happens; it draws and plays nothing itself.
export function createPlayer({W,input,rig,enemies,marker,stats}){
  const{cam,bus}=W,{keys,mouse,MOVE}=input,shots=new Projectiles(bus),say=(name,more)=>bus.emit(name,{by:'player',pos,...more});
  const ray=new THREE.Raycaster(),ground=new THREE.Plane(new V(0,1,0),0),aim=new V(2,0,2);
  let chilled=0,edge=0,still=0,style=STYLES[0],ready=0,trigger=null,aimed=0,shotAsk=0,reload=0,kick=0,stun=0,safe=0,wounds=0,lock=null,act=null,fallen=null;const muzzle=new V,sdir=new V,fp=new V,seg=new V;
  // Is the cursor on the husk? Measured against its whole height, so you aim at the body and not at the floor behind it.
  function over(near=1){let r=null,b=near;for(const f of enemies.list){if(!f.alive)continue;const w=f.girth;fp.copy(f.pos);seg.copy(fp);seg.y=f.top;fp.y=f.low;const d=Math.sqrt(Math.max(0,ray.ray.distanceSqToSegment(fp,seg)))/w;if(d<b){b=d;r=f}}return r}
  // which way something thrown from here must go to reach the cursor, and how steeply. A cursor close to an enemy counts as on it.
  function aimFrom(p,near=2.4){const lock=over(near),to=lock?lock.pos:aim,dir=new V(to.x-p.x,0,to.z-p.z),run=dir.length();if(run<.9)dir.set(Math.sin(aimYaw),0,Math.cos(aimYaw));dir.normalize();return{dir,slope:lock?clamp(((lock.aimY??1.1)-p.y)/Math.max(.6,run-.3),-1.2,.6):0}}
  // What his arms are busy with, such as casting. act() starts one and says whether he could; dodging or being hit breaks it off.
  const stopAct=()=>{if(!act)return;const a=act;act=null;rig.over=null;if(!a.done)a.cancel?.()};
  function busy(dt){act.t+=dt*(act.rate||1);const c=act.clip;if(!act.done&&act.t>=c.release){act.done=true;act.release()}if(act&&act.t>=c.length){act=null;rig.over=null}}
  function pose(){const c=act.clip,t=act.t;rig.over={clip:c.clip,time:t,k:clamp(Math.min(t/.07,(c.length-t)/.15),0,1)};const w=c.twist;for(let i=1;i<w.length;i++)if(t<=w[i][0]){const u=(t-w[i-1][0])/(w[i][0]-w[i-1][0]);return w[i-1][1]+(w[i][1]-w[i-1][1])*u*u*(3-2*u)}return 0}
  // how hard an attack made right now hits, by kind of damage. An ambush is used up by it
  const braced=()=>stats.stand&&still>GEAR.stand.after;
  function power(type){let k=stats[type]??1;if(braced())k*=GEAR.stand.deals;if(stats.ambush&&edge>0){edge=0;k*=GEAR.ambush.deals}return k}
  // one shot, or three side by side: calls fire(direction, share of the damage) for each
  const spread=(dir,fire)=>{if(!stats.fan)return fire(dir,1);for(const a of[0,-GEAR.fan.angle,GEAR.fan.angle])fire(dir.clone().applyAxisAngle(new V(0,1,0),a),GEAR.fan.share)};
  function shoot(dt){shotAsk-=dt;reload-=dt;kick*=1-damp(11,dt);if(style.main!=='shot'){aimed-=dt;return}if(trigger!==null)shotAsk=Math.max(shotAsk,.05);aimed=shotAsk>0?Math.max(aimed,.3):aimed-dt;if(shotAsk<=0||reload>0||roll||rollW>.35||stun>0||W.view||rig.run>.55||act)return;if(Math.abs(wrap(aimYaw-yaw-torso))>.45)return; // wait until he has turned to face it
    shotAsk=0;aimed=CROSSBOW.hold;reload=CROSSBOW.reload/stats.haste;kick=CROSSBOW.kick;rig.b.weapon.getWorldPosition(muzzle);sdir.set(aim.x-muzzle.x,0,aim.z-muzzle.z);if(sdir.length()<.9)sdir.set(Math.sin(aimYaw),0,Math.cos(aimYaw));sdir.normalize();muzzle.addScaledVector(sdir,CROSSBOW.reach);const run=Math.hypot(aim.x-muzzle.x,aim.z-muzzle.z);{const up=lock?.aimY!==undefined?clamp((lock.aimY-muzzle.y)/Math.max(.6,run-.3),-1.2,.6):0,k=power('physical');spread(sdir,(d,share)=>{shots.fire(muzzle,d,up,undefined,k*share)})}say('attack.start',{pos:muzzle,dir:sdir})}
  function fight(dt){safe-=dt;stun-=dt;shoot(dt);shots.update(dt,enemies.list);enemies.update(dt,pos,!!roll&&roll.t<RD*ROLL.safe)}
  const pos=new V(0,0,1.2),vel=new V(),lv=new V(),wish=new V(),CR=new V(1,0,-1).normalize(),CD=new V(1,0,1).normalize();
  let yaw=.7,aimYaw=.7,torso=0,head=0,turning=false,want=0,roll=null,cool=0,pitch=0,rollW=0,rollT=0;
  function solids(){for(const[x,z,r]of COLS){const dx=pos.x-x,dz=pos.z-z,d=Math.hypot(dx,dz),m=r+BODY;if(d<m&&d>1e-5){const nx=dx/d,nz=dz/d;pos.x=x+nx*m;pos.z=z+nz*m;const k=vel.x*nx+vel.z*nz;if(k<0){vel.x-=nx*k;vel.z-=nz*k}}}
    for(const f of enemies.list)if(f.big){const dx=pos.x-f.pos.x,dz=pos.z-f.pos.z,d=Math.hypot(dx,dz),m=f.body+BODY;if(d<m&&d>1e-5){pos.x=f.pos.x+dx/d*m;pos.z=f.pos.z+dz/d*m}} // someone too big to push aside
    tmp.copy(pos);if(bound(pos)){
      // brushing past the edge of a gateway: slide around it instead of catching on it
      const bx=Math.abs(tmp.x-pos.x)>1e-6,bz=Math.abs(tmp.z-pos.z)>1e-6,go=Math.min(.05,vel.length()*.016);if(bx!==bz&&!roll)for(const s of[.05,-.05,.15,-.15,.3,-.3])if(bx?inside(tmp.x,pos.z+s):inside(pos.x+s,tmp.z)){const k=Math.sign(s)*Math.min(Math.abs(s),go);if(bx)pos.z+=k;else pos.x+=k;return}
      if(Math.abs(tmp.x-pos.x)>1e-6)vel.x=0;if(Math.abs(tmp.z-pos.z)>1e-6)vel.z=0}}
  const shape=u=>{for(let i=1;i<PROFILE.length;i++){const[a,x]=PROFILE[i-1],[b,y]=PROFILE[i];if(u<=b){const k=(u-a)/(b-a);return x+(y-x)*k*k*(3-2*k)}}return 0};
  const TRAVEL=[0];for(let i=1;i<=200;i++)TRAVEL[i]=TRAVEL[i-1]+shape((i-.5)/200);
  const ease=u=>{u=clamp(u,0,1)*200;const i=Math.min(199,Math.floor(u));return(TRAVEL[i]+(TRAVEL[i+1]-TRAVEL[i])*(u-i))/TRAVEL[200]};
  // he has fallen: only the clip and his coat still move
  function down(dt){fallen.t+=dt;vel.multiplyScalar(1-damp(7,dt));pos.addScaledVector(vel,dt);solids();jolt*=1-damp(9,dt);rig.root.position.copy(pos);rig.fall(fallen.t);rig.cloth(dt,true);if(fallen.t>.62&&fallen.t-dt<=.62)say('fall');shots.update(dt,enemies.list);enemies.update(dt,pos,true,true)}
  function play(dt){
    if(fallen)return down(dt);
    ray.setFromCamera(mouse,cam);ray.ray.intersectPlane(ground,aim)||0;lock=over();if(lock)aim.set(lock.pos.x,0,lock.pos.z);const dx=aim.x-pos.x,dz=aim.z-pos.z,dist=Math.hypot(dx,dz);if(dist>.35)aimYaw=Math.atan2(dx,dz);
    let ix=0,iy=0;for(const k of keys)if(MOVE[k]){ix+=MOVE[k][0];iy+=MOVE[k][1]}if(input.stick){ix+=input.stick.x;iy+=input.stick.y}
    wish.set(0,0,0).addScaledVector(CR,ix).addScaledVector(CD,iy);if(stun>0)wish.set(0,0,0);const wl=wish.length();if(wl>1)wish.divideScalar(wl);
    want-=dt;cool-=dt;
    if(want>0&&!roll&&cool<=0&&stun<.10){want=0;stopAct();const d=wish.lengthSq()>.02?wish.clone().normalize():new V(Math.sin(yaw),0,Math.cos(yaw));carry=vel.length();edge=RD+GEAR.ambush.time;roll={t:0,yaw:Math.atan2(d.x,d.z),d,s:0,far:FEEL.roll*(1+.2*spr)};rig.plant();say('dodge.start')}
    // Shooting slows him to a walk that faces the aim. Otherwise he jogs, still facing the aim. Sprinting he turns into his run.
    if(act?.move==='walk')aimed=Math.max(aimed,.12);else if(act)ready=.25;ready-=dt;const twist=act?pose():0;
    const firing=aimed>0,fast=!firing&&ready<=0&&!roll&&wl>.02&&stun<=0&&(keys.has('ShiftLeft')||keys.has('ShiftRight')||!!input.stick?.run);spr+=((fast?1:0)-spr)*damp(fast?9:16,dt);
    chilled-=dt;const pace=stats.speed*(chilled>0?CHILL:1),top=firing?2.05:fast||spr>.5?SPRINT.v*FEEL.sprint*pace*.85:jog(0).v*FEEL.jog*pace;rig.jogK=FEEL.jog*pace;rig.sprintK=FEEL.sprint*pace;
    if(roll){
      const p0=roll.s;roll.t+=dt;if(roll.t<FEEL.steer&&wish.lengthSq()>.02){roll.d.copy(wish).normalize();roll.yaw=Math.atan2(roll.d.x,roll.d.z)}
      const go=roll.t>RD*.68&&wish.lengthSq()>.02;roll.s=ease(roll.t/RD)*roll.far;const st=roll.s-p0;pos.addScaledVector(roll.d,st);vel.copy(roll.d).multiplyScalar(Math.min(st/dt,top));
      yaw+=wrap(roll.yaw-yaw)*damp(26,dt);rollT=roll.t*CLIP/RD;if(!roll.down&&roll.t>RD*.64){roll.down=1;sinkV=FEEL.land*34;jolt=.02;say('dodge.land')}if(!roll.hit&&roll.t>.30){roll.hit=1;say('dodge.tumble')}
      if(go&&st/dt<=Math.max(2.3,top)){roll=null;cool=FEEL.cool;rig.phase=.05}else if(roll.t>=RD*.93){roll=null;cool=FEEL.cool}
    }else{
      const phiW=wrap(Math.atan2(wish.x,wish.z)-yaw),sp=(firing?FEEL.pace*(chilled>0?CHILL:1)*gait(phiW).v:fast?SPRINT.v*FEEL.sprint*pace:jog(phiW).v*FEEL.jog*pace)*Math.min(1,wl),quick=1+.27*Math.max(0,Math.max(sp,vel.length())-2.1),acc=quick*(wl<=.02?FEEL.stop:vel.dot(wish)<-.1?FEEL.turn:FEEL.start);haste=quick;tmp.copy(wish).normalize().multiplyScalar(sp).sub(vel);const m=tmp.length(),s=acc*dt;if(m>s)tmp.multiplyScalar(s/m);const was=vel.length();vel.add(tmp);if(was<.05&&vel.length()>.05)rig.phase=phiW>0&&phiW<2.6?.60:.10;
      pos.addScaledVector(vel,dt*(1+FEEL.surge*Math.cos(4*Math.PI*rig.phase)*rig.move*Math.max(0,1-rig.run)))
    }
    // the body leans into a push and rocks back on a stop
    if(dt>0){tmp.copy(vel).sub(pv).divideScalar(dt).multiplyScalar(roll||rollW>.3?0:FEEL.lean/haste);if(tmp.length()>.16)tmp.setLength(.16);pv.copy(vel);for(let n=2,h=dt/2;n--;){leanV.addScaledVector(tv0.copy(tmp).sub(lean),260*h).multiplyScalar(Math.exp(-19*h));lean.addScaledVector(leanV,h)}}
    solids();
    edge-=dt;{const was=braced();still=vel.lengthSq()<.04&&!roll?still+dt:0;if(!was&&braced())say('brace')}
    const mv=vel.length(),face=fast?Math.atan2(wish.x,wish.z):aimYaw;let res=wrap(face-yaw);
    if(!roll){
      if(mv>.35){turning=false;const lim=FEEL.face*dt,st=res*damp(FEEL.face,dt);yaw+=clamp(st,-lim,lim)}
      else{if(Math.abs(res)>.72)turning=true;if(turning){const goal=clamp(res*8,-5.8,5.8);spin+=(goal-spin)*damp(16,dt);yaw+=spin*dt;if(Math.abs(res)<.05){turning=false;spin=0}}else spin=0}
      }
    res=wrap(aimYaw-yaw);res*=1-spr*(1-.62*(1-clamp((Math.abs(res)-1.5)/1.1,0,1))); // at a sprint he only glances toward the cursor
    const tgt=clamp(res,-1.15,1.15)*(1-.5*spr),free=roll?0:1;torso+=(tgt*free-torso)*damp(roll?18:15,dt);head+=(clamp(res,-1.35,1.35)*free-head)*damp(roll?18:24,dt);pitch+=((roll?0:clamp((3.2-dist)*.055,0,.14))-pitch)*damp(8,dt);
    rollW+=((roll?1:0)-rollW)*damp(roll?30:13,dt);if(!roll)rollT=Math.min(CLIP-.001,rollT+dt*CLIP/RD);if(rollW<.004)rollW=0;
    lv.set(vel.x*Math.cos(yaw)-vel.z*Math.sin(yaw),0,vel.x*Math.sin(yaw)+vel.z*Math.cos(yaw));if(!roll&&mv>.05)phi=Math.atan2(lv.x,lv.z);carry*=1-damp(16,dt);
    rig.root.position.copy(pos);rig.root.rotation.y=yaw;rig.rolling=rollW>.3;
    rig.settle=roll?clamp((roll.t/RD-.46)/.12,0,1):rig.settle<.01?0:(rig.settle||0)*(1-damp(3.5,dt));rig.locomotion(dt,roll?carry:mv,phi,rollT,rollW);rig.lean(lean,1-rollW);for(let n=4,h=dt/4;n--;){sinkV=(sinkV-sink*170*h)*Math.exp(-20*h);sink+=sinkV*h}jolt*=1-damp(9,dt);rig.sink=Math.max(0,sink)+FEEL.sink*(.5+.5*Math.cos(4*Math.PI*(rig.phase-.1)))*rig.move*(1-rollW)*Math.max(0,1-rig.run);rig.aim(torso+twist,head,pitch-kick,1-rollW);rig.footLock(dt,yaw,roll?(roll.t<RD*.14?'push':roll.t>RD*.70?'land':false):rollW<.35||'land',(p,s)=>say('step',{pos:p,side:s,speed:mv}));if(mv>1.2)brisk=true;else if(brisk&&mv<.35){brisk=false;if(!roll)say('stop')}rig.cloth(dt,true);
    marker.at(aim,lock);if(act)busy(dt);fight(dt)
  }
  const tmp=new V(),tv0=new V(),pv=new V(),lean=new V(),leanV=new V();let sink=0,sinkV=0,jolt=0,spin=0,phi=0,carry=0,brisk=false,spr=0,haste=1;

  bus.on('attack.hit',e=>{if(e.to!=='player'||safe>0||W.view||fallen)return;safe=HURT.safe;stun=HURT.stun;wounds++;stopAct();roll=null;want=0;vel.copy(e.dir).multiplyScalar(HURT.push);leanV.addScaledVector(e.dir,HURT.lean);jolt=.05;if(e.chill){chilled=e.chill;say('chill',{time:e.chill})}bus.emit('damage',{to:'player',by:e.by,pos,dir:e.dir,amount:e.amount*stats.taken*(braced()?GEAR.stand.takes:1),type:e.type})});
  return{pos,vel,shots,update:play,aimFrom,power,spread,socket:(name,out)=>rig.socket(name,out),
    fall(){stopAct();fallen={t:0};roll=null;rollW=0;marker.show(false)},revive(x,z,face=.7){fallen=null;pos.set(x,0,z);yaw=aimYaw=face;torso=head=0;safe=1.5;aimed=chilled=0;marker.show(true);this.reset()},get fallen(){return!!fallen},
    act(a){if(fallen||act||roll||rollW>.35||stun>0||W.view)return false;if(a.face&&Math.abs(wrap(aimYaw-yaw-torso))>.8){ready=.25;return false}act={...a,t:0,done:false};if(a.move==='walk')aimed=Math.max(aimed,.12);return true},
    dodge(){want=FEEL.buffer},shoot(){shotAsk=CROSSBOW.ask},
    press(id){trigger=id;shotAsk=CROSSBOW.ask},release(id){if(id===undefined||id===trigger)trigger=null},
    // the way he fights now, and whether he is asking for its main attack. 'style' is announced again after a restart, so that effects can return
    get style(){return style},get attacking(){return trigger!==null||shotAsk>0},
    setStyle(s,fresh=true){style=s;shotAsk=0;rig.handsTo=s.open?1:0;rig.slingTo=s.open?1:0;this.announce(fresh)},
    announce(fresh=false){say('style',{style,fresh,hands:['palm_r','palm_l'].map(n=>out=>rig.socket(n,out))})},
    // standing still with nothing going on, for when the viewer opens or closes
    reset(){stopAct();trigger=null;shotAsk=0;stun=0;shots.clear();roll=null;rollW=0;vel.set(0,0,0);rig.reset()},
    face(a){yaw=a},straighten(){yaw=wrap(yaw)},
    get aim(){return aim},get chilled(){return Math.max(0,chilled)},get wounds(){return wounds},shake(k){jolt=Math.max(jolt,k)},get jolt(){return jolt},get rolling(){return!!roll},get spr(){return spr},get yaw(){return yaw},
    get state(){return{act,spr,aimed,yaw,aimYaw,torso,head,roll,rollW,phi,turning,view:W.view}}}}
