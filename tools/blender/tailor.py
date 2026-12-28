# The tailor's bench: the mercenary's body to dress, and the tools to make clothes on it. Used by character/source/build.py and the outfits in clothes/source/.
#   P, F, G, Wt   the body: points, faces, face groups, bone weights     TS   a smooth skin-tight layer over it (points, faces, weights)
#   mk            makes a piece from points, faces, weights and a material, and lists it in PARTS
#   bvh, cast, ring, strip, wrap_strap   find the surface and lay bands on it     rbox, tube, buckle   small solid parts     cloth, solid   drape, thicken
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
def isarm(q): return armw[q].mean()
T=[f for f,g in zip(F,G) if g=='helper-tights']; tp,tf,tw=compact(P,T,Wt); tn=nrm(tp,tf); TS=sub(tp,tf,tw,1)
def cast(b,c,d,R=.6):
    h=b.ray_cast(Vector(c)+Vector(d)*R,-Vector(d),R)
    return None if h[0] is None else (np.array(h[0])-c)@d
def dirn(th): a=math.radians(th); return np.array([math.sin(a),-math.cos(a),0])
from scipy.ndimage import gaussian_filter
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
def rw(c):
    v=skinfrom(np.array(c)[None],TS); return lambda p:v.repeat(len(p),0)
def onering(rg,ang,lift=0,dn=0):
    K=len(rg[0]); i=int(round(ang/360*K))%K; p,t,n,o=frame(rg[0],rg[1],i); return p+o*lift+n*dn,t,n,o
def dome_(sd,up,fw,name,cc,ru,rv,rd,mat,w,a=1.0,rows=9,cols=17,peak=.0,rim=True,lim=1.25):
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
def shoulder(s,mat,scale,lames,trim,under):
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
    st=ring(bvh(under),sh+(el-sh)*.52,a,28,R=.16,off=.003,smooth=1); strip('pst'+s,st,.022,.005,'strap',TS)
