import * as THREE from 'three';
import {clamp} from '../contract/math.js';
import {BRAZ} from './level.js';
// How each level is lit. moon: colour and strength, hemi: the soft light from all sides, sky: strength of the reflections
const MOOD=[{moon:[0xa9c4f0,2.5],hemi:.42,sky:.62,fog:[0x0b0f14,.026],back:0x07090c,lamp:12},
  {moon:[0x74c4b8,1.7],hemi:.44,sky:.42,fog:[0x061110,.030],back:0x020505,lamp:14.5}];
// Moonlight, the light around the hero, the fires and the candlelight.
export function createLights({scene,renderer,time,calm}){
  { // small painted night sky for reflections: cold above, embers around the horizon
    const s=new THREE.Scene(),m=new THREE.ShaderMaterial({side:THREE.BackSide,vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 p;void main(){vec3 d=normalize(p);vec3 c=mix(vec3(.030,.026,.022),vec3(.10,.15,.24),smoothstep(-.1,.8,d.y));float a=atan(d.x,d.z);c+=vec3(1.5,.58,.20)*pow(max(0.,cos(a*2.-.6)),14.)*smoothstep(.32,.0,abs(d.y-.06));c+=vec3(1.3,1.7,2.4)*smoothstep(.93,.985,dot(d,normalize(vec3(-.8,.6,.1))));gl_FragColor=vec4(c,1.);}`});
    s.add(new THREE.Mesh(new THREE.SphereGeometry(5,32,24),m));const g=new THREE.PMREMGenerator(renderer);scene.environment=g.fromScene(s,.02).texture;scene.environmentIntensity=.62;g.dispose()}
  const hemi=new THREE.HemisphereLight(0x8fa8cc,0x3a2c20,.3);scene.add(hemi);
  const moon=new THREE.DirectionalLight(0xa9c4f0,2.5);moon.castShadow=true;moon.shadow.mapSize.set(2048,2048);Object.assign(moon.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:1,far:44});moon.shadow.bias=-.0004;moon.shadow.normalBias=.022;moon.shadow.radius=3;scene.add(moon,moon.target);
  const lamp=new THREE.PointLight(0xffd9ae,5.5,8.5,1.7);scene.add(lamp); // soft light that follows the hero
  // Every brazier burns, but only the four nearest cast real light. Each fades out before it hands over to another.
  const fires=[0,1,2,3].map(i=>{const l=new THREE.PointLight(0xff8238,0,9,1.7);scene.add(l);return{l,s:i*7.3,w:[0,0],k:0}});
  const burn=(x,z)=>{const o=BRAZ.map(b=>[b,Math.hypot(b[0]-x,b[1]-z)]).sort((a,b)=>a[1]-b[1]).slice(0,5),lim=o[4][1],near=o.slice(0,4);const free=fires.filter(f=>{const m=near.findIndex(q=>q[0]===f.b);if(m<0)return true;f.k=clamp((lim-near[m][1])/1.6,0,1);near.splice(m,1);return false});
    for(const f of free){const q=near.shift();f.b=q[0];f.w[0]=q[0][0];f.w[1]=q[0][1];f.l.position.set(q[0][0],1.75,q[0][1]);f.s=q[0][0]*7.3;f.k=clamp((lim-q[1])/1.6,0,1)}};

  const vigil=new THREE.PointLight(0xffa04e,7,6.5,1.6);scene.add(vigil);const VIG=[[-3.45,-3.45],[56.8,-5.7],[57.9,23.7],[136,-3.2],[129.6,-2.6],[142.4,-2.6],[110.6,17.1]]; // candlelight: the two statues and the altar
  const pool=new THREE.PointLight(0x3fd8c0,0,13,1.3);pool.position.set(136,1.5,28); // the water of the flooded hall
  let mood=MOOD[0];
  const show=n=>{mood=MOOD[n];moon.color.set(mood.moon[0]);moon.intensity=mood.moon[1];scene.environmentIntensity=mood.sky;scene.fog.color.set(mood.fog[0]);scene.fog.density=mood.fog[1];scene.background.set(mood.back);pool.intensity=n?15:0;if(n)scene.add(pool);else pool.removeFromParent()};
  // c is what the camera looks at, pos is where he stands
  function update(c,pos,view){
    moon.position.set(c.x-13,16,c.z+2.5);moon.target.position.set(c.x,0,c.z);moon.target.updateMatrixWorld();
    lamp.position.set(pos.x+1.1,2.9,pos.z+1.5);lamp.intensity=view?15:mood.lamp;hemi.intensity=view?.9:mood.hemi;
    burn(c.x,c.z);
    for(const f of fires){const t=time.value;f.l.intensity=17*f.k*(calm?1:1+.13*Math.sin(t*9+f.s)+.09*Math.sin(t*23+f.s*2)+.07*Math.sin(t*4.1+f.s));}
    {let b=VIG[0],bd=1e9;for(const v of VIG){const d=Math.hypot(v[0]-c.x,v[1]-c.z);if(d<bd){bd=d;b=v}}vigil.position.set(b[0],1.15,b[1]);vigil.userData.k=clamp((17-bd)/5,0,1)}
    vigil.intensity=8*vigil.userData.k*(calm?1:1+.07*Math.sin(time.value*7.1)+.05*Math.sin(time.value*13.7));}
  return{fires,update,show}}
