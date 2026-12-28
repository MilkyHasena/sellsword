import * as THREE from 'three';
import {Rig} from './rig.js';
// The mercenary, ready to stand in a scene: his model with its materials, and the rig that moves it.
export function createHero({scene},model,t,sockets){
  const rig=new Rig(model);rig.sockets=sockets;const MM=(m,n,o)=>new THREE.MeshStandardMaterial({map:m,normalMap:n,roughnessMap:o,metalnessMap:o,aoMap:o,roughness:1,metalness:1});
  const cloth=(t)=>{const m=MM(t.c,t.n,t.o);m.normalScale.set(1,-1);lit(m);return m};
  const HM={atlasA:MM(t.Ac,t.An,t.Ao),atlasB:MM(t.Bc,t.Bn,t.Bo),hair:new THREE.MeshStandardMaterial({color:0x3d2a1e,roughness:.55,vertexColors:true,envMapIntensity:.35})};HM.atlasA.normalScale.set(1,-1);HM.atlasB.normalScale.set(1,-1);
  // a cool edge light on the hero only, so he reads against dark stone
  const rim={value:.5};function lit(m){m.onBeforeCompile=s=>{s.uniforms.rim=rim;s.fragmentShader='uniform float rim;\n'+s.fragmentShader.replace('#include <opaque_fragment>','float rf=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.)*saturate(normal.y*.6+.5);outgoingLight+=vec3(.42,.58,.85)*rf*rim*(.25+diffuseColor.rgb);\n#include <opaque_fragment>')}}for(const m of Object.values(HM))lit(m);
  // the same material in other colours, for a piece of clothing: cloth and leather take the dye, metal its own tint, and light can run along the edges
  const dyed=base=>{const m=new THREE.MeshStandardMaterial().copy(base),u=m.userData={dye:{value:new THREE.Color},metal:{value:new THREE.Color},glow:{value:new THREE.Color},on:{value:new THREE.Vector3}};
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,{rim,uDye:u.dye,uMetal:u.metal,uGlow:u.glow,uOn:u.on});s.fragmentShader='uniform float rim;uniform vec3 uDye,uMetal,uGlow,uOn;\n'+s.fragmentShader
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nfloat ml=smoothstep(.35,.75,metalnessFactor),lu=dot(diffuseColor.rgb,vec3(.30,.59,.11));vec3 dy=uDye*(.22+lu*7.),mt=uMetal*(.15+lu*2.4);diffuseColor.rgb=mix(diffuseColor.rgb,mix(mix(diffuseColor.rgb,dy,uOn.x*.80),mix(diffuseColor.rgb,mt,uOn.y*.85),ml),1.);')
      .replace('#include <opaque_fragment>','float rf=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.)*saturate(normal.y*.6+.5);outgoingLight+=vec3(.42,.58,.85)*rf*rim*(.25+diffuseColor.rgb);outgoingLight+=uGlow*uOn.z*(pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.)*.30+ml*.025);\n#include <opaque_fragment>')};m.customProgramCacheKey=()=>'dyed';
    m.look=l=>{u.on.value.set(l.dye?1:0,l.metal?1:0,l.glow?1:0);if(l.dye)u.dye.value.set(l.dye);if(l.metal)u.metal.value.set(l.metal);if(l.glow)u.glow.value.set(l.glow)};return m};
  const skins=[],body={};rig.model.traverse(o=>{if(o.isMesh){body[o.name.split('__')[0]==='body'?o.name:o.name.split('__')[0]]=o;o.material=HM[o.material.name]||HM.hair;const hair=o.material===HM.hair;o.castShadow=!hair;o.receiveShadow=true;if(hair)o.material.side=THREE.DoubleSide;o.frustumCulled=false;skins.push(o)}});scene.add(rig.root);
  let tris=0;for(const s of skins)tris+=(s.geometry.index?.count??s.geometry.attributes.position.count)/3;
  const bones=Object.values(rig.b);
  // body: his own parts by name (hair_top can be hidden by a helmet); cloth: a material for an outfit's textures
  return{rig,skins,body,bones,tris,materials:HM,cloth,dyed}}
