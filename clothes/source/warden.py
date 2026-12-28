# The Warden: quilted coat, breastplate, shoulder plates, tabard, helm with a mail curtain, gauntlets, greaves and a short cape.
# Look at it quickly: python make.py run clothes/source/warden.py v
from tailor import *
from outfit import finish
from scipy.ndimage import gaussian_filter1d as g1
W_={s:[] for s in('head','chest','hands','legs','feet','back')}
def into(slot,fn): # everything made inside fn belongs to this slot
    n=set(PARTS); fn(); W_[slot]+=[PARTS[k] for k in PARTS if k not in n]
def soften(p,f,k,a=.5): # iron out the muscles below
    N=[set() for _ in p]
    for q in f:
        for i in range(len(q)): N[q[i]].add(q[i-1]); N[q[i-1]].add(q[i])
    N=[list(x) for x in N]; p=p.copy()
    for _ in range(k): p=p*(1-a)+a*np.array([p[x].mean(0) if x else p[i] for i,x in enumerate(N)])
    return p
def rims(name,p,f,r,mat,src): # a rolled edge along every open border
    E={}
    for q in f:
        for i in range(len(q)): e=(q[i],q[(i+1)%len(q)]); E[e]=1
    nx={a:b for a,b in E if (b,a) not in E}; k=0
    while nx:
        a=next(iter(nx)); L=[a]
        while L[-1] in nx: L.append(nx.pop(L[-1]))
        if len(L)>8: q=g1(p[L[:-1]],1.0,axis=0,mode='wrap'); tube(f'{name}{k}',q[::2] if len(q)>90 else q,r,mat,src,5,True); k+=1
crease=lambda p,a,s=16,k=0:np.array([a*(nz(x,s,k)+.5*nz(x,s*2.3,k+4)) for x in p])[:,None]
at=lambda x:armt(x,'l' if x[0]>0 else 'r') if abs(x[0])>.2 else 0
# ---- the quilted coat under it all
def gambeson():
    global GA
    f=[q for q in T if 1.03<P[q].mean(0)[2]<1.60+LIFT and at(P[q].mean(0))<1.93]; p,f,w=compact(P,f,Wt); n=nrm(p,f); ta=np.array([at(x) for x in p]); p=p+n*(.021-.007*sm(1.3,1.7,ta))[:,None]; p,f,w=sub(p,f,w,1); p=soften(p,f,3); p=p+nrm(p,f)*crease(p,.0045); GA=(p,f,w); mk('gamb',p,f,w,'quilt')
    rg=ring(bvh(GA[:2]),[0,-.012,1.585],[0,-.25,1],48,R=.2,off=.004,smooth=2); strip('collar',rg,.055,.008,'quilt',TS)
into('chest',gambeson)
# ---- breastplate
def cuirass():
    global CU
    f=[q for q in T if 1.10<P[q].mean(0)[2]<1.545 and isarm(q)<.30 and abs(P[q].mean(0)[0])<.185]; p,f,w=compact(P,f,Wt); p=p+nrm(p,f)*.040; p,f,w=sub(p,f,w,1); p=soften(p,f,16); p=p+nrm(p,f)*.010
    front=p[:,1]<0; p[:,1]-=front*.022*np.exp(-(p[:,0]/.045)**2)*sm(1.08,1.22,p[:,2])*(1-sm(1.42,1.54,p[:,2])) # a keel down the middle
    p[:,2]=np.maximum(p[:,2],1.118); CU=(p,f,w); o=mk('plate',p,f,w,'steel'); rims('plater',p,f,.0052,'steel',CU); solid(PARTS['plate'],.006,off=0)
