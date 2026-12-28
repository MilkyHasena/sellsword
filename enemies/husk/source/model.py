from root import S
# The husk: a gaunt, hooded, unarmed revenant on the same skeleton layout as the mercenary. Colour lives in the vertices, no textures.
import sys; 
import bpy,json,math,base; from base import *
from mathutils import Vector,noise as mn
from mathutils.bvhtree import BVHTree
from scipy.spatial import cKDTree
bpy.ops.wm.read_factory_settings(use_empty=True); SC=bpy.context.scene; rng=np.random.default_rng(5)
base.TARGETS=[('macrodetails/caucasian-male-old',1.),('macrodetails/universal-male-old-minmuscle-minweight',.95),('macrodetails/height/male-young-maxmuscle-averageweight-maxheight',.12)]
P,VT,F,FT,G=body([]); J=joints(P,F,G); j=lambda n:J['joint-'+n]
rig=json.load(open(D+'/rigs/standard/rig.game_engine.json')); BD=rig.get('bones',rig); BN=list(BD); BI={b:i for i,b in enumerate(BN)}; NB=len(BN)
Wt=np.zeros((len(P),NB))
for b,l in json.load(open(D+'/rigs/standard/weights.game_engine.json'))['weights'].items():
    for i,x in l: Wt[i,BI[b]]+=x
Wt/=np.maximum(Wt.sum(1,keepdims=True),1e-9)
def sm(a,b,x): t=np.clip((np.asarray(x,float)-a)/(b-a),0,1); return t*t*(3-2*t)
def nz(p,s,k=0): return mn.noise(Vector((p[0]*s+k,p[1]*s-k,p[2]*s)))
def nzs(p,s,k=0): return np.array([nz(x,s,k) for x in p])
def compact(p,f,w):
    u=sorted({v for q in f for v in q}); m={v:i for i,v in enumerate(u)}; return p[u],[[m[v] for v in q] for q in f],w[u]
def nrm(p,f):
    n=np.zeros_like(p)
    for q in f:
        a=p[q]; n[q]+=np.cross(a[1]-a[0],a[2]-a[0]) if len(q)==3 else np.cross(a[2]-a[0],a[3]-a[1])
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
def sub(p,f,w,l):
    m=bpy.data.meshes.new('t'); m.from_pydata([tuple(x) for x in p],[],f); o=bpy.data.objects.new('t',m); SC.collection.objects.link(o)
    for b in range(NB):
        nzv=np.nonzero(w[:,b]>1e-4)[0]
        if len(nzv):
            g=o.vertex_groups.new(name=BN[b]); [g.add([int(i)],float(w[i,b]),'REPLACE') for i in nzv]
    s=o.modifiers.new('s','SUBSURF'); s.levels=l; dg=bpy.context.evaluated_depsgraph_get(); e=o.evaluated_get(dg); m2=bpy.data.meshes.new_from_object(e,preserve_all_data_layers=True,depsgraph=dg)
    q=np.empty(len(m2.vertices)*3); m2.vertices.foreach_get('co',q); W=np.zeros((len(m2.vertices),NB)); gi=[BI[g.name] for g in o.vertex_groups]
    for v in m2.vertices:
        for g in v.groups: W[v.index,gi[g.group]]+=g.weight
    fs=[list(x.vertices) for x in m2.polygons]; bpy.data.objects.remove(o); return q.reshape(-1,3),fs,W/np.maximum(W.sum(1,keepdims=True),1e-9)
def one(n,**k):
    w=np.zeros((n,NB)); [w.__setitem__((slice(None),BI[b]),x) for b,x in k.items()]; return w
PT=[] # (name,p,f,w,colour)
sh,el,ha={},{},{}
for s in 'lr': sh[s],el[s],ha[s]=j(s+'-shoulder'),j(s+'-elbow'),j(s+'-hand')
def armt(p):
    s='l' if p[0]>0 else 'r'; a,b,c=sh[s],el[s],ha[s]; return float(np.clip((p-a)@(b-a)/((b-a)@(b-a)),0,1)+np.clip((p-b)@(c-b)/((c-b)@(c-b)),0,1.4))
armw=sum(Wt[:,BI[b]] for b in BN if b.startswith(('upperarm','lowerarm','hand','thumb','index','middle','ring','pinky')))
# ---- skin: forearms, hands, shins, feet, head (the hood keeps the face dark)
def keep(q):
    c=P[q].mean(0); a=armw[q].mean()
    return (a>.6 and armt(c)>.55) or c[2]<.62 or c[2]>j('neck')[2]-.04
