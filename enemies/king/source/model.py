# The Tallow King: a giant put together from the bones of the crypts and held by candle wax. Candles burn on his head and shoulders.
# Colour lives in the vertices. No clips: enemies/king/king.js moves his 19 bones live and walks him on feet and fists.
from root import S,REPO
_m=open(REPO+'/enemies/mourner/source/model.py').read(); exec(_m[:_m.index('# ---- bones')].replace('from root import S\n','')); exec(_m[_m.index('def nrm(p,f):'):_m.index('allp=[]')]); exec(_m[_m.index('def ao('):_m.index('from light import')])
rng=np.random.default_rng(12); B={}; PT=[]
def part(name,v,f,w,c): PT.append((name,np.array(v,float),f,w if isinstance(w,list) else [w]*len(v),np.array(c,float)))
def grid(nu,nv,close=True): return [[r*nu+a,r*nu+(a+1)%nu,(r+1)*nu+(a+1)%nu,(r+1)*nu+a] for r in range(nv-1) for a in range(nu if close else nu-1)]
BONE=A(.40,.34,.24); WAX=A(.62,.52,.33); DARK=A(.05,.042,.036); STONE=A(.17,.165,.155)
def shade(p,col,k=.35): return col*(1+k*nz(p,9,2)+.25*nz(p,31,7))*(.72+.28*min(1,max(0,.5+nz(p,4,5))))
def blob(name,o,r,w,col,nu=20,nv=14,rough=.10,fn=None):
    v=[];c=[]
    for i in range(nv+1):
        for k in range(nu): t,ph=math.pi*i/nv,2*math.pi*k/nu; e=A(math.sin(t)*math.sin(ph),-math.sin(t)*math.cos(ph),math.cos(t)); q=e*A(*r)*(1+rough*nz(e+o,3.1,3)); q=fn(q,e) if fn else q; v.append(o+q); c.append(shade(v[-1],col))
    part(name,v,grid(nu,nv+1),w,c)
def tube(name,pts,rad,w,col,seg=12,sub=4,rough=.06):
    pts=[np.array(p,float) for p in pts]; P=[];Rr=[]
    for i in range(len(pts)-1):
        p0,p1,p2,p3=pts[max(0,i-1)],pts[i],pts[i+1],pts[min(len(pts)-1,i+2)]
        for s in range(sub): t=s/sub; P.append(.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t**3)); Rr.append(rad[i]*(1-t)+rad[i+1]*t)
    P.append(pts[-1]); Rr.append(rad[-1]); v=[];c=[];x=None
    for i,(o,r) in enumerate(zip(P,Rr)):
        d=unit(P[min(i+1,len(P)-1)]-P[max(0,i-1)]); x=unit(np.cross(d,A(.13,.31,1)) if x is None else x-d*(x@d)); y=np.cross(d,x)
        for a in range(seg): t=2*math.pi*a/seg; q=o+(x*math.cos(t)+y*math.sin(t))*r; q=q+(q-o)*rough*2*nz(q,11,4); v.append(q); c.append(shade(q,col))
    k=len(v); v+= [P[0],P[-1]]; c+=[shade(P[0],col),shade(P[-1],col)]; f=grid(seg,len(P))+[[(a+1)%seg,a,k] for a in range(seg)]+[[k-seg+a,k-seg+(a+1)%seg,k+1] for a in range(seg)]; part(name,v,f,w,c)
def longbone(a,b,r,w,n=1,spread=0): # a limb made of several great bones bound together
    a,b=np.array(a,float),np.array(b,float); d=unit(b-a); x=unit(np.cross(d,A(.2,1,.1))); y=np.cross(d,x)
    for i in range(n):
        t=2*math.pi*i/max(1,n)+.6; o=(x*math.cos(t)+y*math.sin(t))*spread; m=(a+b)/2+o*1.35+x*.02
        tube('limb',[a+o*.8,a+o+d*.10,m,b+o-d*.10,b+o*.8],[r*1.25,r*1.05,r*.72,r*1.0,r*1.3],w,BONE*rng.uniform(.85,1.12),12,4)
