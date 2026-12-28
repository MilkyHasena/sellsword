import * as THREE from 'three';
const V=THREE.Vector3;
// A short streak of light for every shot in the air. Where the shots are is decided in mechanics/systems/projectiles.js.
export function createStreaks({scene},shots){
  const g=new THREE.PlaneGeometry(1,1);g.translate(-.5,0,0);const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;void main(){float w=1.-abs(u.y-.5)*2.;float a=pow(u.x,2.2)*pow(w,1.6);gl_FragColor=vec4(vec3(2.6,1.9,1.1)*a,1.);}'});
  const all=shots.map(()=>{const q=new THREE.Group();for(const r of[0,Math.PI/2]){const x=new THREE.Mesh(g,m);x.rotation.x=r;x.frustumCulled=false;q.add(x)}q.visible=false;scene.add(q);return q});
  return{update(){shots.forEach((b,i)=>{const q=all[i];q.visible=b.l>0;if(!q.visible)return;q.position.copy(b.p);q.quaternion.setFromUnitVectors(new V(1,0,0),new V(b.d.x,b.y,b.d.z).normalize());q.scale.set(Math.min(1.5,.25+b.s),.055,.055)})}}}
