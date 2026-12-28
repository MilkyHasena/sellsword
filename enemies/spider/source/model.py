# The spider: hard segments on a 45-bone skeleton. Colour lives in the vertices. Its walk is worked out live in enemies/spider/spider.js, so there are no clips.
import sys,bpy,math,json,numpy as np
from root import S
from mathutils import Vector,noise as mn
from mathutils.bvhtree import BVHTree
bpy.ops.wm.read_factory_settings(use_empty=True); SC=bpy.context.scene; rng=np.random.default_rng(3)
A=lambda *v:np.array(v,float); unit=lambda v:v/(np.linalg.norm(v)+1e-12)
def sm(a,b,x): t=min(1,max(0,(x-a)/(b-a))); return t*t*(3-2*t)
def nz(p,s,k=0): return mn.noise(Vector((p[0]*s+k,p[1]*s-k,p[2]*s)))
PT=[]; HAIR=[] # parts: verts, faces, bone, colours ; hair: root, direction, length, bone, colour
BONES={} # name: (parent, head, tail)
def part(v,f,bone,c): PT.append((np.array(v),f,bone,np.array(c)))
def blob(fn,bone,col,nu=40,nv=26,hair=0,hl=(.02,.04),hc=(.17,.10,.055),back=A(0,1,.25)):
    """fn maps a unit direction to a point; col maps (point, direction) to a colour"""
    v=[];c=[];d=[]
    for i in range(nv+1):
        for k in range(nu): t,p=math.pi*i/nv,2*math.pi*k/nu; e=A(math.sin(t)*math.sin(p),-math.cos(t),math.sin(t)*math.cos(p)); q=fn(e); v.append(q); c.append(col(q,e)); d.append(e)
    f=[[i*nu+k,i*nu+(k+1)%nu,(i+1)*nu+(k+1)%nu,(i+1)*nu+k] for i in range(nv) for k in range(nu)]; part(v,f,bone,c); v=np.array(v); ctr=v.mean(0)
    for _ in range(hair):
        i=rng.integers(nu,len(v)-nu); q=v[i]; n=unit((q-ctr)/np.ptp(v,axis=0)**2); HAIR.append((q+rng.normal(size=3)*.006-n*.004,unit(n+back*rng.uniform(.5,1.1)+rng.normal(size=3)*.18),rng.uniform(*hl),bone,A(*hc)*rng.uniform(.5,1.35)))
def tube(a,b,prof,bone,col,seg=14,rings=16,hair=0,hl=(.018,.05),bow=0):
    a,b=A(*a),A(*b); d=unit(b-a); x=unit(np.cross(d,A(0,0,1)) if abs(d[2])<.97 else A(1,0,0)); y=np.cross(d,x); L=np.linalg.norm(b-a); v=[];c=[]
    for i in range(rings+1):
        k=i/rings; r=np.interp(k,[p[0] for p in prof],[p[1] for p in prof]); o=a+(b-a)*k+y*bow*math.sin(math.pi*k)
        for s in range(seg): t=2*math.pi*s/seg; rr=r*(1+.10*nz((k*5,math.sin(t),math.cos(t)),1.7,a[0]*9)); v.append(o+(x*math.cos(t)+y*math.sin(t))*rr); c.append(col(k,o))
    f=[[i*seg+s,i*seg+(s+1)%seg,(i+1)*seg+(s+1)%seg,(i+1)*seg+s] for i in range(rings) for s in range(seg)]+[list(range(seg))[::-1],[rings*seg+s for s in range(seg)]]; part(v,f,bone,c)
    for _ in range(hair):
        k=rng.uniform(.04,.96); t=rng.uniform(0,6.283); r=np.interp(k,[p[0] for p in prof],[p[1] for p in prof]); n=x*math.cos(t)+y*math.sin(t); HAIR.append((a+(b-a)*k+n*r*.8+y*bow*math.sin(math.pi*k),unit(n+d*rng.uniform(.5,1.2)),rng.uniform(*hl),bone,A(.19,.115,.06)*rng.uniform(.5,1.4)))
