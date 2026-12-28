import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {Rig,clamp,wrap,damp,gait,jog,SPRINT} from './rig.js';
import {PLAN} from './plan.js';
import {COLS,BRAZ,TALL,TREES,bound,inside} from './level.js';
import {Sound} from './sound.js';
import {Foe,Bolts,FIGHT} from './foe.js';
import {Spider,SPIDER} from './spider.js';
const $=i=>document.getElementById(i),V=THREE.Vector3,calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const BODY=.36,CAND=PLAN.candles;

// ---------- loading with real progress
const SIZES={"./mercenary.glb":10010964,"./courtyard.glb":6921492,"./world.glb":3995876,"./husk.glb":2015248,"./spider.glb":1088844,"./tex/A_col.jpg":754781,"./tex/A_nor.jpg":1736002,"./tex/A_orm.jpg":1303492,"./tex/B_col.jpg":909926,"./tex/B_nor.jpg":1770326,"./tex/B_orm.jpg":1617280,"./tex/floor_c.jpg":525883,"./tex/floor_n.jpg":1853209,"./tex/floor_r.jpg":489855,"./tex/stone_c.jpg":170492,"./tex/stone_n.jpg":855082,"./tex/stone_r.jpg":168284,"./tex/wood_c.jpg":57038,"./tex/wood_n.jpg":76736},total=Object.values(SIZES).reduce((a,b)=>a+b,0)||1,got={};
const tick=()=>{$('bar').firstElementChild.style.width=100*Math.min(1,Object.values(got).reduce((a,b)=>a+b,0)/total)+'%'};
async function bytes(u){const r=await fetch(u);if(!r.ok)throw Error(u+' '+r.status);const rd=r.body.getReader(),p=[];let n=0;for(;;){const{done,value}=await rd.read();if(done)break;p.push(value);n+=value.length;got[u]=n;tick()}const o=new Uint8Array(n);let k=0;for(const a of p){o.set(a,k);k+=a.length}return o.buffer}
const tl=new THREE.TextureLoader();
const tex=async(u,srgb,rep)=>{const t=await tl.loadAsync(u);got[u]=SIZES[u]||0;tick();if(srgb)t.colorSpace=THREE.SRGBColorSpace;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.flipY=false;t.anisotropy=8;return t};
const glb=async u=>new GLTFLoader().parseAsync(await bytes(u),'');

