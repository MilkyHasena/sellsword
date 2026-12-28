import * as THREE from 'three';
import {clamp} from '../../contract/math.js';
import {noise} from './noise.js';
const V=THREE.Vector3;
// Cold magic: an orb that gathers and flies, the shards it breaks into, a ring of ice over the ground, and frost on whoever is struck.
export function createFrost({scene,time,onSize},dust){
  const add={transparent:true,depthWrite:false,blending:THREE.AdditiveBlending},R=Math.random,tv=new V,tp=new V,rnd=(s,o=new V)=>o.set((R()-.5)*s,(R()-.5)*s,(R()-.5)*s);
  const quad=new THREE.PlaneGeometry(2,2),hide=m=>{m.visible=false;m.frustumCulled=false;scene.add(m);return m};
  const face='varying vec2 u;void main(){u=position.xy;vec4 c=viewMatrix*modelMatrix*vec4(0.,0.,0.,1.);float s=length(modelMatrix[0].xyz);c.xy+=position.xy*s;c.z+=s*.25;gl_Position=projectionMatrix*c;}';
  // a hard bright heart with slow cold smoke turning around it
  const orbs=Array.from({length:16},(_,i)=>{const m=hide(new THREE.Mesh(quad,new THREE.ShaderMaterial({...add,uniforms:{t:time,k:{value:1},s:{value:i*3.1}},vertexShader:face,fragmentShader:`uniform float t,k,s;varying vec2 u;${noise}void main(){float r=length(u),a=atan(u.y,u.x)+t*1.6+r*2.4;float f=fb(vec2(cos(a),sin(a))*1.7+s+r*1.5-t*.4);float halo=smoothstep(1.,.2,r+(f-.5)*.7);float heart=smoothstep(.34,.12,r);float rim=smoothstep(.10,.0,abs(r-.33));gl_FragColor=vec4((vec3(.10,.30,.62)*halo*(.5+f)+vec3(.55,1.05,1.5)*heart+vec3(.35,.8,1.3)*rim*.6)*k,1.);}`})));m.renderOrder=4;return m});
  const get=()=>{const m=orbs.find(o=>!o.busy);if(m)m.busy=m.visible=true;return m},drop=m=>{if(m)m.busy=m.visible=false};
  // shards of ice: small tumbling splinters
  const N=150,sh=new THREE.InstancedMesh(new THREE.OctahedronGeometry(1,0),new THREE.MeshStandardMaterial({color:0x9fd0ee,emissive:0x2f6d9c,emissiveIntensity:.9,roughness:.25,flatShading:true}),N);sh.frustumCulled=false;sh.visible=false;scene.add(sh);
  const bits=Array.from({length:N},()=>({l:0,d:1,p:new V,v:new V,q:new THREE.Quaternion,ax:new V,w:0,s:0}));let bi=0;const M=new THREE.Matrix4,sc=new V,dq=new THREE.Quaternion;
  const shard=(p,v,life,s)=>{const b=bits[bi++%N];b.l=b.d=life;b.p.copy(p);b.v.copy(v);b.s=s;b.w=8+R()*14;b.ax.copy(rnd(2,tp)).normalize();b.q.setFromAxisAngle(b.ax,R()*6)};
  // ice on the ground: a: how fresh, g: how far it has grown
  const ices=Array.from({length:5},()=>{const m=hide(new THREE.Mesh(quad,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:time,a:{value:0},g:{value:0},s:{value:0}},vertexShader:'varying vec2 u;void main(){u=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform float t,a,g,s;varying vec2 u;${noise}void main(){float r=length(u),n=fb(u*4.+s),v=abs(fb(u*9.+s*2.)-.5)*2.;float e=g*(.86+.22*n);float in_=smoothstep(e,e-.10,r);float edge=smoothstep(.09,.0,abs(r-e+.03))*smoothstep(.2,.9,a);float vein=smoothstep(.055,.0,v)*(.4+.6*n);vec3 c=mix(vec3(.035,.075,.115),vec3(.16,.27,.36),vein+.30*n)+vec3(.10,.28,.44)*edge;gl_FragColor=vec4(c,in_*(.42+.25*vein)*smoothstep(0.,.5,a)+edge*.55);}`})));m.rotation.x=-Math.PI/2;m.l=0;return m});let ii=0;
  const ice=(x,z,size,life)=>{const m=ices[ii++%5];m.position.set(x,.024+.001*(ii%5),z);m.rotation.z=R()*6;m.scale.setScalar(size);m.l=m.d=life;m.t=0;m.visible=true;m.material.uniforms.s.value=R()*20};
  const live=[],run=(step,stop)=>{const o={step,stop,on:true};live.push(o);return()=>{if(o.on){o.on=false;stop?.()}}};
  const burst=(at,n,v,up)=>{for(let i=0;i<n;i++){rnd(2,tv).normalize().multiplyScalar(v*(.4+.8*R()));tv.y=Math.abs(tv.y)+up;shard(at,tv,.35+.4*R(),.014+.026*R())}};
  return{effects:{
    fx_orb_gather(e){const m=get();let t=0;if(!m)return;return run(dt=>{t+=dt;const k=clamp(t/e.time,0,1);e.at(tp);m.position.copy(tp);m.scale.setScalar(.10+.30*k);m.material.uniforms.k.value=.35+.75*k;if(R()<dt*26){rnd(1,tv).normalize().multiplyScalar(.5);const from=tp.clone().add(tv);shard(from,tv.multiplyScalar(-2.6),.18,.012)}return t<e.time+.4},()=>drop(m))},
    fx_orb(e){const m=get(),b=e.orb;return run(dt=>{if(b.l<=0)return false;if(m){m.position.copy(b.p);m.scale.setScalar(.42);m.material.uniforms.k.value=1.1}if(R()<dt*24)shard(b.p,rnd(.8,tv).addScaledVector(b.d,1.5),.3+.2*R(),.012+.012*R());return true},()=>drop(m))},
    fx_orb_hit(e){const m=get(),at=e.pos.clone();let t=0;burst(at,e.what==='air'?6:16,3,.6);if(e.what!=='air')dust.puff(at.x,at.z,4,.4,.6);return run(dt=>{t+=dt;if(m){m.position.copy(at);m.scale.setScalar(.42+1.6*t);m.material.uniforms.k.value=1.1*Math.max(0,1-t/.22)}return t<.22},()=>drop(m))},
    fx_frost_gather(e){return this.fx_orb_gather(e)},
    fx_frost_ring(e){const A=e.skill.area,o=e.from||e.pos;ice(o.x,o.z,A.reach*1.12,3.2);for(let i=0;i<64;i++){const a=R()*6.283,v=A.speed*(.35+.5*R());tp.set(o.x+Math.sin(a)*.4,.12,o.z+Math.cos(a)*.4);const at=tp.clone();tv.set(Math.sin(a)*v,1.2+2.6*R(),Math.cos(a)*v);shard(at,tv,.35+.45*R(),.020+.040*R())}for(let i=0;i<10;i++){const a=i*.628;dust.puff(o.x+Math.sin(a)*1.4,o.z+Math.cos(a)*1.4,2,.7,.15)}},
    fx_hurt_cold(e){tp.copy(e.pos).setY(1);burst(tp.clone(),12,2,.4)}},
    update(dt){for(let i=live.length;i--;){const o=live[i];if(o.on&&!o.step(dt)){o.on=false;o.stop?.()}if(!o.on)live.splice(i,1)}
      for(const m of ices)if(m.l>0){m.l-=dt;m.t+=dt;m.material.uniforms.a.value=Math.max(0,m.l/m.d);m.material.uniforms.g.value=1-Math.pow(1-clamp(m.t/.32,0,1),3);m.visible=m.l>0}
      let any=false;bits.forEach((b,i)=>{if(b.l>0){any=true;b.l-=dt;b.v.y-=7*dt;b.p.addScaledVector(b.v,dt);if(b.p.y<.03){b.p.y=.03;b.v.y*=-.3;b.v.x*=.6;b.v.z*=.6}b.q.premultiply(dq.setFromAxisAngle(b.ax,b.w*dt));const k=b.s*Math.min(1,Math.max(0,b.l/b.d)*2);sc.set(k*.45,k*1.8,k*.45)}else sc.setScalar(0);sh.setMatrixAt(i,M.compose(b.p,b.q,sc))});sh.visible=any;if(any)sh.instanceMatrix.needsUpdate=true},
    clear(){for(const o of live)if(o.on){o.on=false;o.stop?.()}live.length=0;for(const b of bits)b.l=0;sh.visible=false;for(const m of ices){m.l=0;m.visible=false}}}}
