import {ACTIONS,keys} from './keys.js';
const $=i=>document.getElementById(i);
// The menu behind Esc: the game stands still while it is open. Levels, settings, the character viewer.
export function createMenu({game,bus,levels,canvas,camera,snd,panels}){
  let open=false,asking=null;const box=$('menu');
  const page=n=>{asking=null;$('m-main').hidden=n!=='main';$('m-set').hidden=n!=='set';draw();(n==='main'?$('resume'):$('m-back')).focus()};
  function draw(){$('places').innerHTML=levels.map((l,i)=>`<button type="button" data-l="${i}" aria-pressed="${i===game.level}">${l.name}</button>`).join('');$('mode').textContent=game.view?'Back to the game':'Look at the character';
    $('binds').innerHTML=ACTIONS.map(([a,n])=>`<li><span${a==='skill1'?' id="alt"':a==='skill2'?' id="alt2"':''}>${n}</span><button type="button" data-a="${a}" aria-label="${n}: ${keys.label(a)}. Press to change"${asking===a?' class="ask"':''}>${asking===a?'Press a key':keys.label(a)}</button></li>`).join('');$('unbind').disabled=!keys.changed;bus.emit('menu.draw',{})}
  function show(v,p='main'){if(v===open&&!v)return;open=v;box.hidden=!v;game.pause(v);if(v)page(p);else{asking=null;canvas.focus()}}
  $('resume').onclick=()=>show(false);$('opts').onclick=()=>page('set');$('m-back').onclick=()=>page('main');$('menub').onclick=()=>show(!open);
  $('over').onclick=()=>{show(false);game.restart()};$('mode').onclick=()=>{show(false);game.setView(!game.view)};$('unview').onclick=()=>{game.setView(false);canvas.focus()};
  $('places').onclick=e=>{const l=e.target.dataset.l;if(l===undefined)return;show(false);game.travel(+l)};
  $('binds').onclick=e=>{const a=e.target.dataset.a;if(!a)return;asking=asking===a?null:a;$('bindnote').textContent='';draw();$('binds').querySelector(`[data-a=${a}]`).focus()};
  $('unbind').onclick=()=>{keys.reset();$('bindnote').textContent='All keys are back to normal.';draw();$('m-back').focus()};
  $('far').value=Math.round(camera.zoom*10);$('far').oninput=e=>{camera.zoom=e.target.value/10;try{localStorage.setItem('sellsword-far',e.target.value)}catch{}};
  $('vol').value=Math.round(snd.volume*100);const vol=()=>$('volv').textContent=$('vol').value+'%';$('vol').oninput=e=>{snd.loud(e.target.value/100);vol();try{localStorage.setItem('sellsword-volume',e.target.value)}catch{}};vol();
  // first in line for every key: a key being chosen goes nowhere else, and Esc closes whatever is on top
  addEventListener('keydown',e=>{
    if(asking){e.preventDefault();e.stopImmediatePropagation();const a=asking;if(e.code==='Escape'){asking=null;draw();return}if(/^(Meta|F\d|OS)/.test(e.code)||!e.code)return;asking=null;const other=keys.bind(a,e),n=x=>ACTIONS.find(q=>q[0]===x)[1];$('bindnote').textContent=other?`${n(other)} now uses ${keys.label(other)}, because the two changed places.`:'';draw();$('binds').querySelector(`[data-a=${a}]`).focus();return}
    if(e.code==='Escape'&&!e.repeat){e.preventDefault();if(open)$('m-set').hidden?show(false):page('main');else if(!$('end').hidden)return;else if(!panels.close()){if(game.view){game.setView(false);canvas.focus()}else show(true)}return}
    if(open&&e.code==='Tab'){const f=[...box.querySelectorAll('button:not(:disabled),input')].filter(x=>x.offsetParent),i=f.indexOf(document.activeElement);e.preventDefault();f[(i+(e.shiftKey?-1:1)+f.length)%f.length]?.focus()}},true);
  draw();keys.paint();return{show,page,draw,get open(){return open}}}
