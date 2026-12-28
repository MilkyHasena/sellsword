import * as THREE from 'three';
import {clamp} from '../contract/math.js';
import {gait,jog,SPRINT} from '../character/export/gaits.js';
import {FEEL} from '../mechanics/numbers.js';
import {keys as K} from './keys.js';
const $=i=>document.getElementById(i);
// Health bars above wounded enemies, and the red edge when he is hit.
export function createHud({cam,bus,calm},list){const fp=new THREE.Vector3;
  $('foes').innerHTML='<div class="foe" hidden><i></i></div>'.repeat(list.length);const marks=[...$('foes').children];
  bus.on('chill',e=>{const c=$('cold');c.style.transition='none';c.style.opacity=.9;c.offsetWidth;c.style.transition=`opacity ${e.time}s ease-in`;c.style.opacity=0});
  bus.on('damage',e=>{if(e.to!=='player')return;const h=$('hurt');h.style.transition='none';h.style.opacity=calm?.4:.6;h.offsetWidth;h.style.transition='opacity .7s';h.style.opacity=0});
  return{hide(){for(const m of marks)m.hidden=true},update(dt){
    list.forEach((f,i)=>{const m=marks[i];f.pips=f.sting.value>.5?2.6:(f.pips||0)-dt;const on=f.pips>0&&f.alive&&f.root.visible&&f.kind!=='king';if(m.hidden===on)m.hidden=!on;if(on){fp.copy(f.pos);fp.y=f.top+.27;fp.project(cam);m.style.transform=`translate(${(fp.x+1)/2*innerWidth}px,${(1-fp.y)/2*innerHeight}px) translate(-50%,-100%)`;m.firstElementChild.style.width=100*Math.max(0,f.hp/f.max)+'%'}})}}}
// Health and mana, how many enemies are left, and the screens at the end.
export function createVitals({boss,lying,life,skills,packs,bus,restart,travel,canvas}){
  let end=0,go=null;const low=$('low'),show=(title,text,button,way)=>{go=way;$('endt').textContent=title;$('endp').textContent=text;$('again').textContent=button;$('go').hidden=!way;if(way)$('go').textContent=way.text;$('end').hidden=false;$(way?'go':'again').focus()},hide=()=>{$('end').hidden=true;clearTimeout(end);canvas.focus()};
  const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0'),note=t=>{const n=$('note');n.textContent=t;n.classList.add('on');clearTimeout(note.t);note.t=setTimeout(()=>n.classList.remove('on'),2600)};
  bus.on('death',e=>{if(e.to==='player')end=setTimeout(()=>show('You have fallen',`${packs.left} of ${packs.total} enemies were left.`,'Rise again'),1900)});
  bus.on('level.clear',e=>{const l=packs.level;end=setTimeout(()=>show(l.won,`All ${packs.total} enemies are gone. It took ${clock(e.time)}. ${l.way.found}${lying()?` ${lying()===1?'One item still lies':lying()+' items still lie'} on the ground: choose Keep exploring to fetch ${lying()===1?'it':'them'}.`:''}`,'Fight again',l.way),1400)});
  $('again').onclick=()=>{hide();restart()};$('stay').onclick=hide;$('go').onclick=()=>{hide();travel(go.to)};
  bus.on('pack.clear',e=>note(e.pack[0].toUpperCase()+e.pack.slice(1)+' cleared'));bus.on('level.enter',e=>note(e.name));
  bus.on('boss.sleeps',()=>note('He does not stir while others still walk'));bus.on('roar',e=>{if(e.by==='king'&&packs.boss&&packs.boss.state==='wake')note(boss.name)});let bar=-1;
  return{hide,update(){const B=packs.boss,bk=B&&B.hp>0&&!life.dead?Math.ceil(400*B.hp/B.max)/4:0;if(bk!==bar){bar=bk;$('boss').hidden=!bk;$('bossb').style.width=bk+'%'}const k=life.now/life.max;$('hp').style.width=100*k+'%';$('hpn').textContent=Math.ceil(life.now);$('mp').style.width=100*skills.mana.now/skills.mana.max+'%';low.style.opacity=life.dead?0:Math.max(0,.75*(1-k/.35));
    $('left').textContent=life.practice?'':packs.left===1?'1 enemy left':`${packs.left} enemies left`;$('stay').hidden=life.dead;const f=$('flask');f.lastElementChild.textContent=life.charges;f.classList.toggle('dry',!life.charges)}}}