into('chest',cuirass)
# ---- legs come before the skirt, which hangs over them
def legs():
    global TR
    f=[q for q in T if .30<P[q].mean(0)[2]<1.17]; p,f,w=compact(P,f,Wt); p=p+nrm(p,f)*.014; p,f,w=sub(p,f,w,1); p=soften(p,f,2); p=p+nrm(p,f)*(crease(p,.008,14)*(.4+.6*(1-np.abs(sm(.45,.95,p[:,2])*2-1)))[:,None]); TR=(p,f,w); mk('hose',p,f,w,'quilt')
    for s in 'lr':
        kn,an=j(s+'-knee'),j(s+'-ankle'); up=(kn-an)/np.linalg.norm(kn-an); fw=np.array([0,-1.,0]); fw-=up*(fw@up); fw/=np.linalg.norm(fw); sd=np.cross(up,fw); bk=bvh((TR[0],[q for q in TR[1] if (TR[0][q].mean(0)[0]>0)==(s=='l')])); d0=cast(bk,kn,fw,.3); kw={'thigh_'+s:.42,'calf_'+s:.58}
        dome_(sd,up,fw,'pol_'+s,kn+fw*(d0-.036),.080,.074,.056,'steel',kw,peak=.012); dome_(sd,up,fw,'polu_'+s,kn+up*.085+fw*(d0-.046),.076,.042,.052,'steel',{'thigh_'+s:1},rows=7,peak=.004); dome_(sd,up,fw,'poll_'+s,kn-up*.085+fw*(d0-.050),.064,.042,.048,'steel',{'calf_'+s:1},rows=7,peak=.004)
        for q,h in enumerate((.07,-.055)): strip(f'pols{s}{q}',ring(bk,kn+up*h,up,30,R=.2,off=.002,smooth=1),.02,.004,'strap',TS)
into('legs',legs)
# ---- hip plates, belt and the tabard's skirt on the coat bones
CH_=[a for _,a in CH]
def swing(th,z): # the same bones and the same hold under the belt as the first outfit's coat
    s=min(1,max(0,(1.115-z)/.645)); k=int(np.searchsorted(CH_,th)); w=np.zeros(NB)
    if k==0: ab=[(0,.5+.5*min(1,th/34)),(7,.5-.5*min(1,th/34))]
    elif k==8: t=min(1,(360-th)/34); ab=[(7,.5+.5*t),(0,.5-.5*t)]
    else: t=(th-CH_[k-1])/(CH_[k]-CH_[k-1]); t=t*t*(3-2*t); ab=[(k-1,1-t),(k,t)]
    e=(s-.04)/.24-.5; lo=math.floor(e); fr=e-lo; fr=fr*fr*(3-2*fr)
    for c,wc in ab:
        for q,wq in((lo,1-fr),(lo+1,fr)): w[BI['pelvis' if q<0 else f'coat_{CH[c][0]}_{min(q,3)+1:02d}']]+=wc*wq
    h=float(sm(.18,.72,s)); w*=h; w[BI['pelvis']]+=1-h; return w
