import * as THREE from 'three';
import {clamp} from '../../contract/math.js';
import {ROLL} from '../../mechanics/numbers.js';
const $=i=>document.getElementById(i),V=THREE.Vector3,RD=ROLL.length,CLIP=ROLL.clip;
// The character's test view: any clip at any speed, with the skeleton, wireframe and coat physics to switch on and off.
export function createViewer({W,hero,input,pos,wardrobe}){
  let clip='Walk_F',ct=0,rate=1,skel=true,phys=true;
  const{scene,cam,bus}=W,{rig,skins,bones}=hero;
  const LABEL={Idle:'Idle',Walk_F:'Walk forward',Walk_FL:'Walk fwd left',Walk_L:'Walk left',Walk_BL:'Walk back left',Walk_B:'Walk back',Walk_BR:'Walk back right',Walk_R:'Walk right',Walk_FR:'Walk fwd right',Jog_F:'Jog forward',Jog_FL:'Jog fwd left',Jog_L:'Jog left',Jog_BL:'Jog back left',Jog_B:'Jog back',Jog_BR:'Jog back right',Jog_R:'Jog right',Jog_FR:'Jog fwd right',Sprint:'Sprint',Turn_L90:'Turn left 90°',Turn_R90:'Turn right 90°',Dodge_Roll:'Dodge roll',Cast_Fire:'Cast fire',Arms_Idle:'Fire hands idle',Arms_Jog:'Fire hands jog',Arms_Sprint:'Fire hands sprint',Cast_Dart_R:'Ember right',Cast_Dart_L:'Ember left',Cast_Wave:'Flame wave',Cast_Swap:'Change style',Cast_Ring:'Frost ring',Cast_Rain:'Ember rain',Death:'Fall'};
  $('clips').innerHTML=Object.entries(LABEL).map(([k,v])=>`<button type="button" data-c="${k}" aria-pressed="${k===clip}">${v}</button>`).join('');
  $('clips').onclick=e=>{const c=e.target.dataset.c;if(!c)return;clip=c;ct=0;rig.fresh=true;for(const b of $('clips').children)b.setAttribute('aria-pressed',b.dataset.c===c)};
  $('speed').oninput=e=>{rate=e.target.value/100;$('speedv').textContent=e.target.value+'%'};
  const tog=(id,f)=>$(id).onclick=e=>{const on=e.target.getAttribute('aria-pressed')!=='true';e.target.setAttribute('aria-pressed',on);f(on)};
  tog('t-skel',v=>skel=v);tog('t-mesh',v=>wardrobe.show(v));tog('t-wire',v=>{for(const m of new Set([...skins,...wardrobe.meshes].map(s=>s.material)))m.wireframe=v});tog('t-phys',v=>phys=v);
  const facts=()=>{const n=[...skins,...wardrobe.meshes].filter(m=>m.visible).reduce((t,m)=>t+(m.geometry.index?.count??m.geometry.attributes.position.count)/3,0);$('facts').textContent=`${bones.length} bones, ${Object.keys(rig.act).length} clips, ${Math.round(n/1000)}k triangles in what he wears now. Coat, scarf and pouch bones are red and move by physics.`};bus.on('wear',facts);
  const links=[];for(const b of bones){const ch=b.children.filter(c=>c.isBone);for(const c of ch)links.push([b,c]);if(!ch.length)links.push([b,null])}
  const oct=new THREE.OctahedronGeometry(1,0);oct.translate(0,0,0);{const p=oct.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);p.setXYZ(i,p.getX(i),y>0.5?1:y<-.5?0:.16,p.getZ(i))}}
  const sk=new THREE.InstancedMesh(oct,new THREE.MeshBasicMaterial({depthTest:false,transparent:true,opacity:.82,fog:false}),links.length);sk.renderOrder=9;sk.frustumCulled=false;sk.visible=false;scene.add(sk);
  const soft=n=>/^(coat|scarf|pouch|satchel)/.test(n);links.forEach(([b,c],i)=>sk.setColorAt(i,new THREE.Color(soft((c||b).name)||soft(b.name)?0xd23a2c:/_l$/.test(b.name)?0x9fd0e8:/_r$/.test(b.name)?0xe8c37a:0xf4ead2)));
  const M4=new THREE.Matrix4(),qa=new THREE.Quaternion(),pa=new V,pb=new V,sv=new V,Yv=new V(0,1,0);
  function drawSkel(){links.forEach(([b,c],i)=>{b.getWorldPosition(pa);if(c)c.getWorldPosition(pb);else pb.copy(Yv).applyQuaternion(b.getWorldQuaternion(qa)).multiplyScalar(soft(b.name)?.1:/0[1-3]_|weapon/.test(b.name)?.025:.09).add(pa);sv.copy(pb).sub(pa);const L=sv.length(),w=b.name==='Root'?0:clamp(L*.10,.003,.016);qa.setFromUnitVectors(Yv,sv.normalize());sk.setMatrixAt(i,M4.compose(pa,qa,sv.set(w,L,w)))});sk.instanceMatrix.needsUpdate=true}
  function tip(){let best=16,n=null;if(skel&&!input.drag)for(const b of bones){if(b.name==='Root')continue;b.getWorldPosition(pa).project(cam);const x=(pa.x+1)/2*innerWidth,y=(1-pa.y)/2*innerHeight,d=Math.hypot(x-input.mx,y-input.my);if(d<best){best=d;n=b.name;sv.set(x,y,0)}}const t=$('tip');t.hidden=!n;if(n){t.textContent=n;t.style.left=clamp(sv.x+12,0,innerWidth-130)+'px';t.style.top=sv.y-30+'px'}}
  // clips in the viewer: a step sounds when a raised foot comes back down, the roll at the same moments as in play
  let ct0=0;const raised={l:false,r:false};
  const say=(name,more)=>bus.emit(name,{by:'player',pos,preview:true,...more}); // a preview is heard but raises no dust
  function clipSound(t){if(clip==='Dodge_Roll'){const k=CLIP/RD,x=a=>ct0<a*k&&t>=a*k;if(x(.03))say('dodge.start');if(x(.30))say('dodge.tumble');if(x(RD*.64))say('dodge.land')}
    else if(!/Idle/.test(clip))for(const f of rig.feet){const y=f.ba.getWorldPosition(pa).y;if(y>.075)raised[f.s]=true;else if(raised[f.s]&&y<.045){raised[f.s]=false;say('step',{pos:pa,side:f.s,speed:clip.startsWith('Turn')?0:/Sprint/.test(clip)?5:/Jog/.test(clip)?3:1.6})}}ct0=t}
  function inspect(dt){
    const a=rig.act[clip],D=a.getClip().duration,loop=!/Turn|Dodge|Cast|Death/.test(clip),arms=/^(Cast|Arms)/.test(clip),legs={Arms_Jog:'Jog_F',Arms_Sprint:'Sprint'}[clip]||'Idle',hold=loop?0:.45;ct=(ct+dt*rate)%(D+hold);const t=Math.min(ct,D-1e-4);
    let y=0;if(clip.startsWith('Turn')){const u=clamp((t/D-.04)/.82,0,1);y=(clip==='Turn_L90'?1:-1)*Math.PI/2*u*u*(3-2*u)}
    rig.root.position.copy(pos);rig.root.rotation.y=y;rig.rolling=clip==='Dodge_Roll';rig.over=arms?{clip,time:t,k:1}:null;rig.hands=0;rig.slingTo=/^Arms|Dart|Wave|Rain/.test(clip)?1:0;if(clip==='Cast_Swap')rig.slingTo=t>.24?1:0;rig.sample([[arms?rig.act[legs]:a,arms?(clip.startsWith('Arms')?t/D*(rig.act[legs].getClip().duration-1e-3):0):t,1]]);rig.drop=0;clipSound(t);rig.cloth(Math.min(dt*Math.max(rate,.0001),.05),phys);drawSkel()}
  return{facts,update(dt){inspect(dt);sk.visible=skel;tip()},hide(){rig.over=null;sk.visible=false;$('tip').hidden=true;ct=0},play(c){clip=c;ct=0},at(t){ct=t}}}
