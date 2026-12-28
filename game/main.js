import * as THREE from 'three';
import {createBus} from '../contract/bus.js';
import {createHero} from '../character/export/hero.js';
import {createViewer} from '../character/viewer/inspect.js';
import {createWardrobe} from '../clothes/wardrobe.js';
import {createLights} from '../environment/lights.js';
import {createLevel} from '../environment/scene.js';
import {createSky} from '../environment/sky.js';
import {WELL} from '../environment/level.js';
import {createEnemies} from '../enemies/enemies.js';
import {HUSK} from '../enemies/husk/husk.js';
import {SPIDER} from '../enemies/spider/spider.js';
import {MOURNER} from '../enemies/mourner/mourner.js';
import {createPlayer} from '../mechanics/systems/player.js';
import {createSkills} from '../mechanics/systems/skills.js';
import {createLife} from '../mechanics/systems/life.js';
import {createGear} from '../mechanics/systems/gear.js';
import {createStats} from '../mechanics/stats.js';
import {START} from '../environment/encounters.js';
import {FEEL} from '../mechanics/numbers.js';
import {Sound} from '../fx/sfx/sound.js';
import {createReactions} from '../fx/reactions.js';
import {createLibrary} from '../fx/library.js';
import {createCandles,createFires} from '../fx/vfx/fire.js';
import {createMist} from '../fx/vfx/mist.js';
import {createDust} from '../fx/vfx/dust.js';
import {createMarker} from '../fx/vfx/marker.js';
import {createStreaks} from '../fx/vfx/streaks.js';
import {glb,tex,json} from './load.js';
import {createPicture} from './post.js';
import {createCamera} from './camera.js';
import {createInput} from './input.js';
import {createHud,createVitals,createSkillBar,createSwitches,createWardrobePanel,createBag} from './ui.js';
import {clamp} from '../contract/math.js';
// The game: loads what the workshops export, puts it together and runs it. No art, sounds or rules are made here.
const $=i=>document.getElementById(i),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

