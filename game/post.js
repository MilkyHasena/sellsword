import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
// Bloom, colour and grain over the finished picture. Also picks the resolution: it drops a little when the page runs slowly.
export function createPicture(W){const{renderer,scene,cam,time}=W;
  const comp=new EffectComposer(renderer,new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:4}));comp.addPass(new RenderPass(scene,cam));const bloom=new UnrealBloomPass(new THREE.Vector2(4,4),.42,.55,.95);comp.addPass(bloom);comp.addPass(new OutputPass());
  const grade=new ShaderPass({uniforms:{tDiffuse:{value:null},t:time,v:{value:.78}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D tDiffuse;uniform float t,v;varying vec2 u;void main(){vec3 c=texture2D(tDiffuse,u).rgb;float l=dot(c,vec3(.3,.6,.1));c=mix(vec3(l),c,.92);c=mix(c*vec3(.93,1.,1.07),c*vec3(1.05,1.,.93),smoothstep(.05,.55,l));vec2 q=u-.5;c*=1.-v*smoothstep(.25,1.05,dot(q,q)*2.3);c+=(fract(sin(dot(u*vec2(917.,613.)+fract(t),vec2(12.9898,78.233)))*43758.5453)-.5)*.018;gl_FragColor=vec4(c,1.);}'});comp.addPass(grade);
  let pr=Math.min(devicePixelRatio||1,1.75);
  const size=()=>{const w=innerWidth,h=innerHeight;renderer.setPixelRatio(pr);renderer.setSize(w,h,false);comp.setPixelRatio(pr);comp.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix();for(const f of W.onSize)f(pr,innerHeight)};addEventListener('resize',size);size();
  let slow=0,n=0;
  return{render:dt=>comp.render(dt),
    // called every frame with how long the last one really took
    pace(raw){if(++n>30&&raw<.5){slow+=(raw-slow)*.04;if(n>90&&slow>.024&&pr>.7){pr=Math.max(.7,pr*.82);size();n=31;slow=.016}}}}}
