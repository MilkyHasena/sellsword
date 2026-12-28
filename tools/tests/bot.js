// A scripted player for the real level: finds the next pack, keeps its distance, shoots, throws fire, rolls away from attacks, drinks when low.
// shaky: how far off the cursor is, in metres. pause: share of the time it stands still. skill: 0 stands and shoots, 1 plays sensibly. react: seconds before it answers an enemy's warning.
window.makeBot=(L,{loot=false,style='crossbow',skill=1,react=.22,seed=5,shaky=0,pause=0}={})=>{const FIRE=style==='fire_hands';const g=game,V=g.pos.constructor,K=[['KeyW',-1,-1],['KeyS',1,1],['KeyA',-1,1],['KeyD',1,-1]];let q=seed*7919+1;const R=()=>(q=q*16807%2147483647)/2147483647;let P=[],think=0,rolled=0,side=1,strafe=0,ox=0,oz=0,jit=0,still=false;
  const keys=a=>{for(const k of K)g.keys.delete(k[0]);if(a===null)return;const x=Math.sin(a),z=Math.cos(a);for(const[k,b,c]of K)if((x*b+z*c)/Math.SQRT2>.38)g.keys.add(k)};const aim=p=>{const v=new V(p.x,p.y,p.z).project(g.cam);g.mouse.set(v.x,v.y)};
  return dt=>{const p=g.pos;if(g.player.style.id!==style)g.skills.swap();let near=null,nd=1e9;for(const e of g.enemies.list)if(e.alive){const d=Math.hypot(e.pos.x-p.x,e.pos.z-p.z);if(d<nd){nd=d;near=e}}rolled-=dt;strafe-=dt;
    if(loot){const G=g.gear,W={plain:1,magic:2,rare:3,unique:4};for(const i of[...G.bag]){const w=G.worn[G.slotOf(i)];if(W[i.rarity]>(w&&!w.start?W[w.rarity]:0))G.wear(i);else if(G.bag.length>18&&i.rarity!=='unique')G.discard(i)}
      const d=(!near||nd>7)&&G.drops.find(d=>!d.full&&Math.hypot(d.pos.x-p.x,d.pos.z-p.z)<14);if(d){if((think-=dt)<0){think=.3;P=L.route(p.x,p.z,d.pos.x,d.pos.z)}const n=L.follow(P,p.x,p.z,d.pos.x,d.pos.z)||[d.pos.x,d.pos.z];keys(Math.atan2(n[0]-p.x,n[1]-p.z));aim({x:n[0],y:0,z:n[1]});return}}
    if(!near||nd>9.5){// on to the next pack
      const k=g.enemies.packs.next?.(p);if(k&&(think-=dt)<0){think=.3;P=L.route(p.x,p.z,k[0],k[1])}const n=k&&(L.follow(P,p.x,p.z,k[0],k[1])||k);keys(n&&Math.hypot(k[0]-p.x,k[1]-p.z)>.6?Math.atan2(n[0]-p.x,n[1]-p.z):null);if(n)aim({x:n[0],y:0,z:n[1]});if(g.life.now<55)g.life.drink();return}
    if((jit-=dt)<0){jit=.25+.3*R();const g=()=>(R()+R()+R()-1.5)*1.35*shaky;ox=g();oz=g();still=R()<pause}
    aim({x:near.pos.x+ox,y:near.kind==='husk'?1:.35+near.hop,z:near.pos.z+oz});g.shot();const crowd=g.enemies.list.filter(e=>e.alive&&Math.hypot(e.pos.x-near.pos.x,e.pos.z-near.pos.z)<1.7).length;
    if(FIRE?skill&&g.skills.mana.now>=15&&nd<3.2&&(crowd>1||R()<.03):skill&&g.skills.mana.now>=10&&(crowd>1||R()<.02)){g.skills.press('KeyQ');g.skills.release('KeyQ')}if(g.life.now<48)g.life.drink();if(!skill){keys(null);return}
    // an attack is coming: roll across it
    const bad=g.enemies.list.find(e=>e.alive&&Math.hypot(e.pos.x-p.x,e.pos.z-p.z)<3.6&&((e.kind==='husk'&&e.state==='lunge'&&e.t>react&&e.t<.6)||(e.kind==='spider'&&((e.state==='tell'&&e.t>react)||e.state==='leap'))));
    let away=0,az=0;for(const e of g.enemies.list)if(e.alive){const x=p.x-e.pos.x,z=p.z-e.pos.z,d=Math.hypot(x,z)||1;if(d<6){away+=x/d/d;az+=z/d/d}}if(strafe<0){strafe=.5+R();side=R()<.5?-1:1}
    let a=Math.atan2(away,az)+side*(nd<3?.5:1.2);for(const t of[0,.7,-.7,1.4,-1.4,2.2,-2.2,3.1])if(L.room(p.x+Math.sin(a+t)*1.6,p.z+Math.cos(a+t)*1.6,.36)){a+=t;break}
    if(FIRE&&nd>4.6)a=Math.atan2(-away,-az);keys((FIRE?nd<3.4||nd>4.6:nd<5.5)&&!still?a:null);if(bad&&rolled<0){rolled=.75;if(R()>pause*.8)g.roll()}}};