def skull(o,r,w,yaw=0,pitch=0,col=BONE,detail=(18,14)):
    cy,sy,cp,sp=math.cos(yaw),math.sin(yaw),math.cos(pitch),math.sin(pitch)
    def fn(q,e):
        f=max(0,-e[1]); eye=sum(math.exp(-(((e[0]-g*.38)/.25)**2+((e[2]-.0)/.23)**2)) for g in(-1,1))*f; hollow=sum(math.exp(-(((e[0]-g*.62)/.20)**2+((e[2]+.38)/.20)**2)) for g in(-1,1)); ns=math.exp(-((e[0]/.12)**2+((e[2]+.32)/.15)**2))*f; jaw=max(0,-e[2]-.25); p=A(e[0]*(.80-.24*jaw-.20*hollow),e[1]-.12*jaw*f+.52*eye+.26*ns-.10*math.exp(-((e[2]-.30)/.10)**2)*f,e[2]*(.95 if e[2]>0 else .85))*r; p=A(p[0],p[1]*cp-p[2]*sp,p[1]*sp+p[2]*cp); return A(p[0]*cy-p[1]*sy,p[0]*sy+p[1]*cy,p[2])
    n=len(PT); blob('skull',np.array(o,float),(r,r,r),w,col,*detail,.0,fn); nm,v,f,ww,c=PT[n]; nu,nv=detail
    for i in range(nv+1):
        for k in range(nu): t,ph=math.pi*i/nv,2*math.pi*k/nu; e=A(math.sin(t)*math.sin(ph),-math.sin(t)*math.cos(ph),math.cos(t)); fr=max(0,-e[1]); h=min(1,sum(math.exp(-(((e[0]-g*.38)/.235)**2+((e[2]-.0)/.215)**2)) for g in(-1,1))*fr+math.exp(-((e[0]/.10)**2+((e[2]+.32)/.13)**2))*fr); c[i*nu+k]*=1-.94*h
GL=[] # glowing parts: verts, faces, bone
def glowblob(o,r,bone,nu=8,nv=6,tip=0):
    v=[];
    for i in range(nv+1):
        for k in range(nu): t,ph=math.pi*i/nv,2*math.pi*k/nu; z=math.cos(t); s=math.sin(t)*(1-.55*max(0,z) if tip else 1); v.append(A(*o)+A(s*math.sin(ph)*r[0],s*math.cos(ph)*r[1],z*r[2]+(max(0,z)**2*tip)))
    GL.append((v,grid(nu,nv+1),bone))
def candle(o,h,r,bone,lean=(0,0)):
    o=np.array(o,float); t=o+A(lean[0],lean[1],h); tube('candle',[o-A(0,0,.05),o+(t-o)*.5+A(rng.normal()*.006,0,0),t],[r*1.25,r,r*.92],{bone:1},WAX*1.05,9,3,.10)
    for i in range(3): a=rng.uniform(0,6.3); q=o+(t-o)*rng.uniform(.35,.95)+A(math.cos(a),math.sin(a),0)*r*.95; tube('drip',[q,q-A(0,0,h*rng.uniform(.2,.5))],[r*.30,r*.36],{bone:1},WAX,6,2,.05)
    glowblob(t+A(0,0,.045),(.022,.022,.040),bone,tip=.055)
# ---- bones of the rig
HP=A(0,.12,1.18); CH=A(0,-.02,1.62); NK=A(0,-.38,2.16); HD=A(0,-.52,2.20)
B['hips']=(None,HP,HP+A(0,0,.3)); B['chest']=('hips',CH,CH+A(0,-.1,.5)); B['head']=('chest',NK,NK+A(0,-.1,.4)); B['jaw']=('head',NK+A(0,-.10,-.02),NK+A(0,-.36,-.10))
J={}
for s,g in(('l',1),('r',-1)):
    m=A(g,1,1); SH,EL,WR,FT=A(.66,-.12,2.08)*m,A(.98,.10,1.36)*m,A(.90,-.42,.52)*m,A(.90,-.46,.18)*m; J[s]=(SH,EL,WR,FT)
    B['arm_'+s]=('chest',SH,EL); B['fore_'+s]=('arm_'+s,EL,WR); B['fist_'+s]=('fore_'+s,WR,FT)
    H,K,AN,TO=A(.26,.12,1.12)*m,A(.42,-.26,.66)*m,A(.38,.16,.16)*m,A(.42,-.16,.05)*m; B['thigh_'+s]=('hips',H,K); B['shin_'+s]=('thigh_'+s,K,AN); B['foot_'+s]=('shin_'+s,AN,TO)
