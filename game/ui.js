import * as THREE from 'three';
import {clamp} from '../contract/math.js';
import {gait,jog,SPRINT} from '../character/export/gaits.js';
import {FEEL} from '../mechanics/numbers.js';
const $=i=>document.getElementById(i);
// Health bars above wounded enemies, and the red edge when he is hit.
export function createHud({cam,bus,calm},list){const fp=new THREE.Vector3;
  $('foes').innerHTML='<div class="foe" hidden><i></i></div>'.repeat(list.length);const marks=[...$('foes').children];
  bus.on('damage',e=>{if(e.to!=='player')return;const h=$('hurt');h.style.transition='none';h.style.opacity=calm?.4:.6;h.offsetWidth;h.style.transition='opacity .7s';h.style.opacity=0});
  return{hide(){for(const m of marks)m.hidden=true},update(dt){
    list.forEach((f,i)=>{const m=marks[i];f.pips=f.sting.value>.5?2.6:(f.pips||0)-dt;const on=f.pips>0&&f.alive&&f.root.visible;if(m.hidden===on)m.hidden=!on;if(on){fp.copy(f.pos);fp.y=f.top+.27;fp.project(cam);m.style.transform=`translate(${(fp.x+1)/2*innerWidth}px,${(1-fp.y)/2*innerHeight}px) translate(-50%,-100%)`;m.firstElementChild.style.width=100*Math.max(0,f.hp/f.max)+'%'}})}}}
// Health and mana, how many enemies are left, and the screens at the end.
export function createVitals({life,skills,packs,bus,restart,canvas}){
  let end=0;const low=$('low'),show=(title,text,button)=>{$('endt').textContent=title;$('endp').textContent=text;$('again').textContent=button;$('end').hidden=false;$('again').focus()},hide=()=>{$('end').hidden=true;clearTimeout(end);canvas.focus()};
  const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
  bus.on('death',e=>{if(e.to==='player')end=setTimeout(()=>show('You have fallen',`${packs.left} of ${packs.total} enemies were left.`,'Rise again'),1900)});
  bus.on('level.clear',e=>{end=setTimeout(()=>show('The ruins are quiet',`All ${packs.total} enemies are gone. It took ${clock(e.time)}.`,'Fight again'),1400)});
  $('again').onclick=()=>{hide();restart()};$('stay').onclick=hide;
  bus.on('pack.clear',e=>{const n=$('note');n.textContent=e.pack[0].toUpperCase()+e.pack.slice(1)+' cleared';n.classList.add('on');setTimeout(()=>n.classList.remove('on'),2600)});
  return{hide,update(){const k=life.now/life.max;$('hp').style.width=100*k+'%';$('hpn').textContent=Math.ceil(life.now);$('mp').style.width=100*skills.mana.now/skills.mana.max+'%';low.style.opacity=life.dead?0:Math.max(0,.75*(1-k/.35));
    $('left').textContent=life.practice?'':`${packs.left} enemies left`;$('stay').hidden=life.dead;const f=$('flask');f.lastElementChild.textContent=life.charges;f.classList.toggle('dry',!life.charges)}}}
// The flask and the skill buttons with their cooldown.
const ICON={
  crossbow:'<svg viewBox="0 0 32 32" aria-hidden="true"><g fill="none" stroke="#cbbfa8" stroke-width="2"><circle cx="16" cy="16" r="8"/><path d="M16 3v8M16 21v8M3 16h8M21 16h8"/></g></svg>',
  fire_hands:'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M9 5c1 5-5 7-5 13a5 5 0 0 0 10 1c0-6-4-8-5-14zM23 5c-1 5 5 7 5 13a5 5 0 0 1-10 1c0-6 4-8 5-14z" fill="#ff8a2b"/><path d="M5 27h9M18 27h9" stroke="#cbbfa8" stroke-width="2.400" stroke-linecap="round"/></svg>',
  skill_flame_wave:'<svg viewBox="0 0 32 32" aria-hidden="true"><g fill="#ff6a1f"><path transform="translate(-6 9) scale(0.62)" d="M17 2c1 6-7 9-7 17a7 7 0 0 0 13 3c2-4 0-8-2-10 0 3-1 4-2 5 1-6 0-11-2-15z"/><path transform="translate(17.5 9) scale(0.62)" d="M17 2c1 6-7 9-7 17a7 7 0 0 0 13 3c2-4 0-8-2-10 0 3-1 4-2 5 1-6 0-11-2-15z"/></g><g fill="#ffa23b"><path transform="translate(2.5 3) scale(0.82)" d="M17 2c1 6-7 9-7 17a7 7 0 0 0 13 3c2-4 0-8-2-10 0 3-1 4-2 5 1-6 0-11-2-15z"/></g><path d="M3 27q13 5 26 0" fill="none" stroke="#ffe08a" stroke-width="2.400" stroke-linecap="round"/></svg>',
  fire:'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M17 2c1 6-7 9-7 17a7 7 0 0 0 13 3c2-4 0-8-2-10 0 3-1 4-2 5 1-6 0-11-2-15z" fill="#ff8a2b"/><path d="M16 16c0 3-3 4-3 8a4 4 0 0 0 8 0c0-3-2-4-2-6-1 1-1 2-1 2 0-2-1-3-2-4z" fill="#ffe08a"/></svg>'};