// The flask and the skill buttons with their cooldown.
const ICON={
  crossbow:'<svg viewBox="0 0 32 32" aria-hidden="true"><g fill="none" stroke="#cbbfa8" stroke-width="2"><circle cx="16" cy="16" r="8"/><path d="M16 3v8M16 21v8M3 16h8M21 16h8"/></g></svg>',
  fire_hands:'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M9 5c1 5-5 7-5 13a5 5 0 0 0 10 1c0-6-4-8-5-14zM23 5c-1 5 5 7 5 13a5 5 0 0 1-10 1c0-6 4-8 5-14z" fill="#ff8a2b"/><path d="M5 27h9M18 27h9" stroke="#cbbfa8" stroke-width="2.400" stroke-linecap="round"/></svg>',
  skill_frost_ring:'<svg viewBox="0 0 32 32" aria-hidden="true"><g fill="none" stroke="#9fdcff" stroke-width="2.200" stroke-linecap="round"><path d="M16 4v24M5.600 10l20.800 12M5.600 22l20.800-12"/><path d="M12.500 6.500 16 9.500l3.500-3M12.500 25.500 16 22.500l3.500 3" stroke-width="1.800"/></g><circle cx="16" cy="16" r="3" fill="#e4f6ff"/></svg>',
  skill_ember_rain:'<svg viewBox="0 0 32 32" aria-hidden="true"><g stroke="#ff8a2b" stroke-width="2.200" stroke-linecap="round"><path d="M12 3 9 11M21 2l-4 11M27 8l-3 8"/></g><g fill="#ffe08a"><circle cx="8" cy="14" r="2.600"/><circle cx="16" cy="16.500" r="3"/><circle cx="23" cy="19" r="2.600"/></g><path d="M4 27q12-6 24 0" fill="none" stroke="#ff6a1f" stroke-width="3" stroke-linecap="round"/></svg>',
  skill_flame_wave:'<svg viewBox="0 0 32 32" aria-hidden="true"><g fill="#ff6a1f"><path transform="translate(-6 9) scale(0.62)" d="M17 2c1 6-7 9-7 17a7 7 0 0 0 13 3c2-4 0-8-2-10 0 3-1 4-2 5 1-6 0-11-2-15z"/><path transform="translate(17.5 9) scale(0.62)" d="M17 2c1 6-7 9-7 17a7 7 0 0 0 13 3c2-4 0-8-2-10 0 3-1 4-2 5 1-6 0-11-2-15z"/></g><g fill="#ffa23b"><path transform="translate(2.5 3) scale(0.82)" d="M17 2c1 6-7 9-7 17a7 7 0 0 0 13 3c2-4 0-8-2-10 0 3-1 4-2 5 1-6 0-11-2-15z"/></g><path d="M3 27q13 5 26 0" fill="none" stroke="#ffe08a" stroke-width="2.400" stroke-linecap="round"/></svg>',
  fire:'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M17 2c1 6-7 9-7 17a7 7 0 0 0 13 3c2-4 0-8-2-10 0 3-1 4-2 5 1-6 0-11-2-15z" fill="#ff8a2b"/><path d="M16 16c0 3-3 4-3 8a4 4 0 0 0 8 0c0-3-2-4-2-6-1 1-1 2-1 2 0-2-1-3-2-4z" fill="#ffe08a"/></svg>'};
