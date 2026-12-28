from root import S
import sys
import bpy,rnd,math,random; from base import *
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils import noise as mn
bpy.ops.wm.read_factory_settings(use_empty=True)
SC=bpy.context.scene; rng=np.random.default_rng(7); random.seed(7)
P,VT,F,FT,G=body([('torso/torso-vshape-incr',.45),('torso/measure-shoulder-dist-incr',.45),('neck/measure-neck-circ-incr',.35),
 ('head/head-square',.35),('chin/chin-width-incr',.3),('chin/chin-prominent-incr',.25),('nose/nose-hump-incr',.45),('nose/nose-scale-horiz-incr',.25),
 ('cheek/l-cheek-bones-incr',.5),('cheek/r-cheek-bones-incr',.5),('forehead/forehead-nubian-incr',.0)]+
 [(f'arms/{s}-upperarm-shoulder-muscle-incr',.4) for s in 'lr']+[(f'arms/{s}-lowerarm-muscle-incr',.3) for s in 'lr'])
LIFT=.022; P[:,2]+=LIFT
J=joints(P,F,G)
rig=json.load(open(D+'/rigs/standard/rig.game_engine.json')); BD=rig.get('bones',rig)
B0=[b for b in BD]; 
W0=json.load(open(D+'/rigs/standard/weights.game_engine.json'))['weights']
CH=[('fl',34),('sl',80),('bl',126),('kl',163),('kr',197),('br',234),('sr',280),('fr',326)]
EX=[f'coat_{n}_{i+1:02d}' for n,_ in CH for i in range(4)]+[f'scarf_{i+1:02d}' for i in range(4)]+['pouch_l','pouch_r','satchel','weapon']
BN=B0+EX; BI={b:i for i,b in enumerate(BN)}; NB=len(BN)
Wt=np.zeros((len(P),NB))
for b,l in W0.items():
    for i,x in l: Wt[i,BI[b]]+=x
Wt/=np.maximum(Wt.sum(1,keepdims=True),1e-9)
def j(n): return J['joint-'+n]
PARTS={}
def compact(p,f,w):
    u=sorted({v for q in f for v in q}); m={v:i for i,v in enumerate(u)}
    return p[u],[[m[v] for v in q] for q in f],w[u]
def mk(name,p,f,w,mat,smooth=True,rec=True):
    m=bpy.data.meshes.new(name); m.from_pydata([tuple(x) for x in p],[],f); m.update()
    o=bpy.data.objects.new(name,m); SC.collection.objects.link(o)
    if smooth: m.polygons.foreach_set('use_smooth',[True]*len(m.polygons))
    if w is not None:
        for b in range(NB):
            nz=np.nonzero(w[:,b]>1e-4)[0]
            if len(nz):
                g=o.vertex_groups.new(name=BN[b])
                for i in nz: g.add([int(i)],float(w[i,b]),'REPLACE')
    o['mat']=mat
    if rec: PARTS[name]=o
    return o
def ev(o):
    d=bpy.context.evaluated_depsgraph_get(); m=bpy.data.meshes.new_from_object(o.evaluated_get(d),preserve_all_data_layers=True,depsgraph=d)
    o.modifiers.clear(); o.data=m; return o
def arr(o):
    m=o.data; p=np.empty(len(m.vertices)*3); m.vertices.foreach_get('co',p); p=p.reshape(-1,3)
    w=np.zeros((len(p),NB)); gi=[BI.get(g.name,-1) for g in o.vertex_groups]
    for v in m.vertices:
        for g in v.groups:
            k=gi[g.group]
            if k>=0: w[v.index,k]+=g.weight
    w/=np.maximum(w.sum(1,keepdims=True),1e-9)
    return p,[list(q.vertices) for q in m.polygons],w
def drop(o):
    PARTS.pop(o.name,None); bpy.data.objects.remove(o)
def sub(p,f,w,l=1):
    o=mk('tmp',p,f,w,'',rec=False); s=o.modifiers.new('s','SUBSURF'); s.levels=l; ev(o); r=arr(o); drop(o); return r
def nrm(p,f):
    n=np.zeros_like(p)
    for q in f:
        a=p[q]; c=np.cross(a[2]-a[0],a[-1]-a[1] if len(q)==4 else a[1]-a[0]); 
        if len(q)!=4: c=np.cross(a[1]-a[0],a[2]-a[0])
        n[q]+=c
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
def bvh(*g):
    ps=[];fs=[];k=0
    for p,f in g: ps+=[tuple(x) for x in p]; fs+=[[v+k for v in q] for q in f]; k+=len(p)
    return BVHTree.FromPolygons(ps,fs)
def pick(src,fn):
    return [f for f,g in zip(F,G) if g==src and fn(P[f].mean(0),f)]
