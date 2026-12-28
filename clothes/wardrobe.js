import * as THREE from 'three';
// Dresses him: one piece per slot, any mix of outfits. Every piece is skinned to the bones in contract/skeleton.json, so it follows every clip.
//   need: {model(name) loads a file from export/, texture(name) gives the material} ; body: meshes of the body that a piece may hide
export function createWardrobe({W,rig,body,data,need}){
  const{bus,scene}=W,ready={},on={},worn={},slots=Object.keys(data.slots);
  // loads an outfit once and hangs its pieces on his own bones instead of the skeleton in the file
  const fetchOutfit=id=>ready[id]??=(async()=>{const o=data.outfits[id],[g,mat]=await Promise.all([need.model(o.model),need.texture(o.texture)]),pieces={};const L=[];g.scene.traverse(m=>{if(m.isSkinnedMesh)L.push(m)});
    for(const m of L){const slot=m.name.split('__')[0],q=new THREE.SkinnedMesh(m.geometry,mat(m.material.name));q.bind(new THREE.Skeleton(m.skeleton.bones.map(b=>{const own=rig.b[b.name];if(!own)throw Error(`${o.name}: his skeleton has no bone ${b.name}`);return own}),m.skeleton.boneInverses),m.bindMatrix);
      q.name=m.name;q.castShadow=q.receiveShadow=true;q.frustumCulled=false;q.visible=false;rig.model.add(q);(pieces[slot]??=[]).push(q)}return pieces})().catch(e=>{delete ready[id];throw e});
  const itemsOf=id=>data.outfits[id]?.items||{};
  function show(){for(const slot of slots)for(const id in ready)for(const q of ready[id].done?.[slot]||[])q.visible=on[slot]===id&&shown;
    const hide=new Set(slots.flatMap(s=>data.outfits[on[s]]?.hides?.[s]||[]));for(const n in body)body[n].visible=shown&&!hide.has(n);rig.hang(data.outfits[on.back]?.hangs?.back)}
  // the colours of what is in a slot now. Each piece keeps its own dyed copy of the material
  const looks={};function colour(slot){const l=looks[slot];for(const q of ready[on[slot]]?.done?.[slot]||[]){const u=q.userData;u.plain??=q.material;if(l){u.dyed??=need.dyed(u.plain);u.dyed.look(l);u.dyed.wireframe=u.plain.wireframe}q.material=l?u.dyed:u.plain}}
  let shown=true,turn=0;
  const w={slots,data,on,looks,get ready(){return Object.keys(ready)},
    // what can go in a slot: outfit ids that have a piece for it, and null for nothing
    choices:slot=>[...Object.keys(data.outfits).filter(id=>itemsOf(id)[slot]),...(itemsOf(data.bare)[slot]?[]:[null])],
    // put on one piece. Resolves when it can be seen; the old one stays on until then
    async wear(slot,id,quiet,look=null){if(!id&&itemsOf(data.bare)[slot])id=data.bare;if(id&&!itemsOf(id)[slot])throw Error(`${id} has nothing for ${slot}`);const mine=worn[slot]=++turn;if(id){const p=await fetchOutfit(id);ready[id].done=p}if(worn[slot]!==mine)return false;on[slot]=id||null;looks[slot]=look;colour(slot);show();if(!quiet)bus.emit('wear',{by:'player',slot,item:id,pos:rig.root.position});return true},
    // a whole outfit; slots it has nothing for are emptied
    async dress(id,quiet){const p=await fetchOutfit(id);ready[id].done=p;await Promise.all(slots.map(s=>w.wear(s,itemsOf(id)[s]?id:null,true)));if(!quiet)bus.emit('wear',{by:'player',item:id,pos:rig.root.position})},
    preload:()=>Promise.all(Object.keys(data.outfits).map(fetchOutfit)),
    name:(slot,id)=>id?itemsOf(id)[slot]:'Nothing',show(v){shown=v;show()},
    get meshes(){return Object.values(ready).flatMap(r=>Object.values(r.done||{}).flat())}};
  return w}
