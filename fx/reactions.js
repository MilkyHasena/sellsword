// What each event looks and sounds like. This is the only place that connects events to effects and sounds.
//   puff(x, z, how many, how strong, height) raises dust ; snd.from(sound, volume, place, options) plays at a place
export function createReactions({bus,snd,dust,library}){
  const puff=(p,n,s,y)=>dust.puff(p.x,p.z,n,s,y),from=(k,g,p,o)=>snd.from(k,g,p,o);
  const charge=new Map; // the cold each Mourner is gathering
  let lit=null; // the flames he carries, while he does
  const R={
    player:{
      step(e){const v=e.speed;if(v>1&&!e.preview)puff(e.pos,v>4?4:2,v>4?.34:v>2.6?.22:.16);snd.step(e.pos,e.side,v)},
      stop(){snd.sway(.9)},
      'dodge.start'(e){if(!e.preview)puff(e.pos,5,.5);snd.roll(e.pos)},
      'dodge.tumble'(e){if(!e.preview)puff(e.pos,8,.7);snd.hit(e.pos)},
      'dodge.land'(e){if(!e.preview)puff(e.pos,6,.5);snd.land(e.pos)},
      'attack.start'(){snd.shoot()},
      damage(e){puff(e.pos,4,.4);snd.wound()},
      style(e){lit?.();lit=e.style.hands?library.show(e.style.hands,{...e,pos:e.pos}):null;if(!e.fresh)return;from('cloth',.4,e.pos,{rate:1.1,wet:.2});from('buckle',.2,e.pos,{at:.04});if(lit)library.sound('sfx_ember',e.pos)},
      death(e){lit?.();lit=null;from('sfx_fall',.8,e.pos,{wet:.7})},
      fall(e){from('body',.6,e.pos,{rate:.9,wet:.5});from('plate',.2,e.pos,{wet:.5});puff(e.pos,8,.6)},
      wear(e){from('cloth',.4,e.pos,{rate:.85,wet:.2});from('buckle',.12,e.pos,{at:.12});from('cloth',.3,e.pos,{at:.16})},
      chill(e){from('sfx_orb_hit',.3,e.pos,{rate:.7,wet:.4})},
      brace(e){from('plate',.22,e.pos,{rate:.8,wet:.4});puff(e.pos,5,.35)},
      'gear.burst'(e){library.show('fx_fire_burst',e);from('sfx_fire_burst',.5,e.pos,{rate:1.2,wet:.6})},
      'loot.leave'(e){from('cloth',.3,e.pos,{rate:.9});from('sfx_take',.2,e.pos,{rate:.8,at:.1})},
      'bag.full'(e){from('buckle',.2,e.pos,{rate:.8})},
      'loot.take'(e){from('sfx_take',e.rarity==='plain'?.35:.5,e.pos,{wet:.3})},
      heal(e){from('sfx_drink',.5,e.pos,{wet:.15})},
      'flask.fill'(e){from('tick',.35,e.pos,{rate:.7})}},
    husk:{
      spawn(e){from('moan',.55,e.pos,{rate:.86,wet:.7})},
      rising(e){puff(e.pos,2,.45,.1)},
      call(e){from('moan',.30,e.pos,{wet:.6,vary:.1})},
      step(e){from(e.drag?'scuff':'dirt',e.drag?.20*.7:.20,e.pos,{rate:.92})},
      'attack.start'(e){from('snarl',.52,e.pos,{wet:.5})},
      'attack.dash'(e){from('whoosh',.34,e.pos,{rate:.9});puff(e.pos,4,.4)},
      damage(e){puff(e.pos,5,.35,1.15);if(!e.dead)from('snarl',.3,e.pos,{rate:1.15,wet:.5})},
      death(e){from('wail',.5,e.pos,{wet:.8})},
      fall(e){from('body',.34,e.pos,{rate:1.15});puff(e.pos,6,.45)},
      burning(e){puff(e.pos,2,.35,.25)},
      'burn.start'(e){from('ash',.4,e.pos,{wet:.5})}},
    spider:{
      spawn(e){from('thread',.30,e.pos,{wet:.6})},
      land(e){if(e.after==='thread'){puff(e.pos,8,.55);from('body',.30,e.pos,{rate:1.5})}else{puff(e.pos,6,.45);from('body',.24,e.pos,{rate:1.6})}},
      step(e){from('tap',.13+.05*Math.min(1,e.speed/3),e.pos,{wet:.3,vary:.16})},
      'attack.start'(e){from('hiss',.50,e.pos,{wet:.4})},
      'attack.dash'(e){from('whoosh',.32,e.pos,{rate:1.25});puff(e.pos,4,.4)},
      damage(e){puff(e.pos,5,.35,.35+e.height);if(!e.dead)from('screech',.26,e.pos,{rate:1.25,wet:.5})},
      death(e){from('screech',.42,e.pos,{wet:.6})},
      fall(e){from('body',.30,e.pos,{rate:1.4});puff(e.pos,6,.4)},
      'burn.start'(e){from('ash',.32,e.pos,{wet:.5})}},
    mourner:{
      spawn(e){from('keen',.45,e.pos,{wet:.9})},
      call(e){from('keen',.20,e.pos,{rate:1.12,wet:.8,vary:.08})},
      'attack.start'(e){charge.set(e.who,library.show('fx_orb_gather',e));from('sfx_frost_gather',.42,e.pos,{rate:.8,wet:.6})},
      'orb.break'(e){charge.get(e.who)?.();charge.delete(e.who)},
      'orb.throw'(e){library.show('fx_orb',e);from('sfx_orb',.42,e.pos,{wet:.5})},
      'orb.hit'(e){library.show('fx_orb_hit',e);from('sfx_orb_hit',e.what==='air'?.14:.42,e.pos,{wet:.6})},
      slip(e){from('sfx_slip',.42,e.pos,{wet:.7});puff(e.pos,5,.4,.5)},
      'slip.end'(e){from('sfx_slip',.26,e.pos,{rate:1.3,wet:.7});puff(e.pos,4,.3,.4)},
      damage(e){puff(e.pos,4,.3,1.1);if(!e.dead)from('keen',.22,e.pos,{rate:1.4,wet:.5})},
      death(e){from('keen',.5,e.pos,{rate:.8,wet:1})},
      fall(e){from('cloth',.5,e.pos,{rate:.7,wet:.5});puff(e.pos,7,.45)}},
    king:{
      spawn(e){from('bones',.5,e.pos,{wet:.8})},
      roar(e){from('king_roar',.95,e.pos,{wet:1});puff(e.pos,10,.8,.2)},
      step(e){from(e.fist?'king_fist':'king_step',e.fist?.34:.20,e.pos,{wet:.5,vary:.12});puff(e.pos,e.fist?4:2,.4)},
      'attack.start'(e){from('bones',.4,e.pos,{wet:.5,rate:e.what==='slam'?.8:1});from('king_growl',.45,e.pos,{wet:.6,rate:e.what==='throw'?1.15:.95})},
      'attack.dash'(e){from('whoosh',.6,e.pos,{rate:.62,wet:.4})},
      'slam.mark'(e){library.show('fx_slam_mark',e)},
      'slam.hit'(e){library.show('fx_slam',e);from('king_slam',1,e.pos,{wet:.9})},
      'slam.wave'(e){library.show('fx_fire_wave',e);from('sfx_flame_wave',.6,e.pos,{rate:.75,wet:.8})},
      'orb.throw'(e){library.show('fx_ember',{...e,shot:e.orb});from('sfx_ember',.4,e.pos,{rate:.8,wet:.5})},
      'orb.hit'(e){library.show('fx_ember_hit',e);from('sfx_ember_hit',e.what==='air'?.12:.4,e.pos,{wet:.5})},
      damage(e){if(!e.dead)from('bones',.16,e.pos,{rate:1.3,wet:.3,vary:.15});else from('king_roar',.9,e.pos,{rate:.78,wet:1})},
      fall(e){from('king_slam',.9,e.pos,{rate:.8,wet:1});from('bones',.8,e.pos,{at:.1,wet:.8});library.show('fx_slam',{...e,radius:1.6})},
      death(e){puff(e.pos,14,1,.4)}},
    shot:{
      'shot.hit'(e){if(e.what==='stone'){dust.puff(e.pos.x-e.dir.x*.1,e.pos.z-e.dir.z*.1,5,.3,e.pos.y);from('tick',.34,e.pos,{wet:.9})}else from('strike',.6,e.pos,{wet:.4})}}};
  // Skills name their own effects and sounds in their data file, one pair for each moment. A cast's effect ends when it is released or broken off.
  const going=new Map,end=e=>{going.get(e.cast)?.();going.delete(e.cast)};
  const show=(moment,e)=>{const m=e.skill.on[moment];if(!m)return;if(m.sfx)library.sound(m.sfx,e.pos);if(m.fx)return library.show(m.fx,e)};
  bus.on('skill.start',e=>going.set(e.cast,show('start',e)));
  bus.on('skill.release',e=>{end(e);show('release',e);show('flight',e)});
  bus.on('skill.cancel',end);
  bus.on('skill.hit',e=>show('hit',e));
  bus.on('damage',e=>{const n='fx_hurt_'+e.type;if(library.names.includes(n))library.show(n,e)}); // a kind of damage may have its own look
  // things on the ground keep their light until they are picked up
  const lying=new Map;
  bus.on('loot.drop',e=>{lying.get(e.drop)?.();lying.set(e.drop,library.show('fx_loot',e));if(!e.again)from(e.rarity==='unique'?'sfx_loot_unique':e.rarity==='rare'?'sfx_loot_rare':'sfx_loot',e.rarity==='plain'?.25:e.rarity==='magic'?.4:.65,e.pos,{at:.38,wet:.6})});
  bus.on('way.open',e=>{lying.get('way')?.();lying.set('way',library.show('fx_way',e));if(!e.again)from('sfx_loot_unique',.4,e.pos,{rate:.6,wet:1})});
  bus.on('loot.gone',e=>{lying.get(e.drop)?.();lying.delete(e.drop)});
  bus.on('skill.fall',e=>show('fall',e));
  bus.on('skill.split',e=>show('flight',e));
  bus.on('pack.clear',e=>from('sfx_pack',.5,e.pos,{wet:.9}));
  bus.on('level.clear',()=>snd.play('sfx_victory',.7,{wet:.8}));
  // damage and death belong to whoever suffers them, everything else to whoever does it
  for(const name of new Set(Object.values(R).flatMap(Object.keys)))bus.on(name,e=>R[e.to||e.by]?.[name]?.(e))}