B['shroud_b']=('hips',HP+A(0,.22,.05),HP+A(0,.36,-.75)); B['shroud_f']=('hips',HP+A(0,-.22,-.02),HP+A(0,-.26,-.62)); B['cowl']=('chest',A(0,.20,2.05),A(0,.42,1.35))
# ---- trunk: pelvis, spine, a cage of ribs with an ember inside it
blob('pelvis',HP,(.36,.24,.20),{'hips':1},BONE,24,12,.30)
for g in(-1,1): blob('hip',HP+A(g*.24,.02,.06),(.19,.13,.22),{'hips':1},BONE,16,10,.25)
sp=[HP+A(0,.10,.10),A(0,.20,1.42),A(0,.24,1.66),A(0,.22,1.90),A(0,.08,2.10),NK]
for i in range(11):
    t=i/10*(len(sp)-1); k=min(len(sp)-2,int(t)); o=sp[k]*(1-(t-k))+sp[k+1]*(t-k); q=min(1,max(0,(i-1.5)/3)); w={'hips':1-q,'chest':q}; blob('vert',o,(.105,.095,.075),w,BONE,12,8,.25); tube('spur',[o,o+A(0,.15,.03)],[.045,.018],w,BONE,7,2)
for i in range(6):
    z=1.50+i*.112; ww=.40+.07*math.sin((i+.6)/6*math.pi)-.05*(i==5); dp=.50-.03*abs(i-3)
    for g in(-1,1): tube('rib',[A(g*.05,.20,z+.06),A(g*ww*.70,.20,z+.07),A(g*ww,-.02,z+.0),A(g*ww*.84,-.26,z-.07),A(g*.13,-.20-dp*.42,z-.10)],[.040,.046,.044,.040,.030],{'chest':1},BONE*rng.uniform(.8,1.1),9,4)
tube('breast',[A(0,-.42,1.44),A(0,-.44,1.70),A(0,-.36,2.02)],[.05,.07,.06],{'chest':1},BONE,9,4)
blob('heartwax',A(0,-.06,1.74),(.20,.17,.24),{'chest':1},WAX*.55,16,12,.5); glowblob((0,-.19,1.75),(.11,.10,.15),'chest',12,8)
# ---- shoulders: mounds of wax with skulls sunk into them
def mound(o,r,w,drips):
    blob('mound',np.array(o,float),r,w,WAX,30,18,.32)
    for i in range(drips): a=rng.uniform(0,6.3); q=np.array(o,float)+A(math.cos(a)*r[0]*.93,math.sin(a)*r[1]*.93,-r[2]*rng.uniform(.0,.35)); tube('run',[q+A(0,0,.05),q-A(0,0,.06),q-A(0,0,rng.uniform(.14,.40))],[.030,.034,.040],w,WAX*rng.uniform(.88,1.08),7,2,.10)
for g in(-1,1):
    mound((g*.60,-.02,2.15),(.40,.36,.23),{'chest':1},12)
    for q,y,r in((A(g*.72,-.30,2.14),.5*g,.135),(A(g*.45,-.32,2.22),-.1*g,.12),(A(g*.92,-.08,2.16),1.2*g,.125),(A(g*.62,.24,2.20),2.6*g,.12)): skull(q,r,{'chest':1},y,.12)
    for k in range(7): a=k*.9+.3; candle((g*.62+.24*math.cos(a)*rng.uniform(.3,1),-.02+.20*math.sin(a)*rng.uniform(.3,1),2.34),rng.uniform(.10,.30),rng.uniform(.026,.040),'chest',(rng.normal()*.02,rng.normal()*.02))
