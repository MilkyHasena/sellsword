// The husk: rises, follows, raises its arms, lunges. Decisions here; poses come from the clips in husk.glb.
import * as THREE from 'three';
import {clamp,wrap,damp} from './rig.js';
import * as L from './level.js';
const V=THREE.Vector3;
// ---- every number that shapes the fight
export const FIGHT={hp:4,speed:2.75,turn:5,reach:2.9,dash:2.3,hit:.98,arc:1.05,rest:.45,lead:.16,first:3.2,again:4.5,body:.36,knock:.42};
const WALK_V=1.30,RUN_V=2.75; // ground speeds the walk and run clips were made for
const T0=.46,T1=.70,H0=.54,H1=.78; // lunge clip: dash from T0 to T1, claws can land from H0 to H1
const FIRST=[-3.1,-3.1],LEASH=19; // the first one rises by the statue; one left this far behind comes up again nearer to him

// Skin shared by both enemies: vertex colour, woven grain, a cool edge light, a flash when struck, and burning away.
export function flesh(gone,sting,{roughness=.93,gain=1.55,grain=.56}={}){
  const M=new THREE.MeshStandardMaterial({vertexColors:true,roughness,side:THREE.DoubleSide,color:0xffffff,envMapIntensity:.6});
    M.onBeforeCompile=s=>{Object.assign(s.uniforms,{gone,sting});s.vertexShader='varying vec3 vO;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvO=(bindMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader='varying vec3 vO;uniform float gone,sting;float fh(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}float fn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(fh(i),fh(i+vec3(1,0,0)),f.x),mix(fh(i+vec3(0,1,0)),fh(i+vec3(1,1,0)),f.x),f.y),mix(mix(fh(i+vec3(0,0,1)),fh(i+vec3(1,0,1)),f.x),mix(fh(i+vec3(0,1,1)),fh(i+vec3(1,1,1)),f.x),f.y),f.z);}\n'+s.fragmentShader
        .replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nfloat fd=fn(vO*9.)*.62+fn(vO*27.)*.38,fe=fd-gone*1.02;if(gone>.001&&fe<0.)discard;')
        .replace('#include <color_fragment>','#include <color_fragment>\nfloat wv_=fn(vO*vec3(150.,60.,150.));diffuseColor.rgb*=('+(1-grain/2).toFixed(2)+'+'+grain.toFixed(2)+'*wv_)*(.8+.4*fn(vO*21.))*'+gain.toFixed(2)+';')
        .replace('#include <opaque_fragment>','float rf=pow(1.-saturate(abs(dot(normal,normalize(vViewPosition)))),3.);outgoingLight+=vec3(.30,.50,.80)*rf*.55*(.25+diffuseColor.rgb);outgoingLight+=vec3(.95,.62,.34)*sting*(.05+.4*rf);if(gone>.001)outgoingLight+=vec3(.35,.75,1.2)*smoothstep(.07,.0,fe)*2.2;\n#include <opaque_fragment>')};
  return M}

