import * as THREE from 'three';
import {Rig} from './rig.js';
// The mercenary, ready to stand in a scene: his model with its materials, and the rig that moves it.
export function createHero({scene},model,t,sockets){
  const rig=new Rig(model);rig.sockets=sockets;const MM=(m,n,o)=>new THREE.MeshStandardMaterial({map:m,normalMap:n,roughnessMap:o,metalnessMap:o,aoMap:o,roughness:1,metalness:1});
  const cloth=(t)=>{const m=MM(t.c,t.n,t.o);m.normalScale.set(1,-1);lit(m);return m};
  const HM={atlasA:MM(t.Ac,t.An,t.Ao),atlasB:MM(t.Bc,t.Bn,t.Bo),hair:new THREE.MeshStandardMaterial({color:0x3d2a1e,roughness:.55,vertexColors:true,envMapIntensity:.35})};HM.atlasA.normalScale.set(1,-1);HM.atlasB.normalScale.set(1,-1);
  // a cool edge light on the hero only, so he reads against dark stone
  const rim={value:.5};function lit(m){m.onBeforeCompile=s=>{s.uniforms.rim=rim;s.fragmentShader='uniform float rim;\n'+s.fragmentShader.replace('#include <opaque_fragment>','float rf=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.)*saturate(normal.y*.6+.5);outgoingLight+=vec3(.42,.58,.85)*rf*rim*(.25+diffuseColor.rgb);\n#include <opaque_fragment>')}}for(const m of Object.values(HM))lit(m);
  const skins=[],body={};rig.model.traverse(o=>{if(o.isMesh){body[o.name.split('__')[0]==='body'?o.name:o.name.split('__')[0]]=o;o.material=HM[o.material.name]||HM.hair;const hair=o.material===HM.hair;o.castShadow=!hair;o.receiveShadow=true;if(hair)o.material.side=THREE.DoubleSide;o.frustumCulled=false;skins.push(o)}});scene.add(rig.root);
  let tris=0;for(const s of skins)tris+=(s.geometry.index?.count??s.geometry.attributes.position.count)/3;
  const bones=Object.values(rig.b);
  // body: his own parts by name (hair_top can be hidden by a helmet); cloth: a material for an outfit's textures
  return{rig,skins,body,bones,tris,materials:HM,cloth}}
