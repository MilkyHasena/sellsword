const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');const S=require('path').join(__dirname,'..').replace(/\\/g,'/')+'/';
const T={'.html':'text/html','.js':'text/javascript','.jpg':'image/jpeg','.glb':'model/gltf-binary'};
module.exports=async(fn,vp={width:1100,height:700},opt={})=>{const sv=http.createServer((q,r)=>{const f=S+'site'+(q.url==='/'?'/index.html':q.url.split('?')[0]);if(!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[path.extname(f)]||'text/plain'});fs.createReadStream(f).pipe(r)}).listen(0);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:vp,...opt});p.on('console',m=>{if(m.type()!=='log'&&!/GPU stall|fonts.googleapis|ERR_/.test(m.text()))console.log(m.type(),m.text().slice(0,600))});p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,500)));
await p.addInitScript(()=>{});await p.goto('http://localhost:'+sv.address().port+'/',{waitUntil:'domcontentloaded'});
await p.waitForFunction(()=>window.game,null,{timeout:70000}).catch(async()=>console.log('no game',await p.textContent('#msg')));await p.evaluate(()=>{game.manual=true;document.getElementById('load').hidden=true});
try{await fn(p)}finally{await b.close();sv.close()}};