async function boot(){
  let renderer;const canvas=$('c');
  try{renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'})}catch(e){$('msg').textContent='This page needs WebGL 2, and this browser did not start it. Try another browser, or turn on hardware acceleration.';return}
  const T='./tex/';
  const [cg,eg,wg,hg,spg,Ac,An,Ao,Bc,Bn,Bo,fc,fn,fr,sc,sn,sr,wc,wn]=await Promise.all([glb('./mercenary.glb'),glb('./courtyard.glb'),glb('./world.glb'),glb('./husk.glb'),glb('./spider.glb'),tex(T+'A_col.jpg',1),tex(T+'A_nor.jpg'),tex(T+'A_orm.jpg'),tex(T+'B_col.jpg',1),tex(T+'B_nor.jpg'),tex(T+'B_orm.jpg'),tex(T+'floor_c.jpg',1,1),tex(T+'floor_n.jpg',0,1),tex(T+'floor_r.jpg',0,1),tex(T+'stone_c.jpg',1,1),tex(T+'stone_n.jpg',0,1),tex(T+'stone_r.jpg',0,1),tex(T+'wood_c.jpg',1,1),tex(T+'wood_n.jpg',0,1)]);
  $('msg').textContent='Lighting the braziers';
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.27;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x07090c);scene.fog=new THREE.FogExp2(0x0b0f14,.026);
  const cam=new THREE.PerspectiveCamera(27,1,.1,90);

  // ---------- light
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

  const vigil=new THREE.PointLight(0xffa04e,7,6.5,1.6);scene.add(vigil);const VIG=[[-3.45,-3.45],[56.8,-5.7],[57.9,23.7]]; // candlelight: the two statues and the altar
  // ---------- courtyard
  const lam=(o)=>new THREE.MeshStandardMaterial(o);
  const EM={floor:lam({map:fc,normalMap:fn,roughnessMap:fr,aoMap:fr,vertexColors:true}),stone:lam({map:sc,normalMap:sn,roughnessMap:sr,aoMap:sr,vertexColors:true,color:0xd8d2c8}),iron:lam({color:0x1b1a1a,roughness:.55,metalness:.85,vertexColors:true}),wood:lam({map:wc,normalMap:wn,roughness:.85,vertexColors:true}),banner:lam({color:0x4a100c,roughness:.95,side:THREE.DoubleSide,vertexColors:true}),grass:lam({color:0x39401f,roughness:.95,side:THREE.DoubleSide}),leaf:lam({vertexColors:true,roughness:.8,side:THREE.DoubleSide}),wax:lam({color:0xb9a27c,roughness:.6,vertexColors:true,emissive:0x8a3d10,emissiveIntensity:.55}),bark:lam({map:wc,normalMap:wn,color:0x8c8a86,roughness:.95,vertexColors:true}),water:lam({color:0x05090a,roughness:.06,metalness:.1})};
  EM.floor.normalScale.set(1,-1);EM.stone.normalScale.set(1,-1);EM.wood.normalScale.set(1,-1);EM.bark.normalScale.set(1.8,-1.8);
  // Anything standing between the camera and the hero dissolves around him.
  const see={value:new THREE.Vector4(0,0,0,0)};for(const k of['stone','iron','wood','bark','leaf'])EM[k].onBeforeCompile=s=>{s.uniforms.see=see;s.fragmentShader='uniform vec4 see;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(see.w>0.){vec3 fp=-vViewPosition,hd=normalize(see.xyz);float al=dot(fp,hd),gap=length(see.xyz)-al;if(gap>.75){vec3 o_=fp-hd*al;float d_=length(vec2(o_.x,o_.y*.72));float keep_=smoothstep(.45,1.05,d_)+(1.-smoothstep(.75,1.2,gap));if(keep_<fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*.92+.04)discard;}}')};
  const yard=eg.scene;yard.traverse(o=>{if(o.isMesh){const k=o.material.name;o.material=EM[k];o.receiveShadow=true;o.castShadow=k!=='floor'&&k!=='grass'&&k!=='water'}});scene.add(yard);
  // Beyond the courtyard: each kit piece is stored once and drawn wherever the plan puts it, grouped by area so that far areas are skipped.
  {const kit={},f32=(a,n)=>{const o=new Float32Array(a.count*n);for(let i=0;i<a.count;i++){o[i*n]=a.getX(i);o[i*n+1]=a.getY(i);if(n>2)o[i*n+2]=a.getZ(i)}return new THREE.BufferAttribute(o,n)};wg.scene.updateMatrixWorld(true);
    wg.scene.traverse(o=>{if(!o.isMesh)return;const k=o.material.name,g=o.geometry;for(const n of['position','normal'])g.setAttribute(n,f32(g.attributes[n],3));g.applyMatrix4(o.matrixWorld);const flat=k==='floor'||k==='grass';if(k==='floor'){const m=new THREE.Mesh(g,EM.floor);m.receiveShadow=true;scene.add(m)}else(kit[o.name.split('__')[0]]??=[]).push([g,EM[k],!flat])});
    const M=new THREE.Matrix4,q=new THREE.Quaternion,U=new V(0,1,0),p=new V,s=new V;
    for(const zone of Object.values(PLAN.put))for(const[n,l]of Object.entries(zone))for(const[g,m,cast]of kit[n]){const I=new THREE.InstancedMesh(g,m,l.length);l.forEach(([x,z,a,k],i)=>I.setMatrixAt(i,M.compose(p.set(x,0,z),q.setFromAxisAngle(U,a),s.setScalar(k))));I.castShadow=cast&&n!=='cliff'&&n!=='span'&&n!=='leaves';I.receiveShadow=true;I.computeBoundingSphere();scene.add(I)}}
  const time={value:0};
  EM.banner.onBeforeCompile=s=>{s.uniforms.t=time;s.vertexShader='uniform float t;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat k=clamp((3.5-position.y)/2.7,0.,1.);transformed.z+=k*(.06*sin(t*1.1+position.x*2.+position.y*2.)+.05);')};
  // Floor: the slabs tile, so everything that would give the repeat away is laid over them in world space.
  const wv='float wh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float wn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(wh(i),wh(i+vec2(1,0)),f.x),mix(wh(i+vec2(0,1)),wh(i+vec2(1,1)),f.x),f.y);}float wf(vec2 p){return wn(p)*.5+wn(p*2.07+3.)*.27+wn(p*4.3+7.)*.15+wn(p*9.1)*.08;}'+
  // how worn the ground is: the yard's rim, paths through the graves, bare earth between them
  'float seg(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}float wear(vec2 q){if(max(q.x,q.y)<11.3)return max(abs(q.x),abs(q.y));if(q.x<13.2&&q.y>11.3){float d=min(seg(q,vec2(0.,10.),vec2(0.,22.)),seg(q,vec2(0.,22.),vec2(14.,22.)));return 6.6+smoothstep(.9,2.6,d+1.4*(wn(q*.9)-.5))*5.;}return 7.6;}float bare(vec2 q){return q.x<13.2&&q.y>11.3?.24*smoothstep(8.,11.,wear(q)):0.;}';
  // The first point light is the soft one that follows him: it lights the floor but must not show up as a lamp in the puddles.
  const RE='RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );',LB=THREE.ShaderChunk.lights_fragment_begin.replace(RE,'spec_=reflectedLight.directSpecular;'+RE+'if(UNROLLED_LOOP_INDEX==0)reflectedLight.directSpecular=spec_;');
  EM.floor.onBeforeCompile=s=>{s.uniforms.dirtN={value:sn};s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_begin>','vec3 spec_;\n'+LB);
    s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
    s.fragmentShader='varying vec3 vW;uniform sampler2D dirtN;'+wv+'\nfloat pud,drt,mos;\n'+s.fragmentShader
      .replace('#include <map_fragment>',`#include <map_fragment>
        vec2 q=vW.xz;float edge=wear(q),rc=length(q);float seam=1.-smoothstep(.25,.9,texture2D(aoMap,vAoMapUv).r);
        float ma=wf(q*.23+11.),mb=wf(q*.41+31.),mc=wf(q*1.7+5.);
        float keep=smoothstep(3.3,4.6,rc);
        drt=smoothstep(.0,.16,mb+.10*mc+.17*smoothstep(6.5,10.,edge)+bare(q)-.66+.05*seam+.075)*keep;
        pud=smoothstep(.0,.045,ma+.10*seam+.05*mc-.605)*(1.-drt)*smoothstep(1.9,3.,abs(rc-3.2)+1.6);
        float damp_=smoothstep(-.10,.03,ma+.05*mc-.605);
        mos=smoothstep(.50,.74,wf(q*.6+57.)+.22*seam+.12*smoothstep(7.,10.,edge)-.04)*(1.-pud)*(1.-drt);
        diffuseColor.rgb*=mix(.62,1.32,smoothstep(.3,.7,wf(q*.16+80.)))*mix(1.,.80,smoothstep(.45,.65,mc));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.026,.033,.012)*(.6+1.1*mc),mos*.72);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.042,.032,.022)*(.55+.9*mc),drt*.92);
        diffuseColor.rgb*=1.-.42*damp_-.25*pud;`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=mix(roughnessFactor,.93,max(drt,mos*.8));roughnessFactor=mix(roughnessFactor-.22*damp_*(1.-drt),.12,pud);`)
      .replace('#include <normal_fragment_maps>',`vec3 gN=normal;
        #include <normal_fragment_maps>
        vec3 dn=texture2D(dirtN,q*.55).xyz*2.-1.;normal=normalize(mix(normal,normalize(gN+(viewMatrix*vec4(dn.x,0.,-dn.y,0.)).xyz*.9),drt*.9));
        normal=normalize(mix(normal,gN,pud*.965));
        vec3 dx_=dFdx(normal),dy_=dFdy(normal);roughnessFactor=min(1.,sqrt(roughnessFactor*roughnessFactor+min(.22,1.4*(dot(dx_,dx_)+dot(dy_,dy_)))));`)};
  const leafSee=EM.leaf.onBeforeCompile;EM.leaf.onBeforeCompile=s=>{leafSee(s);s.uniforms.t=time;s.vertexShader='uniform float t;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat lw=smoothstep(.15,.8,position.y);transformed+=lw*.012*vec3(sin(t*1.6+position.y*5.+position.x*3.),cos(t*1.3+position.z*4.),sin(t*1.9+position.x*4.));')};
  // What he is stepping on. The puddle and dirt pattern is drawn once from above and read back, so footsteps match the floor you see.
  const snd=new Sound(),WELL=[6.7,.7];snd.where=fires.map(f=>f.w);
  {const X0=-12,Z0=-12,W=80,H=46,N=960,NH=552,rt=new THREE.WebGLRenderTarget(N,NH,{depthBuffer:false}),px=new Uint8Array(N*NH*4),q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({depthTest:false,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`varying vec2 u;${wv}void main(){vec2 q=vec2(${X0}.,${Z0}.)+u*vec2(${W}.,${H}.);float edge=wear(q),rc=length(q),mc=wf(q*1.7+5.),keep=smoothstep(3.3,4.6,rc);
      float drt=smoothstep(.0,.16,wf(q*.41+31.)+.10*mc+.17*smoothstep(6.5,10.,edge)+bare(q)-.585)*keep,pud=smoothstep(.0,.045,wf(q*.23+11.)+.05*mc-.605)*(1.-drt)*smoothstep(1.9,3.,abs(rc-3.2)+1.6);gl_FragColor=vec4(pud,drt,0.,1.);}`})),s2=new THREE.Scene;q.frustumCulled=false;s2.add(q);
    renderer.setRenderTarget(rt);renderer.render(s2,new THREE.Camera);renderer.readRenderTargetPixels(rt,0,0,N,NH,px);renderer.setRenderTarget(null);rt.dispose();q.geometry.dispose();q.material.dispose();
    snd.ground=(x,z)=>{const k=4*(clamp(Math.floor((x-X0)/W*N),0,N-1)+N*clamp(Math.floor((z-Z0)/H*NH),0,NH-1));return px[k]>125?'wet':TREES.some(t=>Math.hypot(x-t[0],z-t[1])<2.6)?'leaf':px[k+1]>125?'dirt':'stone'}}
  // sky seen from low angles: cloud banks lit by the moon
  {const m=new THREE.Mesh(new THREE.SphereGeometry(60,32,20),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{t:time},vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform float t;varying vec3 p;${wv}void main(){vec3 d=normalize(p);vec2 q=d.xz/(abs(d.y)+.22);float c=wf(q*1.3+t*.006),e=wf(q*3.1-t*.009);float m=max(0.,dot(d,normalize(vec3(-.78,.42,.15))));vec3 k=mix(vec3(.010,.014,.021),vec3(.030,.040,.056),smoothstep(.35,.75,c*.7+e*.4));k+=vec3(.16,.21,.30)*pow(m,7.)*smoothstep(.25,.8,c)*.8+vec3(.9,1.05,1.25)*smoothstep(.9975,.9982,m)*smoothstep(.75,.35,c);k=mix(vec3(.012,.016,.022),k,smoothstep(-.02,.22,d.y));gl_FragColor=vec4(k,1.);}`}));m.renderOrder=-5;m.frustumCulled=false;scene.add(m);fires.sky=m}
  // candles: one draw call of flickering flames, and a warm pool of light painted under them
  {const N=CAND.length,g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(CAND.flat()),3));g.setAttribute('s',new THREE.BufferAttribute(new Float32Array(N).map((_,i)=>i*1.7),1));
    const m=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{t:time,k:{value:1}},vertexShader:'attribute float s;uniform float t,k;varying float f;void main(){f=.8+.2*sin(t*11.+s*5.)*sin(t*7.3+s);vec4 v=modelViewMatrix*vec4(position+vec3(0.,.028,0.),1.);gl_Position=projectionMatrix*v;gl_PointSize=k*projectionMatrix[1][1]*62./-v.z;}',fragmentShader:'varying float f;void main(){vec2 p=gl_PointCoord-.5;p.y+=.02;float a=smoothstep(.13,.0,length(vec2(p.x*2.3,p.y*(p.y<0.?.85:1.7))));float h=exp(-dot(p,p)*26.)*.22;gl_FragColor=vec4((vec3(4.,2.1,.7)*a+vec3(1.,.42,.12)*h)*f,1.);}'}));m.frustumCulled=false;scene.add(m);fires.cand=m;
    const gl=new THREE.Mesh(new THREE.PlaneGeometry(5.4,5.4),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{t:time},vertexShader:'varying vec2 u;void main(){u=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float t;varying vec2 u;void main(){float d=length(u)*2.;gl_FragColor=vec4(vec3(.30,.115,.030)*pow(max(0.,1.-d),1.8)*(.92+.08*sin(t*6.)),1.);}'}));gl.rotation.x=-Math.PI/2;gl.position.set(-4.0,.022,-4.0);scene.add(gl);for(const[x,z]of[[56.8,-6.4],[57.3,23.1]]){const c=gl.clone();c.position.set(x,.024,z);scene.add(c)}}
  // fire: three crossed-free billboards per brazier, plus embers
  const noise='float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){return n(p)*.5+n(p*2.1)*.3+n(p*4.3)*.2;}';
  const fireM=s=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{t:time,s:{value:s}},vertexShader:'varying vec2 u;void main(){u=uv;vec4 c=modelMatrix*vec4(0.,0.,0.,1.);vec3 r=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));vec3 w=c.xyz+r*position.x+vec3(0.,position.y,0.);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',fragmentShader:`uniform float t,s;varying vec2 u;${noise}void main(){vec2 p=u;p.x-=.5;p.x+=(fb(vec2(p.x*3.+s,p.y*2.6-t*1.9))-.5)*.42*p.y;float w=mix(.30,.03,pow(p.y,.75))*(1.-smoothstep(.0,.06,.03-p.y));float f=fb(vec2(u.x*5.+s*3.,u.y*3.2-t*2.7));float a=smoothstep(w,w*.15,abs(p.x))*smoothstep(1.,.15,p.y+f*.75-.12);vec3 c=mix(vec3(1.5,.22,.03),vec3(3.2,1.45,.38),smoothstep(.25,.9,a*(1.15-p.y)));gl_FragColor=vec4(c*a,a);}`});
  const fg=new THREE.PlaneGeometry(.95,1.25);fg.translate(0,.55,0);
  BRAZ.forEach(([x,z],i)=>{const m=new THREE.Mesh(fg,fireM(i*3.1));m.position.set(x,.98,z);scene.add(m);const m2=new THREE.Mesh(fg,fireM(i*3.1+9));m2.position.set(x+.05,.96,z+.06);m2.scale.setScalar(.72);scene.add(m2)});
  {const N=28*BRAZ.length,p=new Float32Array(N*3),r=new Float32Array(N*4);for(let i=0;i<N;i++){const b=BRAZ[i%BRAZ.length];p.set([b[0],1.1,b[1]],i*3);r.set([Math.random(),Math.random(),Math.random(),Math.random()],i*4)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('r',new THREE.BufferAttribute(r,4));
    const e=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{t:time,k:{value:1}},vertexShader:'attribute vec4 r;uniform float t,k;varying float a;void main(){float l=fract(t*(.16+.2*r.x)+r.y);vec3 p=position;p.y+=l*2.6;p.x+=(r.z-.5)*.4+sin(t*1.7+r.x*30.)*.22*l+l*.35;p.z+=(r.w-.5)*.4+cos(t*1.4+r.y*30.)*.22*l;a=smoothstep(0.,.08,l)*(1.-l);vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=k*(18.+20.*r.w)/-v.z;}',fragmentShader:'varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(3.,.9,.18)*a*smoothstep(.5,.1,d),1.);}'}));e.frustumCulled=false;scene.add(e);fires.pts=e}
  // ground mist
  const mists=[],mid={value:new THREE.Vector2};[.35,.85].forEach((y,i)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(44,44),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:time,o:{value:i*13},mid},vertexShader:'varying vec2 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xz;gl_Position=projectionMatrix*viewMatrix*p;}',fragmentShader:`uniform float t,o;uniform vec2 mid;varying vec2 w;${noise}void main(){float f=fb(w*.32+o+vec2(t*.05,t*.03))*fb(w*.13-o-vec2(t*.02,0.));float e=smoothstep(7.,16.,length(w-mid));gl_FragColor=vec4(vec3(.20,.26,.33),smoothstep(.12,.55,f)*(.015+.17*e));}`}));m.rotation.x=-Math.PI/2;m.position.y=y;m.renderOrder=2;scene.add(m);mists.push(m)});
  // the drop: banks of mist that swallow the masonry below the edges
  [-1.1,-2.1,-3.4].forEach((y,i)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(180,130),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:time,o:{value:i*7.7},a:{value:[.42,.72,1][i]}},vertexShader:'varying vec2 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xz;gl_Position=projectionMatrix*viewMatrix*p;}',fragmentShader:`uniform float t,o,a;varying vec2 w;${noise}void main(){float f=fb(w*.16+o+vec2(t*.05,t*.02))*.65+fb(w*.42-o-vec2(t*.03,-t*.04))*.35;gl_FragColor=vec4(mix(vec3(.012,.017,.024),vec3(.075,.10,.135),smoothstep(.25,.75,f)),a*mix(smoothstep(.22,.62,f),1.,a*a));}`}));m.rotation.x=-Math.PI/2;m.position.set(28,y,10);m.renderOrder=-1-i;scene.add(m)});
  // footstep and landing dust
  const DN=60,dust={p:new Float32Array(DN*3),a:new Float32Array(DN*2),v:Array.from({length:DN},()=>({l:0,v:new V})),i:0};{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(dust.p,3));g.setAttribute('q',new THREE.BufferAttribute(dust.a,2));dust.o=new THREE.Points(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{k:{value:1}},vertexShader:'attribute vec2 q;uniform float k;varying float a;void main(){a=q.x;vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=k*q.y*900./-v.z;}',fragmentShader:'varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.42,.38,.33,a*smoothstep(.5,.0,d));}'}));dust.o.frustumCulled=false;scene.add(dust.o)}
  const puff=(x,z,n,s,y=.05)=>{for(let i=0;i<n;i++){const k=dust.i++%DN,d=dust.v[k],a=Math.random()*6.28;d.l=1;d.s=s;d.v.set(Math.cos(a)*s*(.5+Math.random()),.25*s,Math.sin(a)*s*(.5+Math.random()));dust.p.set([x+Math.cos(a)*.06,y,z+Math.sin(a)*.06],k*3)}};

  // ---------- hero
  const rig=new Rig(cg);const MM=(m,n,o)=>new THREE.MeshStandardMaterial({map:m,normalMap:n,roughnessMap:o,metalnessMap:o,aoMap:o,roughness:1,metalness:1});
  const HM={atlasA:MM(Ac,An,Ao),atlasB:MM(Bc,Bn,Bo),hair:new THREE.MeshStandardMaterial({color:0x3d2a1e,roughness:.55,vertexColors:true,envMapIntensity:.35})};HM.atlasA.normalScale.set(1,-1);HM.atlasB.normalScale.set(1,-1);
  // a cool edge light on the hero only, so he reads against dark stone
  const rim={value:.5};for(const m of Object.values(HM))m.onBeforeCompile=s=>{s.uniforms.rim=rim;s.fragmentShader='uniform float rim;\n'+s.fragmentShader.replace('#include <opaque_fragment>','float rf=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.)*saturate(normal.y*.6+.5);outgoingLight+=vec3(.42,.58,.85)*rf*rim*(.25+diffuseColor.rgb);\n#include <opaque_fragment>')};
  const skins=[];rig.model.traverse(o=>{if(o.isMesh){o.material=HM[o.material.name]||HM.hair;const hair=o.material===HM.hair;o.castShadow=!hair;o.receiveShadow=true;if(hair)o.material.side=THREE.DoubleSide;o.frustumCulled=false;skins.push(o)}});scene.add(rig.root);
  let tris=0;for(const s of skins)tris+=(s.geometry.index?.count??s.geometry.attributes.position.count)/3;
  const bones=Object.values(rig.b);

  // ---------- aim marker
  const hot={value:0};const mark=new THREE.Mesh(new THREE.PlaneGeometry(.62,.62),new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,uniforms:{t:time,hot},vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float t,hot;varying vec2 u;void main(){float r=length(u),a=atan(u.y,u.x);float ring=smoothstep(.06,.02,abs(r-.62))*step(.35,abs(sin(a*2.)));float dot_=smoothstep(.13,.07,r);float tk=smoothstep(.05,.02,min(abs(u.x),abs(u.y)))*step(.7,r)*step(r,.95);gl_FragColor=vec4(mix(vec3(.95,.86,.70),vec3(1.3,.16,.08),hot),max(max(ring,dot_),tk)*.85);}'}));mark.rotation.x=-Math.PI/2;mark.position.y=.03;mark.renderOrder=5;scene.add(mark);

  // ---------- post
  const comp=new EffectComposer(renderer,new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:4}));comp.addPass(new RenderPass(scene,cam));const bloom=new UnrealBloomPass(new THREE.Vector2(4,4),.42,.55,.95);comp.addPass(bloom);comp.addPass(new OutputPass());
  const grade=new ShaderPass({uniforms:{tDiffuse:{value:null},t:time,v:{value:.78}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D tDiffuse;uniform float t,v;varying vec2 u;void main(){vec3 c=texture2D(tDiffuse,u).rgb;float l=dot(c,vec3(.3,.6,.1));c=mix(vec3(l),c,.92);c=mix(c*vec3(.93,1.,1.07),c*vec3(1.05,1.,.93),smoothstep(.05,.55,l));vec2 q=u-.5;c*=1.-v*smoothstep(.25,1.05,dot(q,q)*2.3);c+=(fract(sin(dot(u*vec2(917.,613.)+fract(t),vec2(12.9898,78.233)))*43758.5453)-.5)*.018;gl_FragColor=vec4(c,1.);}'});comp.addPass(grade);
  let pr=Math.min(devicePixelRatio||1,1.75);
  const size=()=>{const w=innerWidth,h=innerHeight;renderer.setPixelRatio(pr);renderer.setSize(w,h,false);comp.setPixelRatio(pr);comp.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix();fires.pts.material.uniforms.k.value=pr;fires.cand.material.uniforms.k.value=pr*innerHeight/700;dust.o.material.uniforms.k.value=pr};addEventListener('resize',size);size();

  // ---------- input
  const keys=new Set(),mouse=new THREE.Vector2(.25,-.1),ray=new THREE.Raycaster(),ground=new THREE.Plane(new V(0,1,0),0),aim=new V(2,0,2);let zoom=11.5,zoomT=11.5,view=false,stick=null,drag=null;
  const SHIFT={ShiftLeft:1,ShiftRight:1};
  const MOVE={KeyW:[0,-1],ArrowUp:[0,-1],KeyS:[0,1],ArrowDown:[0,1],KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0]};
  addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||(e.target.tagName==='INPUT'&&!/^Key/.test(e.code)))return;if(SHIFT[e.code])keys.add(e.code);else if(MOVE[e.code]||(e.code==='Space'&&!view)){if(e.code==='Space'&&e.target.tagName==='BUTTON')return;e.preventDefault();keys.add(e.code);if(e.code==='Space'&&!e.repeat)want=FEEL.buffer;wake()}});
  addEventListener('keyup',e=>keys.delete(e.code));
  const foc=()=>{$('focus').hidden=document.hasFocus()||view||matchMedia('(pointer:coarse)').matches};addEventListener('blur',()=>{keys.clear();trigger=null;foc()});addEventListener('focus',foc);
  const setM=e=>{mouse.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);mx=e.clientX;my=e.clientY};let mx=0,my=0;
  addEventListener('pointermove',e=>{if(stick&&e.pointerId===stick.id){stick.x=clamp((e.clientX-stick.ox)/46,-1,1);stick.y=clamp((e.clientY-stick.oy)/46,-1,1);stick.run=Math.hypot(e.clientX-stick.ox,e.clientY-stick.oy)>74;$('stick').firstElementChild.style.transform=`translate(${stick.x*40}px,${stick.y*40}px)`;return}
    if(view&&drag){orb.y-=(e.clientX-drag.x)*.008;orb.p=clamp(orb.p+(e.clientY-drag.y)*.006,-.25,1.35);drag={x:e.clientX,y:e.clientY}}setM(e)});
  canvas.addEventListener('pointerdown',e=>{canvas.focus();foc();if(view){drag={x:e.clientX,y:e.clientY};return}if(e.pointerType==='touch'&&e.clientX<innerWidth*.45&&!stick){stick={id:e.pointerId,ox:e.clientX,oy:e.clientY,x:0,y:0};const s=$('stick');s.hidden=false;s.style.left=e.clientX+'px';s.style.top=e.clientY+'px';s.firstElementChild.style.transform='';wake()}else{setM(e);if(e.button===0){trigger=e.pointerId;shotAsk=.25;wake()}}});
  const up=e=>{drag=null;if(e.pointerId===trigger)trigger=null;if(stick&&e.pointerId===stick.id){stick=null;$('stick').hidden=true}};addEventListener('pointerup',up);addEventListener('pointercancel',up);
  canvas.addEventListener('wheel',e=>{e.preventDefault();const k=Math.exp(e.deltaY*.0011);if(view)orb.dT=clamp(orb.dT*k,1.1,7);else zoomT=clamp(zoomT*k,5.5,19)},{passive:false});canvas.addEventListener('contextmenu',e=>e.preventDefault());

  // ---------- the fight
  let trigger=null,aimed=0,shotAsk=0,reload=0,kick=0,stun=0,safe=0,wounds=0;const muzzle=new V,sdir=new V,fp=new V,seg=new V;
  const turnTo={t:0}; // only one of them attacks at a time
  const deal={scene,snd,puff,COLS,turnTo,onHit(d){if(safe>0||view)return;safe=.9;stun=.26;wounds++;roll=null;want=0;vel.copy(d).multiplyScalar(3.1);leanV.addScaledVector(d,3.4);if(!calm)thump=.05;puff(pos.x,pos.z,4,.4);snd.wound();const h=$('hurt');h.style.transition='none';h.style.opacity=calm?.4:.6;h.offsetWidth;h.style.transition='opacity .7s';h.style.opacity=0}};
  const foe=new Foe(hg,deal),spider=new Spider(spg,deal),foes=[foe,spider],wake=()=>{for(const f of foes)f.wake()};let lock=null;
  $('foes').innerHTML=foes.map(f=>`<div class="foe" hidden>${'<i></i>'.repeat(f.max)}</div>`).join('');
  const bolts=new Bolts({scene,snd,puff,TALL});
  // Is the cursor on the husk? Measured against its whole height, so you aim at the body and not at the floor behind it.
  function over(){let r=null,b=1;for(const f of foes){if(!f.alive)continue;const w=f===spider?.52:.40;fp.copy(f.pos);seg.copy(fp);seg.y=f.top;fp.y=f===spider?f.hop+.1:.1;const d=Math.sqrt(ray.ray.distanceSqToSegment(fp,seg))/w;if(d<b){b=d;r=f}}return r}
  function shoot(dt){shotAsk-=dt;reload-=dt;kick*=1-damp(11,dt);if(trigger!==null)shotAsk=Math.max(shotAsk,.05);aimed=shotAsk>0?Math.max(aimed,.3):aimed-dt;if(shotAsk<=0||reload>0||roll||rollW>.35||stun>0||view||rig.run>.55)return;if(Math.abs(wrap(aimYaw-yaw-torso))>.45)return; // wait until he has turned to face it
    shotAsk=0;aimed=.75;reload=.60;kick=.13;rig.b.weapon.getWorldPosition(muzzle);sdir.set(aim.x-muzzle.x,0,aim.z-muzzle.z);if(sdir.length()<.9)sdir.set(Math.sin(aimYaw),0,Math.cos(aimYaw));sdir.normalize();muzzle.addScaledVector(sdir,.30);const run=Math.hypot(aim.x-muzzle.x,aim.z-muzzle.z);bolts.fire(muzzle,sdir,lock===spider?clamp((.38+spider.hop-muzzle.y)/Math.max(.6,run-.3),-1.2,.6):0);snd.shoot()}
  function fight(dt){safe-=dt;stun-=dt;shoot(dt);turnTo.t-=dt;bolts.update(dt,foes);const safeRoll=!!roll&&roll.t<RD*.74;for(const f of foes)f.update(dt,pos,safeRoll);
    if(foe.alive&&spider.alive&&spider.state!=='leap'){const x=spider.pos.x-foe.pos.x,z=spider.pos.z-foe.pos.z,d=Math.hypot(x,z);if(d<.95&&d>1e-4){const k=(.95-d)/d*damp(14,dt);spider.pos.x+=x*k;spider.pos.z+=z*k}}
    foes.forEach((f,i)=>{const m=$('foes').children[i];f.pips=f.sting.value>.5?2.6:(f.pips||0)-dt;const on=f.pips>0&&f.alive;m.hidden=!on;if(on){fp.copy(f.pos);fp.y=f.top+.27;fp.project(cam);m.style.transform=`translate(${(fp.x+1)/2*innerWidth}px,${(1-fp.y)/2*innerHeight}px) translate(-50%,-100%)`;[...m.children].forEach((c,i)=>c.className=i<f.hp?'':'x')}})}

  // ---------- controller
  const pos=new V(0,0,1.2),vel=new V(),lv=new V(),wish=new V(),CR=new V(1,0,-1).normalize(),CD=new V(1,0,1).normalize();
  let yaw=.7,aimYaw=.7,torso=0,head=0,turning=false,want=0,roll=null,cool=0,pitch=0,rollW=0,rollT=0;
  const saved=self.claude?.hot?.data;if(saved&&Number.isFinite(saved.x)){pos.set(saved.x,0,saved.z);yaw=saved.yaw;zoom=zoomT=saved.zoom}
  self.claude?.hot?.snapshot?.(()=>({x:pos.x,z:pos.z,yaw,zoom:zoomT}));
  function solids(){for(const[x,z,r]of COLS){const dx=pos.x-x,dz=pos.z-z,d=Math.hypot(dx,dz),m=r+BODY;if(d<m&&d>1e-5){const nx=dx/d,nz=dz/d;pos.x=x+nx*m;pos.z=z+nz*m;const k=vel.x*nx+vel.z*nz;if(k<0){vel.x-=nx*k;vel.z-=nz*k}}}tmp.copy(pos);if(bound(pos)){
      // brushing past the edge of a gateway: slide around it instead of catching on it
      const bx=Math.abs(tmp.x-pos.x)>1e-6,bz=Math.abs(tmp.z-pos.z)>1e-6,go=Math.min(.05,vel.length()*.016);if(bx!==bz&&!roll)for(const s of[.05,-.05,.15,-.15,.3,-.3])if(bx?inside(tmp.x,pos.z+s):inside(pos.x+s,tmp.z)){const k=Math.sign(s)*Math.min(Math.abs(s),go);if(bx)pos.z+=k;else pos.x+=k;return}
      if(Math.abs(tmp.x-pos.x)>1e-6)vel.x=0;if(Math.abs(tmp.z-pos.z)>1e-6)vel.z=0}}
  // ---- feel: every number that shapes the walk and the roll
  const FEEL={jog:1,sprint:1,pace:1.1,start:14,stop:13,turn:20,surge:.05,lean:.0085,face:13,sink:.010,land:.035,roll:3.7,buffer:.26,cool:.05,steer:.07};
  const RD=.72,CLIP=.86; // dodge length in seconds, and the length of the clip that is played faster to fit it
  // Roll speed over the clip: push off, carry through the tumble, then bleed off as the feet come down.
  const PROFILE=[[0,.18],[.13,.88],[.24,1],[.44,.90],[.58,.62],[.70,.24],[.82,.05],[1,0]];
  const shape=u=>{for(let i=1;i<PROFILE.length;i++){const[a,x]=PROFILE[i-1],[b,y]=PROFILE[i];if(u<=b){const k=(u-a)/(b-a);return x+(y-x)*k*k*(3-2*k)}}return 0};
  const TRAVEL=[0];for(let i=1;i<=200;i++)TRAVEL[i]=TRAVEL[i-1]+shape((i-.5)/200);
  const ease=u=>{u=clamp(u,0,1)*200;const i=Math.min(199,Math.floor(u));return(TRAVEL[i]+(TRAVEL[i+1]-TRAVEL[i])*(u-i))/TRAVEL[200]};
  function play(dt){
    ray.setFromCamera(mouse,cam);ray.ray.intersectPlane(ground,aim)||0;lock=over();hot.value=lock?1:0;if(lock)aim.set(lock.pos.x,0,lock.pos.z);const dx=aim.x-pos.x,dz=aim.z-pos.z,dist=Math.hypot(dx,dz);if(dist>.35)aimYaw=Math.atan2(dx,dz);
    let ix=0,iy=0;for(const k of keys)if(MOVE[k]){ix+=MOVE[k][0];iy+=MOVE[k][1]}if(stick){ix+=stick.x;iy+=stick.y}
    wish.set(0,0,0).addScaledVector(CR,ix).addScaledVector(CD,iy);if(stun>0)wish.set(0,0,0);const wl=wish.length();if(wl>1)wish.divideScalar(wl);
    want-=dt;cool-=dt;
    if(want>0&&!roll&&cool<=0&&stun<.10){want=0;const d=wish.lengthSq()>.02?wish.clone().normalize():new V(Math.sin(yaw),0,Math.cos(yaw));carry=vel.length();roll={t:0,yaw:Math.atan2(d.x,d.z),d,s:0,far:FEEL.roll*(1+.2*spr)};puff(pos.x,pos.z,5,.5);rig.plant();snd.roll(pos)}
    // Shooting slows him to a walk that faces the aim. Otherwise he jogs, still facing the aim. Sprinting he turns into his run.
    const firing=aimed>0,fast=!firing&&!roll&&wl>.02&&stun<=0&&(keys.has('ShiftLeft')||keys.has('ShiftRight')||!!stick?.run);spr+=((fast?1:0)-spr)*damp(fast?9:16,dt);
    const top=firing?2.05:fast||spr>.5?SPRINT.v*FEEL.sprint*.85:jog(0).v*FEEL.jog;
    if(roll){
      const p0=roll.s;roll.t+=dt;if(roll.t<FEEL.steer&&wish.lengthSq()>.02){roll.d.copy(wish).normalize();roll.yaw=Math.atan2(roll.d.x,roll.d.z)}
      const go=roll.t>RD*.68&&wish.lengthSq()>.02;roll.s=ease(roll.t/RD)*roll.far;const st=roll.s-p0;pos.addScaledVector(roll.d,st);vel.copy(roll.d).multiplyScalar(Math.min(st/dt,top));
      yaw+=wrap(roll.yaw-yaw)*damp(26,dt);rollT=roll.t*CLIP/RD;if(!roll.down&&roll.t>RD*.64){roll.down=1;sinkV=FEEL.land*34;if(!calm)thump=.02;puff(pos.x,pos.z,6,.5);snd.land(pos)}if(!roll.hit&&roll.t>.30){roll.hit=1;puff(pos.x,pos.z,8,.7);snd.hit(pos)}
      if(go&&st/dt<=Math.max(2.3,top)){roll=null;cool=FEEL.cool;rig.phase=.05}else if(roll.t>=RD*.93){roll=null;cool=FEEL.cool}
    }else{
      const phiW=wrap(Math.atan2(wish.x,wish.z)-yaw),sp=(firing?FEEL.pace*gait(phiW).v:fast?SPRINT.v*FEEL.sprint:jog(phiW).v*FEEL.jog)*Math.min(1,wl),quick=1+.27*Math.max(0,Math.max(sp,vel.length())-2.1),acc=quick*(wl<=.02?FEEL.stop:vel.dot(wish)<-.1?FEEL.turn:FEEL.start);haste=quick;tmp.copy(wish).normalize().multiplyScalar(sp).sub(vel);const m=tmp.length(),s=acc*dt;if(m>s)tmp.multiplyScalar(s/m);const was=vel.length();vel.add(tmp);if(was<.05&&vel.length()>.05)rig.phase=phiW>0&&phiW<2.6?.60:.10;
      pos.addScaledVector(vel,dt*(1+FEEL.surge*Math.cos(4*Math.PI*rig.phase)*rig.move*Math.max(0,1-rig.run)))
    }
    // the body leans into a push and rocks back on a stop
    if(dt>0){tmp.copy(vel).sub(pv).divideScalar(dt).multiplyScalar(roll||rollW>.3?0:FEEL.lean/haste);if(tmp.length()>.16)tmp.setLength(.16);pv.copy(vel);for(let n=2,h=dt/2;n--;){leanV.addScaledVector(tv0.copy(tmp).sub(lean),260*h).multiplyScalar(Math.exp(-19*h));lean.addScaledVector(leanV,h)}}
    solids();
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
    rig.settle=roll?clamp((roll.t/RD-.46)/.12,0,1):rig.settle<.01?0:(rig.settle||0)*(1-damp(3.5,dt));rig.locomotion(dt,roll?carry:mv,phi,rollT,rollW);rig.lean(lean,1-rollW);for(let n=4,h=dt/4;n--;){sinkV=(sinkV-sink*170*h)*Math.exp(-20*h);sink+=sinkV*h}thump*=1-damp(9,dt);rig.sink=Math.max(0,sink)+FEEL.sink*(.5+.5*Math.cos(4*Math.PI*(rig.phase-.1)))*rig.move*(1-rollW)*Math.max(0,1-rig.run);rig.aim(torso,head,pitch-kick,1-rollW);rig.footLock(dt,yaw,roll?(roll.t<RD*.14?'push':roll.t>RD*.70?'land':false):rollW<.35||'land',(p,s)=>{if(mv>1)puff(p.x,p.z,mv>4?4:2,mv>4?.34:mv>2.6?.22:.16);snd.step(p,s,mv)});if(mv>1.2)brisk=true;else if(brisk&&mv<.35){brisk=false;if(!roll)snd.sway(.9)}rig.cloth(dt,true);
    mark.position.set(aim.x,.03,aim.z);fight(dt)
  }
  const tmp=new V(),tv0=new V(),pv=new V(),lean=new V(),leanV=new V();let sink=0,sinkV=0,thump=0,spin=0,phi=0,carry=0,brisk=false,spr=0,haste=1;

  // ---------- rig viewer
  const orb={y:.55,p:.14,d:4.4,dT:4.4};let clip='Walk_F',ct=0,rate=1,skel=true,phys=true;
  const LABEL={Idle:'Idle',Walk_F:'Walk forward',Walk_FL:'Walk fwd left',Walk_L:'Walk left',Walk_BL:'Walk back left',Walk_B:'Walk back',Walk_BR:'Walk back right',Walk_R:'Walk right',Walk_FR:'Walk fwd right',Jog_F:'Jog forward',Jog_FL:'Jog fwd left',Jog_L:'Jog left',Jog_BL:'Jog back left',Jog_B:'Jog back',Jog_BR:'Jog back right',Jog_R:'Jog right',Jog_FR:'Jog fwd right',Sprint:'Sprint',Turn_L90:'Turn left 90°',Turn_R90:'Turn right 90°',Dodge_Roll:'Dodge roll'};
  $('clips').innerHTML=Object.entries(LABEL).map(([k,v])=>`<button type="button" data-c="${k}" aria-pressed="${k===clip}">${v}</button>`).join('');
  $('clips').onclick=e=>{const c=e.target.dataset.c;if(!c)return;clip=c;ct=0;rig.fresh=true;for(const b of $('clips').children)b.setAttribute('aria-pressed',b.dataset.c===c)};
  $('speed').oninput=e=>{rate=e.target.value/100;$('speedv').textContent=e.target.value+'%'};
  const tog=(id,f)=>$(id).onclick=e=>{const on=e.target.getAttribute('aria-pressed')!=='true';e.target.setAttribute('aria-pressed',on);f(on)};
  tog('t-skel',v=>skel=v);tog('t-mesh',v=>skins.forEach(s=>s.visible=v));tog('t-wire',v=>Object.values(HM).forEach(m=>m.wireframe=v));tog('t-phys',v=>phys=v);
  $('facts').textContent=`${bones.length} bones, ${Object.keys(rig.act).length} clips, ${Math.round(tris/1000)}k triangles. Coat, scarf and pouch bones are red and move by physics.`;
  const links=[];for(const b of bones){const ch=b.children.filter(c=>c.isBone);for(const c of ch)links.push([b,c]);if(!ch.length)links.push([b,null])}
  const oct=new THREE.OctahedronGeometry(1,0);oct.translate(0,0,0);{const p=oct.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);p.setXYZ(i,p.getX(i),y>0.5?1:y<-.5?0:.16,p.getZ(i))}}
  const sk=new THREE.InstancedMesh(oct,new THREE.MeshBasicMaterial({depthTest:false,transparent:true,opacity:.82,fog:false}),links.length);sk.renderOrder=9;sk.frustumCulled=false;sk.visible=false;scene.add(sk);
  const soft=n=>/^(coat|scarf|pouch|satchel)/.test(n);links.forEach(([b,c],i)=>sk.setColorAt(i,new THREE.Color(soft((c||b).name)||soft(b.name)?0xd23a2c:/_l$/.test(b.name)?0x9fd0e8:/_r$/.test(b.name)?0xe8c37a:0xf4ead2)));
  const M4=new THREE.Matrix4(),qa=new THREE.Quaternion(),pa=new V,pb=new V,sv=new V,Yv=new V(0,1,0);
  function drawSkel(){links.forEach(([b,c],i)=>{b.getWorldPosition(pa);if(c)c.getWorldPosition(pb);else pb.copy(Yv).applyQuaternion(b.getWorldQuaternion(qa)).multiplyScalar(soft(b.name)?.1:/0[1-3]_|weapon/.test(b.name)?.025:.09).add(pa);sv.copy(pb).sub(pa);const L=sv.length(),w=b.name==='Root'?0:clamp(L*.10,.003,.016);qa.setFromUnitVectors(Yv,sv.normalize());sk.setMatrixAt(i,M4.compose(pa,qa,sv.set(w,L,w)))});sk.instanceMatrix.needsUpdate=true}
  function tip(){let best=16,n=null;if(skel&&!drag)for(const b of bones){if(b.name==='Root')continue;b.getWorldPosition(pa).project(cam);const x=(pa.x+1)/2*innerWidth,y=(1-pa.y)/2*innerHeight,d=Math.hypot(x-mx,y-my);if(d<best){best=d;n=b.name;sv.set(x,y,0)}}const t=$('tip');t.hidden=!n;if(n){t.textContent=n;t.style.left=clamp(sv.x+12,0,innerWidth-130)+'px';t.style.top=sv.y-30+'px'}}
  // clips in the viewer: a step sounds when a raised foot comes back down, the roll at the same moments as in play
  let ct0=0;const raised={l:false,r:false};
  function clipSound(t){if(clip==='Dodge_Roll'){const k=CLIP/RD,x=a=>ct0<a*k&&t>=a*k;if(x(.03))snd.roll(pos);if(x(.30))snd.hit(pos);if(x(RD*.64))snd.land(pos)}
    else if(clip!=='Idle')for(const f of rig.feet){const y=f.ba.getWorldPosition(pa).y;if(y>.075)raised[f.s]=true;else if(raised[f.s]&&y<.045){raised[f.s]=false;snd.step(pa,f.s,clip.startsWith('Turn')?0:clip==='Sprint'?5:clip.startsWith('Jog')?3:1.6)}}ct0=t}
  function inspect(dt){
    const a=rig.act[clip],D=a.getClip().duration,loop=!/Turn|Dodge/.test(clip),hold=loop?0:.45;ct=(ct+dt*rate)%(D+hold);const t=Math.min(ct,D-1e-4);
    let y=0;if(clip.startsWith('Turn')){const u=clamp((t/D-.04)/.82,0,1);y=(clip==='Turn_L90'?1:-1)*Math.PI/2*u*u*(3-2*u)}
    rig.root.position.copy(pos);rig.root.rotation.y=y;rig.rolling=clip==='Dodge_Roll';rig.sample([[a,t,1]]);rig.drop=0;clipSound(t);rig.cloth(Math.min(dt*Math.max(rate,.0001),.05),phys);drawSkel()}
  function setView(v){view=v;for(const f of foes)f.root.visible=!v&&f.state!=='off'&&f.state!=='wait';if(v)spider.thread.visible=false;for(const m of $('foes').children)m.hidden=true;$('walk').hidden=v;trigger=null;shotAsk=0;stun=0;for(const b of bolts.list){b.l=0;b.q.visible=false}document.body.className=v?'view':'play';$('panel').hidden=!v;$('keys').hidden=v;$('mode').textContent=v?'Back to courtyard':'Inspect rig';sk.visible=false;mark.visible=!v;mists.forEach(m=>m.visible=!v);$('tip').hidden=true;keys.clear();roll=null;rollW=0;vel.set(0,0,0);ct=0;rig.fresh=true;for(const f of rig.feet){f.held=false;f.step=-1;f.corr.set(0,0,0);f.yaw=0}if(!v)yaw=wrap(yaw);foc()}
  // Jog and sprint speed: 100% is how the clips were made. Both are remembered in this browser. The shooting walk is fixed.
  const pace=(k,v,keep=true)=>{v=clamp(Math.round(v/5)*5||100,70,140);FEEL[k]=rig[k+'K']=v/100;const ms=((k==='jog'?jog(0).v:SPRINT.v)*v/100).toFixed(1)+' m/s',i=$(k);i.value=v;i.setAttribute('aria-valuetext',`${v} percent, ${ms}`);$(k+'v').textContent=`${v}% · ${ms}`;$('pace0').disabled=FEEL.jog===1&&FEEL.sprint===1;if(keep)try{localStorage.setItem('sellsword-'+k,v)}catch{}};
  for(const k of['jog','sprint']){$(k).oninput=e=>pace(k,+e.target.value);$(k).onpointerup=()=>setTimeout(()=>canvas.focus());let v=100;try{v=+localStorage.getItem('sellsword-'+k)||100}catch{}pace(k,v,false)}
  if(innerWidth<=640||innerHeight<=480)$('walk').open=false;$('walk').onclick=e=>{if(e.target.tagName==='SUMMARY')setTimeout(()=>{if(e.detail)canvas.focus()})};
  $('pace0').onclick=()=>{pace('jog',100);pace('sprint',100);canvas.focus()};
  addEventListener('keydown',e=>{if(view||e.ctrlKey||e.metaKey||e.altKey)return;if(e.key==='-'||e.key==='_')pace('jog',FEEL.jog*100-5);else if(e.key==='+'||e.key==='=')pace('jog',FEEL.jog*100+5)});
  $('mode').onclick=e=>{setView(!view);e.target.blur();canvas.focus()};$('roll').onpointerdown=e=>{e.preventDefault();want=FEEL.buffer};

  // ---------- sound switch
  const sndUI=()=>{$('snd').disabled=snd.dead;$('snd').textContent=snd.dead?'No sound':snd.on?'Sound on':'Sound off'},sndSet=v=>{snd.set(v);sndUI();try{localStorage.setItem('sellsword-sound',v?'1':'0')}catch{}};
  snd.failed=sndUI;
  try{if(localStorage.getItem('sellsword-sound')==='0')snd.on=false}catch{}sndUI();
  $('snd').onclick=e=>{sndSet(!snd.on);e.target.blur();canvas.focus()};
  for(const k of['pointerdown','pointerup','keydown'])addEventListener(k,e=>{if(e.code==='KeyM'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey)sndSet(!snd.on);else if(e.target.id!=='snd')snd.start()},true);
  document.addEventListener('visibilitychange',()=>snd.hidden(document.hidden));

  // ---------- frame
  const ahead=new V,sv0=new V,look=pos.clone(),camP=new V(),el=.86,off=new V(Math.cos(el)*Math.SQRT1_2,Math.sin(el),Math.cos(el)*Math.SQRT1_2);let first=true;
  function camera(dt){
    if(view){orb.d+=(orb.dT-orb.d)*damp(10,dt);const c=Math.cos(orb.p),nar=innerWidth<=640;tmp.set(pos.x,nar?.35:.95+.5*clamp((4.2-orb.d)/2.4,0,1),pos.z);camP.set(Math.sin(orb.y)*c,Math.sin(orb.p),Math.cos(orb.y)*c).multiplyScalar(orb.d*(nar?1.75:1)).add(tmp);camP.y=Math.max(.08,camP.y);cam.position.copy(camP);cam.lookAt(tmp);if(!nar){cam.setViewOffset(innerWidth,innerHeight,Math.min(130,innerWidth*.16),0,innerWidth,innerHeight)}else cam.clearViewOffset();cam.fov=30}
    else{if(cam.view)cam.clearViewOffset();cam.fov=27;zoom+=(zoomT-zoom)*damp(9,dt);tmp.set(pos.x,.75,pos.z);if(!calm){ahead.lerp(sv0.copy(vel).multiplyScalar(roll?0:.13*Math.max(0,Math.min(1,rig.run))+.05*spr),damp(4,dt));tmp.add(ahead)}if(first){look.copy(tmp);first=false}look.lerp(tmp,damp(9.5,dt));look.y=.75-thump;cam.position.copy(look).addScaledVector(off,zoom*(1+(calm?0:.07*spr))*Math.max(1,.95/cam.aspect));cam.lookAt(look)}
    cam.updateProjectionMatrix();cam.updateMatrixWorld()}
  function step(dt){
    time.value+=calm?dt*.35:dt;camera(dt);{const e=cam.matrixWorld.elements;snd.frame(pos,e[0],e[2],WELL)}view?inspect(dt):play(dt);if(view){sk.visible=skel;tip()}
    const c=view?pos:look;moon.position.set(c.x-13,16,c.z+2.5);moon.target.position.set(c.x,0,c.z);moon.target.updateMatrixWorld();
    lamp.position.set(pos.x+1.1,2.9,pos.z+1.5);lamp.intensity=view?15:12;hemi.intensity=view?.9:.42;
    burn(c.x,c.z);fires.sky.position.copy(cam.position);mid.value.set(c.x,c.z);
    for(const f of fires){const t=time.value;f.l.intensity=17*f.k*(calm?1:1+.13*Math.sin(t*9+f.s)+.09*Math.sin(t*23+f.s*2)+.07*Math.sin(t*4.1+f.s));}
    {let b=VIG[0],bd=1e9;for(const v of VIG){const d=Math.hypot(v[0]-c.x,v[1]-c.z);if(d<bd){bd=d;b=v}}vigil.position.set(b[0],1.15,b[1]);vigil.userData.k=clamp((17-bd)/5,0,1)}
    vigil.intensity=8*vigil.userData.k*(calm?1:1+.07*Math.sin(time.value*7.1)+.05*Math.sin(time.value*13.7));
    see.value.set(pos.x,.95,pos.z,1).applyMatrix4(cam.matrixWorldInverse);see.value.w=view?0:1;
    let any=false;dust.v.forEach((d,i)=>{if(d.l>0){any=true;d.l-=dt/.6;d.v.multiplyScalar(1-damp(3.5,dt));dust.p[i*3]+=d.v.x*dt;dust.p[i*3+1]+=d.v.y*dt;dust.p[i*3+2]+=d.v.z*dt;dust.a[i*2]=Math.max(0,d.l)*.20*Math.min(1,d.s*1.6);dust.a[i*2+1]=(.10+.42*(1-d.l))*(.5+d.s)}else dust.a[i*2]=0});dust.o.visible=any;if(any){dust.o.geometry.attributes.position.needsUpdate=true;dust.o.geometry.attributes.q.needsUpdate=true}}
  let last=performance.now(),slow=0,n=0;
  function frame(now){requestAnimationFrame(frame);if(G.manual)return;const raw=(now-last)/1000;last=now;const dt=clamp(raw,.001,.05);step(dt);comp.render(dt);
    if(++n>30&&raw<.5){slow+=(raw-slow)*.04;if(n>90&&slow>.024&&pr>.7){pr=Math.max(.7,pr*.82);size();n=31;slow=.016}}}
  const G=self.game={foe,spider,SPIDER,wake,bolts,FIGHT,shot:()=>shotAsk=.25,get wounds(){return wounds},get aim(){return aim},snd,step,render:()=>comp.render(.016),info:()=>{const i=renderer.info;i.autoReset=false;i.reset();comp.render(.016);const o={calls:i.render.calls,ktris:Math.round(i.render.triangles/1000)};i.autoReset=true;return o},rig,pos,vel,keys,mouse,cam,setView,orb,manual:false,get s(){return{spr,aimed,yaw,aimYaw,torso,head,roll,rollW,phi,turning,view}},roll:()=>want=FEEL.buffer,FEEL,clip:c=>{clip=c;ct=0},scene,at:t=>{ct=t},zoom:z=>{zoom=zoomT=z}};
  step(.016);comp.render(.016);requestAnimationFrame(t=>{last=t;frame(t)});$('load').classList.add('off');setTimeout(()=>$('load').hidden=true,800);canvas.focus({preventScroll:true});foc()
}
boot().catch(e=>{console.error(e);$('msg').textContent='The courtyard did not load. Reload the page to try again.'});