f=[q for q,g in zip(F,G) if g=='body' and keep(q)]; p,f,w=compact(P,f,Wt); n=nrm(p,f)
fing=sum(w[:,BI[b]] for b in BN if b.startswith(('thumb','index','middle','ring','pinky')))
sinew=nzs(p*np.array([1,1,.35]),38,2); p=p+n*(-.0035-.0025*sinew*(1-fing))[:,None]
# claws: lengthen the last joint of each finger
for s in 'lr':
    for fi in('thumb','index','middle','ring','pinky'):
        b=f'{fi}_03_{s}'; h=j({'thumb':'%s-finger-1-3','index':'%s-finger-2-3','middle':'%s-finger-3-3','ring':'%s-finger-4-3','pinky':'%s-finger-5-3'}[fi]%s); t=j({'thumb':'%s-finger-1-4','index':'%s-finger-2-4','middle':'%s-finger-3-4','ring':'%s-finger-4-4','pinky':'%s-finger-5-4'}[fi]%s); d=(t-h)/np.linalg.norm(t-h); x=(p-h)@d/np.linalg.norm(t-h); k=w[:,BI[b]]*sm(.25,1.05,x)
        ax=h+np.outer((p-h)@d,d); p=p+(ax-p)*(k*.55)[:,None]+np.outer(k*.030,d)
hd=sm(j('neck')[2]-.02,j('neck')[2]+.03,p[:,2]); blot=nzs(p,16,4)*.5+nzs(p,42,9)*.5
c=np.array([.205,.180,.150])*(1+.55*blot)[:,None]; c=c*(1-.62*fing*sm(.2,.9,np.linalg.norm(w[:,[BI[b] for b in BN if '_03_' in b and not b.startswith('spine')]],axis=1)))[:,None]
arm=np.array([armt(x) if abs(x[0])>.2 else 0 for x in p]); ban=(arm>1.02)&(arm<1.82)*1; bs=np.sin((arm*26)+2.2*nzs(p,14,1)); c=np.where(ban[:,None]>0,np.array([.215,.185,.135])*(.62+.42*sm(-.9,.2,bs))[:,None]*(1+.4*blot)[:,None],c); p=p+n*(ban*(.005+.003*sm(-.8,.3,bs)))[:,None]
c=c*(1-.93*hd)[:,None]; c=c*(.45+.55*sm(0,.16,p[:,2]))[:,None]; PT.append(('skin',p,f,w,c))
# ---- shroud over trunk and upper arms
T=[q for q,g in zip(F,G) if g=='helper-tights']; WZ=j('pelvis')[2]+.05
def shr(q):
    c=P[q].mean(0); a=armw[q].mean(); return (c[2]>WZ-.05 and a<.5) or (a>=.5 and armt(c)<1.35)
