// Fire Bolt from start to finish: rules, damage, being broken off, real keys, sound levels, and pictures of each moment (out/skill*.png)
const run=require('./shot.cjs'),O={width:320,height:240};
const setup=()=>{const g=window.g=game,V=g.pos.constructor;window.V=V;g.foe.wake=g.spider.wake=()=>{};window.log=[];g.bus.any((n,e)=>{if(/^skill|damage|death/.test(n))log.push(n+(e.to?':'+e.to:'')+(e.amount?' -'+e.amount:''))});
  window.st=(n=1,f)=>{for(let i=0;i<n;i++){f?.(i);g.step(1/60)}};window.aimAt=p=>{const v=new V(p.x,p.y||0,p.z).project(g.cam);g.mouse.set(v.x,v.y)};
  window.husk=(x,z)=>{const f=g.foe;f.spawn(g.pos);f.pos.set(x,0,z);f.state='chase';f.go('Idle');f.gone.value=0;f.rest=99;return f};window.spider=(x,z)=>{const f=g.spider;f.spawn(g.pos);f.pos.set(x,0,z);f.state='recover';f.t=-9;f.hop=0;f.plant();return f};
  window.fresh=(x=22,z=1)=>{g.foe.state=g.spider.state='off';g.foe.root.visible=g.spider.root.visible=false;g.keys.clear();g.vel.set(0,0,0);g.pos.set(x,0,z);g.skills.reset();g.skills.mana.now=50;for(const s of g.skills.list)s.cool=0;st(50);log.length=0}};