mound((0,.10,2.18),(.36,.26,.16),{'chest':1},6)
# ---- head: a great skull under a crown of candles
skull(HD+A(0,-.06,.10),.30,{'head':1},0,.10,BONE*1.08,(40,30))
def jawfn(q,e): return q*A(1,1,1)-A(0,0,.05*max(0,-e[1]))
tube('jaw',[A(.20,-.44,2.10),A(.19,-.66,2.01),A(.08,-.82,1.965),A(-.08,-.82,1.965),A(-.19,-.66,2.01),A(-.20,-.44,2.10)],[.040,.046,.050,.050,.046,.040],{'jaw':1},BONE,9,4)
for i in range(9): x=-.128+i*.032; y=-.835+.9*x*x*3; tube('tooth',[A(x,y,2.0),A(x,y,2.045)],[.015,.011],{'jaw':1},BONE*1.2,6,1); tube('tooth',[A(x,y+.01,2.12),A(x,y+.01,2.068)],[.016,.012],{'head':1},BONE*1.2,6,1)
def capfn(q,e): return q if e[2]>-.1 else q*A(1,1,1.0+.9*max(0,nz(e,4,9)+.25))
blob('cap',HD+A(0,-.02,.25),(.31,.32,.15),{'head':1},WAX,34,16,.26,capfn)
for i in range(13): a=i*2*math.pi/13; h=(.34 if i%3==0 else .20)+rng.uniform(-.03,.05); candle(HD+A(.245*math.sin(a),-.02-.255*math.cos(a),.30),h,.034 if i%3==0 else .027,'head',(.05*math.sin(a),-.05*math.cos(a)))
for i in range(4): a=i*1.6+.5; candle(HD+A(.10*math.sin(a),-.02-.10*math.cos(a),.36),rng.uniform(.10,.2),.030,'head')
for g in(-1,1): glowblob(HD+A(g*.100,-.225,.105),(.024,.020,.024),'head',10,6)
# ---- arms and legs
for s,g in(('l',1),('r',-1)):
    m=A(g,1,1); SH,EL,WR,FT=J[s]; longbone(SH,EL,.075,{'arm_'+s:1},3,.075); longbone(EL,WR,.070,{'fore_'+s:1},4,.085)
    blob('elbow',EL,(.15,.15,.14),{'fore_'+s:1},WAX*.9,16,10,.35); tube('elbowspur',[EL,EL+A(g*.05,.24,.10)],[.07,.02],{'fore_'+s:1},BONE,8,3); skull(EL*.55+WR*.45+A(g*.10,-.08,.0),.115,{'fore_'+s:1},.9*g,.3)
    blob('wrist',WR,(.17,.17,.13),{'fist_'+s:1},WAX*.85,16,10,.35); blob('palm',WR*.4+FT*.6+A(0,0,.05),(.24,.23,.21),{'fist_'+s:1},STONE,22,14,.42)
    for k in range(4):
        x=g*(-.165+k*.11); o=FT+A(x,-.02,.22); tube('finger',[o,o+A(0,-.20,-.02),o+A(0,-.255,-.16),o+A(0,-.13,-.33),o+A(0,.02,-.30)],[.062,.066,.064,.058,.044],{'fist_'+s:1},BONE*rng.uniform(.85,1.1),9,3)
        blob('knuckle',o+A(0,-.225,-.05),(.074,.070,.070),{'fist_'+s:1},BONE*1.05,10,8,.2)
    tube('thumb',[FT+A(-g*.16,-.02,.22),FT+A(-g*.27,-.14,.12),FT+A(-g*.16,-.27,.05)],[.060,.058,.042],{'fist_'+s:1},BONE,9,3)
    H,K,AN,TO=[B['thigh_'+s][1],B['shin_'+s][1],B['foot_'+s][1],B['foot_'+s][2]]; longbone(H,K,.075,{'thigh_'+s:1},3,.065); longbone(K,AN,.062,{'shin_'+s:1},3,.055); blob('knee',K+A(0,-.03,0),(.13,.13,.14),{'shin_'+s:1},BONE,14,10,.3); blob('ankle',AN,(.10,.11,.09),{'foot_'+s:1},WAX*.8,12,8,.3)
    for k in range(4): x=g*(-.09+k*.062); tube('toe',[AN+A(x*.5,.02,-.03),AN+A(x,-.20,-.05),AN+A(x*1.25,-.36,-.11)],[.050,.046,.030],{'foot_'+s:1},BONE*rng.uniform(.85,1.1),8,3)
    blob('heel',AN+A(0,.10,-.07),(.085,.10,.075),{'foot_'+s:1},BONE,10,8,.2)
