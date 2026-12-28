// All sound is synthesised here: no recordings. synth() makes plain sample arrays (done while loading), Sound plays them.
const SR=44100,TAU=Math.PI*2;
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
// two-pole filter, run over an array
function filt(x,type,f,q=.707){const w=TAU*f/SR,c=Math.cos(w),a=Math.sin(w)/(2*q),n=1/(1+a);let b0,b1,b2;if(type==='lp'){b1=1-c;b0=b2=b1/2}else if(type==='hp'){b1=-1-c;b0=b2=-b1/2}else{b0=a;b1=0;b2=-a}
  const a1=-2*c,a2=1-a,y=new Float32Array(x.length);let x1=0,x2=0,y1=0,y2=0;for(let i=0;i<x.length;i++){const v=(b0*x[i]+b1*x1+b2*x2-a1*y1-a2*y2)*n;x2=x1;x1=x[i];y2=y1;y1=v;y[i]=v}return y}
export function synth(seed=7){
  const R=rng(seed),U=(a,b)=>a+(b-a)*R(),len=s=>new Float32Array(Math.round(s*SR));
  const noise=(s,env)=>{const o=len(s);for(let i=0;i<o.length;i++)o[i]=(R()*2-1)*env(i/SR);return o};
  const mix=(o,x,g=1,t=0)=>{const k=Math.round(t*SR);for(let i=0;i<x.length&&i+k<o.length;i++)o[i+k]+=x[i]*g;return o};
  const hit=(a,d)=>t=>Math.min(1,t/a)*Math.exp(-t/d),bell=(s,p=1.5)=>t=>Math.pow(Math.max(0,Math.sin(Math.PI*Math.min(1,t/s))),p);
  const tone=(s,f0,f1,d,k=.02)=>{const o=len(s);let p=0;for(let i=0;i<o.length;i++){const t=i/SR;p+=TAU*(f1+(f0-f1)*Math.exp(-t/k))/SR;o[i]=Math.sin(p)*Math.min(1,t/.0015)*Math.exp(-t/d)}return o};
  // many tiny clicks: grit, twigs, embers
  const grains=(s,n,f0,f1,d0,d1,env)=>{const o=len(s);for(let k=0;k<n;k++){const t=R()*s,g=env(t)*Math.pow(R(),2);if(g<.01)continue;mix(o,filt(noise(U(d0,d1)*5,hit(.0002,U(d0,d1))),'bp',U(f0,f1),1.2),g*3,t)}return o};
  const norm=(o,p)=>{let m=0;for(const v of o)m=Math.max(m,Math.abs(v));const f=Math.min(o.length>>3,220);for(let i=0;i<o.length;i++)o[i]*=p/(m||1)*Math.min(1,(o.length-1-i)/f);return o};
  // seamless loop: fold the tail over the head
  const loop=(x,f)=>{const n=x.length-Math.round(f*SR),k=x.length-n,o=x.slice(0,n);for(let i=0;i<k;i++){const u=i/k;o[i]=x[i]*Math.sqrt(u)+x[n+i]*Math.sqrt(1-u)}return o};
  const many=(n,f)=>Array.from({length:n},f),B={};
  // boot on stone: heel knock, sole slap a moment later, grit under it
  B.stone=many(7,()=>{const o=len(.34),t=U(.055,.085);mix(o,tone(.2,U(135,165),U(62,74),.034),.95);mix(o,filt(noise(.1,hit(.0008,.013)),'bp',U(620,900),.8),1.5);mix(o,filt(noise(.05,hit(.0003,.004)),'bp',U(1900,2700),.9),.55);
    mix(o,filt(noise(.12,hit(.002,.019)),'bp',U(420,650),.7),.75,t);mix(o,grains(.22,26,1800,5200,.0006,.002,x=>.32*Math.exp(-x/.08)),1,.02);return norm(filt(o,'lp',6500),.8)});
  B.dirt=many(5,()=>{const o=len(.32);mix(o,tone(.2,105,56,.04),.9);mix(o,filt(noise(.2,hit(.004,.035)),'lp',620),1.3);mix(o,grains(.26,60,700,2600,.001,.004,x=>.42*bell(.26,.8)(x)),1,.01);return norm(filt(o,'lp',3600),.72)});
  B.wet=many(5,()=>{const o=len(.55);mix(o,tone(.2,140,66,.03),.5);mix(o,filt(noise(.3,hit(.004,.05)),'bp',U(900,1300),.6),1);mix(o,filt(noise(.4,t=>hit(.02,.07)(t)*.7),'hp',2600),.5,.02);
    for(let k=0;k<9;k++){const f=U(500,1700);mix(o,tone(.09,f*.7,f*1.25,U(.008,.022),.02),U(.05,.22),U(.03,.33))}return norm(filt(o,'lp',7500),.72)});
  B.leaf=many(5,()=>{const s=U(.24,.36);return norm(filt(grains(s,85,2200,7000,.0007,.003,bell(s,.9)),'hp',1400),.5)});
  B.scuff=many(4,()=>{const s=U(.16,.24);const o=filt(noise(s,bell(s,1.2)),'bp',U(1100,1700),.7);mix(o,grains(s,40,1500,4500,.0006,.002,t=>.4*bell(s,1)(t)));return norm(o,.5)});
  // leather and heavy cloth
  B.cloth=many(6,()=>{const s=U(.22,.34),e=bell(s,1.7),f=U(17,31),p=U(0,6);const o=filt(noise(s,t=>e(t)*(.7+.3*Math.sin(TAU*f*t+p))),'bp',U(650,1050),.55);mix(o,filt(noise(s,t=>e(t)*.35),'bp',U(2400,3400),.8));return norm(filt(o,'lp',4500),.55)});
  // buckles and shoulder plate: short inharmonic rings
  const ring=(s,f,d,parts)=>{const o=len(s);for(const[m,g]of parts){const p=U(0,6),w=f*m*U(.985,1.015);for(let i=0;i<o.length;i++){const t=i/SR;o[i]+=g*Math.sin(TAU*w*t+p)*Math.exp(-t*(1+m*.35)/d)*Math.min(1,t/.0008)}}return o};
  B.buckle=many(4,()=>{const o=len(.25);for(let k=0;k<3;k++)mix(o,ring(.16,U(2300,3700),.022,[[1,1],[1.51,.6],[2.32,.3]]),U(.3,1),U(0,.07));return norm(o,.5)});
  B.plate=many(3,()=>{const o=len(.5);mix(o,ring(.5,U(410,520),.10,[[1,.8],[1.48,.7],[2.09,.55],[2.83,.4],[4.1,.22],[5.6,.12]]));mix(o,filt(noise(.05,hit(.0004,.006)),'bp',2100,.8),1.2);mix(o,ring(.3,U(800,980),.05,[[1,.5],[1.7,.3],[2.6,.2]]),.8,U(.05,.08));return norm(filt(o,'lp',5200),.6)});
  B.whoosh=many(3,()=>{const s=.42,o=len(s),n=noise(s,()=>1),e=bell(s,2);let lo=0,bd=0;for(let i=0;i<o.length;i++){const t=i/SR,f=2*Math.sin(Math.PI*(260+900*e(t))/SR);lo+=f*bd;const h=n[i]-lo-.9*bd;bd+=f*h;o[i]=bd*e(t)}return norm(o,.6)});
  B.body=many(3,()=>{const o=len(.45);mix(o,tone(.4,120,46,.075,.03),1.1);mix(o,filt(noise(.25,hit(.003,.045)),'lp',420),1.6);mix(o,filt(noise(.2,hit(.004,.04)),'bp',1100,.6),.5,.012);return norm(o,.9)});
  B.drip=many(4,()=>{const f=U(780,1350),o=len(.4);mix(o,tone(.3,f*.62,f,.035,.03),1);mix(o,tone(.2,f*1.9,f*2.3,.012,.02),.25,.008);return norm(o,.5)});
  // braziers: soft roar with embers snapping
  B.fire=[(()=>{const s=9.5,o=len(s),n=filt(filt(noise(s,()=>1),'lp',210),'hp',45),h=filt(noise(s,()=>1),'bp',560,.5);let a=.5,b=.5,ta=.5,tb=.5;for(let i=0;i<o.length;i++){if(i%2600===0){ta=U(.25,1);tb=U(.1,1)}a+=(ta-a)*.00035;b+=(tb-b)*.0006;o[i]=n[i]*a*2.4+h[i]*b*b*.32}
    for(let k=0;k<95;k++)mix(o,filt(noise(.03,hit(.0002,U(.0008,.004))),'bp',U(900,4200),1),Math.pow(R(),3)*3.2,U(0,s-.1));for(let k=0;k<7;k++){const t=U(0,s-.5);for(let j=0,m=3+R()*6;j<m;j++)mix(o,filt(noise(.04,hit(.0002,U(.001,.005))),'bp',U(700,2600),1),U(.3,1.6),t+U(0,.25))}return norm(loop(filt(o,'lp',6000),1.5),.8)})()];
  B.wind=many(2,()=>{const s=17,o=len(s),n=noise(s,()=>1);let lo=0,bd=0,c=300,tc=300,a=.4,ta=.4;for(let i=0;i<o.length;i++){if(i%30000===0){ta=U(.15,1);tc=190+420*ta*U(.7,1.2)}a+=(ta-a)*.00003;c+=(tc-c)*.00003;const f=2*Math.sin(Math.PI*c/SR);lo+=f*bd;const h=n[i]-lo-.55*bd;bd+=f*h;o[i]=(lo*.7+bd*.5)*a}return norm(loop(filt(o,'hp',70),3),.7)});
  // the husk: a rough pulse train and breath, shaped by a slack mouth
  const voice=(s,f0,env,rough,fm)=>{const n=Math.round(s*SR),x=new Float32Array(n),br=noise(s,()=>1);let p=0,j=0,g=1;for(let i=0;i<n;i++){const t=i/SR;if(i%400===0)j+=(U(-1,1)*rough-j)*.35;const f=f0(t/s)*(1+j*.12);p+=f/SR;if(p>=1){p-=1;g=1-rough*R()*.8}x[i]=((p<.4?Math.sin(Math.PI*p/.4):-.25*(1-p))*g+br[i]*(.10+.22*rough))*env(t)}
    const o=new Float32Array(n);for(const[f,q,a]of fm)mix(o,filt(x,'bp',f*U(.94,1.06),q),a);return filt(o,'lp',3800)};
  B.moan=many(3,()=>{const s=U(1.3,1.9),a=U(58,68),b=U(6,14);return norm(voice(s,u=>a+b*Math.sin(Math.PI*u)-10*u,bell(s,.9),.55,[[330,3,1],[720,4,.6],[2100,5,.16]]),.7)});
  B.snarl=many(3,()=>{const s=U(.5,.62),a=U(72,84);return norm(voice(s,u=>a+58*Math.sin(Math.PI*Math.min(1,u*1.15)),t=>Math.min(1,t/.05)*Math.pow(Math.max(0,1-t/s),.7),1,[[560,2.2,1],[1250,2.6,.8],[2600,3,.4]]),.8)});
  B.wail=many(2,()=>{const s=1.7;return norm(voice(s,u=>118*Math.exp(-u*1.1)+8,t=>Math.min(1,t/.04)*Math.pow(Math.max(0,1-t/s),1.2),.8,[[520,2.6,1],[980,3,.6],[2400,4,.25]]),.75)});
  B.ash=many(2,()=>{const s=1.3,o=grains(s,170,900,4200,.0008,.004,bell(s,.7));mix(o,filt(noise(s,bell(s,1)),'bp',900,.6),.12);return norm(o,.5)});
  // the spider: feet on stone, a hiss before it jumps, a thin shriek, silk paying out
  B.tap=many(6,()=>{const o=len(.09);mix(o,filt(noise(.04,hit(.0002,.0028)),'bp',U(1900,3300),1.6),2);mix(o,ring(.05,U(900,1300),.008,[[1,.6],[1.7,.3]]),.7);return norm(o,.5)});
  B.hiss=many(3,()=>{const s=.62,f=U(24,32);const o=filt(noise(s,t=>Math.min(1,t/.06)*Math.pow(Math.max(0,1-t/s),.8)*(.62+.38*Math.sin(TAU*f*t))),'bp',U(3000,3800),.7);mix(o,grains(s,60,1200,2600,.0008,.003,t=>.5*(1-t/s)),.8);return norm(o,.6)});
  B.screech=many(3,()=>{const s=U(.45,.6),n=Math.round(s*SR),o=new Float32Array(n);let p=0,q=0,j=0;const f0=U(1150,1450);for(let i=0;i<n;i++){const t=i/SR;if(i%260===0)j+=(U(-1,1)-j)*.5;const f=f0*(1.25-.6*t/s)*(1+.09*j);p+=TAU*f/SR;q+=TAU*f*1.37/SR;o[i]=(Math.sin(p+1.6*Math.sin(q))*.6+(R()*2-1)*.35)*Math.min(1,t/.02)*Math.pow(1-i/n,1.1)}return norm(filt(filt(o,'lp',5200),'hp',600),.6)});
  B.thread=many(2,()=>{const s=1.0;return norm(filt(noise(s,t=>bell(s,.8)(t)*(.7+.3*Math.sin(TAU*(40+60*t)*t))),'bp',2300,1.8),.4)});
  // a shot: a low knock and a short humming string; then where it lands
  B.shot=many(3,()=>{const o=len(.4);mix(o,tone(.2,190,82,.035,.015),1);mix(o,filt(noise(.03,hit(.0003,.004)),'bp',1500,.9),1.3);mix(o,ring(.3,U(168,182),.055,[[1,.5],[2.01,.35],[3.03,.22],[4.1,.12]]),.8);return norm(o,.8)});
  B.strike=many(3,()=>{const o=len(.3);mix(o,tone(.2,150,60,.045,.02),1);mix(o,filt(noise(.12,hit(.0008,.02)),'bp',U(700,950),.8),1.6);mix(o,grains(.2,24,1100,3000,.0008,.003,t=>.5*Math.exp(-t/.06)),1,.01);return norm(o,.85)});
  B.tick=many(3,()=>{const o=len(.3);mix(o,filt(noise(.05,hit(.0002,.004)),'bp',U(2300,3200),1.4),2);mix(o,ring(.2,U(1500,2100),.018,[[1,.6],[1.62,.4]]),.6);mix(o,grains(.25,26,1500,4500,.0006,.002,t=>.5*Math.exp(-t/.08)),1,.02);return norm(o,.6)});
  // the yard's echo: a few slaps off the walls, then a short dark tail, different left and right
  B.echo=many(2,()=>{const s=1.5,o=filt(noise(s,t=>t<.018?0:.5*Math.exp(-t/.26)),'lp',2300);for(let k=0;k<7;k++)mix(o,filt(noise(.012,hit(.0005,.003)),'lp',3000),U(.8,2)*(k%2?-1:1),U(.016,.085));return norm(filt(o,'hp',160),.5)});
  // fire magic: a drawn breath of flame, the throw, the burst
  B.sfx_fire_gather=many(3,()=>{const s=.46,o=len(s),n=noise(s,()=>1);let lo=0,bd=0;for(let i=0;i<o.length;i++){const u=i/o.length,f=2*Math.sin(Math.PI*(240+1500*u*u)/SR);lo+=f*bd;const h=n[i]-lo-.7*bd;bd+=f*h;o[i]=bd*Math.pow(u,1.4)*(1-Math.pow(u,14))}mix(o,grains(s,50,1100,4200,.0006,.0025,t=>.2+t*1.8),.9);return norm(o,.55)});
  B.sfx_fire_launch=many(3,()=>{const o=len(.6);mix(o,tone(.35,U(190,215),58,.09,.05),.9);mix(o,filt(noise(.5,hit(.012,.11)),'lp',900),1.5);mix(o,filt(noise(.45,hit(.02,.09)),'bp',U(1500,2000),.6),.7);mix(o,grains(.5,40,1200,4600,.0006,.0025,t=>.7*Math.exp(-t/.18)),.8,.04);return norm(o,.75)});
  B.sfx_fire_burst=many(3,()=>{const o=len(1.3);mix(o,tone(.8,U(112,128),36,.20,.05),1.2);mix(o,filt(noise(.7,hit(.003,.12)),'lp',520),2.2);mix(o,filt(noise(.5,hit(.002,.06)),'bp',U(1100,1500),.6),.8);mix(o,filt(noise(1.1,t=>.35*Math.exp(-t/.35)),'bp',700,.5),.8,.05);mix(o,grains(1.2,110,900,4800,.0007,.003,t=>.8*Math.exp(-t/.32)),1,.03);return norm(o,.92)});
  // healing, the fall, a cleared pack, victory
  B.sfx_drink=many(2,()=>{const o=len(.9);for(let k=0;k<3;k++){const t=.05+k*.17,f=U(250,300)+k*45;mix(o,tone(.13,f*.7,f*1.5,.035,.05),.8,t);mix(o,filt(noise(.08,hit(.004,.018)),'bp',U(600,850),1.2),.7,t)}mix(o,filt(noise(.5,bell(.5,1.2)),'hp',3200),.12,.38);return norm(filt(o,'lp',3800),.6)});
  B.sfx_fall=many(1,()=>{const o=len(2.2);mix(o,tone(1.8,88,41,.55,.4),1);mix(o,filt(noise(1.6,t=>Math.min(1,t/.3)*Math.exp(-t/.5)),'lp',240),1.1);return norm(o,.75)});
  const bell_=(f,s,d)=>{const o=len(s);for(const[m,g]of[[1,1],[2.01,.5],[2.98,.28],[4.2,.14]])mix(o,tone(s,f*m,f*m,d/m,.02),g);return o};
  // fire in both hands: a small quick throw, its sputter, and a broad roaring sweep
  B.sfx_ember=many(4,()=>{const o=len(.32);mix(o,filt(noise(.24,hit(.010,.050)),'bp',U(900,1250),.7),1.4);mix(o,tone(.16,U(250,290),95,.05,.03),.45);mix(o,grains(.28,18,1500,4600,.0005,.002,t=>.6*Math.exp(-t/.10)),.8,.02);return norm(o,.6)});
  B.sfx_ember_hit=many(3,()=>{const o=len(.4);mix(o,filt(noise(.2,hit(.002,.035)),'lp',850),1.6);mix(o,tone(.18,U(150,175),62,.05,.02),.6);mix(o,grains(.36,30,1200,4800,.0006,.0025,t=>.7*Math.exp(-t/.12)),.9,.01);return norm(o,.65)});
  B.sfx_flame_wave=many(3,()=>{const o=len(1.1);mix(o,filt(noise(.9,t=>bell(.62,.9)(Math.min(t,.62))+.12*Math.exp(-t/.3)),'bp',U(520,640),.5),1.9);mix(o,filt(noise(.7,hit(.05,.17)),'lp',360),2.0);mix(o,tone(.6,U(120,135),44,.22,.04),.7);mix(o,grains(1,80,1000,4600,.0007,.003,t=>.8*Math.exp(-t/.34)),.9,.06);return norm(o,.88)});
  // something falls to the ground: a cloth thump with a clear note, brighter the rarer it is; and picking it up
  B.sfx_loot=many(2,()=>{const o=len(.9);mix(o,filt(noise(.12,hit(.002,.025)),'lp',600),1.2);mix(o,bell_(587.3,.8,.22),.28,.02);return norm(o,.6)});
  B.sfx_loot_rare=many(1,()=>{const o=len(1.6);mix(o,filt(noise(.12,hit(.002,.025)),'lp',600),1);mix(o,bell_(587.3,1.4,.40),.40,.02);mix(o,bell_(880,1.3,.36),.34,.12);return norm(o,.65)});
  B.sfx_loot_unique=many(1,()=>{const o=len(2.6);mix(o,filt(noise(.16,hit(.002,.035)),'lp',500),1.2);mix(o,bell_(293.7,2.4,.75),.5,.02);mix(o,bell_(440,2.2,.65),.4,.14);mix(o,bell_(740,2.0,.60),.36,.27);return norm(o,.7)});
  B.sfx_take=many(2,()=>{const o=len(.35);mix(o,filt(noise(.2,hit(.02,.05)),'bp',1100,.7),1.3);mix(o,grains(.25,12,2200,5200,.0006,.002,t=>.5*Math.exp(-t/.07)),.8,.03);return norm(o,.55)});
  // cold: a glassy breath, a ring of cracking ice, an orb in flight and breaking ; the Mourner's thin voice, and how it slips away
  const glass=(s,n,lo,hi,env)=>{const o=len(s);for(let i=0;i<n;i++){const at=s*.8*Math.pow(R(),1.7);mix(o,tone(.22,U(lo,hi),U(lo,hi)*.98,U(.03,.09),.002),env(at)*U(.3,1),at)}return o};
  B.sfx_frost_gather=many(2,()=>{const o=len(.5);mix(o,filt(noise(.48,t=>Math.pow(t/.48,1.6)),'bp',2600,1.4),.8);mix(o,glass(.5,9,2200,4600,t=>t*1.6),.5);return norm(o,.5)});
  B.sfx_frost_ring=many(2,()=>{const o=len(1.5);mix(o,tone(.7,92,38,.18,.04),1);mix(o,filt(noise(.6,hit(.003,.10)),'bp',1700,.6),1.4);mix(o,glass(1.4,46,1500,5200,t=>Math.exp(-t/.30)),.75,.02);mix(o,grains(1.2,90,2200,6200,.0005,.002,t=>.8*Math.exp(-t/.25)),.9,.02);return norm(o,.88)});
  B.sfx_orb=many(2,()=>{const o=len(.7);mix(o,filt(noise(.6,hit(.05,.16)),'bp',U(900,1200),1.6),1);mix(o,tone(.6,U(410,440),260,.18,.03),.35);return norm(o,.55)});
  B.sfx_orb_hit=many(3,()=>{const o=len(.7);mix(o,filt(noise(.2,hit(.001,.03)),'bp',2100,.8),1.2);mix(o,glass(.6,18,1700,4800,t=>Math.exp(-t/.14)),.8);mix(o,tone(.2,150,70,.05,.02),.5);return norm(o,.7)});
  B.sfx_slip=many(2,()=>{const o=len(.7);mix(o,filt(noise(.65,t=>bell(.6,.8)(Math.min(t,.6))),'bp',700,.8),1.3);mix(o,filt(noise(.5,t=>bell(.45,.6)(Math.min(t,.45))),'bp',2800,1.5),.4,.08);return norm(o,.55)});
  B.keen=many(3,()=>{const s=1.7,n=Math.round(s*SR),o=new Float32Array(n),f0=U(500,570);let p=0,q=0;for(let i=0;i<n;i++){const t=i/SR,u=t/s,f=f0*(1+.16*Math.sin(Math.PI*u)-.22*u*u)*(1+.012*Math.sin(TAU*5.2*t)*Math.min(1,t*2));p+=TAU*f/SR;q+=TAU*f*1.503/SR;o[i]=(Math.sin(p)*.7+Math.sin(q)*.22+Math.sin(p*2)*.10)*Math.pow(Math.sin(Math.PI*Math.min(1,u)),1.4)}mix(o,filt(noise(s,t=>.25*bell(s,.9)(t)),'bp',1500,2),.8);return norm(o,.5)});
  // the Tallow King: a roar, a growl, rattling bones, and his weight on feet and fists
  B.king_roar=many(2,()=>{const s=2.1,a=U(38,43),o=voice(s,u=>a+26*Math.sin(Math.PI*Math.min(1,u*1.05)),t=>Math.min(1,t/.12)*Math.pow(Math.max(0,1-t/s),.55),1.3,[[330,2,1],[760,2.4,.8],[1700,3,.35]]);mix(o,filt(noise(s,t=>.5*bell(s,.8)(t)),'bp',420,.7),.9);mix(o,tone(1.6,52,34,.7,.1),.5);return norm(o,.92)});
  B.king_growl=many(3,()=>{const s=U(.7,.85),a=U(44,50);return norm(voice(s,u=>a+14*Math.sin(Math.PI*u),t=>Math.min(1,t/.08)*Math.pow(Math.max(0,1-t/s),.8),1.1,[[380,2.2,1],[900,2.6,.7],[1900,3,.25]]),.7)});
  B.bones=many(4,()=>{const o=len(.8);for(let i=0;i<13;i++){const at=.5*Math.pow(R(),1.4);mix(o,ring(.12,U(520,1500),U(.012,.03),[[1,.7],[2.3,.4],[3.9,.2]]),U(.3,.9),at);mix(o,filt(noise(.03,hit(.0004,.005)),'bp',U(1200,2600),1),U(.3,.8),at)}return norm(o,.7)});
  B.king_step=many(4,()=>{const o=len(.5);mix(o,tone(.4,U(72,84),38,.09,.02),1.1);mix(o,filt(noise(.18,hit(.002,.03)),'lp',420),1.4);mix(o,filt(noise(.06,hit(.0005,.01)),'bp',900,.8),.5);return norm(o,.85)});
  B.king_fist=many(4,()=>{const o=len(.6);mix(o,tone(.5,U(60,70),32,.12,.02),1.2);mix(o,filt(noise(.25,hit(.002,.045)),'lp',360),1.6);mix(o,filt(noise(.08,hit(.0004,.012)),'bp',U(700,1000),.7),.8);mix(o,grains(.4,20,500,2200,.001,.004,t=>.4*Math.exp(-t/.1)),.6,.02);return norm(o,.9)});
  B.king_slam=many(2,()=>{const o=len(1.8);mix(o,tone(1.3,78,24,.34,.05),1.4);mix(o,filt(noise(1,hit(.002,.16)),'lp',300),2.2);mix(o,filt(noise(.3,hit(.001,.05)),'bp',800,.6),1.1);mix(o,grains(1.5,120,300,2600,.001,.006,t=>.9*Math.exp(-t/.35)),1.1,.03);return norm(o,.97)});
  B.sfx_pack=many(1,()=>{const o=len(2);mix(o,bell_(146.8,1.9,.7),.8);mix(o,bell_(220,1.7,.55),.45,.09);return norm(o,.5)});
  B.sfx_victory=many(1,()=>{const o=len(4.5);[[146.8,0],[220,.28],[293.7,.56],[370,.84]].forEach(([f,t],i)=>mix(o,bell_(f,3.4,1.15),.8-.1*i,t));return norm(o,.65)});
  return B}