def sm(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def nz(p,s,k=0): return mn.noise(Vector((p[0]*s+k,p[1]*s,p[2]*s)))
from scipy.spatial import cKDTree
def skinfrom(p,src,k=6):
    t=cKDTree(src[0]); d,i=t.query(p,k=k); a=1/(d+.004)**2; a/=a.sum(1,keepdims=True); return (src[2][i]*a[...,None]).sum(1)
def rigid(n,**k):
    w=np.zeros((n,NB)); 
    for b,x in k.items(): w[:,BI[b]]=x
    return w
handw=sum(Wt[:,BI[b]] for b in B0 if any(b.startswith(q) for q in('hand','thumb','index','middle','ring','pinky')))
armw=Wt[:,BI['upperarm_l']]+Wt[:,BI['upperarm_r']]+Wt[:,BI['lowerarm_l']]+Wt[:,BI['lowerarm_r']]+handw
def armt(p,s='l'):  # 0 shoulder ..1 elbow..2 wrist
    a,b,c=j(s+'-shoulder'),j(s+'-elbow'),j(s+'-hand')
    t1=np.clip((p-a)@(b-a)/((b-a)@(b-a)),0,1); t2=np.clip((p-b)@(c-b)/((c-b)@(c-b)),0,1.3); return t1+t2
def cloth(o,pin,frames,shrink,coll,stiff=8,bend=.6,mass=.35,dist=.004,grav=1,q=6):
    g=o.vertex_groups.new(name='PIN')
    for i,w in enumerate(pin):
        if w>0: g.add([i],float(w),'REPLACE')
    c=o.modifiers.new('c','CLOTH'); s=c.settings; s.quality=q; s.mass=mass; s.tension_stiffness=s.compression_stiffness=stiff; s.shear_stiffness=stiff*.6; s.bending_stiffness=bend
    s.shrink_min=shrink; s.vertex_group_mass='PIN'; s.effector_weights.gravity=grav; s.air_damping=2
    c.collision_settings.distance_min=dist; c.collision_settings.collision_quality=3
    c.point_cache.frame_start=1; c.point_cache.frame_end=frames+2
    for x in coll:
        if not x.modifiers.get('col'): x.modifiers.new('col','COLLISION'); x.collision.thickness_outer=.004; x.collision.cloth_friction=8
    for k in range(1,frames+1): SC.frame_set(k)
    ev(o); SC.frame_set(1); o.vertex_groups.remove(o.vertex_groups['PIN']); return o
def solid(o,t,rim=False,off=1):
    s=o.modifiers.new('so','SOLIDIFY'); s.thickness=t; s.offset=off; s.use_rim=True; s.use_rim_only=rim; s.use_even_offset=False; return ev(o)
def deci(o,r):
    d=o.modifiers.new('d','DECIMATE'); d.ratio=r; return ev(o)

# ---------- skin: head+neck, eyes
f=pick('body',lambda c,q:c[2]>1.52+LIFT and abs(c[0])<.17)
hp,hf,hw=compact(P,f,Wt); mk('head',hp,hf,hw,'skin')
for s in 'lr':
    p,f,w=compact(P,pick(f'helper-{s}-eye',lambda c,q:True),Wt); p,f,w=sub(p,f,w,1); mk('eye_'+s,p,f,w,'eye')
# ---------- gloves
f=pick('body',lambda c,q:handw[q].mean()>.42)
p,f,w=compact(P,f,Wt); n=nrm(p,f); p=p+n*.0032; GLOVE=(p,f,w); mk('gloves',p,f,w,'glove')
# colliders
T=[f for f,g in zip(F,G) if g=='helper-tights']; tp,tf,tw=compact(P,T,Wt); tn=nrm(tp,tf); TS=sub(tp,tf,tw,1)
body_c=mk('BODYC',TS[0],TS[1],None,'',rec=False)
# ---------- vest
def isarm(q): return armw[q].mean()
f=[q for q in T if P[q].mean(0)[2]>1.03 and isarm(q)<.5 and P[q].mean(0)[2]<1.60+LIFT]
p,f,w=compact(P,f,Wt); p,f,w=sub(p,f,w,1); n=nrm(p,f); p=p+n*.005
VEST=(p,f,w); mk('vest',p,f,w,'vest')
# ---------- trousers
f=[q for q in T if .30<P[q].mean(0)[2]<1.17]
p,f,w=compact(P,f,Wt); n=nrm(p,f); p=p+n*.012; p,f,w=sub(p,f,w,2)
o=mk('trousers',p,f,w,'trouser')
pin=np.maximum(sm(1.03,1.08,p[:,2]),1-sm(.42,.47,p[:,2]))
cloth(o,pin,36,-.16,[body_c],stiff=10,bend=.35); TR=arr(o)
# ---------- coat torso + sleeves
def coatf(q):
    c=P[q].mean(0)
    if c[2]<1.06 or (c[2]>1.60+LIFT): return False
    if isarm(q)<.5 and c[1]<-.02:
        if abs(c[0])<.05+.04*sm(1.25,1.5,c[2]): return False
    return True
f=[q for q in T if coatf(q)]
p,f,w=compact(P,f,Wt); n=nrm(p,f); 
ta=np.array([max(armt(x,'l' if x[0]>0 else 'r') if abs(x[0])>.2 else 0,0) for x in p])
off=.024-.012*sm(1.35,1.6,ta); p=p+n*off[:,None]; p,f,w=sub(p,f,w,2)
o=mk('coat',p,f,w,'coat')
ta=np.array([armt(x,'l' if x[0]>0 else 'r') if abs(x[0])>.2 else 0 for x in p])
front=(np.abs(p[:,0])<.13)&(p[:,1]<0)
pin=np.maximum.reduce([1-sm(1.10,1.15,p[:,2])*(ta<.5),sm(1.45,1.6,ta),sm(1.53,1.57,p[:,2])*.9*(ta<.2),front*.75]); pin=np.where((ta>.2)&(ta<1.45),0,pin)
vp,vf=TS[0]+nrm(TS[0],TS[1])*(.007*(TS[0][:,2]>1.06))[:,None],TS[1]
coll2=mk('COLL2',vp,vf,None,'',rec=False)
bpy.data.objects.remove(body_c); cloth(o,pin,36,-.13,[coll2],stiff=14,bend=1.2,dist=.007); CO=arr(o)
tv=bvh(CO[:2]); vp,vf,vw=VEST; vn=nrm(vp,vf)
hid=lambda q:(lambda c,n:tv.ray_cast(Vector(c),Vector(n),.08)[0] is not None and (abs(c[0])>.15 or c[1]>0))(vp[q].mean(0),vn[q].mean(0))
drop(PARTS['vest']); vp2,vf2,vw2=compact(vp,[q for q in vf if not hid(q)],vw); mk('vest',vp2,vf2,vw2,'vest')
# ---------- coat skirt
bw=bvh(CO[:2],TR[:2],TS[:2])
def cast(b,c,d,R=.6):
    h=b.ray_cast(Vector(c)+Vector(d)*R,-Vector(d),R)
    return None if h[0] is None else (np.array(h[0])-c)@d
def dirn(th): a=math.radians(th); return np.array([math.sin(a),-math.cos(a),0])
NC,NR=132,44; TH=np.concatenate([np.linspace(24,180,NC//2),np.linspace(180,336,NC//2)]); ZT,ZB=1.115,.47
R=np.zeros((NR,NC)); C0=np.array([0,.01,0])
for r in range(NR):
    z=ZT+(ZB-ZT)*r/(NR-1)
    for c in range(NC):
        h=max([cast(bw,C0+[0,0,z],dirn(TH[c]+e)) or 0 for e in(-6,0,6)]); R[r,c]=h
for r in range(1,NR): R[r]=np.maximum(R[r]+.0,R[r-1]+.0012)
from scipy.ndimage import gaussian_filter
R=gaussian_filter(np.concatenate([R[:,:1].repeat(8,1),R,R[:,-1:].repeat(8,1)],1),(2,4))[:,8:-8]
sk=[];skf=[]; hem=np.array([.035*nz((c*.35,0,0),1,3)+.03*nz((c*.09,0,0),1,9) for c in range(NC)])
for r in range(NR):
    s=r/(NR-1)
    for c in range(NC):
        th=TH[c]; open_=(1 if th<180 else -1)*0
        a=th-180; side=1 if c>=NC//2 else -1
        th2=th+side*0
        pl=s**.8*(.013*math.sin(math.radians(th)*17+1.3*math.sin(th*.05))+.008*math.sin(math.radians(th)*31+2))
        rad=R[r,c]+.014+.05*s+pl+ (.012 if c>=NC//2 and th<200 else 0)*s
        z=ZT+(ZB+hem[c]-ZT)*s
        sk.append(C0+dirn(th2)*rad+[0,0,z])
sk=np.array(sk); VR=int(NR*.42)
for r in range(NR-1):
    for c in range(NC-1):
        if c==NC//2-1 and r>=VR: continue
        i=r*NC+c; skf.append([i,i+NC,i+NC+1,i+1])
# weld seam col above vent: seam columns nearly coincide -> tiny quads ok
mid=NC//2
for r in range(VR+1):
    m=(sk[r*NC+mid-1]+sk[r*NC+mid])/2; sk[r*NC+mid-1]=m-[.001,0,0]; sk[r*NC+mid]=m+[.001,0,0]
sk[:,0]*=1
o=mk('skirt',sk,skf,np.zeros((len(sk),NB)),'coat')
rs=np.repeat(np.arange(NR),NC)/(NR-1); pin=1-sm(.02,.14,rs)
legc=mk('LEGC',TR[0],TR[1],None,'',rec=False)
cloth(o,pin,34,-.03,[legc],stiff=22,bend=2.5,mass=.5,dist=.006)
sk=arr(o)[0]
thv=np.tile(TH,NR); W=np.zeros((len(sk),NB)); chs=np.array([a for _,a in CH])
JT={}
def skp(th,s):
    c=int(np.argmin(np.abs(TH-th))); r=min(NR-1,int(round(s*(NR-1)))); return sk[r*NC+c].copy()
SB=[.04,.28,.52,.76,1.0]
for (n,a) in CH: JT[n]=[skp(a,s) for s in SB]
for i in range(len(sk)):
    th,s=thv[i],rs[i]; k=np.searchsorted(chs,th)
    left=(i%NC)<mid
    if k==0: ab=[(0,1)]
    elif k==len(chs): ab=[(7,1)]
    elif k==4: ab=[(3,1)] if left else [(4,1)]
    else: t=(th-chs[k-1])/(chs[k]-chs[k-1]); t=t*t*(3-2*t); ab=[(k-1,1-t),(k,t)]
    if k==4 and s<.45: # blend across centre back above the vent
        t=(th-163)/34; m=sm(.45,.2,s) if False else 1-sm(.2,.45,s); base=0 if left else 1; t=t*m+base*(1-m); ab=[(3,1-t),(4,t)]
    # along
    e=(s-SB[0])/.24-.5; lo=math.floor(e); fr=e-lo; fr=fr*fr*(3-2*fr)
    for c,wc in ab:
        nm=CH[c][0]
        for q,wq in((lo,1-fr),(lo+1,fr)):
            b='pelvis' if q<0 else f'coat_{nm}_{min(q,3)+1:02d}'
            W[i,BI[b]]+=wc*wq
    hold=float(sm(.14,.32,s)); W[i]*=hold; W[i,BI['pelvis']]+=1-hold # stays put under the belts
drop(o); o=mk('skirt',sk,skf,W,'coat'); SK=(sk,skf,W); solid(o,.005,off=0)
solid(PARTS['coat'],.006,rim=True,off=-1)
# ---------- straps
def hull2(a):
    from scipy.spatial import ConvexHull
    return a[np.sort(ConvexHull(a).vertices)] if False else a[ConvexHull(a).vertices]
def ring(b,c,n,K=72,R=.5,taut=True,a0=0,a1=360,ref=(0,-1,0),off=.002,smooth=2):
    c=np.array(c,float); n=np.array(n,float); n/=np.linalg.norm(n); u=np.array(ref,float); u-=n*(u@n); u/=np.linalg.norm(u); v=np.cross(n,u)
    full=a1-a0>=360; A=np.radians(np.linspace(a0,a1,K,endpoint=not full)); r=[]
    for a in A:
        d=u*math.cos(a)+v*math.sin(a); h=cast(b,c,d,R); r.append(h if h and h>0 else np.nan)
    r=np.array(r); 
    if np.isnan(r).any(): ok=~np.isnan(r); r=np.interp(np.arange(K),np.arange(K)[ok],r[ok],period=K if full else None)
    if taut and full:
        q=np.stack([r*np.cos(A),r*np.sin(A)],1); h=hull2(q); m=len(h)
        for i,a in enumerate(A):
            d=np.array([math.cos(a),math.sin(a)]); best=0
            for k in range(m):
                e0,e1=h[k],h[(k+1)%m]; M=np.array([d,e0-e1]).T; 
                if abs(np.linalg.det(M))<1e-12: continue
                t,s=np.linalg.solve(M,e0)
                if t>0 and -1e-6<=s<=1+1e-6: best=max(best,t)
            r[i]=max(best,r[i])
    from scipy.ndimage import gaussian_filter1d
    r=np.maximum(gaussian_filter1d(r,smooth,mode='wrap' if full else 'nearest'),r-.004)+off
    pts=np.array([c+(u*math.cos(a)+v*math.sin(a))*x for a,x in zip(A,r)])
    return pts,n,full
def strip(name,rg,w,t,mat,src,bones=None):
    pts,n,full=rg; K=len(pts); prof=[(-.5,0),(-.5,.7),(-.42,1),(.42,1),(.5,.7),(.5,0)]; p=[];f=[]
    for i in range(K):
        a=pts[(i-1)%K] if full or i>0 else pts[i]; b=pts[(i+1)%K] if full or i<K-1 else pts[i]
        o=np.cross(b-a,n); o/=np.linalg.norm(o)+1e-9
        for x,y in prof: p.append(pts[i]+n*x*w+o*y*t)
    M=len(prof)
    for i in range(K if full else K-1):
        for k in range(M):
            f.append([i*M+k,((i+1)%K)*M+k,((i+1)%K)*M+(k+1)%M,i*M+(k+1)%M])
    if not full: f+=[list(range(M)),[(K-1)*M+k for k in range(M)][::-1]]
    p=np.array(p); w_=skinfrom(p,src) if bones is None else rigid(len(p),**bones)
    o=mk(name,p,f,w_,mat); b=o.modifiers.new('e','EDGE_SPLIT'); b.split_angle=math.radians(50); ev(o); return p
def wrap_strap(name,b,c,n,w,t,mat,src,bones=None,off=.003,smooth=2,taut=False,K=110,M=7,R=.5):
    # a band laid on the surface: several rails, each cast on to the body, so both edges sit down
    from scipy.ndimage import gaussian_filter1d as g1
    c=np.array(c,float); n=np.array(n,float); n/=np.linalg.norm(n); C=ring(b,c,n,K,R=R,off=0,smooth=smooth,taut=taut)[0]; C=g1(C,1.2,axis=0,mode='wrap')
    T_=np.roll(C,-1,0)-np.roll(C,1,0); T_/=np.linalg.norm(T_,axis=1,keepdims=True); N_=[]
    for q in C:
        h=b.find_nearest(Vector(q)); m=np.array(h[1]); m=m if m@(q-c)>0 else -m; N_.append(m)
    N_=g1(np.array(N_),4,axis=0,mode='wrap'); N_-=T_*(N_*T_).sum(1,keepdims=True); N_/=np.linalg.norm(N_,axis=1,keepdims=True); S_=np.cross(N_,T_); S_*=np.sign((S_@n).sum()); H_=np.zeros((M,K))
    for k in range(M):
        for i in range(K):
            q=C[i]+S_[i]*w*(k/(M-1)-.5); h=b.ray_cast(Vector(q+N_[i]*.05),Vector(-N_[i]),.10)[0]; H_[k,i]=0 if h is None else (np.array(h)-q)@N_[i]
    sm_=gaussian_filter(H_,(1.5,1.6),mode=('nearest','wrap')); H_=gaussian_filter(np.maximum(H_,sm_),(.8,1.0),mode=('nearest','wrap'))+off
    G=np.array([C+S_*w*(k/(M-1)-.5)+N_*H_[k][:,None] for k in range(M)])
    p=G.reshape(-1,3); f=[[k*K+i,k*K+(i+1)%K,(k+1)*K+(i+1)%K,(k+1)*K+i] for k in range(M-1) for i in range(K)]
    if ((p-c)*nrm(p,f)).sum(1).mean()<0: f=[x[::-1] for x in f]
    w_=skinfrom(p,src) if bones is None else rigid(len(p),**bones); o=mk(name,p,f,w_,mat); solid(o,t,off=1); return G[M//2],n,True
def frame(pts,n,i,full=True):
    K=len(pts); a=pts[(i-1)%K]; b=pts[(i+1)%K]; tn=(b-a)/np.linalg.norm(b-a); o=np.cross(b-a,n); o/=np.linalg.norm(o); return pts[i],tn,np.cross(o,tn) if False else n,o
def rbox(name,c,X,Y,Z,sx,sy,sz,bev,mat,w,seg=2,jit=0,taper=0):
    import bmesh
    bm=bmesh.new(); bmesh.ops.create_cube(bm,size=1)
    for v in bm.verts:
        v.co.x*=sx*(1-taper*(v.co.z+.5)); v.co.y*=sy; v.co.z*=sz
    bmesh.ops.bevel(bm,geom=bm.edges[:],offset=bev,segments=seg,profile=.6,affect='EDGES')
    if jit: 
        bmesh.ops.subdivide_edges(bm,edges=[e for e in bm.edges if e.calc_length()>.03],cuts=2,use_grid_fill=True)
    p=np.array([list(v.co) for v in bm.verts]); bm.verts.index_update(); f=[[v.index for v in q.verts] for q in bm.faces]; bm.free()
    if jit:
        for k in range(len(p)): p[k]*=1+jit*nz(p[k]+c,18,5); p[k,1]+=np.sign(p[k,1])*.18*sy*(1-(2*p[k,0]/sx)**2)*(1-(2*p[k,2]/sz)**2)
    M=np.array([X,Y,Z]); q=np.array(c)+p@M
    if np.linalg.det(M)<0: f=[a[::-1] for a in f]
    ww=rigid(len(q),**w) if isinstance(w,dict) else skinfrom(q.mean(0)[None],w).repeat(len(q),0)
    return mk(name,q,f,ww,mat)
def tube(name,path,r,mat,w,sides=6,closed=False,rfn=None,flat=1,up=(0,0,1)):
    path=np.array(path); K=len(path); p=[];f=[]
    for i in range(K):
        a=path[(i-1)%K] if closed or i else path[i]; b=path[(i+1)%K] if closed or i<K-1 else path[i]
        t=(b-a)/(np.linalg.norm(b-a)+1e-9); u=np.array(up,float); u-=t*(u@t); 
        if np.linalg.norm(u)<1e-3: u=np.array([1.,0,0])-t*t[0]
        u/=np.linalg.norm(u); v=np.cross(t,u); rr=r*(rfn(i/(K-1)) if rfn else 1)
        for k in range(sides): g=2*math.pi*k/sides; p.append(path[i]+(u*math.cos(g)*flat+v*math.sin(g))*rr)
    for i in range(K if closed else K-1):
        for k in range(sides): f.append([i*sides+k,i*sides+(k+1)%sides,((i+1)%K)*sides+(k+1)%sides,((i+1)%K)*sides+k])
    if not closed: f+=[list(range(sides))[::-1],[(K-1)*sides+k for k in range(sides)]]
    p=np.array(p)
    ww=rigid(len(p),**w) if isinstance(w,dict) else (w(p) if callable(w) else skinfrom(p,w))
    return mk(name,p,f,ww,mat)
def buckle(name,c,X,Z,O,sx,sz,w,mat='brass',r=.0032):
    path=[]
    for k in range(24):
        a=2*math.pi*k/24; e=.35; cx=np.sign(math.cos(a))*abs(math.cos(a))**e; cz=np.sign(math.sin(a))*abs(math.sin(a))**e
        path.append(c+X*cx*sx/2+Z*cz*sz/2+O*.004)
    tube(name,path,r,mat,w,6,True,up=O); tube(name+'p',[c+O*.004-X*sx*.5,c+O*.008,c+O*.005+X*sx*.52],r*.7,mat,w,5,up=O)
b1=bvh(CO[:2],SK[:2],VEST[:2],TR[:2])
rg=ring(b1,[0,.01,1.118],[0,0,1],96); strip('belt',rg,.062,.007,'strap',TS,{'pelvis':.8,'spine_01':.2}); BR=rg
p0,tn_,n_,o_=frame(*rg[:2],0); W_=skinfrom(p0[None],TS); 
def rw(c):
    v=skinfrom(np.array(c)[None],TS); return lambda p:v.repeat(len(p),0)
def onering(rg,ang,lift=0,dn=0):
    K=len(rg[0]); i=int(round(ang/360*K))%K; p,t,n,o=frame(rg[0],rg[1],i); return p+o*lift+n*dn,t,n,o
p,t,n,o=onering(rg,0,.007); buckle('bk0',p,t,n,o,.066,.078,{'pelvis':.8,'spine_01':.2},r=.0048)
for a in(40,75,110,250,285,320):
    p,t,n,o=onering(rg,a,.007); rbox(f'stud{a}',p,t,o,n,.016,.006,.016,.0025,'brass',{'pelvis':.8,'spine_01':.2})
rg2=ring(bvh(CO[:2],SK[:2],VEST[:2],TR[:2]),[0,.01,1.055],[.22,.03,1],96,off=.004); rg2=wrap_strap('belt2',bvh(CO[:2],SK[:2],VEST[:2],TR[:2]),[0,.01,1.055],[.22,.03,1],.042,.006,'strap2',TS,{'pelvis':1},off=.005,smooth=2,taut=True,K=96)
p,t,n,o=onering(rg2,-22,.006); buckle('bk1',p,t,n,o,.05,.056,{'pelvis':1},r=.0038)
def pouch(nm,rg,a,sx,sy,sz,bone,mat='strap',dn=-.045):
    p,t,n,o=onering(rg,a,.008+sy/2,dn); w={bone:1}; JT[bone]=[p-o*sy*.4+n*sz*.45,p-n*sz*.4]
    n=np.array([0,0,1.]); t=np.cross(o,n); t/=np.linalg.norm(t); o=np.cross(n,t)
    rbox(nm,p,t,o,n,sx,sy,sz,.008,mat,w,jit=.10); rbox(nm+'f',p+n*sz*.26+o*.004,t,o,n,sx*1.07,sy*1.12,sz*.56,.007,'strap2',w,jit=.06)
    rbox(nm+'s',p+o*(sy*.62+.004)+n*(-.02),t,o,n,.016,.005,sz*.62,.002,'strap',w); rbox(nm+'b',p+o*(sy*.62+.008)-n*sz*.08,t,o,n,.02,.005,.014,.002,'brass',w)
pouch('pchl',rg2,68,.085,.05,.10,'pouch_l'); pouch('pchr',rg2,-62,.105,.055,.12,'pouch_r')
pouch('satch',rg,205,.19,.075,.14,'satchel',mat='strap2',dn=-.05)
# bandolier: over right shoulder to left hip
A_=np.array([-.105,.02,1.60]); B_=np.array([.19,.01,1.13]); dd=A_-B_; nn=np.cross(dd,[0,1,0]); nn/=np.linalg.norm(nn)
if nn[2]<0: nn=-nn
b2=bvh(CO[:2],SK[:2],VEST[:2])
rgb=ring(b2,(A_+B_)/2,nn,96,off=.004,smooth=4,taut=False); rgb=wrap_strap('bando',b2,(A_+B_)/2,nn,.052,.006,'strap2',TS,off=.004,smooth=2.5,K=96)
fr=[i for i in range(96) if rgb[0][i][1]<-.05]; fr.sort(key=lambda i:rgb[0][i][2])
for q,i in enumerate(np.linspace(6,len(fr)-6,5).astype(int)):
    p,t,n,o=frame(rgb[0],rgb[1],fr[i]); w=rw(p); vv=skinfrom(p[None],TS)
    if q==2: buckle('bkb',p+o*.006,t,n,o,.05,.062,w,r=.0038); continue
    e=rbox(f'bp{q}',p+o*.02,t,o,n,.036,.028,.058,.006,'strap',TS,jit=.05); rbox(f'bpf{q}',p+o*.023+n*.017,t,o,n,.039,.031,.03,.005,'strap2',TS); rbox(f'bps{q}',p+o*.0395+n*.008,t,o,n,.009,.004,.009,.0015,'brass',TS)
# coat closing straps
for q,z in enumerate((1.19,)):
    rgc=ring(bvh(CO[:2],VEST[:2]),[0,0,z],[0,.0,1],22,a0=-33,a1=33,taut=False,off=.004,smooth=3); strip(f'close{q}',rgc,.022,.004,'strap',TS)
    p,t,n,o=frame(rgc[0],rgc[1],14); buckle(f'bkc{q}',p+o*.004,t,n,o,.024,.03,rw(p),r=.0026)
bl=bvh(CO[:2],VEST[:2])
for sx in(-1,1):
    LR,LC=40,7; g=np.zeros((LR,LC,3))
    for i,z in enumerate(np.linspace(1.115,1.572,LR)):
        x0=.040+.045*sm(1.22,1.5,z); wd=.040+.030*sm(1.25,1.46,z)*(1-.5*sm(1.52,1.57,z))
        for k in range(LC):
            x=sx*(x0+wd*k/(LC-1)); h=bl.ray_cast(Vector((x,-.6,z)),Vector((0,1,0)))[0]; g[i,k]=[x,h[1] if h else np.nan,z]
    y=g[:,:,1]; y[np.isnan(y)]=np.nanmax(y); q=gaussian_filter(y,(2,1),mode='nearest'); y=np.minimum(y,q); g[:,:,1]=gaussian_filter(y,(1.2,.7),mode='nearest')-.0065
    p=g.reshape(-1,3); f=[[i*LC+k,i*LC+k+1,(i+1)*LC+k+1,(i+1)*LC+k] for i in range(LR-1) for k in range(LC-1)]
    if nrm(p,f)[:,1].mean()>0: f=[q[::-1] for q in f]
    w=skinfrom(p,TS); o=mk(f'lapel{sx}',p,f,w,'strap2'); solid(o,.0045,off=1)
    e=[i*LC+LC-1 for i in range(LR)]; tube(f'lapelr{sx}',p[e]+[0,-.003,0],.0030,'strap',TS,5)
# ---------- forearm bracers, boots, knees
for s in 'lr':
    f=[q for q in T if (P[q].mean(0)[0]>0)==(s=='l') and isarm(q)>.6 and 1.40<armt(P[q].mean(0),s)<1.98]
    p,f,w=compact(P,f,Wt); n=nrm(p,f); p=p+n*.021; p,f,w=sub(p,f,w,2)
    tt=np.array([armt(x,s) for x in p]); n=nrm(p,f); p=p+n*(.012*(1-sm(1.3,1.6,tt))+.004*sm(1.85,2,tt))[:,None]
    o=mk('brac_'+s,p,f,w,'steel' if s=='l' else 'strap2'); solid(o,.005,rim=False,off=0)
    BRC=(p,f); a,b=j(s+'-elbow'),j(s+'-hand'); d=(b-a)/np.linalg.norm(b-a)
    for q,t in enumerate((.62,.86) if s=='l' else (.52,.70,.88)):
        rgx=ring(bvh(BRC),a+(b-a)*t,d,28,R=.14,off=.001,smooth=1,ref=(0,-1,.3)); strip(f'bs{s}{q}',rgx,.018,.0045,'strap',TS); pp,t2,n2,o2=onering(rgx,40,.0045); buckle(f'bsb{s}{q}',pp,t2,n2,o2,.02,.025,rw(pp),r=.0024)
    # glove cuff
    f=[q for q in T if (P[q].mean(0)[0]>0)==(s=='l') and isarm(q)>.6 and 1.86<armt(P[q].mean(0),s)]
    # boots
    f=[q for q in T if (P[q].mean(0)[0]>0)==(s=='l') and P[q].mean(0)[2]<.49]
    p,f,w=compact(P,f,Wt); n=nrm(p,f); p=p+n*(.013+.009*sm(.36,.47,p[:,2]))[:,None]; p,f,w=sub(p,f,w,1)
    ank=np.exp(-((p[:,2]-.13)/.05)**2); 
    for k in range(len(p)): p[k]+=nrm_b[k]*0 if False else 0
    n=nrm(p,f); w1=np.array([math.sin(x[2]*150+3*nz(x,14))*ank[i]*.004+nz(x,22)*.004*sm(.06,.12,x[2]) for i,x in enumerate(p)]); p=p+n*w1[:,None]
    p[:,2]=np.maximum(p[:,2],.012); o=mk('boot_'+s,p,f,w,'boot'); BT=(p,f,w); solid(o,.005,rim=True,off=0)
    # sole
    ft=p[p[:,2]<.06][:,:2]; from scipy.spatial import ConvexHull
    h=ft[ConvexHull(ft).vertices]; c=h.mean(0); L=np.concatenate([[0],np.cumsum(np.linalg.norm(np.roll(h,-1,0)-h,axis=1))]); hh=np.vstack([h,h[:1]]); u=np.linspace(0,L[-1],48,endpoint=False); h=np.stack([np.interp(u,L,hh[:,0]),np.interp(u,L,hh[:,1])],1)
    ank_=j(s+'-ankle')[:2]; toe=j(s+'-foot-2')[:2]; fd=(toe-ank_)/np.linalg.norm(toe-ank_); lat=np.array([-fd[1],fd[0]])
    al=(h-ank_)@fd; la=(h-ank_)@lat; mid_=np.exp(-((al-.055)/.035)**2); mc=la.mean(); la=mc+(la-mc)*(1-.17*mid_); h=ank_+al[:,None]*fd+la[:,None]*lat
    pr=[(-.1,0),(.004,0),(.007,.004),(.007,.018),(.003,.023),(-.012,.026)]; sp=[];sf=[]
    for o0,z in pr:
        for k in range(48): d=h[k]-h.mean(0); d/=np.linalg.norm(d); q=h[k]+d*o0; al1=(q-ank_)@fd; zz=z+(.006*mid_[k] if z<.005 else 0)+.012*sm(.19,.27,al1); sp.append([*q,zz])
    for a_ in range(len(pr)-1):
        for k in range(48): sf.append([a_*48+k,a_*48+(k+1)%48,(a_+1)*48+(k+1)%48,(a_+1)*48+k])
    sp=np.array(sp); mk('sole_'+s,sp,sf,skinfrom(sp,TS),'sole')
    kn,an=j(s+'-knee'),j(s+'-ankle'); d=(kn-an)/np.linalg.norm(kn-an)
    for q,z in enumerate((.20,.29,.38)):
        t=(z-an[2])/(kn[2]-an[2]); rgx=ring(bvh(BT[:2]),an+(kn-an)*t,d,30,R=.16,off=.0015,smooth=1); strip(f'bt{s}{q}',rgx,.02,.005,'strap',TS); pp,t2,n2,o2=onering(rgx,60 if s=='l' else -60,.005); buckle(f'btb{s}{q}',pp,t2,n2,o2,.022,.028,rw(pp),r=.0027)
    # cuff
    rgx=ring(bvh(BT[:2]),an+(kn-an)*.82,d,36,R=.18,off=.004,smooth=2); strip('cuff'+s,rgx,.05,.007,'strap2',TS)
    # knee guard
    kc=kn+np.array([0,-.004,-.0]); up=d; fw=np.array([0,-1.,0]); fw-=up*(fw@up); fw/=np.linalg.norm(fw); sd=np.cross(up,fw); kw={'thigh_'+s:.42,'calf_'+s:.58}
    bk=bvh((TR[0],[q for q in TR[1] if (TR[0][q].mean(0)[0]>0)==(s=='l')])); fd0=cast(bk,kc,fw,.3); 
    def dome(name,cc,ru,rv,rd,mat,w,a=1.0,rows=9,cols=17,peak=.0,rim=True,lim=1.25):
        p=[];f=[]
        for i in range(rows):
            for k in range(cols):
                v=(i/(rows-1)*2-1); u=(k/(cols-1)*2-1); sq=1-.18*v*v; y=math.cos(u*lim)*math.cos(v*.95)
                p.append(cc+sd*math.sin(u*lim)*ru*sq+up*v*rv*(1-.12*u*u)+fw*(rd*y+peak*max(0,1-abs(u)*1.6)))
        for i in range(rows-1):
            for k in range(cols-1): q=i*cols+k; f.append([q,q+1,q+cols+1,q+cols])
        p=np.array(p); o=mk(name,p,f,rigid(len(p),**w),mat); solid(o,.005,off=1)
        b=[k for k in range(cols)]+[i*cols+cols-1 for i in range(1,rows)]+[(rows-1)*cols+k for k in range(cols-2,-1,-1)]+[i*cols for i in range(rows-2,0,-1)]
        if rim: tube(name+'r',p[b],.0038,mat,w,6,True)
    dome('knee_'+s,kc+fw*(fd0-.035),.072,.068,.052,'steel',kw,peak=.008); dome('kneeb_'+s,kc-up*.085+fw*(fd0-.048),.058,.045,.048,'steel',{'calf_'+s:1},rows=7,peak=.005)
    for q,h in enumerate((.055,-.05)):
        rgx=ring(bk,kc+up*h,up,30,R=.2,off=.002,smooth=1); strip(f'kst{s}{q}',rgx,.02,.004,'strap',TS)
# ---------- pauldron (left), leather cap (right)
def shoulder(s,mat,scale,lames,trim):
    sh,el=j(s+'-shoulder'),j(s+'-elbow'); a=(el-sh)/np.linalg.norm(el-sh); up=np.array([0.,-.0,1])-a*a[2]; up/=np.linalg.norm(up); sd=np.cross(a,up)
    c=sh-a*.01-up*.012
    def patch(nm,v0,v1,rfn,um,w,rows,cols=25,flare=0,rims=True):
        p=[];f=[]
        for i in range(rows):
            v=v0+(v1-v0)*i/(rows-1)
            for k in range(cols):
                u=(k/(cols-1)*2-1); uu=u*um; r,ax=rfn(v); r+=flare*sm(.7,1,i/(rows-1)); 
                p.append(c+a*ax+(up*math.cos(uu)*r+sd*math.sin(uu)*r*1.0))
        for i in range(rows-1):
            for k in range(cols-1): q=i*cols+k; f.append([q,q+cols,q+cols+1,q+1])
        p=np.array(p); 
        if s=='r': f=[q[::-1] for q in f]
        # orientation check
        n=nrm(p,f); 
        if ((p-c)*n).sum(1).mean()<0: f=[q[::-1] for q in f]
        o=mk(nm,p,f,rigid(len(p),**w),mat); solid(o,.0055,off=1)
        if rims:
            b=[(rows-1)*cols+k for k in range(cols)]; b0=[k for k in range(cols)]
            tube(nm+'r',p[b],.0052,trim,w,6)
            e=[i*cols for i in range(rows)]; tube(nm+'e0',p[e],.0042,trim,w,6); e=[i*cols+cols-1 for i in range(rows)]; tube(nm+'e1',p[e],.0042,trim,w,6)
            for k in(2,cols//2-5,cols//2+5,cols-3):
                q=p[(rows-2)*cols+k]; nn=nrm(p,f)[(rows-2)*cols+k]; rbox(f'{nm}rv{k}',q+nn*.006,a,nn,np.cross(a,nn),.013,.007,.013,.003,'brass',w)
    Rr=.112*scale
    cl,ua='clavicle_'+s,'upperarm_'+s
    patch('pl0'+s,-1.12,.42,lambda v:(Rr*math.cos(v*.98) if v<0 else Rr*(1-.04*v),Rr*1.02*math.sin(v)),1.35,{cl:.5,ua:.5},13,flare=.004)
    for k in range(lames):
        patch(f'pl{k+1}{s}',0,1,lambda v,k=k:(Rr*(.955-.075*k)+.008*v,.030+.043*k+.056*v),1.25-.08*k,{cl:.3-.12*k,ua:.7+.12*k},5)
    # neck guard ridge
    if s=='l':
        p=[]; 
    st=ring(bvh(CO[:2]),sh+(el-sh)*.52,a,28,R=.16,off=.003,smooth=1); strip('pst'+s,st,.022,.005,'strap',TS)
shoulder('l','steel',1.0,3,'steel'); shoulder('r','strap2',.93,1,'strap')
# ---------- scarf
def scarf(nm,R0,zc,tilt,rt,seed,W=None):
    p=[];f=[];KA,KB=72,18
    for i in range(KA):
        a=2*math.pi*i/KA; d=np.array([math.sin(a),-math.cos(a),0]); fr=(1+math.cos(a))/2; sdv=abs(math.sin(a))
        c=np.array([0,-.018,zc])+d*np.array([1.06,1.0,1])*(R0+.016*fr)+np.array([0,0,-tilt*fr**1.5+.012*sdv])
        for k in range(KB):
            g=2*math.pi*k/KB; fold=1+.16*math.sin(3*g+2.0*a+seed)+.10*math.sin(5*g-3*a+seed*2)+.14*nz((math.sin(a)*3,math.cos(a)*3,g),1,seed)
            p.append(c+(d*math.cos(g)*rt[0]+np.array([0,0,1])*math.sin(g)*rt[1])*fold)
    for i in range(KA):
        for k in range(KB): f.append([i*KB+k,((i+1)%KA)*KB+k,((i+1)%KA)*KB+(k+1)%KB,i*KB+(k+1)%KB])
    p=np.array(p); n=nrm(p,f)
    if (n[:KB]*(p[:KB]-p[:KB].mean(0))).sum()<0: f=[q[::-1] for q in f]
    w=skinfrom(p,(P,None,Wt),10); w=.45*w+.55*skinfrom(np.array([[0,-.03,1.60]]),TS); mk(nm,p,f,w,'scarf')
scarf('scarf1',.098,1.578+LIFT,.045,(.036,.036),1.0); scarf('scarf2',.083,1.612+LIFT,.025,(.028,.030),4.0)
# tail down the back
bb=bvh(CO[:2],SK[:2],arr(PARTS['bando'])[:2],arr(PARTS['belt2'])[:2]); KR,KCc=30,9; p=[];f=[]; xs=.055
for i in range(KR):
    s=i/(KR-1); z=1.585-s*.56; x0=xs+.02*math.sin(s*3); h=0
    for k in range(KCc):
        u=k/(KCc-1)-.5; x=x0+u*(.085+.055*s); hh=bb.ray_cast(Vector((x,.6,z)),Vector((0,-1,0))); y=hh[0][1] if hh[0] else .1
        p.append([x,y,z-(.045*abs(nz((u*9,1,2),1))+.02*u if i==KR-1 else 0)])
p=np.array(p).reshape(KR,KCc,3); p[:,:,1]=gaussian_filter(np.maximum(p[:,:,1],np.maximum.accumulate(p[:,:,1]-.02,0)),(2.5,1.5),mode='nearest')+.016
for i in range(KR):
    s=i/(KR-1); 
    for k in range(KCc): p[i,k,1]+=.009*math.sin(k*1.9+s*2)*min(1,s*4+.3)+ (.0 if s>.1 else -.03*(1-s*10))
f=[[i*KCc+k,(i+1)*KCc+k,(i+1)*KCc+k+1,i*KCc+k+1] for i in range(KR-1) for k in range(KCc-1)]
JT['scarf']=[p[min(KR-1,int(round(s*(KR-1)))),KCc//2].copy() for s in(.06,.29,.53,.76,1)]
W=np.zeros((KR*KCc,NB))
for i in range(KR):
    e=(i/(KR-1)-.06)/.235-.5; lo=math.floor(e); fr_=e-lo; fr_=fr_*fr_*(3-2*fr_)
    for k in range(KCc):
        for q,x in((lo,1-fr_),(lo+1,fr_)): W[i*KCc+k,BI['spine_03' if q<0 else f'scarf_{min(q,3)+1:02d}']]+=x
p=p.reshape(-1,3); p,f,W=sub(p,f,W,1); o=mk('scarft',p,f,W,'scarf'); solid(o,.005,off=0)
# ---------- eyepatch + hair + beard
HB=bvh((hp,hf)); er=j('r-eye'); hc=np.array([0,-.045,1.72+LIFT+.03])
nh=np.array([-.50,.10,1.]); rgh=ring(HB,[0,-.05,er[2]+.020],nh,64,R=.25,off=.0065,smooth=2); HSRC=(hp,hf,hw); strip('patchs',rgh,.011,.002,'patch',HSRC)
p=[];f=[];cols=13;rows=11
for i in range(rows):
    for k in range(cols):
        r=i/(rows-1); a=2*math.pi*k/cols; ex=math.cos(a)*r*.0245; ez=math.sin(a)*r*(.0225 if math.sin(a)<0 else .019); 
        h=HB.ray_cast(Vector((er[0]+ex,-.4,er[2]+ez)),Vector((0,1,0))); y=min(h[0][1],er[1]-.013+.004*r); p.append([er[0]+ex,y-.004-.007*(1-r*r),er[2]+ez+.002])
for i in range(rows-1):
    for k in range(cols): f.append([i*cols+k,i*cols+(k+1)%cols,(i+1)*cols+(k+1)%cols,(i+1)*cols+k])
p=np.array(p); 
o=mk('patch',p,f,rigid(len(p),head=1),'patch'); solid(o,.002,off=1)
hd=rigid(1,head=1)
clP=[];clF=[];clN=[];clT=[]
def ribbon(path,wd,nrml,tint=1.,tip=.12):
    path=np.array(path); K=len(path); base=len(clP)
    for i in range(K):
        a=path[max(i-1,0)]; b=path[min(i+1,K-1)]; t=(b-a)/(np.linalg.norm(b-a)+1e-9); n=nrml[i]-t*(nrml[i]@t); n/=np.linalg.norm(n)+1e-9; s=np.cross(t,n); u=i/(K-1); w=wd*(1-(1-tip)*u**2)
        for x,h in((-1,0),(0,.45),(1,0)): clP.append(path[i]+s*x*w+n*h*w); v=n+s*x*1.0; clN.append(v/np.linalg.norm(v)); clT.append(tint*(.35+.75*u))
    for i in range(K-1):
        for k in(0,1): clF.append([base+i*3+k,base+i*3+k+1,base+(i+1)*3+k+1,base+(i+1)*3+k])
def lock(path,ns,n,spread,wd,conv=.6,fuzz=.0012,grey=.0):
    path=np.array(path); K=len(path); tl=rng.uniform(.38,1.5)
    for _ in range(n):
        nn=ns[0]; o=rng.normal(0,spread,3); o-=nn*(o@nn); e=rng.normal(0,fuzz,3); cut=rng.uniform(.8,1.); q=[]
        for i in range(K):
            u=i/(K-1); q.append(path[0]*(1-cut)*0+path[i]+o*(1-conv*u)+e*u*u+ns[i]*(.0009*u+rng.uniform(0,.0005)))
        q=np.array(q); 
        if cut<1: idx=np.linspace(0,(K-1)*cut,K); q=np.stack([np.interp(idx,range(K),q[:,c]) for c in range(3)],1)
        ribbon(q,wd*rng.uniform(.75,1.25),ns,tl*rng.uniform(.75,1.2)*(rng.uniform(2.2,3.4) if rng.random()<grey else 1))
hn=nrm(hp,hf); fa=[]; 
cent=np.array([hp[q].mean(0) for q in hf]); fnm=np.array([hn[q].mean(0) for q in hf]); area=np.array([np.linalg.norm(np.cross(hp[q[1]]-hp[q[0]],hp[q[2]]-hp[q[0]])) for q in hf])
eyez=er[2]; ears=np.abs(cent[:,0])>.074
def hairmask(c): # signed: >0 is hair
    x,y,z=c.T; z=z-eyez; hl=.066-.020*np.clip((np.abs(x)-.035)/.03,0,1)-np.clip((y+.115)/.03,0,1)*.030-np.clip((y+.045)/.05,0,1)*.075
    return z-hl
hm=hairmask(cent); outer=(np.abs(((cent-[0,-.045,eyez+.02])*fnm).sum(1))>.05)
top=(hm>.0)&outer&(np.abs(cent[:,0])<.09)
def flow(p,n,d): t=d-n*(d@n); return t/(np.linalg.norm(t)+1e-9)
def proj(p,l):
    h=HB.find_nearest(Vector(p)); n=np.array(h[1]); c=np.array(h[0]); n=n if n@(c-hc)>0 else -n; return c+n*l,n
def sample(mask,n):
    pr=area*mask; pr=pr/pr.sum(); return rng.choice(len(cent),n,p=pr)
for i in sample(top,980):
    c=cent[i]+rng.normal(0,.003,3); m=hm[i]; tp=sm(.03,.075,c[2]-eyez)*sm(.082,.055,abs(c[0])) if False else sm(.035,.08,c[2]-eyez)
    L=.022+.075*tp*rng.uniform(.75,1.2); K=5; path=[];ns=[]; q,n=proj(c,-.002); d=np.array([np.sign(c[0])*.25*(1-tp)+rng.normal(0,.16),1.0,-.55+ .25*tp+rng.normal(0,.12)]); lift=.004+.013*tp*rng.uniform(.6,1.3)*(1+.8*sm(-.09,-.14,c[1]) if False else 1)
    for k in range(K):
        path.append(q); ns.append(n); u=(k+1)/(K-1); st=flow(q,n,d); q2=q+st*L/(K-1); q,n=proj(q2,-.002+lift*math.sin(min(u*1.5,1)*math.pi*.5)+.004*u*rng.uniform(0,1)*tp)
    if hairmask(np.array(path))[2:].min()<-.012 and c[1]<-.08: continue
    lock(path,ns,5,.0036,.00125,.62,.0022,grey=.05+.12*(hm[i]<.03))
# beard
x,y,z=cent.T; zr=z-eyez; mouth=j('mouth')
lipz=-.072
stache=(np.abs(x)<.034)&(zr<-.047)&(zr>-.066)&(y<-.12)
bm=(zr<-.050)&(zr>-.135)&(y<-.055+ .0)&outer
lip=((np.abs(x)<.027)&(np.abs(zr-lipz)<.0095)&(y<-.12)); chk=(np.abs(x)>.030)&(zr>-.052-.35*np.maximum(0,-.085-y)); 
bm=((bm&~lip&~chk)|stache)&(fnm[:,1]<.35)&(np.abs(cent[:,2]-eyez-lipz)>.006)
bmw=np.where(stache,2.2,1.)
print('beard faces',bm.sum(),'hair',top.sum(), 'mouth z', mouth[2]-eyez, 'chin', [hp[(np.abs(hp[:,0])<.01)&(hp[:,1]<-.1)][:,2].min()-eyez])
for i in sample(bm*bmw,820):
    c=cent[i]+rng.normal(0,.0015,3); q,n=proj(c,-.0015); ch=sm(-.085,-.12,zr[i]) if False else np.clip((-.085-zr[i])/.035,0,1)
    L=.010+.020*ch*rng.uniform(.7,1.2); d=np.array([np.sign(c[0])*(.25-.5*ch)+rng.normal(0,.2),-.25*ch,-1.]); path=[];ns=[]; K=4; L=.013 if stache[i] else L; d=np.array([np.sign(c[0])*1.1,-.1,-.8]) if stache[i] else d
    for k in range(K): path.append(q.copy()); ns.append(n); st=flow(q,n*.75,d); q=q+st*L/(K-1)+n*.0016
    lock(path,ns,4,.0022,.00062,.35,.0016,grey=.10+.25*(abs(c[0])<.016 and zr[i]<-.08))
for sx in(1,): # brow
    for k in range(120):
        u=k/119; bx=sx*(.014+.034*u); bz=eyez+.0165+.008*math.sin(u*2.2)-.006*u+rng.normal(0,.0021*(1-.6*u)); h=HB.ray_cast(Vector((bx,-.4,bz)),Vector((0,1,0))); q,n=proj(np.array(h[0]),-.0006); path=[];ns=[]
        for i in range(4): path.append(q.copy()); ns.append(n); q=q+flow(q,n,np.array([sx,0.,.30-.5*u]))*.0035+n*.0004
        ribbon(path,.00042,ns,rng.uniform(.8,1.3))
clP=np.array(clP); clN=np.array(clN); o=mk('hair',clP,clF,rigid(len(clP),head=1),'hair')
o.data.normals_split_custom_set_from_vertices([tuple(x) for x in clN]); a_=o.data.attributes.new('tint','FLOAT','POINT'); a_.data.foreach_set('value',np.array(clT,float))
# ---------- small toy-simple crossbow silhouette, fused into the figure (solid shapes, no mechanism)
# local frame: X right, Y forward (aim), Z up ; placed in right palm at rest
hr=j('r-hand'); m1=j('r-finger-3-1'); fdv=(m1-hr)/np.linalg.norm(m1-hr); ix=j('r-finger-2-1'); pk=j('r-finger-5-1'); acr=(ix-pk)/np.linalg.norm(ix-pk); pal=np.cross(fdv,acr); pal/=np.linalg.norm(pal)
gz=glo=None
gc,gf,_=compact(P,[q for q in pick('body',lambda c,q:handw[q].mean()>.42 and c[0]<0)],Wt)
pin_=j('r-finger-3-3'); 
if (pin_-m1)@pal<0: pal=-pal
WC=hr+fdv*.085+pal*.034   # grip centre in palm
wy=acr-fdv*(acr@fdv); wy/=np.linalg.norm(wy); wz=-pal*0+np.cross(np.cross(wy,-fdv),wy); 
# aim axis runs index-side; stock sits above index finger
aim=pal*0+np.cross(acr,pal); aim=-aim if aim@fdv<0 else aim
ZU=wy; YF=fdv*.94+pal*-.0; YF=YF-ZU*(YF@ZU); YF/=np.linalg.norm(YF); XR=np.cross(YF,ZU)
WM=np.eye(4); WM[:3,0]=XR; WM[:3,1]=YF; WM[:3,2]=ZU; WM[:3,3]=WC
def loc(x,y,z): return WC+XR*x+YF*y+ZU*z
w={'weapon':1}
rbox('xb_grip',loc(0,-.004,-.012),XR,YF,ZU,.026,.036,.10,.008,'wood',w,taper=-.1)
rbox('xb_body',loc(0,.055,.062),XR,YF,ZU,.034,.34,.040,.009,'wood',w)
rbox('xb_top',loc(0,.085,.084),XR,YF,ZU,.020,.27,.010,.003,'steel',w)
rbox('xb_butt',loc(0,-.125,.050),XR,YF,ZU,.032,.05,.075,.010,'wood',w)
rbox('xb_fore',loc(0,.135,.040),XR,YF,ZU,.036,.085,.026,.009,'strap',w)
tube('xb_bow',[loc(x,.225-.085*abs(x/.19)**1.8,.074) for x in np.linspace(-.19,.19,19)],.0105,'steel',w,8,rfn=lambda u:1-.5*abs(2*u-1)**1.5,flat=1.4,up=ZU)
tube('xb_str',[loc(-.187,.142,.074),loc(0,.10,.086),loc(.187,.142,.074)],.0022,'scarf',w,5,up=ZU)
for sx in(-1,1): rbox(f'xb_w{sx}',loc(sx*.018,.222,.074),XR,YF,ZU,.030,.030,.032,.004,'strap',w)
JT['weapon']=WM.tolist()
bpy.data.objects.remove(coll2); bpy.data.objects.remove(legc)
deci(PARTS['coat'],.55); deci(PARTS['trousers'],.5); deci(PARTS['skirt'],.8)
tot=0
for o in PARTS.values(): o.data.calc_loop_triangles(); tot+=len(o.data.loop_triangles)
print('TRIS',tot,{n:len(o.data.loop_triangles) for n,o in PARTS.items() if len(o.data.loop_triangles)>1200})
COL=dict(skin=(.55,.33,.24),eye=(.8,.8,.8),glove=(.07,.045,.03),vest=(.17,.14,.10),trouser=(.13,.115,.10),coat=(.15,.08,.045),strap=(.055,.035,.025),strap2=(.20,.11,.055),brass=(.6,.4,.17),steel=(.5,.5,.52),boot=(.05,.035,.025),sole=(.03,.025,.02),scarf=(.30,.035,.025),patch=(.03,.02,.018),hair=(.06,.04,.028),wood=(.16,.085,.04))
for n,o in PARTS.items():
    k=o['mat']; m=bpy.data.materials.get(k)
    if not m:
        m=bpy.data.materials.new(k); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*COL[k],1); b.inputs['Roughness'].default_value=.4 if k in('steel','brass') else .6; b.inputs['Metallic'].default_value=1 if k in('steel','brass') else 0
    o.data.materials.clear(); o.data.materials.append(m)
json.dump({'J':{k:v.tolist() for k,v in J.items()},'JT':{k:[np.array(x).tolist() for x in v] for k,v in JT.items()},'BD':BD,'EX':EX},open(S+'/out/rig.json','w'))
bpy.ops.wm.save_as_mainfile(filepath=S+'/out/geo.blend')
