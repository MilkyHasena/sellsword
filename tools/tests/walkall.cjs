// push the hero at every obstacle from 8 sides, walking and rolling; he must never end inside one or outside the yard
require('./shot.cjs')(async p=>{const src=require('fs').readFileSync(__dirname+'/../../environment/export/plan.js','utf8');const COLS=JSON.parse(src.slice(src.indexOf('PLAN=')+5).trim().replace(/;$/,'')).cols.slice(0,24);
console.log(await p.evaluate(C=>{const g=game;let bad=0,nan=0,worst=9,stuck=0,runs=0;const K=['KeyW','KeyD','KeyS','KeyA'];
for(const[x,z,r]of C)for(let k=0;k<4;k++)for(const roll of[0,1]){runs++;const d=[[-1,-1],[1,-1],[1,1],[-1,1]][k].map(v=>v*.7071);g.keys.clear();g.vel.set(0,0,0);g.pos.set(x-d[0]*(r+1.6),0,z-d[1]*(r+1.6));for(let i=0;i<20;i++)g.step(1/60);g.keys.add(K[k]);if(roll)g.roll();for(let i=0;i<70;i++){g.step(1/60);if(!isFinite(g.pos.x))nan++}
for(const[a,b,q]of C){const m=Math.hypot(g.pos.x-a,g.pos.z-b)-q-.36;worst=Math.min(worst,m);if(m<-.06)bad++}if(Math.abs(g.pos.x)>10.05||Math.abs(g.pos.z)>10.05)bad++;
g.keys.clear();}
g.pos.set(0,0,1.2);return JSON.stringify({runs,bad,nan,worst_m:+worst.toFixed(3)})},COLS))},{width:320,height:240});