export function createSkillBar({skills,life,wake,canvas,bus,style}){const alts=skills.list.filter(s=>s.def.key.startsWith('Key'));
  $('skills').innerHTML='<button type="button" id="flask" class="skill" title="Healing flask" aria-label="Healing flask"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M13 4h6v2h-1v6l6 11a4 4 0 0 1-3.500 6h-9A4 4 0 0 1 8 23l6-11V6h-1z" fill="none" stroke="#cbbfa8" stroke-width="1.6"/><path d="M12 18h8l3 5.500a2.700 2.700 0 0 1-2.400 4h-9.200A2.700 2.700 0 0 1 9 23.500z" fill="#d23a2c"/></svg><kbd data-key="flask"></kbd><b>3</b></button>'+'<button type="button" id="style" class="skill"><span></span><kbd data-key="style"></kbd></button>'+alts.map(({def})=>`<button type="button" class="skill" data-k="${def.id}" title="${def.name}" aria-label="${def.name}, costs ${def.cost.mana} mana">${ICON[def.id]||ICON[def.damage.type]||''}<kbd data-key="${def.key==='KeyQ'?'skill1':'skill2'}"></kbd><i></i></button>`).join('');
  const b=alts.map(s=>$('skills').querySelector(`[data-k=${s.def.id}]`));$('flask').onpointerdown=e=>{e.preventDefault();life.drink();canvas.focus()};$('style').onpointerdown=e=>{e.preventDefault();skills.swap();canvas.focus()};
  b.forEach((q,i)=>{const id=alts[i].def.id;q.onpointerdown=e=>{e.preventDefault();q.setPointerCapture?.(e.pointerId);skills.press(id);wake()};q.onpointerup=q.onpointercancel=()=>{skills.release(id);canvas.focus()};q.oncontextmenu=e=>e.preventDefault()});
  // the button shows how he fights now; pressing it goes to the next way
  const face=s=>{const n=skills.styles[(skills.styles.indexOf(s)+1)%skills.styles.length];$('style').firstElementChild.innerHTML=ICON[s.id]||'';$('style').title=`${s.name}. Press for ${n.name.toLowerCase()}`;$('style').setAttribute('aria-label',`Fighting with ${s.name.toLowerCase()}. Change to ${n.name.toLowerCase()}`);alts.forEach((k,i)=>b[i].hidden=!skills.mine(k));{const a=alts.filter(skills.mine);if($('alt')){$('alt').textContent=a[0]?.def.name||'';$('alt2').textContent=a[1]?.def.name||''}}$('main').textContent=s.main==='shot'?'Shoot':'Throw embers';$('alt0').textContent=alts.find(skills.mine)?.def.name||''};
  let now=style;bus.on('style',e=>face(now=e.style));face(style);bus.on('menu.draw',()=>face(now));K.paint();
  return{update(){alts.forEach((s,i)=>{if(b[i].hidden)return;b[i].classList.toggle('dry',!skills.can(s));b[i].lastElementChild.style.height=100*s.cool/s.full+'%'})}}}
