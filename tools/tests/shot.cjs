// Opens the game in a browser with the clock stopped, so a test can move it frame by frame.
// GAME_DIR picks another copy of the game; by default this one.
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');const S=path.resolve(process.env.GAME_DIR||path.join(__dirname,'..','..')).replace(/\\/g,'/');
fs.mkdirSync(path.join(__dirname,'out'),{recursive:true});
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.jpg':'image/jpeg','.glb':'model/gltf-binary'};
module.exports=async(fn,vp={width:1100,height:700},opt={})=>{const {init,real,...page}=opt;const sv=http.createServer((q,r)=>{const f=S+(q.url==='/'?'/index.html':q.url.split('?')[0]);if(!fs.existsSync(f)||fs.statSync(f).isDirectory()){if(!/favicon/.test(q.url))console.log('MISSING',q.url);r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[path.extname(f)]||'text/plain'});fs.createReadStream(f).pipe(r)}).listen(0);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:vp,...page});p.on('console',m=>{if(m.type()!=='log'&&!/GPU stall|fonts.googleapis|ERR_|404/.test(m.text()))console.log(m.type(),m.text().slice(0,600))});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,500)));
await p.addInitScript(init||(()=>{}));await p.goto('http://localhost:'+sv.address().port+'/',{waitUntil:'domcontentloaded'});
await p.waitForFunction(()=>window.game,null,{timeout:70000,polling:50}).catch(async()=>console.log('no game',await p.textContent('#msg')));await p.evaluate(real=>{if(!real)game.practice?.();game.manual=true;document.getElementById('load').hidden=true},!!real);
try{await fn(p)}finally{await b.close();sv.close()}};
