import {setStats} from '../stats.js';
import {inside} from '../../environment/level.js';
// Items: what enemies drop, what he carries and what he wears. The kinds, numbers and odds are in mechanics/items/loot.json.
// An item is {id, base, rarity, mods: [[stat, amount]], name: [i, j] for a rare one, unique}. Its texts are worked out from the data file.
const REACH=1.7,ARM=3.2; // how near he must be to pick something up with the key, and with a click on its name
export function createGear({bus,player,life,stats,loot,outfits,random=Math.random}){
  const slots=Object.keys(outfits.slots),bag=[],worn={},drops=[],B=loot.bases;let id=1,fresh=0,onChange=()=>{};
  const make=(base,rarity='plain',more={})=>({id:id++,base,rarity,mods:[],...more});
  const slotOf=i=>B[i.base].slot,outfitOf=i=>B[i.base].outfit,baseName=i=>outfits.outfits[outfitOf(i)].items[slotOf(i)];
  // everything an item gives: that of its kind, then its own
  const given=i=>{const o={};if(i.start)return o;for(const[k,v]of[...Object.entries(i.unique?loot.uniques[i.unique].stats:B[i.base].stats),...i.mods])o[k]=(o[k]||0)+v;return o};
  const powerOf=i=>i.unique&&loot.uniques[i.unique].power;
  const nameOf=i=>i.unique?loot.uniques[i.unique].name:i.rarity==='rare'?`${loot.words[0][i.name[0]]} ${loot.words[1][i.name[1]]}`:i.rarity==='magic'?`${loot.affixes.find(a=>a.stat===i.mods[0][0]).name} ${baseName(i).toLowerCase()}`:baseName(i);
  const line=(k,v)=>{const t=loot.stats[k].text;return v>=0?t.replace('#',v):t.replace('+#','−'+-v).replace('faster','slower').replace('#',-v)};
  const linesOf=i=>[...Object.entries(given(i)).map(([k,v])=>line(k,v)),...(powerOf(i)?[loot.powers[powerOf(i)]]:[])];
  // its colours: a unique item has its own, any other takes one from the list of its rarity. Always the same for the same item
  function lookOf(i){if(!i||i.start)return null;if(i.unique)return loot.uniques[i.unique].look;let h=7;for(const c of i.base+JSON.stringify(i.mods)+(i.name||''))h=(h*31+c.charCodeAt(0))%9973;const l=loot.dyes[i.rarity];return{dye:l[h%l.length],metal:i.rarity==='rare'?['#b08a3c','#8a94a0','#7a4a34'][h%3]:null}}
  const pick=a=>a[Math.floor(random()*a.length)];
  function roll(kind){ // kind: 'weight' for an ordinary drop, 'gift' for the last of a pack, or a rarity
    let r=kind;if(loot.rarity[kind]===undefined){let n=random()*Object.values(loot.rarity).reduce((s,q)=>s+q[kind],0);for(const k in loot.rarity)if((n-=loot.rarity[k][kind])<=0){r=k;break}if(!loot.rarity[r])r='magic'}
    if(r==='unique'){const all=Object.keys(loot.uniques),have=new Set([...bag,...Object.values(worn),...drops.map(d=>d.item)].map(i=>i?.unique)),left=all.filter(u=>!have.has(u));if(left.length){const u=pick(left);return make(loot.uniques[u].base,'unique',{unique:u})}r='rare'} // one of each
    const base=pick(Object.keys(B)),free=loot.affixes.filter(a=>!a.slots||a.slots.includes(B[base].slot)),mods=[];for(let n=loot.rarity[r].affixes;n--&&free.length;){const a=free.splice(Math.floor(random()*free.length),1)[0];mods.push([a.stat,a.min+Math.floor(random()*(a.max-a.min+1))])}
    return make(base,r,{mods,...(r==='rare'?{name:[Math.floor(random()*loot.words[0].length),Math.floor(random()*loot.words[1].length)]}:{})})}
  const tell=(d,again)=>bus.emit('loot.drop',{pos:d.pos,drop:d.id,rarity:d.item.rarity,again});
  function drop(kind,at,left){const p=at.clone().setY(0);for(let i=0;i<12&&drops.some(d=>d.pos.distanceTo(p)<.7);i++){const x=at.x+random()*2-1,z=at.z+random()*2-1;if(inside(x,z))p.set(x,0,z)}const d={id:id++,item:left||roll(kind),pos:p,age:0,far:99};drops.push(d);tell(d);return d}
  function sum(){const s={},powers=[];for(const k of slots)if(worn[k]){for(const[n,v]of Object.entries(given(worn[k])))s[n]=(s[n]||0)+v;if(powerOf(worn[k]))powers.push(powerOf(worn[k]))}setStats(stats,s,powers);gear.sums=s;gear.powers=powers;life.fit()}
  const changed=slot=>{sum();onChange(slot);save()};
  // kept in this browser. Anything that no longer fits the data file is left out
  const pack=i=>i&&{b:i.base,r:i.rarity,m:i.mods,n:i.name,u:i.unique,s:i.start};
  const open=o=>{if(!o||!B[o.b]||!loot.rarity[o.r]||(o.u?loot.uniques[o.u]?.base!==o.b:o.r==='unique'))return null;const m=(Array.isArray(o.m)?o.m:[]).filter(x=>loot.affixes.some(a=>a.stat===x[0]&&x[1]>=a.min&&x[1]<=a.max));if((o.r==='magic'&&!m.length)||(o.r==='rare'&&!(loot.words[0][o.n?.[0]]&&loot.words[1][o.n?.[1]])))return null;return make(o.b,o.r,{mods:m,name:o.n,unique:o.u,start:!!o.s})};
  function save(){try{localStorage.setItem('sellsword-bag',JSON.stringify({bag:bag.map(pack),worn:Object.fromEntries(slots.map(s=>[s,pack(worn[s])]))}))}catch{}}
  const gear={slots,bag,worn,drops,loot,sums:{},powers:[],nameOf,linesOf,slotOf,outfitOf,lookOf,baseName,given,powerOf,line,size:loot.bag,
    get fresh(){return fresh},seen(){fresh=0},look(){for(const i of bag)i.fresh=false},onChange(f){onChange=f},roll,drop,make,
    // put on something from the bag; what he wore goes back into the bag
    wear(i){const n=bag.indexOf(i);if(n<0)return false;const s=slotOf(i),old=worn[s];if(old)bag[n]=old;else bag.splice(n,1);worn[s]=i;changed(s);return true},
    takeOff(s){if(!worn[s]||bag.length>=loot.bag)return false;bag.push(worn[s]);worn[s]=null;changed(s);return true},
    get full(){return bag.length>=loot.bag},
    // throw away: it lies at his feet, and he can pick it up again
    discard(i){const n=bag.indexOf(i);if(n<0)return false;bag.splice(n,1);save();drop('',player.pos,i);bus.emit('loot.leave',{by:'player',pos:player.pos,item:i});return true},
    announce(){for(const d of drops)tell(d,true)},
    // a new run: what lies on the ground is gone, what he carries stays
    reset(){gear.near=null;for(const d of drops)bus.emit('loot.gone',{drop:d.id,pos:d.pos});drops.length=0},
    // nothing is picked up by itself: `near` is the thing he could reach, and take() picks up that one or the one that was clicked
    near:null,
    update(dt){let b=null,m=REACH;for(const d of drops){d.age+=dt;d.full=bag.length>=loot.bag;d.far=Math.hypot(d.pos.x-player.pos.x,d.pos.z-player.pos.z);if(d.age>.45&&d.far<m){m=d.far;b=d}}gear.near=player.fallen?null:b},
    take(d=gear.near){const k=drops.indexOf(d);if(k<0||player.fallen||d.age<.45||d.far>ARM)return false;if(bag.length>=loot.bag){bus.emit('bag.full',{by:'player',pos:d.pos});return false}
      drops.splice(k,1);gear.near=null;d.item.fresh=true;bag.push(d.item);fresh++;save();bus.emit('loot.gone',{drop:d.id,pos:d.pos});bus.emit('loot.take',{by:'player',pos:d.pos,item:d.item,rarity:d.item.rarity});return true},
    load(){let o=null;try{o=JSON.parse(localStorage.getItem('sellsword-bag'))}catch{}bag.length=0;for(const s of slots)worn[s]=null;
      if(o?.worn&&Array.isArray(o.bag)){for(const s of slots){const i=open(o.worn[s]);if(i&&slotOf(i)===s)worn[s]=i}for(const x of o.bag.slice(0,loot.bag)){const i=open(x);if(i)bag.push(i)}}else for(const b of loot.start)worn[B[b].slot]=make(b,'plain',{start:true});sum()}};
  // the last of a pack always leaves something good, and the last of all something unique
  let last=null;
  bus.on('death',e=>{if(e.to==='player'||life.practice)return;last=e.pos.clone();for(const k of loot.boss[e.to]||[])drop(k,e.pos);if(random()<(loot.drop[e.to]||0))drop('weight',e.pos)});
  bus.on('pack.clear',e=>{last=e.pos.clone();if(!life.practice)drop('gift',e.pos)});bus.on('level.clear',()=>{if(last&&!life.practice)drop('unique',last)});
  gear.load();return gear}