// The wardrobe: a whole outfit at once, or piece by piece. It stays open while you play.
export function createWardrobePanel({wardrobe,gear,canvas,only,paused}){const box=$('wardrobe'),D=wardrobe.data;let busy=0,look={}; // look: slots that show something other than what he wears
  const own=s=>gear.worn[s]?gear.outfitOf(gear.worn[s]):D.outfits[D.bare].items[s]?D.bare:null,want=s=>s in look?look[s]:own(s);
  const dressed=(s,quiet)=>wardrobe.wear(s,want(s),quiet,s in look?null:gear.lookOf(gear.worn[s]));if(innerWidth<=640)$('mix').open=false;
  const save=()=>{try{localStorage.setItem('sellsword-look',JSON.stringify(look))}catch{}},plain=()=>!Object.keys(look).length;
  const full=(id,o)=>wardrobe.slots.every(s=>s in look&&(look[s]||null)===(o.items[s]?id:D.outfits[D.bare].items[s]?D.bare:null));
  const draw=()=>{$('outfits').innerHTML=`<button type="button" data-o="" aria-pressed="${plain()}">As worn</button>`+Object.entries(D.outfits).map(([id,o])=>`<button type="button" data-o="${id}" aria-pressed="${full(id,o)}">${o.name}</button>`).join('');
    $('pieces').innerHTML=wardrobe.slots.map(s=>`<label>${D.slots[s]}<select data-s="${s}"><option value="worn"${s in look?'':' selected'}>As worn: ${wardrobe.name(s,own(s)).toLowerCase()}</option>${wardrobe.choices(s).map(id=>`<option value="${id||''}"${s in look&&(look[s]||null)===id?' selected':''}>${wardrobe.name(s,id)}</option>`).join('')}</select></label>`).join('');$('fitting').textContent=busy?'Fetching…':''};
  // if a file does not load, he keeps what he had on
  const go=async(next,f)=>{const was=look;look=next;busy++;draw();try{await f();save()}catch(e){console.warn(e);look=was;busy--;draw();$('fitting').textContent='That outfit did not load. Try again.';return}busy--;draw()};
  $('outfits').onclick=e=>{const id=e.target.dataset.o;if(id===undefined)return;const next=id?Object.fromEntries(wardrobe.slots.map(s=>[s,D.outfits[id].items[s]?id:D.outfits[D.bare].items[s]?D.bare:null])):{};go(next,()=>id?wardrobe.dress(id):Promise.all(wardrobe.slots.map(s=>dressed(s)))).then(()=>canvas.focus())};
  $('pieces').onchange=e=>{const s=e.target.dataset.s,v=e.target.value,next={...look};if(v==='worn')delete next[s];else next[s]=v||null;go(next,()=>dressed(s)).then(()=>canvas.focus())};
  const open=v=>{if(v)only('wardrobe');box.hidden=!v;$('dressing').setAttribute('aria-pressed',v);if(v)draw()};$('dressing').onclick=$('dress2').onclick=()=>{open(box.hidden);canvas.focus()};$('undress').onclick=()=>{open(false);canvas.focus()};
  addEventListener('keydown',e=>{if(!paused()&&K.code(e)==='KeyC'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey){open(box.hidden);canvas.focus()}});
  try{const v=JSON.parse(localStorage.getItem('sellsword-look'));if(v&&typeof v==='object')for(const s of wardrobe.slots)if(s in v&&wardrobe.choices(s).includes(v[s]))look[s]=v[s]}catch{}draw();
  return{draw,open,get shown(){return!box.hidden},
    // he put something on or took it off: that is what he shows now, even if another look was chosen for this slot before
    follow(s){if(s in look){delete look[s];save()}draw();return dressed(s).catch(e=>console.warn(e))},all:()=>Promise.all(wardrobe.slots.map(s=>dressed(s).catch(e=>console.warn(e)))).then(draw)}}