export function createSkillBar({skills,life,wake,canvas,bus,style}){const alts=skills.list.filter(s=>s.def.key.startsWith('Key'));
  $('skills').innerHTML='<button type="button" id="flask" class="skill" title="Healing flask" aria-label="Healing flask, key 1"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M13 4h6v2h-1v6l6 11a4 4 0 0 1-3.500 6h-9A4 4 0 0 1 8 23l6-11V6h-1z" fill="none" stroke="#cbbfa8" stroke-width="1.6"/><path d="M12 18h8l3 5.500a2.700 2.700 0 0 1-2.400 4h-9.200A2.700 2.700 0 0 1 9 23.500z" fill="#d23a2c"/></svg><kbd>1</kbd><b>3</b></button>'+'<button type="button" id="style" class="skill"><span></span><kbd>X</kbd></button>'+alts.map(({def})=>`<button type="button" class="skill" data-k="${def.id}" title="${def.name}" aria-label="${def.name}, key ${def.key.replace('Key','')}, costs ${def.cost.mana} mana">${ICON[def.id]||ICON[def.damage.type]||''}<kbd>${def.key.replace('Key','')}</kbd><i></i></button>`).join('');
  const b=alts.map(s=>$('skills').querySelector(`[data-k=${s.def.id}]`));$('flask').onpointerdown=e=>{e.preventDefault();life.drink();canvas.focus()};$('style').onpointerdown=e=>{e.preventDefault();skills.swap();canvas.focus()};
  b.forEach((q,i)=>{const id=alts[i].def.id;q.onpointerdown=e=>{e.preventDefault();q.setPointerCapture?.(e.pointerId);skills.press(id);wake()};q.onpointerup=q.onpointercancel=()=>{skills.release(id);canvas.focus()};q.oncontextmenu=e=>e.preventDefault()});
  // the button shows how he fights now; pressing it goes to the next way
  const face=s=>{const n=skills.styles[(skills.styles.indexOf(s)+1)%skills.styles.length];$('style').firstElementChild.innerHTML=ICON[s.id]||'';$('style').title=`${s.name}. Press for ${n.name.toLowerCase()}`;$('style').setAttribute('aria-label',`Fighting with ${s.name.toLowerCase()}, key X for ${n.name.toLowerCase()}`);alts.forEach((k,i)=>b[i].hidden=!skills.mine(k));$('alt').textContent=alts.find(skills.mine)?.def.name||'';$('main').textContent=s.main==='shot'?'Shoot':'Throw embers'};
  bus.on('style',e=>face(e.style));face(style);
  return{update(){alts.forEach((s,i)=>{if(b[i].hidden)return;b[i].classList.toggle('dry',!skills.can(s));b[i].lastElementChild.style.height=100*s.cool/s.def.cooldown+'%'})}}}
