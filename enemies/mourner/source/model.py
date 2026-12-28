# The Mourner: a hooded spirit that never touches the ground. A mask, wide sleeves, a robe that frays into nothing, and a broken halo.
# Colour lives in the vertices. It has no clips: enemies/mourner/mourner.js moves its 29 bones live.
import sys,bpy,math,numpy as np
from root import S
from mathutils import Vector,noise as mn
from mathutils.bvhtree import BVHTree
bpy.ops.wm.read_factory_settings(use_empty=True); SC=bpy.context.scene; rng=np.random.default_rng(8)
A=lambda *v:np.array(v,float); unit=lambda v:v/(np.linalg.norm(v)+1e-12)
def sm(a,b,x): t=min(1,max(0,(x-a)/(b-a))); return t*t*(3-2*t)
def nz(p,s,k=0): return mn.noise(Vector((p[0]*s+k,p[1]*s-k,p[2]*s)))
# ---- bones: name: (parent, head, tail). He looks toward -y, x is to his left
B={'hips':(None,A(0,0,1.02),A(0,0,1.22)),'chest':('hips',A(0,0,1.22),A(0,0,1.52)),'head':('chest',A(0,-.01,1.56),A(0,-.01,1.80))}
SH,EL,WR,FI=A(.175,.0,1.46),A(.315,.03,1.22),A(.365,-.13,1.02),A(.375,-.27,.955)
for s,g in(('l',1),('r',-1)):
    m=A(g,1,1); B[f'arm_{s}']=('chest',SH*m,EL*m); B[f'fore_{s}']=(f'arm_{s}',EL*m,WR*m); B[f'hand_{s}']=(f'fore_{s}',WR*m,FI*m); B[f'sleeve_{s}']=(f'fore_{s}',WR*m,WR*m+A(0,.02,-.26))
NCH=6; RZ=[1.00,.74,.48,.22]
def rob(t,z): k=(1.02-z)/.8; return .165+.17*k**.8 # radius of the robe
for i in range(NCH):
    t=2*math.pi*i/NCH
    for r in range(3): p=lambda z:A(math.sin(t)*rob(t,z),-math.cos(t)*rob(t,z)+.02,z); B[f'robe_{i}_{r+1}']=('hips' if r==0 else f'robe_{i}_{r}',p(RZ[r]),p(RZ[r+1]))
PT=[]
def part(name,v,f,w,c): PT.append((name,np.array(v),f,w,np.array(c))) # w: a dict {bone: share} for every point
def grid(nu,nv,close=True): return [[r*nu+a,r*nu+(a+1)%nu,(r+1)*nu+(a+1)%nu,(r+1)*nu+a] for r in range(nv-1) for a in range(nu if close else nu-1)]
CL=A(.115,.130,.165); DK=A(.030,.034,.048) # cloth, and its deep folds
def cloth(p,fo,k=1.): return (DK+(CL-DK)*np.clip(.55+.75*fo,0,1.25))*(1+.35*nz(p,24,4))*k
# ---- robe: waist to ragged hem
NC,NR=132,40; v=[];w=[];c=[]
for r in range(NR):
    k=r/(NR-1); z=1.12-.96*k
    for a in range(NC):
        t=2*math.pi*a/NC; sn,cs=math.sin(t),math.cos(t); fo=.55*math.sin(t*13+1.9*mn.noise(Vector((sn*1.4,cs*1.4,k))))+.8*mn.noise(Vector((sn*3.5,cs*3.5,k*1.3)))
        R=rob(t,min(z,1.02))*(1-.10*sm(.3,0,k))+(.010+.034*sm(0,.5,k))*fo; p=A(R*sn,-R*cs+.02,z); v.append(p); c.append(cloth(p,fo)*(1-.25*k)+A(.16,.21,.27)*sm(.72,1.,k)*(.5+.6*nz(p,14,9)))
        q=t/(2*math.pi)*NCH; i=int(q)%NCH; g=q-int(q); d={}; hold=1-sm(1.06,.90,z)
        d['hips']=hold; lv=min(2.999,max(0,(1.00-z)/.26)); l=int(lv); u=sm(.0,1.,lv-l)*.5 if l<2 else 0
        for ch,x in((i,1-g),((i+1)%NCH,g)):
            for L_,y in((l,1-u),(min(2,l+1),u)): d[f'robe_{ch}_{L_+1}']=d.get(f'robe_{ch}_{L_+1}',0)+(1-hold)*x*y
        w.append(d)
