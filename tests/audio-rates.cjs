// real click at several audio rates (and with audio broken): the game must keep running
const run=require('./shot.cjs');(async()=>{const go=(name,init)=>run(async p=>{const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,140)));
await p.evaluate(init.fn,init.a);await p.evaluate(()=>{game.manual=false});await p.waitForTimeout(500);
const ms=await p.evaluate(()=>{const s=game.snd,f=s.start.bind(s);s.start=(...a)=>{const t=performance.now();try{return f(...a)}finally{window.__ms=Math.max(window.__ms||0,performance.now()-t)}}});
await p.mouse.click(160,110);await p.keyboard.down('KeyD');const a=await p.evaluate(()=>game.pos.x);await p.waitForTimeout(3500);
const r=await p.evaluate(()=>({x:game.pos.x,rate:game.snd.ctx&&game.snd.ctx.sampleRate,state:game.snd.ctx&&game.snd.ctx.state,calls:game.snd.calls,ms:Math.round(window.__ms)}));console.log(name,r.x-a>.2?'RUNS':'FROZEN',JSON.stringify(r),'button',await p.textContent('#snd'),'errors',errs.length,errs[0]||'')},{width:320,height:220});
const at=r=>({a:r,fn:r=>{const A=window.AudioContext;window.AudioContext=class extends A{constructor(o){super({...o,sampleRate:r})}}}});
await Promise.all([go('44100',at(44100)),go('48000',at(48000))]);await Promise.all([go('fails later',{fn:()=>{setTimeout(()=>{game.snd.b&&(game.snd.b.stone=null,game.snd.b.dirt=null,game.snd.b.wet=null)},1500)}}),go('96000',at(96000)),go('broken',{fn:()=>{window.AudioContext=class{constructor(){throw Error('no audio device')}}}})]);})();