HZ=.36
BONES['root']=(None,A(0,0,0),A(0,-.15,0)); BONES['body']=('root',A(0,.02,HZ),A(0,-.16,HZ)); BONES['abdomen']=('body',A(0,.14,HZ+.02),A(0,.62,HZ+.09)); BONES['head']=('body',A(0,-.17,HZ),A(0,-.27,HZ-.01))
# ---- carapace: a low shield with grooves running to a pit
def cara(e):
    x,y,z=e; w=.165*(1-.22*sm(.1,1,-y)); p=A(x*w,.015+y*.205,HZ+z*(.082 if z>0 else .060)); r=math.hypot(p[0],p[1]-.05); a=math.atan2(p[0],p[1]-.05)
    if z>0: p[2]+=.012*sm(.0,.12,-p[1])*z-.012*math.exp(-(r/.03)**2)-.007*max(0,math.cos(a*8))**6*sm(.03,.06,r)*(1-sm(.11,.17,r))
    return p+unit(e)*.004*nz(p,30)
def cc(p,e): r=math.hypot(p[0],p[1]-.05); a=math.atan2(p[0],p[1]-.05); g=max(0,math.cos(a*8))**4*sm(.03,.06,r); return A(.120,.072,.044)*(1-.55*g)*(1+.6*nz(p,22,2))*(.45+.55*sm(-.4,.4,e[2]))+A(.12,.085,.05)*sm(.10,.165,r)*.7*max(0,e[2])
blob(cara,'body',cc,48,30,hair=520,hl=(.015,.038))
# ---- abdomen: heavy, dimpled, with pale chevrons along the back
def abd(e): x,y,z=e; k=(y+1)/2; w=.205*(.80+.30*math.sin(math.pi*min(1,k*.95)))*(1-.30*sm(.72,1,k)); p=A(x*w,.13+(y+1)*.265,HZ+.075+z*w*(.92 if z>0 else .80)+.035*math.sin(math.pi*k)); return p+unit(e)*(.008*nz(p,11,4)+.004*nz(p,34,1))
def ac(p,e):
    k=(e[1]+1)/2; s=abs(e[0]); ch=math.sin((k*5.2+s*1.25)*2*math.pi); m=sm(.15,.75,ch)*sm(.25,.6,e[2])*(1-sm(.50,.78,s))*sm(.10,.22,k)*(1-sm(.86,.98,k)); b=A(.062,.040,.030)*(1+.8*nz(p,17,7))*(.55+.45*sm(-.6,.5,e[2])); return b*(1-m)+A(.36,.245,.13)*m*(.8+.5*nz(p,40,3))
blob(abd,'abdomen',ac,56,40,hair=1500,hl=(.022,.055)); tube((0,.17,HZ+.02),(0,.24,HZ+.045),[(0,.034),(1,.05)],'abdomen',lambda k,o:A(.05,.032,.024))
for sx in(-1,1): tube((sx*.022,.625,HZ+.055),(sx*.036,.70,HZ+.045),[(0,.017),(.7,.012),(1,.003)],'abdomen',lambda k,o:A(.10,.065,.04),8,6)
# ---- face: eyes, jaws, fangs, feelers
EY=[(-.022,.030,.0125),(.022,.030,.0125),(-.052,.036,.0095),(.052,.036,.0095),(-.030,.056,.0085),(.030,.056,.0085),(-.066,.052,.007),(.066,.052,.007)]; ev=[];ef=[]
def shell(x,z): # front of the carapace at this x, z
    y=-1.
    for _ in range(40):
        yy=y; w=.165*(1-.22*sm(.1,1,-yy)); r=(x/w)**2+(z/.090)**2; y=-math.sqrt(max(.0,1-min(.98,r)))
    return .015+y*.205
for x,z,r in EY:
    c=A(x,shell(x,z)-.004,HZ+z); k0=len(ev)
    for i in range(5):
        for k in range(7): t,p=math.pi*i/4,2*math.pi*k/7; ev.append(c+r*A(math.sin(t)*math.cos(p),math.cos(t),math.sin(t)*math.sin(p)))
    ef+=[[k0+i*7+k,k0+(i+1)*7+k,k0+(i+1)*7+(k+1)%7,k0+i*7+(k+1)%7] for i in range(4) for k in range(7)]
