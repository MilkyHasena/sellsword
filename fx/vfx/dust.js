import * as THREE from 'three';
import {damp} from '../../contract/math.js';
const V=THREE.Vector3;
// Puffs of dust. puff(x, z, how many, how strong, height)
export function createDust({scene,onSize}){
  const DN=60,dust={p:new Float32Array(DN*3),a:new Float32Array(DN*2),v:Array.from({length:DN},()=>({l:0,v:new V})),i:0};{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(dust.p,3));g.setAttribute('q',new THREE.BufferAttribute(dust.a,2));dust.o=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{k:{value:1}},vertexShader:'attribute vec2 q;uniform float k;varying float a;void main(){a=q.x;vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=k*q.y*900./-v.z;}',fragmentShader:'varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.42,.38,.33,a*smoothstep(.5,.0,d));}'}));dust.o.frustumCulled=false;scene.add(dust.o);onSize.push(k=>dust.o.material.uniforms.k.value=k)}
  const puff=(x,z,n,s,y=.05)=>{for(let i=0;i<n;i++){const k=dust.i++%DN,d=dust.v[k],a=Math.random()*6.28;d.l=1;d.s=s;d.v.set(Math.cos(a)*s*(.5+Math.random()),.25*s,Math.sin(a)*s*(.5+Math.random()));dust.p.set([x+Math.cos(a)*.06,y,z+Math.sin(a)*.06],k*3)}};
  function update(dt){
    let any=false;dust.v.forEach((d,i)=>{if(d.l>0){any=true;d.l-=dt/.6;d.v.multiplyScalar(1-damp(3.5,dt));dust.p[i*3]+=d.v.x*dt;dust.p[i*3+1]+=d.v.y*dt;dust.p[i*3+2]+=d.v.z*dt;dust.a[i*2]=Math.max(0,d.l)*.20*Math.min(1,d.s*1.6);dust.a[i*2+1]=(.10+.42*(1-d.l))*(.5+d.s)}else dust.a[i*2]=0});dust.o.visible=any;if(any){dust.o.geometry.attributes.position.needsUpdate=true;dust.o.geometry.attributes.q.needsUpdate=true}}
  return{puff,update}}
