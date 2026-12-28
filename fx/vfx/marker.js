import * as THREE from 'three';
// The aim marker on the ground. It turns red over an enemy.
export function createMarker({scene,time}){
  const hot={value:0};const mark=new THREE.Mesh(new THREE.PlaneGeometry(.62,.62),new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,uniforms:{t:time,hot},vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float t,hot;varying vec2 u;void main(){float r=length(u),a=atan(u.y,u.x);float ring=smoothstep(.06,.02,abs(r-.62))*step(.35,abs(sin(a*2.)));float dot_=smoothstep(.13,.07,r);float tk=smoothstep(.05,.02,min(abs(u.x),abs(u.y)))*step(.7,r)*step(r,.95);gl_FragColor=vec4(mix(vec3(.95,.86,.70),vec3(1.3,.16,.08),hot),max(max(ring,dot_),tk)*.85);}'}));mark.rotation.x=-Math.PI/2;mark.position.y=.03;mark.renderOrder=5;scene.add(mark);
  return{at(p,on){hot.value=on?1:0;mark.position.set(p.x,.03,p.z)},show(on){mark.visible=on}}}
