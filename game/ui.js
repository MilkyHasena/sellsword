import * as THREE from 'three';
import {clamp} from '../contract/math.js';
import {gait,jog,SPRINT} from '../character/export/gaits.js';
import {FEEL} from '../mechanics/numbers.js';
const $=i=>document.getElementById(i);
// Marks above wounded enemies, and the red edge when he is hit.
export function createHud({cam,bus,calm},list){const fp=new THREE.Vector3;
  $('foes').innerHTML=list.map(f=>`<div class="foe" hidden>${'<i></i>'.repeat(f.max)}</div>`).join('');
  bus.on('damage',e=>{if(e.to!=='player')return;const h=$('hurt');h.style.transition='none';h.style.opacity=calm?.4:.6;h.offsetWidth;h.style.transition='opacity .7s';h.style.opacity=0});
  return{hide(){for(const m of $('foes').children)m.hidden=true},update(dt){
    list.forEach((f,i)=>{const m=$('foes').children[i];f.pips=f.sting.value>.5?2.6:(f.pips||0)-dt;const on=f.pips>0&&f.alive;m.hidden=!on;if(on){fp.copy(f.pos);fp.y=f.top+.27;fp.project(cam);m.style.transform=`translate(${(fp.x+1)/2*innerWidth}px,${(1-fp.y)/2*innerHeight}px) translate(-50%,-100%)`;[...m.children].forEach((c,i)=>c.className=i<f.hp?'':'x')}})}}}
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