def skirt():
    b=bvh(GA[:2],TR[:2],TS[:2]); NC,NR=120,26; TH=np.linspace(2,358,NC); ZT,ZB=1.10,.60; dirn=lambda t:np.array([math.sin(math.radians(t)),-math.cos(math.radians(t)),0]); C0=np.array([0,.01,0]); R=np.zeros((NR,NC))
    for r in range(NR):
        z=ZT+(ZB-ZT)*r/(NR-1)
        for c in range(NC): R[r,c]=max([cast(b,C0+[0,0,z],dirn(TH[c]+e)) or 0 for e in(-8,0,8)])
    for r in range(1,NR): R[r]=np.maximum(R[r],R[r-1]+.0014)
    R=gaussian_filter(R,(2,5),mode=('nearest','wrap')); p=[];w=[]
    for r in range(NR):
        s=r/(NR-1)
        for c in range(NC): th=TH[c]; z=ZT+(ZB-ZT)*s; q=C0+dirn(th)*(R[r,c]+.016+.045*s+s**.8*(.014*math.sin(math.radians(th)*14+.6)+.007*math.sin(math.radians(th)*27+2)))+[0,0,z]; p.append(q); w.append(swing(th,z))
    p=np.array(p); w=np.array(w); f=[[r*NC+c,(r+1)*NC+c,(r+1)*NC+c+1,r*NC+c+1] for r in range(NR-1) for c in range(NC-1)]
    for nm,rows,mat in(('tab',range(0,NR-3),'tabard'),('tabt',range(NR-3,NR-1),'trim')):
        q=[x for i,x in enumerate(f) if i//(NC-1) in rows]; a,b_,c_=compact(p,q,w); mk(nm,a,b_,c_,mat); solid(PARTS[nm],.005,off=0)
    out=bvh(GA[:2],TR[:2],(p,f),CU[:2])
    for k,z in enumerate((1.098,1.058,1.018)): strip(f'fauld{k}',ring(out,[0,.01,z],[0,0,1],72,off=.004+.006*k,smooth=3),.052,.0055,'steel',TS,{'pelvis':.8-.0*k,'spine_01':.2} if k==0 else {'pelvis':1})
    rg=ring(bvh(GA[:2],CU[:2],(p,f)),[0,.01,1.135],[0,0,1],84,off=.006,smooth=2); strip('wbelt',rg,.040,.007,'strap2',TS,{'pelvis':.6,'spine_01':.4}); q,t,n,o=onering(rg,0,.008); buckle('wbk',q,t,n,o,.056,.060,{'pelvis':.6,'spine_01':.4},r=.0045)
into('chest',skirt)
# ---- the tabard over the breastplate, front and back, with a pale border and a sunburst
def tabard():
    b=bvh(CU[:2],GA[:2])
    for sg,nm in((-1,'f'),(1,'b')):
        R_,C_=30,13; g=np.zeros((R_,C_,3))
        for i,z in enumerate(np.linspace(1.145,1.545,R_)):
            hw=.088+.020*sm(1.15,1.45,z)
            for k in range(C_): x=-hw+2*hw*k/(C_-1); h=b.ray_cast(Vector((x,sg*.6,z)),Vector((0,-sg,0)))[0]; g[i,k]=[x,h[1] if h else np.nan,z]
        y=g[:,:,1]; y[np.isnan(y)]=np.nanmean(y); y=gaussian_filter(sg*np.maximum(sg*y,gaussian_filter(sg*y,(2,1.5))),(1,1),mode='nearest'); g[:,:,1]=y+sg*.008; p=g.reshape(-1,3); f=[[i*C_+k,i*C_+k+1,(i+1)*C_+k+1,(i+1)*C_+k] for i in range(R_-1) for k in range(C_-1)]
        if (nrm(p,f)[:,1]*sg).mean()<0: f=[q[::-1] for q in f]
        edge=lambda i:(i%(C_-1)) in(0,C_-2) or i//(C_-1)>=R_-2; w=skinfrom(p,CU)
        for tag,sel,mat in(('',lambda i:not edge(i),'tabard'),('t',edge,'trim')): a,b_,c_=compact(p,[q for i,q in enumerate(f) if sel(i)],w); mk(f'sur{nm}{tag}',a,b_,c_,mat); solid(PARTS[f'sur{nm}{tag}'],.004,off=1)
        m=g[int(R_*.62),C_//2]; wv=rigid(1,spine_03=1)
        for k in range(8): a=k*math.pi/4; X=np.array([math.cos(a),0,math.sin(a)]); rbox(f'sun{nm}{k}',m+X*.030+[0,sg*.007,0],X,np.array([0,1.,0]),np.cross(X,[0,1.,0]),.026,.007,.009,.002,'trim',{'spine_03':1})
        rbox(f'sun{nm}c',m+[0,sg*.008,0],np.array([1.,0,0]),np.array([0,1.,0]),np.array([0,0,1.]),.024,.009,.024,.006,'brass',{'spine_03':1})
into('chest',tabard)
into('chest',lambda:[shoulder(s,'steel',1.10,3,'steel',GA[:2]) for s in 'lr'])
# ---- helm: open at the face, a ridge over the top, and mail down to the shoulders
def helm():
    hf=pick('body',lambda c,q:c[2]>1.52+LIFT and abs(c[0])<.17); hb=bvh((P,hf)); ez=j('r-eye')[2]; c=np.array([0,-.040,ez+.030]); A_,B_=64,26; p=[];f=[];ok=[]
    for i in range(B_):
        v=math.pi*.5-i/(B_-1)*math.pi*.80
        for k in range(A_):
            a=2*math.pi*k/A_; d=np.array([math.sin(a)*math.cos(v),-math.cos(a)*math.cos(v),math.sin(v)]); h=hb.ray_cast(Vector(c+d*.4),Vector(-d),.4)[0]; r=(np.array(h)-c)@d if h is not None else .10; p.append([r,*d])
    R=gaussian_filter(np.array([x[0] for x in p]).reshape(B_,A_),(2.2,2.4),mode=('nearest','wrap')); R[:3]=R[:3].mean(); D=np.array([x[1:] for x in p]).reshape(B_,A_,3); q=c+D*(np.maximum(R,.086)+.030)[:,:,None]; q[:,:,2]+=.010*sm(ez+.05,ez+.13,q[:,:,2]); p=q.reshape(-1,3)
    face=lambda x:x[1]<-.055 and x[2]<ez+.040 and abs(x[0])<.050+.020*sm(ez-.02,ez-.10,x[2]) # the opening
    for i in range(B_-1):
        for k in range(A_):
            q=[i*A_+k,(i+1)*A_+k,(i+1)*A_+(k+1)%A_,i*A_+(k+1)%A_]
            if not face(p[q].mean(0)): f.append(q)
    if ((p-c)*nrm(p,f)).sum(1).mean()<0: f=[x[::-1] for x in f]
    a,b_,w=compact(p,f,rigid(len(p),head=1)); mk('helm',a,b_,w,'steel'); rims('helmr',a,b_,.0050,'steel',{'head':1}); solid(PARTS['helm'],.004,off=0)
    hb2=bvh((a,b_)); rid=[]
    for t in np.linspace(math.radians(28),math.radians(178),26): d=np.array([0,-math.cos(t),math.sin(t)]); h=hb2.ray_cast(Vector(c+d*.4),Vector(-d),.4)[0]; rid.append(np.array(h)+d*.004)
    tube('ridge',rid,.0085,'steel',{'head':1},8,rfn=lambda u:.55+.6*math.sin(math.pi*u),flat=.7,up=(1,0,0)); y0=a[(np.abs(a[:,0])<.02)&(a[:,2]<ez+.075)&(a[:,1]<-.1)][:,1].min(); nb=[np.array([0,y0-.001,ez+.062]),np.array([0,y0-.006,ez+.030]),np.array([0,y0-.011,ez-.004]),np.array([0,y0-.020,ez-.034])]; tube('nasal',nb,.0085,'steel',{'head':1},8,rfn=lambda u:1.1-.35*u,flat=1.0,up=(1,0,0))
    for s in(-1,1): 
        for k in range(5): t=.55+k*.52; d=np.array([s*math.sin(t),-math.cos(t),.10]); d/=np.linalg.norm(d); h=hb2.ray_cast(Vector(c+d*.4),Vector(-d),.4)[0]; rbox(f'hrv{s}{k}',np.array(h)+d*.001,np.cross(d,[0,0,1.])/np.linalg.norm(np.cross(d,[0,0,1.])),d,np.array([0,0,1.]),.010,.007,.010,.0025,'brass',{'head':1})
    # the mail curtain, open at the throat
    low=bvh(GA[:2],(P,hf)); NC,NR=60,12; TH=np.linspace(38,322,NC); p=[]; zt,zb=ez-.045,1.545
    for r in range(NR):
        s=r/(NR-1); z=zt+(zb-zt)*s; cc=np.array([0,-.040+.035*s,z])
        for t in TH: d=np.array([math.sin(math.radians(t)),-math.cos(math.radians(t)),0]); a0=cast(hb2,np.array([0,-.04,max(z,ez-.035)]),d,.3) or .11; h=cast(low,cc,d,.35) or .1; p.append((max(a0*(1-s)*.985+h*s,h)+.004+.018*s,t,z,s))
    Rm=gaussian_filter(np.array([x[0] for x in p]).reshape(NR,NC),(1,1.5),mode='nearest'); q=[];w=[]; ww=skinfrom(np.array([[0,.03,1.60],[0,.03,1.53]]),TS); hd=rigid(1,head=1)[0]
    for (r_,t,z,s),x in zip(p,Rm.ravel()): cc=np.array([0,-.040+.035*s,z+.010*math.sin(t*.31)*s]); q.append(cc+np.array([math.sin(math.radians(t)),-math.cos(math.radians(t)),0])*x); w.append(hd*(1-sm(.15,.75,s))+ww[1]*sm(.15,.75,s))
    f=[[r*NC+c,(r+1)*NC+c,(r+1)*NC+c+1,r*NC+c+1] for r in range(NR-1) for c in range(NC-1)]; q=np.array(q)
    if ((q-[0,0,1.6])*nrm(q,f))[:,:2].sum(1).mean()<0: f=[x[::-1] for x in f]
    mk('mail',q,f,np.array(w),'mail'); solid(PARTS['mail'],.004,off=1)
into('head',helm)
# ---- gauntlets
def hands():
    f=pick('body',lambda c,q:handw[q].mean()>.42); p,f,w=compact(P,f,Wt); p=p+nrm(p,f)*.0045; mk('wglove',p,f,w,'glove')
    for s in 'lr':
        f=[q for q in T if (P[q].mean(0)[0]>0)==(s=='l') and isarm(q)>.6 and 1.42<armt(P[q].mean(0),s)<1.99]; p,f,w=compact(P,f,Wt); p=p+nrm(p,f)*.024; p,f,w=sub(p,f,w,1); tt=np.array([armt(x,s) for x in p]); p=soften(p,f,6); p=p+nrm(p,f)*(.006+.022*(1-sm(1.42,1.62,tt)))[:,None]; mk('vamb_'+s,p,f,w,'steel'); rims('vambr_'+s,p,f,.0042,'steel',(p,f,w)); solid(PARTS['vamb_'+s],.004,off=0)
        h_=j(s+'-hand'); m=j(s+'-finger-3-1'); fd=(m-h_)/np.linalg.norm(m-h_); ac=j(s+'-finger-2-1')-j(s+'-finger-5-1'); ac-=fd*(ac@fd); wd=np.linalg.norm(ac); ac/=wd; up=np.cross(fd,ac); tip=j(s+'-finger-3-3'); up=-up if (tip-m)@up>0 else up
        gb=bvh((P,pick('body',lambda c,q:handw[q].mean()>.42)))
        for k,t in enumerate((.30,.58,.86)): c=h_+(m-h_)*t; h=gb.ray_cast(Vector(c+up*.1),Vector(-up),.12)[0]; rbox(f'hp{s}{k}',np.array(h)+up*.007,ac,up,np.cross(ac,up),.066+.012*k,.009,.034,.0035,'steel',{'hand_'+s:1},jit=.02)
into('hands',hands)
# ---- boots, greaves and foot plates
def feet():
    for s in 'lr':
        f=[q for q in T if (P[q].mean(0)[0]>0)==(s=='l') and P[q].mean(0)[2]<.47]; p,f,w=compact(P,f,Wt); p=p+nrm(p,f)*.014; p,f,w=sub(p,f,w,1); p=p+nrm(p,f)*crease(p,.0035,20); p[:,2]=np.maximum(p[:,2],.004); BT=(p,f,w); mk('wboot_'+s,p,f,w,'boot'); solid(PARTS['wboot_'+s],.004,rim=True,off=0)
        kn,an,to=j(s+'-knee'),j(s+'-ankle'),j(s+'-foot-2'); f=[q for q in T if (P[q].mean(0)[0]>0)==(s=='l') and .135<P[q].mean(0)[2]<.43 and P[q].mean(0)[1]<an[1]+.030]; p,f,w=compact(P,f,Wt); p=p+nrm(p,f)*.029; p,f,w=sub(p,f,w,1); p=soften(p,f,8); p=p+nrm(p,f)*.006; p[:,1]-=.010*np.exp(-((p[:,0]-an[0])/.022)**2); mk('greave_'+s,p,f,w,'steel'); rims('greaver_'+s,p,f,.0042,'steel',(p,f,w)); solid(PARTS['greave_'+s],.004,off=0)
        fd=to-an; fd[2]=0; fd/=np.linalg.norm(fd); b=bvh(BT[:2])
        for k,t in enumerate((.055,.090,.125,.160)): c=an+fd*t; c[2]=.028; strip(f'lame{s}{k}',ring(b,c,fd,20,R=.2,taut=False,a0=-88,a1=88,ref=(0,0,1),off=.003+.0015*(3-k),smooth=1.5),.040,.004,'steel',TS)
        for q,z in enumerate((.20,.36)): t=(z-an[2])/(kn[2]-an[2]); strip(f'grs{s}{q}',ring(bvh(BT[:2]),an+(kn-an)*t,(kn-an)/np.linalg.norm(kn-an),28,R=.16,off=.002,smooth=1),.018,.004,'strap',TS)
into('feet',feet)
# ---- a short cape on the scarf bones
def cape():
    b=bvh(CU[:2],GA[:2],*[(arr(PARTS[k])[:2]) for k in PARTS if k in('surb','surbt','tab','pl0l','pl0r')]); R_,C_=30,19; g=np.zeros((R_,C_,3)); x0=.055
    for i in range(R_):
        s=i/(R_-1); z=1.545-s*.70; hw=.150+.075*s**.7
        for k in range(C_): u=2*k/(C_-1)-1; x=u*hw+x0*.35*s; h=b.ray_cast(Vector((x,.7,z)),Vector((0,-1,0)))[0]; g[i,k]=[x,h[1] if h else .05,z+.030*(1-abs(u))*(1-s)-.02*nz((u*4,1,2),1)*s**4]
    y=np.maximum.accumulate(g[:,:,1]-.004,0); y=gaussian_filter(np.maximum(y,gaussian_filter(y,(2,3),mode='nearest')),(2,1.6),mode='nearest'); S_=np.linspace(0,1,R_)[:,None]; U=np.linspace(-1,1,C_)[None]; g[:,:,1]=y+.018+.020*S_+.013*np.sin(U*9.5+1.2)*S_**.7
    p=g.reshape(-1,3); w=np.zeros((len(p),NB))
    for i,x in enumerate(p):
        e=(1.551-x[2])/.1316-.5; lo=math.floor(e); fr=e-lo; fr=fr*fr*(3-2*fr)
        for q,a in((lo,1-fr),(lo+1,fr)): w[i,BI['spine_03' if q<0 else f'scarf_{min(q,3)+1:02d}']]+=a
    f=[[i*C_+k,(i+1)*C_+k,(i+1)*C_+k+1,i*C_+k+1] for i in range(R_-1) for k in range(C_-1)]
    for nm,sel,mat in(('cape',lambda i:i//(C_-1)<R_-3,'tabard'),('capet',lambda i:i//(C_-1)>=R_-3,'trim')): a,b_,c_=compact(p,[q for i,q in enumerate(f) if sel(i)],w); a,b_,c_=sub(a,b_,c_,1); mk(nm,a,b_,c_,mat); solid(PARTS[nm],.005,off=0)
    rg=ring(bvh(GA[:2],CU[:2]),[0,.0,1.560],[0,-.42,1],64,R=.3,off=.010,smooth=3); tube('cord',rg[0],.0075,'trim',TS,6,True); q=min(rg[0],key=lambda q:q[1]); rbox('clasp',q+[0,-.006,0],np.array([1.,0,0]),np.array([0,1.,0]),np.array([0,0,1.]),.036,.012,.036,.008,'brass',{'spine_03':1})
into('back',cape)
def shots(rnd,c):
    from PIL import Image
    V=[((0,0,.95),6,20,8),((0,0,.95),6,200,10),((0,0,1.45),2.6,-30,12),((0,0,.95),6.4,35,48)]
    for i,v in enumerate(V): rnd.shot(c,f'{S}/out/wv{i}.png',*v,85)
    im=Image.new('RGB',(2480,900)); [im.paste(Image.open(f'{S}/out/wv{i}.png').convert('RGB'),(620*i,0)) for i in range(4)]; im.save(S+'/out/look.png')
from root import S
finish('warden',W_,2048,{'helm':1.5,'plate':1.2},shots if len(sys.argv)>1 else None)