p,f,w=compact(P,[q for q in T if shr(q)],Wt); p,f,w=sub(p,f,w,2); n=nrm(p,f)
at=np.array([armt(x) if abs(x[0])>.17 else 0 for x in p]); fold=np.array([(nz((x[0]*1.3,x[1]*1.3,x[2]*.35),13,3)*.6+.75*nz((x[0]*1.2,x[1]*1.2,x[2]*.16+x[0]*.25),24,6)) for x in p]); fine=nzs(p,30,5)
sl=sm(.25,1.2,at); p=p+n*(.022+.020*sl+.024*fold+.004*fine)[:,None]; p[:,2]-=.045*sl*sm(.0,.6,-n[:,2]) # sleeves hang
lim=np.array([1.12+.55*nz((x[0]*1.,x[1]*1.,0),16,7)+.22*nz(x,45,2) for x in p]); hole=nzs(p,9,21)
f=[q for q in f if at[q].mean()<lim[q].mean() and not(hole[q].mean()>.60 and p[q].mean(0)[2]<1.42)]
c=np.array([.060,.052,.046])*(1+.55*fold+.45*fine)[:,None]; c=c+np.array([.030,.024,.017])*sm(.1,.5,nzs(p,5,8))[:,None]; q=compact(p,f,np.concatenate([w,c],1)); PT.append(('shroud',q[0],q[1],q[2][:,:NB],q[2][:,NB:])); SHR=q
# ---- skirt: folds, long torn strips
NC,NR=150,46; TH=np.linspace(0,2*math.pi,NC,endpoint=False); ZT,ZB=WZ+.03,.13; kd=cKDTree(SHR[0]); hipc=j('pelvis')*np.array([0,1,0]); sp=[];sw=[];sc=[]
ring=SHR[0][(np.abs(SHR[0][:,2]-ZT)<.03)&(np.abs(SHR[0][:,0])<.24)]; rr=lambda t:np.max(((ring[:,:2]-hipc[:2])@np.array([math.sin(t),-math.cos(t)]))) 
r0=np.array([rr(t) for t in TH]); r0=(r0+np.roll(r0,1)+np.roll(r0,-1))/3+.004
L=np.array([.56+.30*mn.noise(Vector((math.cos(t)*2.2,math.sin(t)*2.2,3)))+.34*mn.noise(Vector((math.cos(t)*9,math.sin(t)*9,8))) for t in TH]); L=np.clip(L+.22,.42,1.)
for r in range(NR):
    k=r/(NR-1); z=ZT+(ZB-ZT)*k
    for ci,t in enumerate(TH):
        cs,sn=math.cos(t),math.sin(t); fo=math.sin(t*11+2.2*mn.noise(Vector((cs*1.5,sn*1.5,k*1.2))))*.5+mn.noise(Vector((cs*4,sn*4,k*1.6)))
        R=r0[ci]*(1+.10*sm(0,.25,k))+.105*k**.8+.030*fo*sm(.02,.5,k)+.010*mn.noise(Vector((cs*12,sn*12,k*6))); x=hipc[0]+R*sn*1.02; y=hipc[1]-R*cs*1.0
        sp.append((x,y,z)); lw=float(sm(-.13,.13,x)); th=float(sm(.03,.55,k))*.86; cf=float(sm(.52,1.,k))*.42; v=np.zeros(NB); v[BI['pelvis']]=1-th; v[BI['thigh_l']]=th*(1-cf)*lw; v[BI['thigh_r']]=th*(1-cf)*(1-lw); v[BI['calf_l']]=th*cf*lw; v[BI['calf_r']]=th*cf*(1-lw); sw.append(v)
        d=.5+.5*fo; sc.append(np.array([.052,.045,.040])*(.55+.75*d)+np.array([.050,.038,.024])*float(sm(.45,1,k))*(.6+.5*mn.noise(Vector((x*9,y*9,z*5)))))
sp=np.array(sp);sf=[]
for r in range(NR-1):
    for ci in range(NC):
        a,b=ci,(ci+1)%NC; k=(r+.5)/(NR-1)
        if k<min(L[a],L[b])+.02*((ci*7)%3) and not(k>.3 and mn.noise(Vector((math.cos(TH[a])*7,math.sin(TH[a])*7,k*5+30)))>.50): sf.append([r*NC+a,(r+1)*NC+a,(r+1)*NC+b,r*NC+b])
q=compact(sp,sf,np.concatenate([np.array(sw),np.array(sc)],1)); PT.append(('skirt',q[0],q[1],q[2][:,:NB],q[2][:,NB:]))
# ---- hood and cowl
hb,ht,nk=j('head'),j('head-2'),j('neck'); top=P[[v for q,g in zip(F,G) if g=='body' for v in q]][:,2].max(); HC=np.array([0,(P[[v for q,g in zip(F,G) if g=='body' for v in q if P[v][2]>top-.12]][:,1]).mean(),0])
shz=(sh['l'][2]+sh['r'][2])/2; keyz=[shz-.075,shz-.01,shz+.045,nk[2]+.05,nk[2]+.11,top-.12,top-.05,top+.005,top+.040,top+.052]; rx_=[.225,.205,.165,.128,.122,.126,.119,.092,.045,.002]; rf=[.150,.145,.135,.135,.150,.175,.180,.135,.050,.002]; rb=[.165,.160,.150,.135,.135,.150,.148,.120,.062,.002]; yo=[.0,.0,.0,-.0,-.005,-.008,-.008,.0,.018,.03]
NA,NZ=96,54; hp=[];hw=[];hc=[]; neckc=nk*np.array([0,1,0])
for r in range(NZ):
    k=r/(NZ-1)*(len(keyz)-1); s=np.arange(len(keyz)); z,ax,ff,bb,oy=[float(np.interp(k,s,v)) for v in(keyz,rx_,rf,rb,yo)]; mxf=float(sm(3,4.5,k)); cy=neckc[1]*(1-mxf)+HC[1]*mxf+oy
    for a in range(NA):
        t=2*math.pi*a/NA; sn,cs=math.sin(t),math.cos(t); lo=1-float(sm(2.4,3.6,k)); fo=math.sin(t*7+1.7*mn.noise(Vector((cs*2,sn*2,k*.5))))*.012*lo+.010*mn.noise(Vector((cs*3.,sn*3.,k*1.1)))+.004*mn.noise(Vector((cs*9,sn*9,k*3)))
        x=(ax+fo)*sn; y=cy-(ff if cs>0 else bb)*cs-fo*cs; zz=z+.018*mn.noise(Vector((cs*3,sn*3,5)))*(1-min(1,k)); pk=max(0,cs)**6*float(sm(5,7,k))*(1-float(sm(7.6,9,k))); hp.append((x,y-pk*.018,zz-pk*.022))
        v=np.zeros(NB); hh=float(sm(3.0,4.6,k)); ne=float(sm(1.6,3.2,k))*(1-hh); v[BI['head']]=hh; v[BI['neck_01']]=ne; v[BI['spine_03']]=1-hh-ne; hw.append(v); hc.append(np.array([.068,.057,.049])*(.8+22*fo+.35*mn.noise(Vector((x*22,y*22,z*22)))))