export class Sound{
  constructor(){this.raw=synth();this.on=true;this.volume=1;this.ctx=null;this.last={};this.ground=()=>'stone';this.calls=0;this.fires=[];this.dead=false;this.voices=0;
    // Sound is an extra: if any of it fails, switch it off and let the game carry on.
    for(const m of['start','play','step','sway','roll','hit','land','from','shoot','wound','frame','set','hidden','loud']){const f=this[m].bind(this);this[m]=(...a)=>{if(this.dead)return;try{return f(...a)}catch(e){this.dead=true;this.on=false;try{this.ctx?.close()}catch{}this.ctx=null;console.warn('Sound switched off:',e.message);this.failed?.()}}}}
  // Browsers allow sound only after a click or key press, so this is called from those.
  start(ctx){
    if(this.ctx){if(this.on&&this.ctx.state==='suspended'&&!document.hidden)this.ctx.resume();return}
    if(!this.on)return;
    const A=globalThis.AudioContext||globalThis.webkitAudioContext;if(!ctx&&!A)return;
    const c=this.ctx=ctx||new A({latencyHint:'interactive'});this.b={};
    for(const k in this.raw)if(k!=='echo')this.b[k]=this.raw[k].map(x=>{const b=c.createBuffer(1,x.length,SR);b.copyToChannel(x,0);return b});
    const G=(g,to)=>{const n=c.createGain();n.gain.value=g;n.connect(to);return n};
    const lim=c.createDynamicsCompressor();lim.threshold.value=-9;lim.ratio.value=8;lim.knee.value=8;lim.attack.value=.003;lim.release.value=.16;lim.connect(c.destination);
    this.out=G(0,lim);this.out.gain.setTargetAtTime(.9*this.volume,c.currentTime,.25);
    const e=c.createConvolver(),k=SR/c.sampleRate,eb=c.createBuffer(2,Math.floor(this.raw.echo[0].length/k)-1,c.sampleRate);
    // the echo must be at the device's own rate (44.1, 48, 96 kHz...), or the browser refuses it
    this.raw.echo.forEach((x,i)=>eb.copyToChannel(k===1?x.subarray(0,eb.length):Float32Array.from({length:eb.length},(_,j)=>{const p=j*k,a=p|0;return x[a]+(x[a+1]-x[a])*(p-a)}),i));e.buffer=eb;e.connect(G(.55,this.out));this.dry=G(1,this.out);this.send=G(1,e);
    const bed=(b,g,pan,rate,off)=>{const s=c.createBufferSource(),p=c.createStereoPanner(),v=G(g,p);s.buffer=b;s.loop=true;s.playbackRate.value=rate;p.pan.value=pan;p.connect(this.dry);s.connect(v);s.start(0,off);return{v,p}};
    bed(this.b.wind[0],.13,-.65,1,0);bed(this.b.wind[1],.13,.65,.93,4);
    this.fires=(this.where||[]).map((w,i)=>({w,...bed(this.b.fire[0],0,0,[1,.91,1.07,.96][i%4],i*1.9)}));this.dripAt=c.currentTime+2}
  // with many enemies about, the quietest extra sounds are left out
  play(k,g=1,{rate=1,vary=.06,pan=0,wet=.35,at=0,cut=0}={}){
    const c=this.ctx;if(!c||!this.on||(c.state!=='running'&&!this.offline))return;const l=this.b[k];let i=Math.floor(Math.random()*l.length);if(l.length>1&&i===this.last[k])i=(i+1)%l.length;this.last[k]=i;this.calls++;if(!this.offline){if(this.voices>36&&g<.25)return;this.voices++}
    const s=c.createBufferSource(),v=c.createGain(),p=c.createStereoPanner(),w=c.createGain();s.buffer=l[i];s.playbackRate.value=rate*(1+(Math.random()*2-1)*vary);v.gain.value=g*(.88+Math.random()*.24);p.pan.value=pan;w.gain.value=wet;
    if(cut){const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=cut;s.connect(f).connect(v)}else s.connect(v);v.connect(p);p.connect(this.dry);p.connect(w).connect(this.send);s.start((this.offline?this.t:c.currentTime)+at);s.onended=()=>{this.voices--;v.disconnect();p.disconnect();w.disconnect()}}
  // a sound at a place in the yard, heard from where he stands
  from(k,g,q,o={}){const e=this.ear;if(!e)return;const x=q.x-e.x,z=q.z-e.z,d=Math.hypot(x,z);this.play(k,g/(1+Math.pow(d/5,1.7)),{pan:Math.max(-.75,Math.min(.75,(x*e.rx+z*e.rz)/(d+1.5))),...o})}
  shoot(){this.play('shot',.42,{wet:.5});this.play('cloth',.10,{at:.03})}
  wound(){this.play('strike',.55,{wet:.4});this.play('cloth',.3,{rate:.85});this.play('buckle',.08,{at:.03});this.play('scuff',.24,{at:.06})}
  // speed 0..~2 m/s; standing turns pass 0
  step(p,side,speed){const n=this.offline?this.t:this.ctx?.currentTime||0,late=n-(this.stepT??-1)<.03?.055:0;this.stepT=n;const k=this.under_(p),g=.30+.13*Math.min(2,speed),pan=side==='l'?-.07:.07;
    this.play(k==='leaf'?'stone':k,(late?.7:1)*g,{pan,at:late,rate:speed<.2?1.06:1});if(k==='leaf')this.play('leaf',.34,{pan,at:late,wet:.2});
    if(late)return;if(speed<.2)this.play('scuff',.10,{pan});this.play('cloth',.05+.055*Math.min(2,speed),{at:.05,wet:.15,rate:.95});if(Math.random()<.45)this.play('buckle',.022+.018*Math.min(2,speed),{at:.03,wet:.3})}
  sway(g){this.play('cloth',.16*g,{rate:.85,wet:.2})}
  roll(p){this.play('whoosh',.30,{wet:.25});this.play('cloth',.30,{rate:.8,wet:.2});this.play('scuff',.34);this.under(p,.5)}
  hit(p){this.play('body',.62,{wet:.5});this.play('plate',.17,{wet:.55,at:.02});this.play('scuff',.26,{at:.03,rate:.8});this.play('buckle',.07,{at:.06});this.under(p,.8)}
  land(p){this.play('cloth',.26,{rate:.9,at:.02});this.play('buckle',.06,{at:.04})}
  // wet stone sounds like dry stone: splashing steps grated on the ear
  under_(p){const k=this.ground(p.x,p.z);return k==='wet'?'stone':k}
  under(p,g){const k=this.under_(p);if(k!=='stone')this.play(k,.5*g,{rate:.85})}
  // braziers get louder as you near them and sit left or right of him as on screen
  frame(p,rx,rz,well){this.ear={x:p.x,z:p.z,rx,rz};const c=this.ctx;if(!c)return;const t=this.offline?this.t:c.currentTime,s=(a,v)=>a.setTargetAtTime(v,t,.09);
    for(const f of this.fires){const x=f.w[0]-p.x,z=f.w[1]-p.z,d=Math.hypot(x,z);s(f.v.gain,1.25/(1+Math.pow(d/1.5,2)));s(f.p.pan,Math.max(-.8,Math.min(.8,(x*rx+z*rz)/(d+1.2)))) }
    if(well&&t>this.dripAt){this.dripAt=t+1.3+Math.random()*3.2;const x=well[0]-p.x,z=well[1]-p.z,d=Math.hypot(x,z);if(d<6)this.play('drip',.42/(1+d*d*.16),{wet:1.6,pan:Math.max(-.7,Math.min(.7,(x*rx+z*rz)/(d+1.2))),vary:.12})}}
  set(on){this.on=on;const c=this.ctx;if(!on&&c){this.out.gain.setTargetAtTime(0,c.currentTime,.05);setTimeout(()=>{if(!this.on)c.suspend()},260)}else if(on){this.start();if(c){c.resume();this.out.gain.setTargetAtTime(.9*this.volume,c.currentTime,.08)}}}
  // 0 to 1
  loud(v){this.volume=v;if(this.ctx&&this.on)this.out.gain.setTargetAtTime(.9*v,this.ctx.currentTime,.05)}
  hidden(h){const c=this.ctx;if(c&&this.on)h?c.suspend():c.resume()}
}
