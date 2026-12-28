import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {SIZES} from './sizes.js';
const $=i=>document.getElementById(i);
// Loading with real progress. File sizes come from sizes.js, which make.py writes.
const total=Object.values(SIZES).reduce((a,b)=>a+b,0)||1,got={};
const tick=()=>{$('bar').firstElementChild.style.width=100*Math.min(1,Object.values(got).reduce((a,b)=>a+b,0)/total)+'%'};
async function bytes(u){const r=await fetch(u);if(!r.ok)throw Error(u+' '+r.status);const rd=r.body.getReader(),p=[];let n=0;for(;;){const{done,value}=await rd.read();if(done)break;p.push(value);n+=value.length;got[u]=n;tick()}const o=new Uint8Array(n);let k=0;for(const a of p){o.set(a,k);k+=a.length}return o.buffer}
const tl=new THREE.TextureLoader();
export const tex=async(u,srgb,rep)=>{const t=await tl.loadAsync(u);got[u]=SIZES[u]||0;tick();if(srgb)t.colorSpace=THREE.SRGBColorSpace;if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.flipY=false;t.anisotropy=8;return t};
export const json=async u=>{const r=await fetch(u);if(!r.ok)throw Error(u+' '+r.status);return r.json()};
export const glb=async u=>new GLTFLoader().parseAsync(await bytes(u),'');