hp=np.array(hp);hf=[]
for r in range(NZ-1):
    k=(r+.5)/(NZ-1)*(len(keyz)-1)
    for a in range(NA):
        t=2*math.pi*(a+.5)/NA; t=t if t<math.pi else t-2*math.pi; op=.80*math.sqrt(max(0,1-((k-4.85)/1.75)**2))
        if abs(t)<op or(k<.9+.8*mn.noise(Vector((math.cos(t)*5,math.sin(t)*5,11))) and k<.8): continue
        b=(a+1)%NA; hf.append([r*NA+a,r*NA+b,(r+1)*NA+b,(r+1)*NA+a])
hw=np.array(hw)
# cowl rests on the shoulders: lift it clear of the shroud
bv=BVHTree.FromPolygons([tuple(x) for x in SHR[0]],SHR[1])
for i,x in enumerate(hp):
    if x[2]<shz+.07:
        h=bv.ray_cast(Vector((x[0]*1.02,x[1],shz+.35)),Vector((0,0,-1)),.6)
        if h[0] is not None and h[0].z+.012>x[2]: hp[i,2]=h[0].z+.012
q=compact(hp,hf,np.concatenate([hw,np.array(hc)],1)); m=bpy.data.meshes.new('h'); m.from_pydata([tuple(x) for x in q[0]],[],q[1]); HN=nrm(q[0],q[1])
k=len(q[0]); pp=np.concatenate([q[0],q[0]-HN*.009]); edges={}
for fc in q[1]:
    for a,b in zip(fc,fc[1:]+fc[:1]): edges[(a,b)]=1
rim=[[b,a,a+k,b+k] for (a,b) in edges if (b,a) not in edges]
inn=np.clip(q[2][:,NB:]*.30,0,1); PT.append(('hood',pp,q[1]+[[v+k for v in fc[::-1]] for fc in q[1]]+rim,np.concatenate([q[2][:,:NB]]*2),np.concatenate([q[2][:,NB:],inn])))
# ---- rope belt
rp=[];rfa=[];rc=[]; N1,N2=120,8; zb=ZT-.012
for i in range(N1):
    t=2*math.pi*i/N1; e=np.array([math.sin(t),-math.cos(t),0]); R=np.interp(t,TH,r0,period=2*math.pi)+.016; o=hipc+e*R+np.array([0,0,zb+.012*math.sin(t+.6)])
    for a in range(N2): u=2*math.pi*a/N2; rad=.0125*(1+.22*math.sin(2*u+t*34)); rp.append(o+e*rad*math.cos(u)+np.array([0,0,rad*math.sin(u)])); rc.append(np.array([.17,.125,.075])*(.75+.35*math.sin(2*u+t*34)))
for i in range(N1):
    for a in range(N2): b=(a+1)%N2; i2=(i+1)%N1; rfa.append([i*N2+a,i2*N2+a,i2*N2+b,i*N2+b])
