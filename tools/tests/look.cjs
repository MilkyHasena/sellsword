// close views in the rig viewer: node look.cjs tag
const tag=process.argv[2]||'k';require('./shot.cjs')(async p=>{await p.addStyleTag({content:'#panel,#keys,#tip,header,#mode,#roll{visibility:hidden!important}'});
const V=[['face',.45,.05,1.25,1.0],['front',.35,.12,3.6,0],['back',3.5,.12,3.6,0],['side',1.75,.1,2.2,.6]];
await p.evaluate(()=>{game.setView(true);game.clip('Idle');document.getElementById('t-skel').click();for(let i=0;i<60;i++)game.step(1/60)});
for(const[n,y,pp,d]of V){await p.evaluate(([y,pp,d])=>{const o=game.orb;o.y=y;o.p=pp;o.d=o.dT=d;for(let i=0;i<4;i++)game.step(1/60);game.cam.clearViewOffset();game.cam.updateProjectionMatrix();game.render()},[y,pp,d]);await p.screenshot({path:`${__dirname}/out/${tag}_${n}.png`})}
await p.evaluate(()=>{game.setView(false);game.zoom(8);const g=game;for(let i=0;i<60;i++)g.step(1/60);g.render()});await p.screenshot({path:`${__dirname}/out/${tag}_iso.png`})},{width:760,height:760});