for s,sx in(('l',1),('r',-1)):
    a,b=A(sx*.034,-.165,HZ+.002),A(sx*.040,-.255,HZ-.075); BONES['jaw_'+s]=('head',a,b); tube(a,b,[(0,.026),(.45,.037),(.85,.030),(1,.016)],'jaw_'+s,lambda k,o:A(.085,.045,.028)*(1-.3*k),14,12,hair=70,hl=(.012,.03))
    t=A(sx*.020,-.222,HZ-.155); BONES['fang_'+s]=('jaw_'+s,b,t); tube(b+A(0,.004,.008),t,[(0,.014),(.5,.009),(1,.001)],'fang_'+s,lambda k,o:A(.030,.018,.014)+A(.10,.03,.012)*k,10,12,bow=.018)
    p=[A(sx*.075,-.155,HZ-.005),A(sx*.120,-.265,HZ+.075),A(sx*.105,-.375,HZ-.02),A(sx*.085,-.405,HZ-.12)]
    for i,(r0,r1) in enumerate(((.018,.015),(.015,.013),(.014,.008))): n=f'palp_{s}_{i+1}'; BONES[n]=('head' if i==0 else f'palp_{s}_{i}',p[i],p[i+1]); tube(p[i],p[i+1],[(0,r0*.8),(.2,r0*1.1),(.8,r1),(1,r1*.6)],n,lambda k,o:A(.095,.058,.036)*(1+.5*sm(.7,1,k)),10,8,hair=42,hl=(.012,.03))
# ---- eight legs: coxa stub, femur, tibia, foot
L1,L2=.37,.41; HOME=[]
def knee(h,a): d=a-h; L=np.linalg.norm(d); d/=L; up=unit(A(0,0,1)-d*d[2]); x=(L1**2-L2**2+L*L)/(2*L); return h+d*x+up*math.sqrt(max(0,L1**2-x*x))
for i,(an,R) in enumerate(((30,.86),(66,.76),(108,.76),(150,.90))):
    for s,sx in(('l',1),('r',-1)):
        t=math.radians(an); o=A(math.sin(t)*sx,-math.cos(t),0); h=A(o[0]*.135,.0+o[1]*.150,HZ-.012); ft=o*R+A(0,.015,0); an_=ft-o*.15+A(0,0,.28); k=knee(h,an_); n=f'leg_{s}{i+1}_'
        BONES[n+'a']=('body',h,k); BONES[n+'b']=(n+'a',k,an_); BONES[n+'c']=(n+'b',an_,ft); BONES[n+'tip']=(n+'c',ft,ft+A(0,0,-.03)); w=1.12 if i in(0,3) else 1
        dk,rb,pl=A(.070,.043,.030),A(.150,.085,.046),A(.30,.20,.11); band=lambda k,o,dk=dk,rb=rb,pl=pl:dk*(1-sm(.45,.7,k))+rb*sm(.45,.7,k)*(1-sm(.84,.9,k))+pl*sm(.84,.9,k)
        tube(h-o*.045,h+o*.03,[(0,.028*w),(.6,.034*w),(1,.026*w)],'body',lambda k,o:A(.075,.046,.032),12,6)
        tube(h,k,[(0,.020*w),(.12,.034*w),(.5,.037*w),(.85,.027*w),(.95,.029*w),(1,.014)],n+'a',band,14,18,hair=150)
        tube(k,an_,[(0,.014),(.05,.027*w),(.2,.029*w),(.6,.022*w),(.92,.016*w),(.97,.018),(1,.008)],n+'b',band,12,18,hair=170)
        tube(an_,ft,[(0,.008),(.05,.0155),(.5,.011),(.93,.0065),(1,.0012)],n+'c',lambda k,o:A(.16,.092,.05)*(1-sm(.3,.95,k))+A(.030,.020,.016)*sm(.3,.95,k),10,14,hair=95,hl=(.012,.034))
# ---- occlusion, meshes, rig
def nrm(p,f):
    n=np.zeros_like(p)
    for q in f: a=p[q]; n[q]+=np.cross(a[1]-a[0],a[2]-a[0]) if len(q)!=4 else np.cross(a[2]-a[0],a[3]-a[1])
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
ap=[];af=[];k=0
for p,f,b,c in PT: ap+=[tuple(x) for x in p]; af+=[[v+k for v in q] for q in f]; k+=len(p)
bv=BVHTree.FromPolygons(ap,af); dirs=rng.normal(size=(18,3)); dirs/=np.linalg.norm(dirs,axis=1,keepdims=True)
def ao(p,n):
    o=[]
    for x,m in zip(p,n):
        h=0
        for d in dirs:
            d=d if d@m>0 else -d; r=bv.ray_cast(Vector(x+m*.004),Vector(d),.12)
            if r[0] is not None: h+=1-r[3]/.12
        o.append(1-h/len(dirs))
    return np.array(o)