# ---- grave cloth: hanging from the hips front and back, and down his back from the shoulders
CLO=A(.105,.046,.036)
def sheet(name,x0,top,bot,bone,par,depth,seed,nx=34,nz_=30):
    v=[];c=[];w=[]
    for r in range(nz_):
        k=r/(nz_-1)
        for a in range(nx):
            u=a/(nx-1)*2-1; q=np.array(top)*(1-k)+np.array(bot)*k; fo=math.sin(u*11+seed+k*1.5)*.5+mn.noise(Vector((u*3,seed,k*2))); p=A(u*x0*(1+.25*k),0,0)+q+A(0,depth*(1-u*u)+.040*fo*(.3+k),0); v.append(p); c.append(CLO*(.7+.6*fo)*(1-.35*k)*(1+.4*nz(p,20,3))); g=sm(.05,.75,k); w.append({par:1-g,bone:g})
    f=[q for n,q in enumerate(grid(nx,nz_,False)) if (n//(nx-1))/(nz_-1)<.72+.42*mn.noise(Vector(((n%(nx-1))*.33,seed,1))) and not(nz(v[q[0]],6,seed)>.44 and (n//(nx-1))/(nz_-1)>.3)]; part(name,v,f,w,c)
sheet('back',.40,A(0,.24,1.28),A(0,.42,.32),'shroud_b','hips',.10,3); sheet('front',.30,A(0,-.16,1.16),A(0,-.24,.46),'shroud_f','hips',-.10,8); sheet('cowl',.62,A(0,.22,2.22),A(0,.52,1.10),'cowl','chest',.10,14)
for x in(-.26,0,.24): tube('chain',[A(x,-.24,1.20),A(x+.01,-.34,1.06),A(x+.02,-.32,.92)],[.016,.016,.016],{'hips':1},DARK*2,6,3); skull(A(x+.02,-.33,.86),.095,{'hips':1},x*1.2,.05)
# ---- shade, join, lighten, bind
allp=[];allf=[]
for n,p,f,w,c in PT: k=len(allp); allp+=[tuple(x) for x in p]; allf+=[[x+k for x in q] for q in f]
bv=BVHTree.FromPolygons(allp,allf); dirs=rng.normal(size=(12,3)); dirs/=np.linalg.norm(dirs,axis=1,keepdims=True)
from light import lighten
M=material('king'); obs=[]; two=('back','front','cowl'); share=dict(skull=.42,limb=.50,rib=.55,vert=.45,mound=.42,cap=.6,candle=.55,drip=.6,run=.45,finger=.5,knuckle=.5,pelvis=.5,hip=.5,palm=.5,elbow=.45,wrist=.45,back=.42,front=.42,cowl=.42,toe=.45,heel=.5,ankle=.5,knee=.5,heartwax=.4,spur=.6,jaw=.6,tooth=.5,breast=.5,thumb=.5,elbowspur=.5,chain=.5)
for n,p,f,w,c in PT:
    big=n=='skull' and len(p)>900; a=ao(p,nrm(p,f),n in two); o=mesh(n,p,f,w,c*(.18+.82*a**1.3)[:,None],M); obs.append(o); t=sum(len(q)-2 for q in f); lighten(o,int(t*(.8 if big else share.get(n,.6))))
bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in obs]; bpy.context.view_layer.objects.active=obs[0]; bpy.ops.object.join(); o=obs[0]; o.name='king'
gv=[];gf=[];gw=[]
for v,f,b in GL: k=len(gv); gv+=v; gf+=[[x+k for x in q] for q in f]; gw+=[{b:1}]*len(v)
e=mesh('king_glow',gv,gf,gw,np.ones((len(gv),3)),material('king_glow',(1.,.55,.16)))
arm=bpy.data.armatures.new('King'); R=bpy.data.objects.new('King',arm); SC.collection.objects.link(R); bpy.context.view_layer.objects.active=R; bpy.ops.object.mode_set(mode='EDIT')
for n,(pa,h,t) in B.items():
    b=arm.edit_bones.new(n); b.head=h; b.tail=t; b.roll=0
    if pa: b.parent=arm.edit_bones[pa]
bpy.ops.object.mode_set(mode='OBJECT')
for m in(o,e): m.parent=R; x=m.modifiers.new('Armature','ARMATURE'); x.object=R
bpy.ops.wm.save_as_mainfile(filepath=S+'/king_rigged.blend'); print('bones',len(B),'tris',sum(len(q.vertices)-2 for q in o.data.polygons),'+',sum(len(q.vertices)-2 for q in e.data.polygons))
import os; os.makedirs(S+'/out',exist_ok=True)
bpy.ops.export_scene.gltf(filepath=S+'/out/king.glb',export_animations=False,export_yup=True,export_vertex_color='ACTIVE',export_skins=True,export_influence_nb=4)
if len(sys.argv)>1:
    import rnd; from PIL import Image
    c=rnd.setup((600,680),14); im=Image.new('RGB',(2400,680))
    for i,(t,d,a,e_) in enumerate((((0,-.1,1.35),8.6,25,6),((0,0,1.35),8.6,205,10),((0,-.4,2.2),3.4,16,6),((0,0,1.2),9.4,38,46))): rnd.shot(c,f'{S}/out/k{i}.png',t,d,a,e_,85); im.paste(Image.open(f'{S}/out/k{i}.png').convert('RGB'),(i*600,0))
    im.save(S+'/out/look.png')