PT.append(('rope',np.array(rp),rfa,one(len(rp),pelvis=1.),np.array(rc)))
# ---- eyes: two cold points deep in the hood
ep=[];ef=[]; 
for s in 'lr':
    c0=j(s+'-eye') if 'joint-'+s+'-eye' in J else np.array([.031*(1 if s=='l' else -1),HC[1]-.075,top-.115]); c0=c0+np.array([0,-.026,0]); k=len(ep); U,V_=8,5
    for a in range(V_):
        for b in range(U): th,ph=math.pi*a/(V_-1),2*math.pi*b/U; ep.append(c0+.0095*np.array([1.25*math.sin(th)*math.cos(ph),math.sin(th)*math.sin(ph),.72*math.cos(th)]))
    for a in range(V_-1):
        for b in range(U): ef.append([k+a*U+b,k+(a+1)*U+b,k+(a+1)*U+(b+1)%U,k+a*U+(b+1)%U])
# ---- occlusion baked into the colour
allp=[];allf=[];k=0
for nme,p,f,w,c in PT: allp+= [tuple(x) for x in p]; allf+=[[v+k for v in q] for q in f]; k+=len(p)
bv=BVHTree.FromPolygons(allp,allf); dirs=rng.normal(size=(20,3)); dirs/=np.linalg.norm(dirs,axis=1,keepdims=True)
def ao(p,n):
    o=np.empty(len(p))
    for i,(x,m) in enumerate(zip(p,n)):
        h=0;a=Vector(x+m*.004)
        for d in dirs:
            d=d if d@m>0 else -d; r=bv.ray_cast(a,Vector(d),.22)
            if r[0] is not None: h+=1-r[3]/.22
        o[i]=1-h/len(dirs)
    return o
def add(name,p,f,w,c,mat):
    m=bpy.data.meshes.new(name); m.from_pydata([tuple(x) for x in p],[],f); m.update(); m.polygons.foreach_set('use_smooth',[True]*len(m.polygons)); o=bpy.data.objects.new(name,m); SC.collection.objects.link(o)
    for b in range(NB):
        nzv=np.nonzero(w[:,b]>1e-3)[0]
        if len(nzv): g=o.vertex_groups.new(name=BN[b]); [g.add([int(i)],float(w[i,b]),'REPLACE') for i in nzv]
    a=m.color_attributes.new('Color','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.concatenate([np.clip(c,0.002,1),np.ones((len(c),1))],1).ravel()); m.materials.append(mat); return o
def material(n,em=None):
    m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree; b=next(x for x in t.nodes if x.type=='BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value=.9; m.use_backface_culling=False
    if em: b.inputs['Emission Color'].default_value=(*em,1); b.inputs['Emission Strength'].default_value=6
    else: v=t.nodes.new('ShaderNodeVertexColor'); v.layer_name='Color'; t.links.new(v.outputs[0],b.inputs['Base Color'])
    return m
M=material('husk'); obs=[]
for nme,p,f,w,c in PT: A=ao(p,nrm(p,f)); obs.append(add(nme,p,f,w,c*(.25+.75*A**1.3)[:,None],M))
eye=add('husk_eyes',np.array(ep),ef,one(len(ep),head=1.),np.ones((len(ep),3)),material('husk_eyes',(.55,.85,1.)))
bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in obs]; bpy.context.view_layer.objects.active=obs[0]; bpy.ops.object.join(); obs[0].name='husk'
from light import lighten; print('lightened to',lighten(obs[0],13400),'triangles') # built in fine detail for the shading, then reduced for the game
Z=[[0,0,1+.1*i] for i in range(5)]
json.dump(dict(J={k:list(map(float,v)) for k,v in J.items()},JT={**{n:Z for n in('fl','sl','bl','kl','kr','br','sr','fr','scarf','pouch_l','pouch_r','satchel')},'weapon':np.eye(4).tolist()},BD=BD,EX=[]),open(S+'/out/husk_rig.json','w'))
bpy.ops.wm.save_as_mainfile(filepath=S+'/out/husk_geo.blend'); print('verts',{n:len(p) for n,p,*_ in PT},'tris',sum(len(q.vertices)-2 for q in obs[0].data.polygons),'top',top)
if len(sys.argv)>1:
    import rnd; c=rnd.setup((420,640),10)
    for i,(t,d,a,e) in enumerate((((0,0,.92),6.2,20,6),((0,0,.92),6.2,200,8),((0,0,1.55),2.3,25,6),((0,0,.95),6.4,-40,50))): rnd.shot(c,f'{S}/out/hk{i}.png',t,d,a,e,85)
    from PIL import Image
    im=Image.new('RGB',(1680,640)); [im.paste(Image.open(f'{S}/out/hk{i}.png').convert('RGB'),(420*i,0)) for i in range(4)]; im.save(S+'/out/hk.png')
