import * as THREE from 'three';
import {clamp,damp} from '../../contract/math.js';
import {noise} from './noise.js';
const V=THREE.Vector3;
// Fire magic: flames gathering in a hand, a burning bolt with a trail, the burst, and the scorch mark it leaves.
export function createFireMagic({scene,time,onSize,calm},dust){
  const add={transparent:true,depthWrite:false,blending:THREE.AdditiveBlending},hide=m=>{m.visible=false;m.frustumCulled=false;scene.add(m);return m};
  // ---- a ball of flame that always faces the camera. k: brightness, s: its own pattern, hole: opens from the middle as it burns out
  const quad=new THREE.PlaneGeometry(2,2),balls=Array.from({length:24},(_,i)=>{const m=hide(new THREE.Mesh(quad,new THREE.ShaderMaterial({...add,uniforms:{t:time,k:{value:1},s:{value:i*4.7},hole:{value:0}},
    vertexShader:'varying vec2 u;void main(){u=position.xy;vec4 c=viewMatrix*modelMatrix*vec4(0.,0.,0.,1.);c.xy+=position.xy*length(modelMatrix[0].xyz);c.z+=length(modelMatrix[0].xyz)*.25;gl_Position=projectionMatrix*c;}',
    fragmentShader:`uniform float t,k,s,hole;varying vec2 u;${noise}void main(){float r=length(u);vec2 q=u*1.7+vec2(s,-t*2.6);float f=fb(q)*.65+fb(q*2.3+vec2(t*.9,s))*.35;float a=smoothstep(.98,.10,r+(f-.5)*.95);a*=smoothstep(hole*1.15-.25,hole*1.15+.05,r+(f-.5)*.5+.02+step(hole,.001));float hot=a*(1.15-r*.75);vec3 c=mix(vec3(.75,.085,.010),vec3(1.35,.46,.075),smoothstep(.15,.70,hot));c=mix(c,vec3(1.9,1.15,.42),smoothstep(.72,1.05,hot));float tongue=.45+.9*smoothstep(.34,.66,f);gl_FragColor=vec4(c*a*k*tongue,1.);}`})));m.renderOrder=4;m.busy=false;return m});
  const ball=()=>{const m=balls.find(b=>!b.busy);if(m){m.busy=true;m.visible=true;m.material.uniforms.hole.value=0}return m},drop=m=>{if(m){m.busy=m.visible=false}};
  // ---- sparks
  const N=220,sp={p:new Float32Array(N*3),q:new Float32Array(N*2),v:Array.from({length:N},()=>({l:0,d:1,v:new V,w:0,up:0})),i:0},sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sp.p,3));sg.setAttribute('q',new THREE.BufferAttribute(sp.q,2));
  const pts=hide(new THREE.Points(sg,new THREE.ShaderMaterial({...add,uniforms:{k:{value:1}},vertexShader:'attribute vec2 q;uniform float k;varying float h;void main(){h=q.x;vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=k*q.y*1100./-v.z;}',fragmentShader:'varying float h;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(mix(vec3(1.3,.18,.02),vec3(3.0,1.35,.36),h*h)*smoothstep(.5,.05,d)*min(1.,h*2.2),1.);}'})));onSize.push(k=>pts.material.uniforms.k.value=k);
  function spark(p,v,life,size,up=1.2){const i=sp.i++%N,d=sp.v[i];d.l=d.d=life;d.w=size;d.up=up;d.v.copy(v);sp.p.set([p.x,p.y,p.z],i*3)}
  const R=Math.random,rnd=(s,o=new V)=>o.set((R()-.5)*s,(R()-.5)*s,(R()-.5)*s),tv=new V,tp=new V;
  // ---- one light for all of it: whatever burns brightest right now
  const light=new THREE.PointLight(0xff7a2a,0,8,1.6);scene.add(light);let glow=0;const shine=(p,k)=>{if(k>=glow){glow=k;light.position.set(p.x,Math.max(.5,p.y),p.z)}};
  // ---- scorch marks, and a ring of heat over the ground
  const flat=(o,f)=>{const m=hide(new THREE.Mesh(quad,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:time,a:{value:0},s:{value:R()*9}},vertexShader:'varying vec2 u;void main(){u=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:f,...o})));m.rotation.x=-Math.PI/2;m.l=0;return m};
  const marks=Array.from({length:4},()=>flat({},`uniform float t,a,s;varying vec2 u;${noise}void main(){float r=length(u),f=fb(u*3.+s);float d=smoothstep(.95,.25,r+(f-.5)*.9);float e=smoothstep(.07,.0,abs(r-.42+(f-.5)*.7))*smoothstep(.70,1.,a)*smoothstep(.35,.75,fb(u*7.+t*.6));gl_FragColor=vec4(vec3(.012,.009,.007)+vec3(1.9,.38,.05)*e,d*.80*smoothstep(0.,.35,a));}`));
  const ring=flat({...add},'uniform float a;varying vec2 u;void main(){float r=length(u);gl_FragColor=vec4(vec3(1.2,.36,.07)*smoothstep(.13,.0,abs(r-.82))*a*a,1.);}');let mk=0;
  const live=[]; // running effects: each has a step(dt) that returns false when it is over
  const run=(step,stop)=>{const o={step,stop,on:true};live.push(o);return()=>{if(o.on){o.on=false;stop?.()}}};
  const effects={
    // e.at(out) gives the hand's place, e.time is how long until the throw
    fx_fire_gather(e){const m=ball();let t=0;if(!m)return;return run(dt=>{t+=dt;const k=clamp(t/e.time,0,1);e.at(tp);m.position.copy(tp);m.scale.setScalar(.05+.17*k*k);m.material.uniforms.k.value=.5+.7*k;shine(tp,6*k);for(let n=R()<dt*70?1:0;n--;){rnd(1,tv).normalize().multiplyScalar(.30);tv.y+=.05;const from=tp.clone().add(tv);spark(from,tv.multiplyScalar(-3.4),.09,.010,0)}return t<e.time+.3},()=>drop(m))},
    fx_fire_flash(e){let t=0;for(let i=0;i<12;i++)spark(e.pos,rnd(2.4,tv).addScaledVector(e.dir,2.5+3*R()),.16+.2*R(),.013);return run(dt=>{t+=dt;shine(e.pos,12*Math.max(0,1-t/.12));return t<.12})},
    // follows the shot until it strikes
    fx_fire_bolt(e){const m=ball(),tail=ball(),b=e.shot,p=b.p.clone(),mine=b.d.clone();let t=0;return run(dt=>{if(b.l<=0)return false;t+=dt;const g=Math.min(1,.55+t*4),dir=mine;for(const[q,back,s,k]of[[m,0,.30,1.25],[tail,.26,.20,.8]])if(q){q.position.copy(b.p).addScaledVector(dir,-back*g);q.scale.setScalar(s*g*(1+.08*Math.sin(t*47)));q.material.uniforms.k.value=k}
        const n=Math.max(1,Math.round(p.distanceTo(b.p)/.085));for(let i=0;i<n;i++){tp.lerpVectors(p,b.p,i/n);spark(tp.add(rnd(.13,tv)),rnd(.7,tv).addScaledVector(dir,1.2),.16+.32*R(),.010+.014*R(),1.6)}p.copy(b.p);shine(b.p,11);return true},()=>{drop(m);drop(tail)})},
    fx_fire_burst(e){const at=e.pos.clone(),a=ball(),b=ball(),low=at.y<1.9;let t=0;
      for(let i=0;i<54;i++){rnd(2,tv);tv.y=Math.abs(tv.y)*1.1;tv.normalize().multiplyScalar(1.6+4.2*R());if(e.what==='stone')tv.addScaledVector(e.dir,-1.6);spark(at,tv,.28+.55*R(),.011+.018*R(),-1.5)}
      dust.puff(at.x,at.z,9,1.1,Math.min(at.y,.9));
      if(low){const m=marks[mk++%marks.length];m.position.set(at.x-e.dir.x*.15,.016+.001*(mk%4),at.z-e.dir.z*.15);m.rotation.z=R()*6;m.scale.setScalar(.75+.2*R());m.material.uniforms.s.value=R()*30;m.l=8;m.visible=true;ring.position.set(at.x,.03,at.z);ring.l=1}
      return run(dt=>{t+=dt;const u=t/.42;if(a){a.position.copy(at);a.scale.setScalar(.35+.95*(1-Math.pow(1-clamp(u,0,1),3)));a.material.uniforms.k.value=1.25*Math.max(0,1-u*.8);a.material.uniforms.hole.value=clamp((u-.18)/.8,.002,1)}
        if(b){b.position.set(at.x,at.y+.25+.5*u,at.z);b.scale.setScalar(.3+.55*u);b.material.uniforms.k.value=.9*Math.max(0,1-u);b.material.uniforms.hole.value=clamp((u-.4)/.6,.002,1)}
        shine(at,19*Math.pow(Math.max(0,1-t/.5),1.6)*(calm?.5:1));return u<1.2},()=>{drop(a);drop(b)})},
    // a flame in each open hand for as long as he fights this way. e.hands: where the palms are
    fx_hands_lit(e){const m=e.hands.map(ball);let t=0;return run(dt=>{t+=dt;const g=Math.min(1,t/.25);e.hands.forEach((at,i)=>{at(tp);const q=m[i];if(q){q.position.copy(tp);q.position.y+=.045;q.scale.setScalar((.115+.012*Math.sin(t*13+i*2))*g);q.material.uniforms.k.value=.50}if(R()<dt*16)spark(tp.add(rnd(.07,tv)),rnd(.25,tv),.3+.3*R(),.008+.006*R(),1.9);if(!i)shine(tp,2.4*g)});return true},()=>m.forEach(drop))},
    fx_ember(e){const m=ball(),b=e.shot,p=b.p.clone(),d=b.d.clone();for(let i=0;i<5;i++)spark(b.p,rnd(1.6,tv).addScaledVector(d,2.5),.12+.12*R(),.010);return run(()=>{if(b.l<=0)return false;if(m){m.position.copy(b.p);m.scale.setScalar(.15);m.material.uniforms.k.value=.75}
        for(let i=0;i<2;i++){tp.lerpVectors(p,b.p,i/2);spark(tp.add(rnd(.07,tv)),rnd(.4,tv).addScaledVector(d,1.5),.12+.16*R(),.008+.009*R(),1.2)}p.copy(b.p);shine(b.p,6);return true},()=>drop(m))},
    fx_ember_hit(e){const m=ball(),at=e.pos.clone();let t=0;if(e.what!=='air')for(let i=0;i<14;i++){rnd(2,tv).normalize().multiplyScalar(1+2.2*R());if(e.what==='stone')tv.addScaledVector(e.dir,-1.4);spark(at,tv,.18+.25*R(),.009+.010*R(),-1.2)}
      return run(dt=>{t+=dt;const u=t/.2;if(m){m.position.copy(at);m.scale.setScalar(.16+.20*u);m.material.uniforms.k.value=1.1*Math.max(0,1-u);m.material.uniforms.hole.value=clamp(u*.8,.002,1)}shine(at,8*Math.max(0,1-u));return u<1},()=>drop(m))},
    // a wall of fire that rolls out over e.skill.area
    fx_flame_wave(e){const A=e.skill.area,h=A.angle*Math.PI/360,o=e.pos.clone(),yaw=Math.atan2(e.dir.x,e.dir.z),T=A.reach/A.speed,n=7,B=Array.from({length:n},(_,i)=>({m:ball(),a:yaw+h*.86*(i/(n-1)*2-1),l:.05*R()}));let t=0;o.addScaledVector(e.dir,.1);
      for(let i=0;i<70;i++){const a=yaw+h*(R()*2-1),v=A.speed*(.45+.6*R());tv.set(Math.sin(a)*v,.4+1.6*R(),Math.cos(a)*v);spark(o,tv,.20+.38*R(),.012+.016*R(),1.4)}
      {const m=marks[mk++%marks.length];m.position.set(o.x+e.dir.x*A.reach*.55,.016+.001*(mk%4),o.z+e.dir.z*A.reach*.55);m.rotation.z=R()*6;m.scale.setScalar(1.35);m.material.uniforms.s.value=R()*30;m.l=8;m.visible=true}dust.puff(o.x+e.dir.x,o.z+e.dir.z,8,.9,.2);
      return run(dt=>{t+=dt;for(const b of B)if(b.m){const u=clamp((t-b.l)/T,0,1),s=A.reach*(.10+.82*u),v=clamp((t-T*.75)/.30,0,1);b.m.position.set(o.x+Math.sin(b.a)*s,.95-.40*u,o.z+Math.cos(b.a)*s);b.m.scale.setScalar(.24+.62*u);b.m.material.uniforms.k.value=.42*(1-v*.8);b.m.material.uniforms.hole.value=clamp(v,.002,1)}
        tp.copy(o).addScaledVector(e.dir,A.reach*.6*clamp(t/T,0,1));shine(tp,9*Math.max(0,1-t/(T+.35))*(calm?.5:1));return t<T+.32},()=>B.forEach(b=>drop(b.m)))},
    // where the rain will fall, each drop on its way, and where it lands
    fx_rain_mark(e){const A=e.skill.rain,T=A.after+A.over;let t=0;const at=e.at.clone();return run(dt=>{t+=dt;if(R()<dt*40){const a=R()*6.283;tp.set(at.x+Math.sin(a)*A.radius,.05,at.z+Math.cos(a)*A.radius);spark(tp,tv.set(0,.5+R(),0),.3+.3*R(),.010+.008*R(),1.2)}return t<T})},
    fx_rain_drop(e){const m=ball(),T=Math.max(.05,e.time),to=e.pos.clone();let t=0;return run(dt=>{t+=dt;const k=1-clamp(t/T,0,1);tp.set(to.x-1.1*k,5.2*k+.12,to.z-1.1*k);if(m){m.position.copy(tp);m.scale.setScalar(.20);m.material.uniforms.k.value=.9}spark(tp,rnd(.5,tv),.16+.2*R(),.010+.010*R(),1.5);shine(tp,6);return t<T},()=>drop(m))},
    fx_rain_hit(e){const m=ball(),at=e.pos.clone().setY(.15);let t=0;for(let i=0;i<14;i++){rnd(2,tv);tv.y=Math.abs(tv.y)*1.5;tv.normalize().multiplyScalar(1.4+2.4*R());spark(at,tv,.2+.35*R(),.010+.013*R(),-1.8)}dust.puff(at.x,at.z,3,.5,.1);return run(dt=>{t+=dt;const u=t/.26;if(m){m.position.copy(at);m.position.y+=.2*u;m.scale.setScalar(.25+.42*u);m.material.uniforms.k.value=.8*Math.max(0,1-u);m.material.uniforms.hole.value=clamp(u*.8,.002,1)}shine(at,10*Math.max(0,1-u));return u<1},()=>drop(m))},
    // an enemy caught by fire
    fx_hurt_fire(e){const h=.35+(e.height||0);for(let i=0;i<16;i++){tp.copy(e.pos).add(rnd(.5,tv));tp.y=h+R()*.8;spark(tp,rnd(.8,tv),.35+.5*R(),.012+.012*R(),2.6)}}};
  return{effects,
    update(dt){glow=0;for(let i=live.length;i--;){const o=live[i];if(o.on&&!o.step(dt)){o.on=false;o.stop?.()}if(!o.on)live.splice(i,1)}
      light.intensity+=(glow-light.intensity)*(glow>light.intensity?1:damp(22,dt));if(light.intensity<.02)light.intensity=0;
      let any=false;sp.v.forEach((d,i)=>{if(d.l<=0){sp.q[i*2]=sp.q[i*2+1]=0;return}any=true;d.l-=dt;d.v.y+=d.up*dt;d.v.multiplyScalar(1-damp(2.2,dt));sp.p[i*3]+=d.v.x*dt;sp.p[i*3+1]=Math.max(.02,sp.p[i*3+1]+d.v.y*dt);sp.p[i*3+2]+=d.v.z*dt;const h=Math.max(0,d.l/d.d);sp.q[i*2]=h;sp.q[i*2+1]=d.w*(.35+.65*h)});
      pts.visible=any;if(any){sg.attributes.position.needsUpdate=true;sg.attributes.q.needsUpdate=true}
      for(const m of marks)if(m.l>0){m.l-=dt;m.material.uniforms.a.value=m.l/8;m.visible=m.l>0}
      if(ring.l>0){ring.l-=dt/.34;ring.visible=ring.l>0;ring.scale.setScalar(.4+1.5*(1-ring.l));ring.material.uniforms.a.value=Math.max(0,ring.l)}},
    clear(){for(const o of live)if(o.on){o.on=false;o.stop?.()}live.length=0;for(const d of sp.v)d.l=0;pts.visible=ring.visible=false;ring.l=0;for(const m of marks){m.l=0;m.visible=false}light.intensity=0}}}
