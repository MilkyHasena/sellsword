import * as THREE from 'three';
import {clamp} from '../contract/math.js';
import {keys as K} from './keys.js';
const $=i=>document.getElementById(i);
// Keyboard, mouse and touch. It only records what is pressed and passes on requests; what they do is decided in mechanics/.
export function createInput(W){
  const canvas=W.renderer.domElement,input={keys:new Set(),mouse:new THREE.Vector2(.25,-.1),stick:null,drag:null,mx:0,my:0,focus:()=>foc()},{keys,mouse}=input;
  const SHIFT={ShiftLeft:1,ShiftRight:1};
  const MOVE={KeyW:[0,-1],ArrowUp:[0,-1],KeyS:[0,1],ArrowDown:[0,1],KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0]};
  input.MOVE=MOVE;
  const foc=()=>{$('focus').hidden=document.hasFocus()||W.view||matchMedia('(pointer:coarse)').matches};
  const setM=e=>{mouse.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight)*2+1);input.mx=e.clientX;input.my=e.clientY};
  // connected once the player, camera and enemies exist
  input.connect=({player,camera,wake,skills,life,gear})=>{
    // skills: their own key from the data file, and the right mouse button for the first one
    const free=e=>!(W.view||W.paused||e.ctrlKey||e.metaKey||e.altKey||e.repeat);
    addEventListener('keydown',e=>{if(!free(e))return;const c=K.code(e);if(c==='Digit1'||c==='Numpad1')life.drink();else if(c==='KeyF')gear.take();else if(c==='KeyX')skills.swap();else if(c&&skills.press(c))wake()});addEventListener('keyup',e=>skills.release(K.code(e)));
    canvas.addEventListener('mousedown',e=>{if(e.button===2&&!W.view&&skills.press('alt'))wake()});addEventListener('mouseup',e=>{if(e.button===2)skills.release('alt')});
    addEventListener('blur',()=>skills.letGo());
  addEventListener('keydown',e=>{if(W.paused||e.metaKey||(e.ctrlKey&&!/^Control/.test(e.code))||(e.altKey&&!/^Alt/.test(e.code))||e.target.tagName==='SELECT')return;const c=K.code(e);if(e.target.tagName==='INPUT'&&!/^Key/.test(e.code))return;
    if(SHIFT[c])keys.add(c);else if(MOVE[c]||(c==='Space'&&!W.view)){if((e.code==='Space'||e.code==='Enter')&&e.target.tagName==='BUTTON')return;e.preventDefault();keys.add(c);if(c==='Space'&&!e.repeat)player.dodge();wake()}});
  addEventListener('keyup',e=>keys.delete(K.code(e)));
    addEventListener('blur',()=>{keys.clear();player.release();foc()});addEventListener('focus',foc);
  addEventListener('pointermove',e=>{const stick=input.stick;if(stick&&e.pointerId===stick.id){stick.x=clamp((e.clientX-stick.ox)/46,-1,1);stick.y=clamp((e.clientY-stick.oy)/46,-1,1);stick.run=Math.hypot(e.clientX-stick.ox,e.clientY-stick.oy)>74;$('stick').firstElementChild.style.transform=`translate(${stick.x*40}px,${stick.y*40}px)`;return}
    if(W.view&&input.drag){camera.turn(e.clientX-input.drag.x,e.clientY-input.drag.y);input.drag={x:e.clientX,y:e.clientY}}setM(e)});
  canvas.addEventListener('pointerdown',e=>{canvas.focus();foc();if(W.view){input.drag={x:e.clientX,y:e.clientY};return}if(e.pointerType==='touch'&&e.clientX<innerWidth*.45&&!input.stick){input.stick={id:e.pointerId,ox:e.clientX,oy:e.clientY,x:0,y:0};const s=$('stick');s.hidden=false;s.style.left=e.clientX+'px';s.style.top=e.clientY+'px';s.firstElementChild.style.transform='';wake()}else{setM(e);if(e.button===0){player.press(e.pointerId);wake()}}});
  const up=e=>{input.drag=null;player.release(e.pointerId);if(input.stick&&e.pointerId===input.stick.id){input.stick=null;$('stick').hidden=true}};addEventListener('pointerup',up);addEventListener('pointercancel',up);
  canvas.addEventListener('wheel',e=>{e.preventDefault();camera.wheel(Math.exp(e.deltaY*.0011))},{passive:false});canvas.addEventListener('contextmenu',e=>e.preventDefault());
    $('roll').onpointerdown=e=>{e.preventDefault();player.dodge()}};
  return input}
