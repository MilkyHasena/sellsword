import * as THREE from 'three';
import {clamp} from '../contract/math.js';
import {PLAN} from './export/plan.js';
import {TREES} from './level.js';
import {wv} from './ground.js';
const V=THREE.Vector3;
// Builds the level: materials, the courtyard, and every kit piece where the plan puts it.
export function createLevel({renderer,scene,cam,time},{courtyard,world},t){
  const lam=(o)=>new THREE.MeshStandardMaterial(o);
  const EM={floor:lam({map:t.fc,normalMap:t.fn,roughnessMap:t.fr,aoMap:t.fr,vertexColors:true}),stone:lam({map:t.sc,normalMap:t.sn,roughnessMap:t.sr,aoMap:t.sr,vertexColors:true,color:0xd8d2c8}),iron:lam({color:0x1b1a1a,roughness:.55,metalness:.85,vertexColors:true}),wood:lam({map:t.wc,normalMap:t.wn,roughness:.85,vertexColors:true}),banner:lam({color:0x4a100c,roughness:.95,side:THREE.DoubleSide,vertexColors:true}),grass:lam({color:0x39401f,roughness:.95,side:THREE.DoubleSide}),leaf:lam({vertexColors:true,roughness:.8,side:THREE.DoubleSide}),wax:lam({color:0xb9a27c,roughness:.6,vertexColors:true,emissive:0x8a3d10,emissiveIntensity:.55}),bark:lam({map:t.wc,normalMap:t.wn,color:0x8c8a86,roughness:.95,vertexColors:true}),water:lam({color:0x05090a,roughness:.06,metalness:.1})};
  EM.floor.normalScale.set(1,-1);EM.stone.normalScale.set(1,-1);EM.wood.normalScale.set(1,-1);EM.bark.normalScale.set(1.8,-1.8);
  // Anything standing between the camera and the hero dissolves around him.
  const see={value:new THREE.Vector4(0,0,0,0)};for(const k of['stone','iron','wood','bark','leaf'])EM[k].onBeforeCompile=s=>{s.uniforms.see=see;s.fragmentShader='uniform vec4 see;\n'+s.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(see.w>0.){vec3 fp=-vViewPosition,hd=normalize(see.xyz);float al=dot(fp,hd),gap=length(see.xyz)-al;if(gap>.75){vec3 o_=fp-hd*al;float d_=length(vec2(o_.x,o_.y*.72));float keep_=smoothstep(.45,1.05,d_)+(1.-smoothstep(.75,1.2,gap));if(keep_<fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*.92+.04)discard;}}')};
  const yard=courtyard.scene;yard.traverse(o=>{if(o.isMesh){const k=o.material.name;o.material=EM[k];o.receiveShadow=true;o.castShadow=k!=='floor'&&k!=='grass'&&k!=='water'}});scene.add(yard);
  // Beyond the courtyard: each kit piece is stored once and drawn wherever the plan puts it, grouped by area so that far areas are skipped.
  {const kit={},f32=(a,n)=>{const o=new Float32Array(a.count*n);for(let i=0;i<a.count;i++){o[i*n]=a.getX(i);o[i*n+1]=a.getY(i);if(n>2)o[i*n+2]=a.getZ(i)}return new THREE.BufferAttribute(o,n)};world.scene.updateMatrixWorld(true);
    world.scene.traverse(o=>{if(!o.isMesh)return;const k=o.material.name,g=o.geometry;for(const n of['position','normal'])g.setAttribute(n,f32(g.attributes[n],3));g.applyMatrix4(o.matrixWorld);const flat=k==='floor'||k==='grass';if(k==='floor'){const m=new THREE.Mesh(g,EM.floor);m.receiveShadow=true;scene.add(m)}else(kit[o.name.split('__')[0]]??=[]).push([g,EM[k],!flat])});
    const M=new THREE.Matrix4,q=new THREE.Quaternion,U=new V(0,1,0),p=new V,s=new V;
    for(const zone of Object.values(PLAN.put))for(const[n,l]of Object.entries(zone))for(const[g,m,cast]of kit[n]){const I=new THREE.InstancedMesh(g,m,l.length);l.forEach(([x,z,a,k],i)=>I.setMatrixAt(i,M.compose(p.set(x,0,z),q.setFromAxisAngle(U,a),s.setScalar(k))));I.castShadow=cast&&n!=='cliff'&&n!=='span'&&n!=='leaves';I.receiveShadow=true;I.computeBoundingSphere();scene.add(I)}}
  EM.banner.onBeforeCompile=s=>{s.uniforms.t=time;s.vertexShader='uniform float t;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat k=clamp((3.5-position.y)/2.7,0.,1.);transformed.z+=k*(.06*sin(t*1.1+position.x*2.+position.y*2.)+.05);')};
  // Floor: the slabs tile, so everything that would give the repeat away is laid over them in world space.
  // The first point light is the soft one that follows him: it lights the floor but must not show up as a lamp in the puddles.
  const RE='RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );',LB=THREE.ShaderChunk.lights_fragment_begin.replace(RE,'spec_=reflectedLight.directSpecular;'+RE+'if(UNROLLED_LOOP_INDEX==0)reflectedLight.directSpecular=spec_;');
  EM.floor.onBeforeCompile=s=>{s.uniforms.dirtN={value:t.sn};s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_begin>','vec3 spec_;\n'+LB);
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
  // What he is stepping on: the ground pattern is drawn once from above and read back.
  let groundAt;
  {const X0=-12,Z0=-12,W=80,H=46,N=960,NH=552,rt=new THREE.WebGLRenderTarget(N,NH,{depthBuffer:false}),px=new Uint8Array(N*NH*4),q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({depthTest:false,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`varying vec2 u;${wv}void main(){vec2 q=vec2(${X0}.,${Z0}.)+u*vec2(${W}.,${H}.);float edge=wear(q),rc=length(q),mc=wf(q*1.7+5.),keep=smoothstep(3.3,4.6,rc);
      float drt=smoothstep(.0,.16,wf(q*.41+31.)+.10*mc+.17*smoothstep(6.5,10.,edge)+bare(q)-.585)*keep,pud=smoothstep(.0,.045,wf(q*.23+11.)+.05*mc-.605)*(1.-drt)*smoothstep(1.9,3.,abs(rc-3.2)+1.6);gl_FragColor=vec4(pud,drt,0.,1.);}`})),s2=new THREE.Scene;q.frustumCulled=false;s2.add(q);
    renderer.setRenderTarget(rt);renderer.render(s2,new THREE.Camera);renderer.readRenderTargetPixels(rt,0,0,N,NH,px);renderer.setRenderTarget(null);rt.dispose();q.geometry.dispose();q.material.dispose();
    groundAt=(x,z)=>{const k=4*(clamp(Math.floor((x-X0)/W*N),0,N-1)+N*clamp(Math.floor((z-Z0)/H*NH),0,NH-1));return px[k]>125?'wet':TREES.some(t=>Math.hypot(x-t[0],z-t[1])<2.6)?'leaf':px[k+1]>125?'dirt':'stone'}}
  return{groundAt,seeThrough(pos,on){see.value.set(pos.x,.95,pos.z,1).applyMatrix4(cam.matrixWorldInverse);see.value.w=on?1:0}}}