def material(n,em=None):
    m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree; b=next(x for x in t.nodes if x.type=='BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value=.5
    if em: b.inputs['Emission Color'].default_value=(*em,1); b.inputs['Emission Strength'].default_value=4
    else: v=t.nodes.new('ShaderNodeVertexColor'); v.layer_name='Color'; t.links.new(v.outputs[0],b.inputs['Base Color'])
    return m
def mesh(name,p,f,bw,c,mat,smooth=True):
    m=bpy.data.meshes.new(name); m.from_pydata([tuple(x) for x in p],[],f); m.update(); m.polygons.foreach_set('use_smooth',[smooth]*len(m.polygons)); o=bpy.data.objects.new(name,m); SC.collection.objects.link(o); by={}
    for i,b in enumerate(bw): by.setdefault(b,[]).append(i)
    for b,l in by.items(): o.vertex_groups.new(name=b).add(l,1.,'REPLACE')
    a=m.color_attributes.new('Color','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.concatenate([np.clip(c,.002,1),np.ones((len(c),1))],1).ravel()); m.materials.append(mat); return o
keep=rng.permutation(len(HAIR))[:1750] # fewer, thicker hairs: the same fur from the game camera
hv=[];hf=[];hb=[];hcol=[]
for r,d,l,b,c in [HAIR[i] for i in sorted(keep)]:
    x=unit(np.cross(d,A(.3,.2,1))); y=np.cross(d,x); k=len(hv); [hv.append(r+(x*math.cos(t)+y*math.sin(t))*.0036) for t in(0,2.09,4.19)]; hv.append(r+d*l*1.12); hf+=[[k,k+1,k+3],[k+1,k+2,k+3],[k+2,k,k+3]]; hb+=[b]*4; hcol+=[c*.45]*3+[c*1.25]
M=material('spider'); P=[];F=[];W=[];C=[];k=0
for p,f,b,c in PT: a=ao(p,nrm(p,f)); P+=list(p); F+=[[v+k for v in q] for q in f]; W+=[b]*len(p); C+=list(c*(.3+.7*a)[:,None]); k+=len(p)
from light import lighten
o=mesh('spider',P,F,W,np.array(C),M); lighten(o,8400); fur=mesh('fur',hv,hf,hb,np.array(hcol),M); bpy.ops.object.select_all(action='DESELECT'); fur.select_set(True); o.select_set(True); bpy.context.view_layer.objects.active=o; bpy.ops.object.join()
e=mesh('spider_eyes',ev,ef,['body']*len(ev),np.ones((len(ev),3)),material('spider_eyes',(.75,1.,.25)))
arm=bpy.data.armatures.new('Spider'); R=bpy.data.objects.new('Spider',arm); SC.collection.objects.link(R); bpy.context.view_layer.objects.active=R; bpy.ops.object.mode_set(mode='EDIT')
for n,(pa,h,t) in BONES.items():
    b=arm.edit_bones.new(n); b.head=h; b.tail=t; b.roll=0
    if pa: b.parent=arm.edit_bones[pa]
bpy.ops.object.mode_set(mode='OBJECT')
for m in(o,e): m.parent=R; x=m.modifiers.new('Armature','ARMATURE'); x.object=R
bpy.ops.wm.save_as_mainfile(filepath=S+'/spider_rigged.blend'); print('bones',len(BONES),'verts',len(o.data.vertices),'tris',sum(len(q.vertices)-2 for q in o.data.polygons),'hairs',len(HAIR))
bpy.ops.export_scene.gltf(filepath=S+'/out/spider.glb',export_animations=False,export_yup=True,export_vertex_color='ACTIVE',export_skins=True,export_influence_nb=4)
if len(sys.argv)>1:
    import rnd; from PIL import Image
    c=rnd.setup((620,460),12); im=Image.new('RGB',(2480,460))
    for i,(t,d,a,e_) in enumerate((((0,.05,.30),7,35,24),((0,.05,.30),7,-150,30),((0,-.18,.33),2.4,12,12),((0,.05,.2),7.5,0,85))): rnd.shot(c,f'{S}/out/sp{i}.png',t,d,a,e_,85); im.paste(Image.open(f'{S}/out/sp{i}.png').convert('RGB'),(i*620,0))
    im.save(S+'/out/sp.png')