export class Foe{
  constructor(gltf,o){Object.assign(this,o);this.root=new THREE.Group();this.model=gltf.scene;this.root.add(this.model);this.root.visible=false;this.scene.add(this.root);
    this.mixer=new THREE.AnimationMixer(this.model);this.act={};for(const c of gltf.animations){const a=this.mixer.clipAction(c);a.play();a.setEffectiveWeight(0);this.act[c.name]=a}
    this.gone={value:1};this.sting={value:0};
    const M=flesh(this.gone,this.sting);
    this.eyeM=new THREE.MeshBasicMaterial({color:new THREE.Color(1.1,2.3,3.2)});
    this.model.traverse(m=>{if(m.isMesh){const eye=m.material.name==='husk_eyes';m.material=eye?this.eyeM:M;m.castShadow=!eye;m.receiveShadow=!eye;m.frustumCulled=false;if(eye)this.eyes=m;else this.skin=m}});
    this.pos=new V;this.vel=new V;this.push=new V;this.d=new V;this.yaw=0;this.phase=0;this.state='off';this.t=0;this.cur='Idle';this.ct=0;this.old=null;this.oldT=0;this.mixT=1;this.wait=0;this.rest=0;this.hp=0;this.kills=0;this.steady=0;this.moan=0;this.step=0;this.path=[];this.think=0;this.lost=0}
  get top(){return 1.75}
  get max(){return FIGHT.hp}
  get alive(){return this.state==='chase'||this.state==='lunge'||this.state==='hit'||(this.state==='rise'&&this.t>1.9)}
  // the first one comes a moment after you start to play
  wake(){if(this.state==='off'){this.state='wait';this.wait=FIGHT.first}}
  clear(){this.state='wait';this.wait=FIGHT.again;this.root.visible=false}
  go(c,t=0){if(c===this.cur&&t)return;this.old=this.cur;this.oldT=this.ct;this.mixT=0;this.cur=c;this.ct=t}
  spawn(p){const f=Math.hypot(FIRST[0]-p.x,FIRST[1]-p.z),s=!this.kills&&f>2&&f<12?FIRST:L.spot(p,4,7.5);if(!s){this.wait=1;return}this.pos.set(s[0],0,s[1]);this.path=[];this.think=this.lost=0;this.yaw=Math.atan2(p.x-this.pos.x,p.z-this.pos.z);this.push.set(0,0,0);this.hp=FIGHT.hp;this.state='rise';this.t=0;this.old=null;this.mixT=1;this.cur='Rise';this.ct=0;this.root.visible=true;this.rest=.4;this.moan=2.4;this.snd.from('moan',.55,this.pos,{rate:.86,wet:.7})}
  // dir: unit vector the bolt travels along
  hurt(dir){if(!this.alive)return false;this.hp--;this.sting.value=1;this.push.copy(dir).multiplyScalar(FIGHT.knock*9);this.puff(this.pos.x,this.pos.z,5,.35,1.15);
    if(this.hp<=0){this.state='dead';this.t=0;this.go('Death');this.kills++;this.snd.from('wail',.5,this.pos,{wet:.8})}
    else{const mid=this.state==='lunge'&&this.t>T0&&this.t<T1;if(!mid&&this.state!=='rise'&&this.steady<=0){this.steady=1.7;this.state='hit';this.t=0;this.go('Hit');this.rest=Math.max(this.rest,.15)}this.snd.from('snarl',.3,this.pos,{rate:1.15,wet:.5})}return true}
  solids(p){const b=FIGHT.body;for(const[x,z,r]of this.COLS){const dx=this.pos.x-x,dz=this.pos.z-z,d=Math.hypot(dx,dz),m=r+b;if(d<m&&d>1e-5){this.pos.x=x+dx/d*m;this.pos.z=z+dz/d*m}}
    const dx=this.pos.x-p.x,dz=this.pos.z-p.z,d=Math.hypot(dx,dz),m=b+.30;if(d<m&&d>1e-5){this.pos.x=p.x+dx/d*m;this.pos.z=p.z+dz/d*m}L.bound(this.pos)}
  // how fast he is moving, smoothed, and where he will be a moment from now (a dodge roll cannot be read)
  watch(dt,p,rolling){const v=this.pv_??=new V,o=this.pp_??=p.clone();if(dt>0){const x=(p.x-o.x)/dt,z=(p.z-o.z)/dt,l=Math.hypot(x,z),k=l>12?0:rolling?0:Math.min(1,4/(l||1));v.x+=(x*k-v.x)*damp(12,dt);v.z+=(z*k-v.z)*damp(12,dt)}o.copy(p)}
  // toward the player, bending around anything solid in between
  heading(p){const d=this.d.set(p.x-this.pos.x,0,p.z-this.pos.z),far=d.length();d.divideScalar(far||1);const ux=d.x,uz=d.z;
    for(const[x,z,r]of this.COLS){const cx=x-this.pos.x,cz=z-this.pos.z,al=cx*ux+cz*uz,R=r+FIGHT.body+.12;if(al<-.1||al>Math.min(far,R+1.3))continue;const la=cx*uz-cz*ux;if(Math.abs(la)>=R)continue;const side=la>0?-1:1,k=clamp(1.5*(1-Math.abs(la)/R)+.35,0,1.8)*clamp(1-(al-R)/1.3,0,1);d.x+=uz*side*k;d.z-=ux*side*k}
    return Math.atan2(d.x,d.z)}
  update(dt,p,rolling){
    if(this.state==='off')return;if(this.state==='wait'){this.wait-=dt;if(this.wait<=0)this.spawn(p);return}
    this.watch(dt,p,rolling);this.t+=dt;this.rest-=dt;this.steady-=dt;this.sting.value*=1-damp(9,dt);const dx=p.x-this.pos.x,dz=p.z-this.pos.z,far=Math.hypot(dx,dz),to=Math.atan2(dx,dz),off=wrap(to-this.yaw);let sp=0,gone=0;
    if(this.state==='rise'){gone=1-clamp((this.t-.05)/1.25,0,1);if(this.t<1.1&&(this.step+=dt)>.09){this.step=0;this.puff(this.pos.x,this.pos.z,2,.45,.1)}this.yaw+=clamp(off*damp(3,dt),-dt,dt);if(this.t>=2.55){this.state='chase';this.go('Idle')}}
    else if(this.state==='chase'){
      if((this.think-=dt)<0){this.think=.45;this.path=L.level_ground(this.pos.x,this.pos.z,p.x,p.z)?[]:L.route(this.pos.x,this.pos.z,p.x,p.z)}
      const n=this.path.length?L.follow(this.path,this.pos.x,this.pos.z,p.x,p.z):null,w=wrap(this.heading(n?{x:n[0],z:n[1]}:p)-this.yaw);if((this.lost=far>LEASH?this.lost+dt:0)>1.5){this.clear();this.wait=1.5;return}
this.yaw+=clamp(w*damp(9,dt),-FIGHT.turn*dt,FIGHT.turn*dt);const near=far<.95;sp=near?0:FIGHT.speed*clamp(1.25-Math.abs(w),.15,1);
      this.go(sp>(this.cur==='Run'?1.5:1.9)?'Run':sp>.2?'Walk':'Idle',1e-6);if((this.moan-=dt)<0){this.moan=3.5+Math.random()*4;this.snd.from('moan',.30,this.pos,{wet:.6,vary:.1})}
      if(this.rest<=0&&this.turnTo.t<=0&&far<FIGHT.reach&&Math.abs(off)<.6&&this.clearTo(p)){this.state='lunge';this.t=0;this.turnTo.t=1.2;this.did=false;this.whoosh=false;this.go('Lunge');this.dash=Math.min(FIGHT.dash,Math.max(.1,far-.78));this.snd.from('snarl',.52,this.pos,{wet:.5})}}
    else if(this.state==='lunge'){
      if(this.t<T0-.06){const lx=dx+this.pv_.x*FIGHT.lead,lz=dz+this.pv_.z*FIGHT.lead;this.yaw+=clamp(wrap(Math.atan2(lx,lz)-this.yaw)*damp(18,dt),-6.5*dt,6.5*dt);this.dash=Math.min(FIGHT.dash,Math.max(.1,Math.hypot(lx,lz)-.78))} // then it commits: step aside or roll
      if(this.t>T0&&this.t-dt<T1){const e=x=>{x=clamp((x-T0)/(T1-T0),0,1);return x*(2-x)},s=(e(this.t)-e(this.t-dt))*this.dash;this.pos.x+=Math.sin(this.yaw)*s;this.pos.z+=Math.cos(this.yaw)*s;if(!this.whoosh){this.whoosh=true;this.snd.from('whoosh',.34,this.pos,{rate:.9});this.puff(this.pos.x,this.pos.z,4,.4)}}
      if(!this.did&&this.t>H0&&this.t<H1&&far<FIGHT.hit&&Math.abs(off)<FIGHT.arc&&!rolling){this.did=true;this.onHit(this.d.set(dx/(far||1),0,dz/(far||1)))}
      if(this.t>=1.42){this.state='chase';this.rest=FIGHT.rest;this.go('Idle')}}
    else if(this.state==='hit'){if(this.t>=.5){this.state='chase';this.go('Idle')}}
    else if(this.state==='dead'){gone=clamp((this.t-1.35)/1.5,0,1);if(this.t>.62&&this.t-dt<=.62){this.snd.from('body',.34,this.pos,{rate:1.15});this.puff(this.pos.x,this.pos.z,6,.45)}if(this.t>1.4&&this.t<2.6&&(this.step+=dt)>.1){this.step=0;this.puff(this.pos.x,this.pos.z,2,.35,.25)}if(this.t>1.35&&this.t-dt<=1.35)this.snd.from('ash',.4,this.pos,{wet:.5});if(this.t>=2.9){this.clear();return}}
    this.pos.x+=Math.sin(this.yaw)*sp*dt+this.push.x*dt;this.pos.z+=Math.cos(this.yaw)*sp*dt+this.push.z*dt;this.push.multiplyScalar(1-damp(9,dt));if(this.state!=='dead')this.solids(p);
    const dur=n=>this.act[n].getClip().duration;
    if(this.cur==='Walk'||this.cur==='Run'){const c=this.cur,was=this.phase;this.phase=(this.phase+dt*sp/(c==='Run'?RUN_V:WALK_V)/dur(c))%1;this.ct=this.phase*dur(c);for(const[a,g]of[[.02,1],[.52,.7]])if(was<=this.phase?was<a&&this.phase>=a:was<a||this.phase>=a)this.snd.from(g===1?'dirt':'scuff',.20*g,this.pos,{rate:.92})}
    else this.ct=this.cur==='Idle'?(this.ct+dt)%dur('Idle'):Math.min(this.ct+dt,dur(this.cur)-1e-3);
    this.mixT=Math.min(1,this.mixT+dt/(this.cur==='Lunge'||this.cur==='Hit'||this.cur==='Death'?.09:.2));
    for(const k in this.act)this.act[k].setEffectiveWeight(0);const k=this.mixT*this.mixT*(3-2*this.mixT);if(this.old&&this.old!==this.cur&&k<1){const a=this.act[this.old];a.setEffectiveWeight(1-k);a.time=this.oldT}const a=this.act[this.cur];a.setEffectiveWeight(this.old&&this.old!==this.cur?k:1);a.time=this.ct;
    this.mixer.update(0);this.root.position.copy(this.pos);this.root.rotation.y=this.yaw;this.gone.value=gone;this.skin.castShadow=gone<.55;this.eyes.visible=gone<.35&&!(this.state==='dead'&&this.t>1.1);const tell=this.state==='lunge'&&this.t<.6?1+1.3*Math.min(1,this.t/.3):1;this.eyeM.color.setRGB(1.1*tell,2.3*tell,3.2*tell)}
  clearTo(p){const ax=this.pos.x,az=this.pos.z,dx=p.x-ax,dz=p.z-az,l=dx*dx+dz*dz;for(const[x,z,r]of this.COLS){const t=clamp(((x-ax)*dx+(z-az)*dz)/l,0,1);if(Math.hypot(ax+dx*t-x,az+dz*t-z)<r+.12)return false}return L.level_ground(ax,az,p.x,p.z)}
}