// The bag: what he wears, what he carries, and what each thing would change.
export function createBag({gear,life,skills,outfits,bus,canvas,only,cam,pos,paused}){const box=$('bag'),names=outfits.slots;let sel=null,shown=false;
  const esc=t=>String(t).replace(/[&<>"]/g,c=>`&#${c.charCodeAt(0)};`),tag=i=>`<span class="r-${i.rarity}">${esc(gear.nameOf(i))}</span>`,chip=i=>{const l=gear.lookOf(i);return l?`<i class="dye" style="background:${l.dye}${l.glow?`;box-shadow:0 0 5px ${l.glow}`:''}"></i>`:''};
  const label=()=>{$('bagged').textContent=gear.full?'Bag full':gear.fresh?`Bag (${gear.fresh})`:'Bag';$('bagged').classList.toggle('full',gear.full)};
  // what changes if he puts this on instead of what he wears there
  function compare(i){const a=gear.given(i),b=gear.worn[gear.slotOf(i)],c=b?gear.given(b):{},L=[];for(const k of Object.keys(gear.loot.stats)){const d=(a[k]||0)-(c[k]||0);if(d)L.push(`<li class="${d>0?'up':'dn'}">${gear.loot.stats[k].short} ${d>0?'+':'−'}${Math.abs(d)}${gear.loot.stats[k].unit}</li>`)}
    if(b&&gear.powerOf(b))L.push(`<li class="dn">Loses: ${esc(gear.loot.powers[gear.powerOf(b)])}</li>`);return L.length?`<ul class="cmp">${L.join('')}</ul>`:'<p class="quiet">Changes nothing.</p>'}
  function draw(){label();if(!shown)return;if(sel&&!gear.bag.includes(sel)&&!Object.values(gear.worn).includes(sel))sel=null;const on=sel&&Object.values(gear.worn).includes(sel),at=$('carried').scrollTop;
    const row=(i,extra='')=>`<button type="button" class="item" data-i="${i.id}" aria-pressed="${i===sel}">${chip(i)}${tag(i)}${i.fresh?'<em>New</em>':''}<small>${extra||names[gear.slotOf(i)]}</small></button>`;
    $('worn').innerHTML=gear.slots.map(s=>gear.worn[s]?row(gear.worn[s]):`<div class="item none"><span>Nothing</span><small>${names[s]}</small></div>`).join('');
    $('carried').innerHTML=gear.bag.length?[...gear.bag].reverse().map(i=>row(i)).join(''):'<p class="quiet">Empty. Enemies drop things, and the last of a pack always leaves something good.</p>';$('room').textContent=gear.full?`Full: ${gear.bag.length} of ${gear.size}`:`${gear.bag.length} of ${gear.size}`;$('room').classList.toggle('full',gear.full);
    const t=Object.entries(gear.sums).filter(([,v])=>v).map(([k,v])=>`${gear.loot.stats[k].short} ${v>0?'+':'−'}${Math.abs(v)}${gear.loot.stats[k].unit}`);$('sums').innerHTML=(t.length?esc(t.join(', ')):'No bonuses yet')+gear.powers.map(p=>`<br><span class="r-unique">${esc(gear.loot.powers[p])}</span>`).join('');
    $('card').hidden=!sel;if(sel)$('card').innerHTML=`<h3>${tag(sel)}</h3>${gear.nameOf(sel)===gear.baseName(sel)?'':`<p class="quiet">${gear.baseName(sel)}</p>`}<ul>${gear.linesOf(sel).map(l=>`<li>${esc(l)}</li>`).join('')||'<li class="quiet">No bonuses</li>'}</ul>${on||!gear.worn[gear.slotOf(sel)]||!gear.linesOf(gear.worn[gear.slotOf(sel)]).length?'':`<p class="quiet">Instead of ${tag(gear.worn[gear.slotOf(sel)])}:</p>${compare(sel)}`}<div>${on?`<button type="button" data-do="off"${gear.bag.length>=gear.size?' disabled':''}>Take off</button>`:'<button type="button" data-do="wear">Wear</button><button type="button" data-do="drop">Throw away</button>'}</div>`;
    $('carried').scrollTop=at;if(sel&&!on)$('carried').querySelector(`[data-i="${sel.id}"]`)?.scrollIntoView({block:'nearest'})}
  const find=n=>[...gear.bag,...Object.values(gear.worn)].find(i=>i?.id===+n);
  let picked=null; // by the click before: the second one of a double click wears it, whatever the list has moved under the cursor
  box.addEventListener('click',e=>{if(e.detail===2&&picked&&gear.bag.includes(picked)){gear.wear(picked);picked=null;draw();canvas.focus();return}picked=null;const b=e.target.closest('button');if(!b||b.id==='unbag')return;const d=b.dataset.do;if(b.dataset.i)sel=picked=find(b.dataset.i);else if(d==='wear')gear.wear(sel);else if(d==='off')gear.takeOff(gear.slotOf(sel));else if(d==='drop')gear.discard(sel);draw();
    if(e.detail)canvas.focus();else(d?$('card').querySelector('button'):box.querySelector(`[data-i="${b.dataset.i}"]`))?.focus()});
  const open=v=>{if(v)only('bag');shown=v;box.hidden=!v;document.body.classList.toggle('bagged',v);$('bagged').setAttribute('aria-pressed',v);if(!v)gear.look();gear.seen();if(v){sel=null;$('carried').scrollTop=0}draw()};$('bagged').onclick=()=>{open(!shown);canvas.focus()};$('unbag').onclick=()=>{open(false);canvas.focus()};
  addEventListener('keydown',e=>{if(!paused()&&K.code(e)==='KeyI'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!$('mode').matches('[data-view]')){open(!shown);canvas.focus()}});
  const tell=(html,ms=3200)=>{const p=document.createElement('p');p.innerHTML=html;$('got').append(p);while($('got').children.length>4)$('got').firstChild.remove();setTimeout(()=>p.remove(),ms)};
  bus.on('loot.take',e=>{tell(tag(e.item));if(shown)gear.seen();draw()});bus.on('bag.full',()=>{draw();tell('<span class="full">Your bag is full. Throw something away to make room.</span>',4200)});
  // names over things on the ground
  const marks=[],v=new THREE.Vector3;label();
  $('lying').addEventListener('pointerdown',e=>{const m=marks.find(m=>m.contains(e.target));if(!m||paused())return;e.preventDefault();e.stopPropagation();gear.take(m.d);canvas.focus()});
  return{draw,open,get shown(){return shown},update(){gear.drops.forEach((d,n)=>{const m=marks[n]??=$('lying').appendChild(document.createElement('span'));const on=gear.near===d,key=on?K.label('take'):'';if(m.d!==d||m.full!==d.full||m.key!==key){m.d=d;m.full=d.full;m.key=key;m.className='r-'+d.item.rarity+(on?' on':'');m.innerHTML=(on?`<kbd>${esc(key)}</kbd>`:'')+esc(gear.nameOf(d.item))+(d.full?' (bag full)':'')}m.style.pointerEvents=d.far<3.2?'auto':'none';
      const near=d.age>.4&&Math.hypot(d.pos.x-pos.x,d.pos.z-pos.z)<11;m.hidden=!near;if(near){v.copy(d.pos).setY(.55).project(cam);m.style.transform=`translate(${(v.x+1)/2*innerWidth}px,${(1-v.y)/2*innerHeight}px) translate(-50%,-100%)`}});for(let n=gear.drops.length;n<marks.length;n++)marks[n].hidden=true},hide(){for(const m of marks)m.hidden=true}}}
// The speed sliders and the sound switch.
export function createSwitches({W,rig,snd}){const canvas=W.renderer.domElement;
  // Jog and sprint speed: 100% is how the clips were made. Both are remembered in this browser. The shooting walk is fixed.
  const pace=(k,v,keep=true)=>{v=clamp(Math.round(v/5)*5||100,70,140);FEEL[k]=rig[k+'K']=v/100;const ms=((k==='jog'?jog(0).v:SPRINT.v)*v/100).toFixed(1)+' m/s',i=$(k);i.value=v;i.setAttribute('aria-valuetext',`${v} percent, ${ms}`);$(k+'v').textContent=`${v}% · ${ms}`;$('pace0').disabled=FEEL.jog===1&&FEEL.sprint===1;if(keep)try{localStorage.setItem('sellsword-'+k,v)}catch{}};
  for(const k of['jog','sprint']){$(k).oninput=e=>pace(k,+e.target.value);let v=100;try{v=+localStorage.getItem('sellsword-'+k)||100}catch{}pace(k,v,false)}
  $('pace0').onclick=()=>{pace('jog',100);pace('sprint',100)};
  addEventListener('keydown',e=>{if(W.view||W.paused||e.ctrlKey||e.metaKey||e.altKey||[...document.querySelectorAll('[data-key]')].some(n=>n.textContent===e.key))return;if(e.key==='-'||e.key==='_')pace('jog',FEEL.jog*100-5);else if(e.key==='+'||e.key==='=')pace('jog',FEEL.jog*100+5)});

  const sndUI=()=>{$('snd').disabled=snd.dead;$('snd').textContent=snd.dead?'No sound':snd.on?'Sound on':'Sound off'},sndSet=v=>{snd.set(v);sndUI();try{localStorage.setItem('sellsword-sound',v?'1':'0')}catch{}};
  snd.failed=sndUI;
  try{if(localStorage.getItem('sellsword-sound')==='0')snd.on=false;const v=localStorage.getItem('sellsword-volume');if(v!==null&&+v>=0&&+v<=100)snd.volume=v/100}catch{}sndUI();
  $('snd').onclick=()=>sndSet(!snd.on);
  for(const k of['pointerdown','pointerup','keydown'])addEventListener(k,e=>{if(e.type==='keydown'&&!W.paused&&K.code(e)==='KeyM'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey)sndSet(!snd.on);else if(e.target.id!=='snd')snd.start()},true);
  document.addEventListener('visibilitychange',()=>snd.hidden(document.hidden||!!W.paused));}