end=[.72+.20*mn.noise(Vector((math.sin(t)*2,math.cos(t)*2,3)))+.30*mn.noise(Vector((math.sin(t)*8,math.cos(t)*8,8))) for t in np.linspace(0,2*math.pi,NC,endpoint=False)]
f=[q for n,q in enumerate(grid(NC,NR)) if (n//NC)/(NR-1)<max(.45,end[n%NC]+.10) and not((n//NC)/(NR-1)>.42 and nz(v[q[0]],7,30)>.42)]; part('robe',v,f,w,c)
# ---- chest and shoulders
v=[];w=[];c=[]; NV=22
for r in range(NV):
    k=r/(NV-1); z=1.08+.46*k; ax=np.interp(k,[0,.35,.75,.93,1],[.150,.165,.195,.150,.085]); ay=np.interp(k,[0,.35,.75,.93,1],[.140,.130,.120,.100,.080])
    for a in range(96):
        t=2*math.pi*a/96; fo=.5*math.sin(t*9+3*k)+.9*mn.noise(Vector((math.sin(t)*2.6,math.cos(t)*2.6,z*2.2))); p=A((ax+.010*fo)*math.sin(t),-(ay+.010*fo)*math.cos(t)+.01,z); v.append(p); c.append(cloth(p,fo)); h=sm(1.12,1.30,z); w.append({'hips':1-h,'chest':h})
part('chest',v,grid(96,NV),w,c)
# a cord with knots
v=[];w=[];c=[]
for i in range(110):
    t=2*math.pi*i/110; o=A(.176*math.sin(t),-.166*math.cos(t)+.015,1.10+.012*math.sin(t+1)); e=A(math.sin(t),-math.cos(t),0)
    for a in range(7): u=2*math.pi*a/7; rd=.011*(1+.25*math.sin(2*u+t*30)); v.append(o+e*rd*math.cos(u)+A(0,0,rd*math.sin(u))); c.append(A(.30,.25,.17)*(.7+.35*math.sin(2*u+t*30))); w.append({'hips':1})
part('cord',v,[[i*7+a,((i+1)%110)*7+a,((i+1)%110)*7+(a+1)%7,i*7+(a+1)%7] for i in range(110) for a in range(7)],w,c)
# ---- sleeves: narrow at the shoulder, wide and hanging at the wrist ; hands: long and thin
for s,g in(('l',1),('r',-1)):
    m=A(g,1,1); P=[SH*m+A(-.05*g,0,.0),SH*m+A(.02*g,0,-.02),EL*m,WR*m*.55+EL*m*.45,WR*m]; RR=[.075,.088,.080,.100,.128]; n1,n2=26,40; v=[];w=[];c=[]
    for r in range(n1):
        k=r/(n1-1)*4; i=min(3,int(k)); q=k-i; o=P[i]*(1-q)+P[i+1]*q; d=unit(P[min(4,i+1)]-P[i]); x=unit(np.cross(d,A(0,0,1))); y=np.cross(x,d); rad=np.interp(k,range(5),RR); hang=sm(2.2,4,k)
        for a in range(n2):
            t=2*math.pi*a/n2; dn=max(0,-math.sin(t)); fo=.5*math.sin(t*7+k*2)+.8*nz(o+x*math.cos(t)*.1+y*math.sin(t)*.1,9,2); p=o+(x*math.cos(t)+y*math.sin(t))*(rad*(1+.09*fo))*A(.86,.86,1); p=p+A(0,.02,-1)*(hang*dn**1.4*(.20+.03*mn.noise(Vector((t*4,k,s=='l')))))
            v.append(p); c.append(cloth(p,fo)*(1-.1*hang)+A(.10,.13,.17)*sm(3.6,4,k)); e=sm(1.7,2.3,k); u=sm(.4,1.1,k); sl=hang*dn*.9; w.append({'chest':(1-u)*(1-e),f'arm_{s}':u*(1-e),f'fore_{s}':e*(1-sl),f'sleeve_{s}':e*sl})
    part('sleeve_'+s,v,grid(n2,n1),w,c)
    BN=A(.52,.50,.44); H0=WR*m-unit(FI*m-WR*m)*.05
    def tube(pts,rr,bone,col,n=8):
        v=[];c=[]; T=[unit(pts[min(i+1,len(pts)-1)]-pts[max(0,i-1)]) for i in range(len(pts))]
        for o,d,r in zip(pts,T,rr):
            x=unit(np.cross(d,A(.1,.2,1))); y=np.cross(x,d)
            for a in range(n): t=2*math.pi*a/n; v.append(o+(x*math.cos(t)+y*math.sin(t)*.8)*r); c.append(col*(.75+.3*nz(v[-1],60,2)))
        k=len(v); v.append(pts[-1]+T[-1]*rr[-1]); c.append(col*.5); part('finger',v,grid(n,len(pts))+[[k-n+a,k-n+(a+1)%n,k] for a in range(n)],[{bone:1}]*len(v),c)
    d=unit(FI*m-WR*m); sd=unit(np.cross(d,A(0,0,1)))*g; dn=np.cross(sd,d)*g; tube([H0,WR*m,WR*m+d*.045,WR*m+d*.085],[.020,.022,.034,.028],f'hand_{s}',BN)
    for q,(off,ln,sp) in enumerate(((-.030,.115,-.16),(-.011,.140,-.05),(.010,.135,.06),(.029,.105,.18))):
        o=WR*m+d*.075+sd*off; e=unit(d+sd*sp); tube([o,o+e*ln*.40+A(0,0,.012),o+e*ln*.74+A(0,0,.002),o+e*ln+A(0,0,-.022)],[.0100,.0088,.0076,.0040],f'hand_{s}',BN*(1-.12*(q%2)))
    o=WR*m+d*.03-sd*.030; e=unit(d*.6-sd*.9); tube([o,o+e*.045,o+e*.085+A(0,0,-.012)],[.011,.009,.0045],f'hand_{s}',BN)
# ---- hood: deep and drooping forward, open in front
NA,NZ=88,46; ky=[1.44,1.50,1.56,1.62,1.70,1.79,1.86,1.905,1.925]; rx=[.215,.180,.138,.128,.136,.132,.100,.050,.003]; rf=[.135,.130,.140,.165,.200,.205,.160,.075,.003]; rb=[.155,.145,.130,.140,.155,.155,.128,.068,.003]; v=[];w=[];c=[]
for r in range(NZ):
    k=r/(NZ-1)*8; z,ax,ff,bb=[float(np.interp(k,range(9),x)) for x in(ky,rx,rf,rb)]
    for a in range(NA):
        t=2*math.pi*a/NA; sn,cs=math.sin(t),math.cos(t); lo=1-sm(1.8,3.2,k); fo=.9*mn.noise(Vector((sn*2.4,cs*2.4,k*.9)))+.5*lo*math.sin(t*8+k); q=.010*fo+.008*lo*fo; p=A((ax+q)*sn,-(ff if cs>0 else bb)*cs-q*cs-.01,z-.030*max(0,cs)**5*sm(4,6.5,k)); v.append(p); c.append(cloth(p,fo,1.15)); h=sm(1.6,3.4,k); w.append({'chest':1-h,'head':h})
f=[]
for n,q in enumerate(grid(NA,NZ)):
    k=(n//NA+.5)/(NZ-1)*8; t=2*math.pi*((n%NA)+.5)/NA; t=t if t<math.pi else t-2*math.pi
    if abs(t)<.74*math.sqrt(max(0,1-((k-4.15)/1.75)**2)): continue
    f.append(q)
use={}
for q in f:
    for a,b in zip(q,q[1:]+q[:1]): k=(min(a,b),max(a,b)); use[k]=use.get(k,0)+1
nb={}
for(a,b),n in use.items():
    if n==1 and v[a][1]<0 and 1.55<v[a][2]<1.90: nb.setdefault(a,[]).append(b); nb.setdefault(b,[]).append(a)
for _ in range(14): # the edge around the face, cut in steps, becomes a smooth line
    v2={a:(v[a]+sum(v[b] for b in l)/len(l))/2 for a,l in nb.items() if len(l)==2}
    for a,x in v2.items(): v[a]=x
part('hood',v,f,w,c)
# ---- mask: pale, cracked, with two tracks of black tears
v=[];w=[];c=[]; U,VV=44,56; MC=A(0,-.095,1.695)
def crack(x,z): return abs(x-.018-.22*(z-.02)-.010*math.sin(z*95)-.006*math.sin(z*210))
for r in range(VV):
    for a in range(U):
        x=(a/(U-1)*2-1); z=(r/(VV-1)*2-1); s_=math.sqrt(max(0,1-z*z)); hw=(.074-.020*sm(.1,-1,z))*s_; X=x*hw; Z=z*.108; dp=.060*math.sqrt(max(0,1-(x*.93)**2))*s_**.6+.012*math.exp(-(X/.010)**2)*sm(.30,-.15,z)*sm(-.42,-.2,z)
        ex=abs(X)-.030; ez=Z-.020-.10*(abs(X)-.030); eye=math.exp(-((ex/.0165)**2+(ez/.0085)**2)**1.3); dp-=.020*eye; mo=math.exp(-((X/.020)**4+((Z+.066+.12*abs(X))/.0035)**2)); dp-=.004*mo; br=math.exp(-((ex/.024)**2+((ez-.017)/.008)**2)); dp+=.006*br
        p=MC+A(X,-dp,Z); cr=crack(X,Z); ck=math.exp(-(cr/.0016)**2)*(1 if Z>-.035 else 0); tr=math.exp(-((ex-.002*math.sin(Z*120))/.0042)**2)*sm(.018,.0,Z)*sm(-.088,-.03,Z); col=A(.62,.60,.54)*(1+.22*nz(p,30,3)+.10*nz(p,90,6)); col=col*(1-.55*sm(.72,1.,max(abs(x),abs(z)))); col=col*(1-.97*eye)*(1-.93*ck)*(1-.85*tr)*(1-.85*mo)
        v.append(p); c.append(col); w.append({'head':1})
part('mask',v,grid(U,VV,False),w,c)
# ---- broken halo behind the head: a ring with rays, part of it gone
v=[];f=[];w=[];c=[]; HC=A(0,.150,1.80); gone=(.55,1.15)
def bar(a,b,r0,r1,col):
    d=unit(b-a); x=unit(np.cross(d,A(0,1,0))); y=np.cross(d,x); k=len(v)
    for o,r in((a,r0),(b,r1)):
        for t in range(6): u=math.pi*t/3; v.append(o+x*math.cos(u)*r+y*math.sin(u)*r*.6); c.append(col*(.6+.6*rng.random())); w.append({'head':1})
    f.extend([[k+t,k+(t+1)%6,k+6+(t+1)%6,k+6+t] for t in range(6)]+[[k+t for t in range(5,-1,-1)],[k+6+t for t in range(6)]])
GD=A(.42,.31,.13); pt=lambda t,r:HC+A(math.sin(t)*r,.03*math.cos(t),math.cos(t)*r)
for i in range(48):
    t=2*math.pi*i/48; 
    if gone[0]<t<gone[1]: continue
    for r in(.205,.178): bar(pt(t,r),pt(t+2*math.pi/48*1.02,r),.0075,.0075,GD)
for i in range(16):
    t=2*math.pi*(i+.5)/16
    if gone[0]-.05<t<gone[1]+.05 or 2.5<t<3.8: continue
    L=.115 if i%2 else .070; L*=1-.45*(i in(5,12)); bar(pt(t,.205),pt(t,.205+L),.0085,.0016,GD*1.1)
part('halo',v,f,w,c)
# ---- eyes: two cold slits in the mask
ev=[];ef=[]
for g in(1,-1):
    k=len(ev)
    for a in range(6):
        for b in range(10): th,ph=math.pi*a/5,2*math.pi*b/10; ev.append(MC+A(g*.030,-.0475,.0195)+A(.0125*math.sin(th)*math.cos(ph),.004*math.cos(th),.0045*math.sin(th)*math.sin(ph)))
    ef+=[[k+a*10+b,k+a*10+(b+1)%10,k+(a+1)*10+(b+1)%10,k+(a+1)*10+b] for a in range(5) for b in range(10)]
# ---- shade, join, lighten, bind
def nrm(p,f):
    n=np.zeros_like(p)
    for q in f: a=p[q]; n[q]+=np.cross(a[1]-a[0],a[2]-a[0]) if len(q)==3 else np.cross(a[2]-a[0],a[3]-a[1])
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
allp=[];allf=[]
for n,p,f,w,c in PT: k=len(allp); allp+=[tuple(x) for x in p]; allf+=[[x+k for x in q] for q in f]
bv=BVHTree.FromPolygons(allp,allf); dirs=rng.normal(size=(18,3)); dirs/=np.linalg.norm(dirs,axis=1,keepdims=True)
def ao(p,n,two):
    o=[]
    for x,m in zip(p,n):
        best=0
        for m in((m,-m) if two else (m,)):
            h=0
            for d in dirs:
                d=d if d@m>0 else -d; r=bv.ray_cast(Vector(x+m*.004),Vector(d),.20)
                if r[0] is not None: h+=1-r[3]/.20
            best=max(best,1-h/len(dirs))
        o.append(best)
    return np.array(o)
def material(n,em=None):
    m=bpy.data.materials.new(n); m.use_nodes=True; t=m.node_tree; b=next(x for x in t.nodes if x.type=='BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value=.85
    if em: b.inputs['Emission Color'].default_value=(*em,1); b.inputs['Emission Strength'].default_value=5
    else: v=t.nodes.new('ShaderNodeVertexColor'); v.layer_name='Color'; t.links.new(v.outputs[0],b.inputs['Base Color'])
    return m
def mesh(name,p,f,W,c,mat):
    m=bpy.data.meshes.new(name); m.from_pydata([tuple(x) for x in p],[],f); m.update(); m.polygons.foreach_set('use_smooth',[True]*len(m.polygons)); o=bpy.data.objects.new(name,m); SC.collection.objects.link(o)
    for b in B:
        l=[(i,x[b]) for i,x in enumerate(W) if x.get(b,0)>.004]
        if l: g=o.vertex_groups.new(name=b); [g.add([i],float(x),'REPLACE') for i,x in l]
    a=m.color_attributes.new('Color','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.concatenate([np.clip(c,.002,1),np.ones((len(c),1))],1).ravel()); m.materials.append(mat); return o
from light import lighten
M=material('mourner'); obs=[]; want=dict(robe=4300,chest=900,cord=500,sleeve_l=1000,sleeve_r=1000,hood=2100,mask=2500)
for n,p,f,w,c in PT:
    a=ao(p,nrm(p,f),n in('robe','hood') or n.startswith('sleeve')); o=mesh(n,p,f,w,c*(.25+.75*a**1.2)[:,None],M); obs.append(o)
    if n in want: lighten(o,want[n])
bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in obs]; bpy.context.view_layer.objects.active=obs[0]; bpy.ops.object.join(); o=obs[0]; o.name='mourner'
e=mesh('mourner_eyes',ev,ef,[{'head':1}]*len(ev),np.ones((len(ev),3)),material('mourner_eyes',(.55,.85,1.)))
arm=bpy.data.armatures.new('Mourner'); R=bpy.data.objects.new('Mourner',arm); SC.collection.objects.link(R); bpy.context.view_layer.objects.active=R; bpy.ops.object.mode_set(mode='EDIT')
for n,(pa,h,t) in B.items():
    b=arm.edit_bones.new(n); b.head=h; b.tail=t; b.roll=0
    if pa: b.parent=arm.edit_bones[pa]
bpy.ops.object.mode_set(mode='OBJECT')
for m in(o,e): m.parent=R; x=m.modifiers.new('Armature','ARMATURE'); x.object=R
bpy.ops.wm.save_as_mainfile(filepath=S+'/mourner_rigged.blend'); print('bones',len(B),'tris',sum(len(q.vertices)-2 for q in o.data.polygons))
import os; os.makedirs(S+'/out',exist_ok=True)
bpy.ops.export_scene.gltf(filepath=S+'/out/mourner.glb',export_animations=False,export_yup=True,export_vertex_color='ACTIVE',export_skins=True,export_influence_nb=4)
if len(sys.argv)>1:
    import rnd; from PIL import Image
    c=rnd.setup((460,680),12); im=Image.new('RGB',(1840,680))
    for i,(t,d,a,e_) in enumerate((((0,0,1.08),6.4,22,6),((0,0,1.08),6.4,200,8),((0,-.05,1.70),1.9,14,4),((0,0,1.0),6.8,35,48))): rnd.shot(c,f'{S}/out/m{i}.png',t,d,a,e_,85); im.paste(Image.open(f'{S}/out/m{i}.png').convert('RGB'),(i*460,0))
    im.save(S+'/out/look.png')