// Shots are short streaks of light. They stop at tall stone and at the edge of the yard.
export class Bolts{
  constructor(o){Object.assign(this,o);this.list=[];const g=new THREE.PlaneGeometry(1,1);g.translate(-.5,0,0);const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;void main(){float w=1.-abs(u.y-.5)*2.;float a=pow(u.x,2.2)*pow(w,1.6);gl_FragColor=vec4(vec3(2.6,1.9,1.1)*a,1.);}'});
    for(let i=0;i<6;i++){const q=new THREE.Group();for(const r of[0,Math.PI/2]){const x=new THREE.Mesh(g,m);x.rotation.x=r;x.frustumCulled=false;q.add(x)}q.visible=false;this.scene.add(q);this.list.push({q,l:0,p:new V,d:new V,s:0})}}
  fire(from,dir,slope=0){const b=this.list.reduce((a,b)=>b.l<a.l?b:a);b.l=.6;b.s=0;b.p.copy(from);b.d.copy(dir);b.y=slope;b.q.quaternion.setFromUnitVectors(new V(1,0,0),new V(dir.x,slope,dir.z).normalize())}
  static cut(p,d,x,z,r,m){const cx=x-p.x,cz=z-p.z,a=cx*d.x+cz*d.z,h=r*r-(cx*cx+cz*cz-a*a);if(h<0)return null;const t=a-Math.sqrt(h);return t<=m&&a+Math.sqrt(h)>=0?Math.max(0,t):null}
  static slab(p,d,w){let a=0,b=1e9;for(const[o,v,lo,hi]of[[p.x,d.x,w[0],w[2]],[p.z,d.z,w[1],w[3]]]){if(Math.abs(v)<1e-6){if(o<lo||o>hi)return null;continue}let s=(lo-o)/v,e=(hi-o)/v;if(s>e)[s,e]=[e,s];a=Math.max(a,s);b=Math.min(b,e)}return a<=b?a:null}
  update(dt,foes){for(const b of this.list){if(b.l<=0){b.q.visible=false;continue}b.l-=dt;const m=30*dt;let hit=null,at=m;
      for(const foe of foes)if(foe.alive){const t=Bolts.cut(b.p,b.d,foe.pos.x,foe.pos.z,.42,m);if(t!==null&&t<=at){hit=foe;at=t}}
      for(const[x,z,r]of this.TALL){const t=Bolts.cut(b.p,b.d,x,z,r,m);if(t!==null&&t<at){hit='stone';at=t}}
      for(const w of L.WALLS){const t=Bolts.slab(b.p,b.d,w);if(t!==null&&t<at){hit='stone';at=t}}
      b.p.addScaledVector(b.d,at);b.p.y+=b.y*at;if(b.p.y<.03&&!hit){hit='stone';b.p.y=.05}b.s+=at;
      if(hit){b.l=0;if(hit!=='stone'){hit.hurt(b.d);this.snd.from('strike',.6,b.p,{wet:.4})}else{this.puff(b.p.x-b.d.x*.1,b.p.z-b.d.z*.1,5,.3,b.p.y);this.snd.from('tick',.34,b.p,{wet:.9})}}
      b.q.visible=b.l>0;b.q.position.copy(b.p);b.q.scale.set(Math.min(1.5,.25+b.s),.055,.055)}}
}