// The wardrobe: a whole outfit at once, or piece by piece. It stays open while you play.
export function createWardrobePanel({wardrobe,canvas}){const box=$('wardrobe'),D=wardrobe.data;let busy=0;if(innerWidth<=640)$('mix').open=false;
  const save=()=>{try{localStorage.setItem('sellsword-worn',JSON.stringify(wardrobe.on))}catch{}};
  const draw=()=>{$('outfits').innerHTML=Object.entries(D.outfits).map(([id,o])=>`<button type="button" data-o="${id}" aria-pressed="${wardrobe.slots.every(s=>(wardrobe.on[s]||null)===(o.items[s]?id:D.outfits[D.bare].items[s]?D.bare:null))}">${o.name}</button>`).join('');
    $('pieces').innerHTML=wardrobe.slots.map(s=>`<label>${D.slots[s]}<select data-s="${s}">${wardrobe.choices(s).map(id=>`<option value="${id||''}"${(wardrobe.on[s]||null)===id?' selected':''}>${wardrobe.name(s,id)}</option>`).join('')}</select></label>`).join('');$('fitting').textContent=busy?'Fetching…':''};
  const go=async f=>{busy++;draw();try{await f();save()}catch(e){console.warn(e);$('fitting').textContent='That outfit did not load. Try again.';busy--;return}busy--;draw()};
  $('outfits').onclick=e=>{const id=e.target.dataset.o;if(id)go(()=>wardrobe.dress(id)).then(()=>canvas.focus())};
  $('pieces').onchange=e=>{const s=e.target.dataset.s;go(()=>wardrobe.wear(s,e.target.value||null)).then(()=>canvas.focus())};
  const open=v=>{box.hidden=!v;$('dressing').setAttribute('aria-pressed',v);if(v)draw();canvas.focus()};$('dressing').onclick=()=>open(box.hidden);
  addEventListener('keydown',e=>{if(e.code==='KeyC'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey)open(box.hidden)});draw();
  return{draw,saved(){try{const v=JSON.parse(localStorage.getItem('sellsword-worn'));return v&&typeof v==='object'?v:null}catch{return null}}}}
// The speed sliders and the sound switch.
export function createSwitches({W,rig,snd}){const canvas=W.renderer.domElement;
  // Jog and sprint speed: 100% is how the clips were made. Both are remembered in this browser. The shooting walk is fixed.
  const pace=(k,v,keep=true)=>{v=clamp(Math.round(v/5)*5||100,70,140);FEEL[k]=rig[k+'K']=v/100;const ms=((k==='jog'?jog(0).v:SPRINT.v)*v/100).toFixed(1)+' m/s',i=$(k);i.value=v;i.setAttribute('aria-valuetext',`${v} percent, ${ms}`);$(k+'v').textContent=`${v}% · ${ms}`;$('pace0').disabled=FEEL.jog===1&&FEEL.sprint===1;if(keep)try{localStorage.setItem('sellsword-'+k,v)}catch{}};
  for(const k of['jog','sprint']){$(k).oninput=e=>pace(k,+e.target.value);$(k).onpointerup=()=>setTimeout(()=>canvas.focus());let v=100;try{v=+localStorage.getItem('sellsword-'+k)||100}catch{}pace(k,v,false)}
  if(innerWidth<=640||innerHeight<=480)$('walk').open=false;$('walk').onclick=e=>{if(e.target.tagName==='SUMMARY')setTimeout(()=>{if(e.detail)canvas.focus()})};
  $('pace0').onclick=()=>{pace('jog',100);pace('sprint',100);canvas.focus()};
  addEventListener('keydown',e=>{if(W.view||e.ctrlKey||e.metaKey||e.altKey)return;if(e.key==='-'||e.key==='_')pace('jog',FEEL.jog*100-5);else if(e.key==='+'||e.key==='=')pace('jog',FEEL.jog*100+5)});

  const sndUI=()=>{$('snd').disabled=snd.dead;$('snd').textContent=snd.dead?'No sound':snd.on?'Sound on':'Sound off'},sndSet=v=>{snd.set(v);sndUI();try{localStorage.setItem('sellsword-sound',v?'1':'0')}catch{}};
  snd.failed=sndUI;
  try{if(localStorage.getItem('sellsword-sound')==='0')snd.on=false}catch{}sndUI();
  $('snd').onclick=e=>{sndSet(!snd.on);e.target.blur();canvas.focus()};
  for(const k of['pointerdown','pointerup','keydown'])addEventListener(k,e=>{if(e.code==='KeyM'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey)sndSet(!snd.on);else if(e.target.id!=='snd')snd.start()},true);
  document.addEventListener('visibilitychange',()=>snd.hidden(document.hidden));}
