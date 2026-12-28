import * as THREE from 'three';
import {createFireMagic} from './vfx/fire_magic.js';
import {createFrost} from './vfx/frost.js';
import {createKingFx} from './vfx/king.js';
import {createLoot} from './vfx/loot.js';
const V=THREE.Vector3;
// Every effect and sound that skills can ask for by name. A name nobody has made yet shows a grey ball and plays a tick, and is listed in `missing`,
// so a skill can be tried before its art exists.
//   show(name, event) starts an effect and may return a function that ends it early ; sound(name, place) plays a sound
const LOUD={sfx_fire_gather:[.34,{wet:.3}],sfx_fire_launch:[.55,{wet:.5}],sfx_fire_burst:[.85,{wet:.8}],sfx_ember:[.34,{wet:.3}],sfx_ember_hit:[.34,{wet:.4}],sfx_flame_wave:[.8,{wet:.7}],sfx_frost_gather:[.34,{wet:.4}],sfx_frost_ring:[.75,{wet:.8}]}; // volume and options
export function createLibrary(W,{snd,dust}){
  const fire=createFireMagic(W,dust),loot=createLoot(W),frost=createFrost(W,dust),king=createKingFx(W,dust),FX={...fire.effects,...king.effects,...frost.effects,...loot.effects},missing=new Set,grey=[];
  const miss=n=>{if(!missing.has(n)){missing.add(n);console.info('Not made yet:',n)}};
  const ball=new THREE.SphereGeometry(.22,12,8),grayM=new THREE.MeshBasicMaterial({color:0x9a9a9a,transparent:true,opacity:.55});
  return{missing,names:Object.keys(FX),
    show(name,e){if(FX[name])return FX[name].call(FX,e);miss(name);const m=new THREE.Mesh(ball,grayM);m.position.copy(e.pos);W.scene.add(m);grey.push({m,l:.5,e});return()=>{const g=grey.find(g=>g.m===m);if(g)g.l=0}},
    sound(name,pos){const o=LOUD[name];if(snd.raw[name])snd.from(name,o?.[0]??.5,pos,o?.[1]);else{miss(name);snd.from('tick',.4,pos)}},
    update(dt){fire.update(dt);loot.update(dt);frost.update(dt);king.update(dt);for(let i=grey.length;i--;){const g=grey[i];g.l-=dt;if(g.e.at)g.e.at(g.m.position);if(g.e.shot&&g.e.shot.l>0){g.m.position.copy(g.e.shot.p);g.l=Math.max(g.l,.1)}if(g.l<=0){W.scene.remove(g.m);grey.splice(i,1)}}},
    clear(){fire.clear();loot.clear();frost.clear();king.clear();for(const g of grey)W.scene.remove(g.m);grey.length=0}}}