async function boot(){
  let renderer;const canvas=$('c');
  try{renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'})}catch(e){$('msg').textContent='This page needs WebGL 2, and this browser did not start it. Try another browser, or turn on hardware acceleration.';return}
  const C='./character/export/',E='./environment/export/',c=(n,s)=>tex(C+'tex/'+n+'.jpg',s),e=(n,s)=>tex(E+'tex/'+n+'.jpg',s,1);
  const [hero_,courtyard,world,husk,spider,mourner,Ac,An,Ao,Bc,Bn,Bo,fc,fn,fr,sc,sn,sr,wc,wn]=await Promise.all([glb(C+'mercenary.glb'),glb(E+'courtyard.glb'),glb(E+'world.glb'),glb('./enemies/husk/export/husk.glb'),glb('./enemies/spider/export/spider.glb'),glb('./enemies/mourner/export/mourner.glb'),c('A_col',1),c('A_nor'),c('A_orm'),c('B_col',1),c('B_nor'),c('B_orm'),e('floor_c',1),e('floor_n'),e('floor_r'),e('stone_c',1),e('stone_n'),e('stone_r'),e('wood_c',1),e('wood_n')]);
  const sockets=(await json('./contract/sockets.json')).sockets,outfits=await json('./clothes/outfits.json'),lootFile=await json('./mechanics/items/loot.json'),skillFiles=await Promise.all((await json('./mechanics/skills/index.json')).map(n=>json(`./mechanics/skills/${n}.json`)));
  $('msg').textContent='Lighting the braziers';
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.27;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x07090c);scene.fog=new THREE.FogExp2(0x0b0f14,.026);
  const cam=new THREE.PerspectiveCamera(27,1,.1,90);
  // W is what everything shares: the scene, the clock, and the bus on which events are announced.
  const W={renderer,scene,cam,calm,time:{value:0},bus:createBus(),view:false,onSize:[]},{time,bus}=W;

  const lights=createLights(W),level=createLevel(W,{courtyard,world},{fc,fn,fr,sc,sn,sr,wc,wn});
  const snd=new Sound();snd.where=lights.fires.map(f=>f.w);snd.ground=level.groundAt;
  const sky=createSky(W);createCandles(W);createFires(W);const mist=createMist(W),dust=createDust(W);
  const library=createLibrary(W,{snd,dust});createReactions({bus,snd,dust,library});
  const hero=createHero(W,hero_,{Ac,An,Ao,Bc,Bn,Bo},sockets),{rig}=hero,marker=createMarker(W);
  // his clothes. The first outfit shares the character's textures; the others bring their own and are fetched when first needed
  const cloth={},ct=(n,s)=>tex('./clothes/export/tex/'+n+'.jpg',s),wardrobe=createWardrobe({W,rig,body:hero.body,data:outfits,need:{model:n=>glb('./clothes/export/'+n+'.glb'),texture:async n=>{if(n==='character')return m=>hero.materials[m];const m=await(cloth[n]??=(async()=>{const[c,nn,o]=await Promise.all([ct(n+'_col',1),ct(n+'_nor'),ct(n+'_orm')]);return hero.cloth({c,n:nn,o})})());return()=>m}}});
  await wardrobe.dress(outfits.start,true);
  const picture=createPicture(W),input=createInput(W);
  const enemies=createEnemies(W,{husk,spider,mourner}),hud=createHud(W,enemies.list),stats=createStats(),player=createPlayer({W,input,rig,enemies,marker,stats}),{pos,vel}=player,streaks=createStreaks(W,player.shots.list),skills=createSkills({bus,player,enemies,stats},skillFiles),life=createLife({bus,player,stats}),gear=createGear({bus,player,life,stats,loot:lootFile,outfits}),skillBar=createSkillBar({skills,life,wake:enemies.wake,canvas,bus,style:player.style});
  // from the beginning, after falling or winning
  function restart(){enemies.reset();gear.reset();life.reset();skills.reset();skills.refill();library.clear();hud.hide();player.revive(...START);if(player.style.hands)player.announce();camera.jump();enemies.wake()}
  const vitals=createVitals({life,skills,packs:enemies.packs,bus,restart,canvas});
  const saved=self.claude?.hot?.data;if(saved&&Number.isFinite(saved.x)){pos.set(saved.x,0,saved.z);player.face(saved.yaw)}
  const camera=createCamera({W,player,rig}),{look,orb}=camera;if(saved&&Number.isFinite(saved.x))camera.zoom=saved.zoom;
  self.claude?.hot?.snapshot?.(()=>({x:pos.x,z:pos.z,yaw:player.yaw,zoom:camera.zoom}));
  const viewer=createViewer({W,hero,input,pos,wardrobe}),only=n=>{if(n==='bag')closet.open(false);else bag.open(false)},closet=createWardrobePanel({wardrobe,gear,canvas,only}),bag=createBag({gear,life,skills,outfits,bus,canvas,only,cam,pos});
  gear.onChange(s=>{closet.follow(s);bag.draw()});closet.all(); // he shows what he wears
  input.connect({player,camera,wake:enemies.wake,skills,life});createSwitches({W,rig,snd});

  // between playing and the character viewer
  function setView(v){W.view=v;enemies.show(!v);hud.hide();$('walk').hidden=v;player.reset();skills.reset();library.clear();$('skills').hidden=$('vitals').hidden=$('bagged').hidden=$('got').hidden=v;streaks.update();document.body.className=v?'view':'play';$('panel').hidden=!v;$('keys').hidden=v;$('mode').textContent=v?'Back to courtyard':'Inspect rig';viewer.hide();if(v){viewer.facts();bag.open(false);bag.hide();$('mode').dataset.view=1}else{delete $('mode').dataset.view;gear.announce();rig.handsTo=rig.slingTo=player.style.open?1:0;rig.settleHands();if(player.style.hands)player.announce()}marker.show(!v);mist.show(!v);input.keys.clear();if(!v)player.straighten();input.focus()}
  $('mode').onclick=e=>{setView(!W.view);e.target.blur();canvas.focus()};

  // ---------- frame
  function step(dt){
    time.value+=calm?dt*.35:dt;camera.update(dt);{const e=cam.matrixWorld.elements;snd.frame(pos,e[0],e[2],WELL)}
    if(W.view)viewer.update(dt);else{player.update(dt);skills.update(dt);life.update(dt);gear.update(dt);bag.update();streaks.update();hud.update(dt);skillBar.update();vitals.update()}
    const c=W.view?pos:look;lights.update(c,pos,W.view);sky.follow(cam.position);mist.follow(c.x,c.z);level.seeThrough(pos,!W.view);dust.update(dt);library.update(dt)}
  let last=performance.now();
  function frame(now){requestAnimationFrame(frame);if(G.manual)return;const raw=(now-last)/1000;last=now;const dt=clamp(raw,.001,.05);step(dt);picture.render(dt);picture.pace(raw)}
  // a handle for the tests and for trying things in the browser console
  const G=self.game={W,bus,wardrobe,gear,stats,skills,library,life,restart,practice(){life.practice=true;enemies.practice()},enemies,player,foe:enemies.husk,spider:enemies.spider,mourner:enemies.mourner,SPIDER,MOURNER,FIGHT:HUSK,wake:enemies.wake,bolts:player.shots,shot:player.shoot,get wounds(){return player.wounds},get aim(){return player.aim},snd,step,render:()=>picture.render(.016),info:()=>{const i=renderer.info;i.autoReset=false;i.reset();picture.render(.016);const o={calls:i.render.calls,ktris:Math.round(i.render.triangles/1000)};i.autoReset=true;return o},rig,pos,vel,keys:input.keys,mouse:input.mouse,cam,setView,orb,manual:false,get s(){return player.state},roll:player.dodge,FEEL,clip:viewer.play,scene,at:viewer.at,zoom:z=>{camera.zoom=z}};
  // draw one of each enemy once, out of sight, so the first pack doesn't make the game stutter
  for(const e of[enemies.husk,enemies.spider,enemies.mourner]){e.root.position.set(pos.x,-3,pos.z);e.root.visible=true}step(.016);for(const e of[enemies.husk,enemies.spider,enemies.mourner])e.root.visible=true;picture.render(.016);enemies.show(true);for(const e of[enemies.husk,enemies.spider,enemies.mourner])e.root.position.set(0,0,0);requestAnimationFrame(t=>{last=t;frame(t)});$('load').classList.add('off');setTimeout(()=>$('load').hidden=true,800);canvas.focus({preventScroll:true});input.focus();
  setTimeout(()=>{if(!G.manual)wardrobe.preload().catch(()=>{})},4000) // so that changing clothes is instant later
}
boot().catch(e=>{console.error(e);$('msg').textContent='The courtyard did not load. Reload the page to try again.'});
