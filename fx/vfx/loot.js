import * as THREE from 'three';
// Something lies here: a small bundle, a pool of light and a beam in the colour of its rarity. The rarer, the taller and brighter.
const LOOK={plain:[0xcfc3a8,.55,.9],magic:[0x4f8fe8,.9,1.5],rare:[0xf0b92e,1.1,2.2],unique:[0xff6a1c,1.45,3.2],way:[0x6fe6d2,1.3,3.6]}; // colour, brightness, height
export function createLoot({scene,time}){
  const add={transparent:true,depthWrite:false,blending:THREE.AdditiveBlending},up=new THREE.PlaneGeometry(1,1);up.translate(0,.5,0);const flat=new THREE.PlaneGeometry(1.5,1.5);
  const beam='uniform vec3 c;uniform float k,t,a;varying vec2 u;void main(){float x=abs(u.x-.5)*2.;float b=pow(max(0.,1.-x),3.)*pow(1.-u.y,1.6)*(.85+.15*sin(t*2.6+u.y*7.));gl_FragColor=vec4(c*b*k*a,1.);}',glow='uniform vec3 c;uniform float k,t,a;varying vec2 u;void main(){float r=length(u-.5)*2.;gl_FragColor=vec4(c*k*a*(pow(max(0.,1.-r),2.)*.75+smoothstep(.06,.0,abs(r-.52))*.35*(.7+.3*sin(t*2.6))),1.);}';
  const vs='varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',face='varying vec2 u;void main(){u=uv;vec4 w=modelMatrix*vec4(0.,position.y,0.,1.);w.xyz+=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]))*position.x*.34;gl_Position=projectionMatrix*viewMatrix*w;}';
  // the bundle: a tied sack
  const sack=new THREE.LatheGeometry([[0,0],[.12,.005],[.165,.05],[.155,.11],[.10,.165],[.042,.19],[.050,.205],[.082,.25],[.060,.255],[0,.235]].map(p=>new THREE.Vector2(...p)),14),cloth=new THREE.MeshStandardMaterial({color:0x4a3322,roughness:.92}),pool=[],live=new Set;
  function get(){let o=pool.find(o=>!o.on);if(o)return o;const un={c:{value:new THREE.Color},k:{value:1},a:{value:0},t:time},g=new THREE.Group,m=(geo,v,f)=>{const q=new THREE.Mesh(geo,new THREE.ShaderMaterial({...add,uniforms:un,vertexShader:v,fragmentShader:f}));q.frustumCulled=false;g.add(q);return q};
    o={g,un,on:false,beam:m(up,face,beam),pool:m(flat,vs,glow),sack:new THREE.Mesh(sack,cloth)};o.pool.rotation.x=-Math.PI/2;o.pool.position.y=.022;o.sack.castShadow=true;g.add(o.sack);scene.add(g);pool.push(o);return o}
  return{effects:{
    fx_loot(e){const o=get(),[c,k,h]=LOOK[e.rarity]||LOOK.plain;o.on=true;o.t=e.again?9:0;o.un.c.value.set(c);o.un.k.value=k;o.beam.scale.y=h;o.g.position.copy(e.pos);o.g.visible=true;o.sack.visible=e.rarity!=='way';o.sack.rotation.y=e.pos.x*7;live.add(o);return()=>{o.on=o.g.visible=false;live.delete(o)}},
    fx_way(e){return this.fx_loot({...e,rarity:'way'})}},
    update(dt){for(const o of live){o.t+=dt;const u=Math.min(1,o.t/.42);o.un.a.value=Math.min(1,o.t/.6);o.sack.position.y=.75*4*u*(1-u)*(1-.35*u);o.sack.rotation.x=(1-u)*2.4}},
    clear(){for(const o of live)o.on=o.g.visible=false;live.clear()}}}