Promise.all([
run(async p=>{await p.evaluate(setup);console.log('rules',JSON.stringify(await p.evaluate(()=>{const o={},k='skill_fire_bolt',cast=()=>{g.skills.press(k);g.skills.release(k)};
  // cost, moment of release, cooldown
  fresh();aimAt({x:28,z:1});cast();let t=0;while(!log.includes('skill.release')&&t<90){aimAt({x:28,z:1});st();t++}o.release_s=+(t/60).toFixed(2);o.mana_after=+g.skills.mana.now.toFixed(1);
  fresh();let n=0;g.bus.on('skill.release',()=>n++);g.skills.press(k);st(60*4,()=>aimAt({x:28,z:1}));o.held_4s=n;st(60*8,()=>aimAt({x:28,z:1}));o.held_12s=n;g.skills.release(k);
  // one hit on the husk, and how many to kill
  fresh();let f=husk(27,1);const hp=f.hp;cast();st(60,()=>aimAt({x:f.pos.x,y:1,z:f.pos.z}));o.husk=[hp,f.hp];o.moments=log.join(', ');f.rest=99;cast();st(70,()=>{f.rest=99;aimAt({x:f.pos.x,y:1,z:f.pos.z})});o.husk_dead_after_two=f.state==='dead'||f.state==='wait';
  // pointing at the exact middle of an enemy always counts as pointing at it
  fresh();f=husk(26,1);let off=0;st(120,()=>{f.pos.set(26+.3*Math.random(),0,1);f.rest=99;aimAt({x:f.pos.x,y:1,z:f.pos.z});g.cam.updateMatrixWorld()});for(let i=0;i<120;i++){aimAt({x:f.pos.x,y:1,z:f.pos.z});const px=f.pos.x;st();if(Math.hypot(g.aim.x-px,g.aim.z-1)>.3)off++;f.pos.set(26+.3*Math.random(),0,1);f.rest=99}o.cursor_on_enemy_missed=off;
  // splash reaches a neighbour but not someone further off
  for(const[d,name]of[[1.2,'splash_near'],[3,'splash_far']]){fresh();f=husk(26,1);const s=spider(26,1+d);cast();st(55,()=>{f.pos.set(26,0,1);s.pos.set(26,0,1+d);s.t=-9;aimAt({x:26,y:1,z:1})});o[name]=30-s.hp}
  // a low target
  fresh();const s=spider(26,1);cast();st(55,()=>{s.pos.set(26,0,1);s.t=-9;aimAt({x:26,y:.4,z:1})});o.spider_direct=30-s.hp;
  // broken off by a dodge and by a blow: no mana lost, nothing thrown
  fresh();cast();st(8);g.roll();st(40);o.dodge=[log.join(', '),+g.skills.mana.now.toFixed(0),g.skills.shots.list.some(b=>b.l>0)];
  fresh();cast();st(8);g.bus.emit('attack.hit',{by:'husk',to:'player',pos:g.pos,dir:new V(1,0,0)});st(40);o.hit=[log.join(', '),+g.skills.mana.now.toFixed(0)];
  // not enough mana
  fresh();g.skills.mana.now=3;cast();st(20);o.dry=log.length;
  // walks while casting, goes back to a jog; no shooting with the crossbow meanwhile
  fresh(14,1);g.keys.add('KeyD');g.keys.add('KeyS');st(40,()=>aimAt({x:g.pos.x+5,z:1}));const v0=g.vel.length();cast();st(20,()=>{g.shot();aimAt({x:g.pos.x+5,z:1})});const v1=g.vel.length(),b=g.bolts.list.filter(b=>b.l>0).length;st(90,()=>aimAt({x:g.pos.x+5,z:1}));o.speed=[v0,v1,g.vel.length()].map(x=>+x.toFixed(1));o.bolts_while_casting=b;
  // throwing at something behind him
  fresh();aimAt({x:28,z:1});st(40,()=>aimAt({x:28,z:1}));let dir;g.bus.on('skill.release',e=>dir=e.dir.clone());cast();st(30,()=>aimAt({x:16,z:1}));o.behind=dir&&[+dir.x.toFixed(2),+dir.z.toFixed(2)];
  // sprinting
  fresh(14,1);g.keys.add('KeyD');g.keys.add('KeyS');g.keys.add('ShiftLeft');st(50);cast();st(30,()=>aimAt({x:g.pos.x+5,z:3}));o.from_sprint=log.join(', ');g.keys.clear();
  // the cursor a little beside the enemy still finds it, far beside does not
  for(const[d,name]of[[.35,'cursor_beside'],[1.6,'cursor_far']]){fresh();f=husk(26,1);cast();st(55,()=>{f.pos.set(26,0,1);aimAt({x:26-d,y:.9,z:1+d})});o[name]=40-f.hp}
  // the hand lines up with where the fire leaves, and a skill whose art is missing still works
  fresh();const d=g.skills.list[0].def,keep=d.on;d.on={start:{fx:'fx_nobody_made',sfx:'sfx_nobody_made'},flight:{fx:'fx_nobody_made'},hit:{}};cast();st(60);d.on=keep;o.missing=[...g.library.missing];o.still_works=log.includes('skill.release');
  let nan=0;g.scene.traverse(q=>{if(!isFinite(q.matrixWorld.elements[12]))nan++});o.nan=nan;return o})).replace(/,"/g,',\n  "'))},O),
run(async p=>{await p.evaluate(setup);await p.evaluate(()=>fresh());await p.mouse.move(700,300);const c=()=>p.evaluate(()=>{st(70);const n=log.filter(x=>x==='skill.release').length;log.length=0;g.skills.mana.now=50;for(const s of g.skills.list)s.cool=0;return n});
  await p.keyboard.press('q');const q=await c();await p.mouse.click(700,300,{button:'right'});const r=await c();const b=await p.locator('[data-k=skill_fire_bolt]').boundingBox();await p.mouse.click(b.x+b.width/2,b.y+b.height/2);const u=await c();await p.evaluate(()=>document.getElementById('mode').click());await p.keyboard.press('q');const v=await p.evaluate(()=>{st(30);return[log.length,document.getElementById('skills').hidden]});await p.click('[data-c=Cast_Fire]');await p.evaluate(()=>{st(17);g.render()});await p.screenshot({path:__dirname+'/out/skill_viewer.png'});await p.evaluate(()=>document.getElementById('mode').click());console.log('casts: Q',q,'right click',r,'button',u,'in viewer',v)},{width:1100,height:700}),
run(async p=>{await p.evaluate(setup);await p.addStyleTag({content:'header,#br,#walk{visibility:hidden!important}'});let i=0;const snap=async()=>{await p.evaluate(()=>g.render());await p.screenshot({path:`${__dirname}/out/skill${i++}.png`})};
  await p.evaluate(()=>{fresh();g.zoom(7.5);window.f=husk(24.9,.1);window.a=()=>{f.rest=99;aimAt({x:f.pos.x,y:1,z:f.pos.z})};st(30,a);f.pos.set(24.9,0,.1);g.skills.press('KeyQ');g.skills.release('KeyQ');st(14,a)});await snap();for(const n of[6,4]){await p.evaluate(n=>st(n,a),n);await snap()}
  await p.evaluate(()=>{for(let i=0;i<60&&!log.includes('skill.hit');i++)st(1,a);st(2,a)});await snap();for(const n of[7,40]){await p.evaluate(n=>st(n,a),n);await snap()}},{width:760,height:560}),
run(async p=>{await p.evaluate(setup);console.log('sound',JSON.stringify(await p.evaluate(async()=>{const s=g.snd,T=6,c=new OfflineAudioContext(2,44100*T,44100);fresh();s.offline=true;s.t=0;s.start(c);let f=husk(26,1);const at={};g.bus.any(n=>{if(/^skill/.test(n)&&!at[n])at[n]=s.t});st(T*60,i=>{s.t=i/60;if(f.alive)aimAt({x:f.pos.x,y:1,z:f.pos.z});f.rest=99;if(i===60)g.skills.press('KeyQ');if(i===70)g.skills.release('KeyQ')});const L=(await c.startRendering()).getChannelData(0);let clip=0;for(const v of L)if(Math.abs(v)>=1)clip++;const o={clip};for(const n in at){let q=0,m=0;for(let i=at[n]*44100|0,z=i+17640;i<z;i++){q+=L[i]*L[i];m=Math.max(m,Math.abs(L[i]))}o[n]=[+at[n].toFixed(2),(10*Math.log10(q/17640)).toFixed(1),(20*Math.log10(m)).toFixed(1)]}return{...o,dead:s.dead}})))},O)]);
