from root import S
# Clips for the husk, built with the mercenary's pose solver (tools/blender/motion.py) on the husk's own skeleton. Hands are free, so both arms are posed here.
import sys,os; os.environ['RIG']='husk_rig.json'
import motion; from motion import *
for b in [b for b in order if b.startswith(('coat','scarf','pouch','satchel','weapon'))]: order.remove(b); bones.pop(b)
A3=lambda *v:np.array(v,float)
CLAW=dict(index=(18,38,30),middle=(14,36,30),ring=(18,38,30),pinky=(24,40,30),thumb=(4,16,18)); motion.CURL={'l':CLAW,'r':CLAW}
def lerp(a,b,k): return a+(b-a)*k
def solve_h(q):
    """q: pp,pD,cD,hD,feet as in motion.solve; hands {s:(pos relative to the chest in chest axes, finger dir, palm dir, elbow pole)}; cl clavicles"""
    P=Pose(); P.fk('Root'); P.fk('pelvis',q['pD'],H['pelvis']+q['pp'])
    for b,t in(('spine_01',.28),('spine_02',.62),('spine_03',1.)): P.fk(b,slerp(q['pD'],q['cD'],t))
    P.fk('neck_01',slerp(q['cD'],q['hD'],.45)); P.fk('head',q['hD'])
    for s in 'lr':
        sg=1 if s=='l' else -1; a,D,toe,pole=q['feet'][s]; a=a+A3(0,0,max(0,.004-min((a+D@(FT[s][k]*A3(1,1,0)+A3(0,0,.0 if k!='h' else 0)-FT[s]['a']))[2] for k in 'bt'))); P.ik('thigh_'+s,'calf_'+s,'foot_'+s,a,pole,A3(0,-1,0),D); P.fk('ball_'+s,D@rx(-toe)); cl=q.get('cl',{}).get(s,(0,0)); P.fk('clavicle_'+s,q['cD']@ry(-sg*cl[0])@rz(-sg*cl[1]))
        hp,fd,pd,po=q['hands'][s]; C=q['cD']; f,p,_=HF[s]; ff=nrmz(C@fd); pp=C@pd; pp=nrmz(pp-ff*(pp@ff)); Dh=np.stack([ff,pp,np.cross(ff,pp)],1)@np.stack([f,p,np.cross(f,p)],1).T
        arm(P,s,P.X['spine_03']+C@hp,Dh,po)
    for b in order:
        if b not in P.D: P.fk(b)
    return P
motion.solve=solve_h
def mir(v): return v*A3(-1,1,1)
def hand(s,pos,f,p,pole): return tuple(v if s=='l' else mir(v) for v in(A3(*pos),A3(*f),A3(*p),A3(*pole)))
LO=dict(pos=(.235,-.30,-.30),f=(.05,-.62,-.78),p=(-.55,.45,-.5),pole=(.55,.75,-.55))     # hanging, half raised, reaching a little
def blendh(a,b,k): return tuple(lerp(x,y,k) for x,y in zip(a,b))
STF={'l':((.115,-.13),8),'r':((-.120,.13),-22)}
def stand(): return {s:foot(s,*v) for s,v in STF.items()}
def base(t,w=2*math.pi):
    b=math.sin(w*t); s=math.sin(w*t+1.1)
    return dict(pp=A3(.012*s,.03,-.105+.006*b),pD=ypr(-4,14,1*s),cD=ypr(5+2*s,34-2.2*b,-3+1.5*s),hD=ypr(-3+3*s,-9-1.5*b,9+2*s),feet=stand(),cl={'l':(5+2*b,10),'r':(9+2*b,10)},
      hands={'l':hand('l',**LO),'r':blendh(hand('r',**LO),hand('r',(.22,-.36,-.20),(.02,-.8,-.6),(-.5,.4,-.6),(.6,.7,-.4)),.5+.25*s)})
def idle(t): return base(t)
PAR=(1.30,1.10)
def shamble():
    old=motion.params; motion.params=lambda phi:PAR; f0,T,v=motion.walk(0); motion.params=old
    def f(t):
        w=2*math.pi; ph=w*t; q=f0(t); b=base(t); sw=math.cos(w*(t-.30))
        q['pp']=q['pp']+A3(.012*sw,.035,-.075-.020*math.cos(ph-.6)); q['pD']=rz(-7*math.cos(ph))@rx(15)@ry(-4*sw-2)
        q['cD']=rz(9*math.cos(ph-.45)+4)@rx(36+3*math.sin(2*ph-.4)+4*math.cos(ph-.6))@ry(5*sw-3); q['hD']=ypr(-3+4*math.cos(ph-1),-11+3*math.sin(2*ph-1.2),8+5*math.cos(ph-1.2))
        fe=dict(q['feet']); a=list(fe['r']); fe['r']=(a[0]-A3(0,0,.012*max(0,math.sin(w*(t+.5-.61)/.78*1.)) if .11<t<.5 else 0),a[1],a[2],a[3]); q['feet']=fe  # right foot drags
        q['hands']={}
        for s,o in(('l',0),('r',math.pi)):
            k=math.cos(ph+o+math.pi-.5); q['hands'][s]=hand(s,(.225,-.35+.09*-k,-.22+.035*k+(.05 if s=='r' else 0)),(.03,-.80,-.50+.15*k),(-.5,.45,-.6),(.6,.7,-.45))
        q['cl']={'l':(6,12),'r':(10,12)}; return q
    return f,T
RUN=(2.75,.70,.46) # speed, cycle, share of it each foot is down
def charge(): # a lopsided run: bent low, both arms reaching, one claw higher than the other
    old=motion.jparams; motion.jparams=lambda phi:RUN; f0,T,v=motion.run(0); 
    def f(t):
        motion.jparams=lambda phi:RUN; w=2*math.pi; ph=w*t; q=f0(t); st=math.cos(w*(t-.23)); b2=math.sin(2*w*(t-.23))
        q['pp']=q['pp']+A3(.016*st,.05,-.062-.014*math.cos(ph-.5)); q['pD']=rz(-11*math.cos(ph-.15))@rx(20)@ry(-4*st-2); q['cD']=rz(13*math.cos(ph-.4)+4)@rx(47+3*b2+3*math.cos(ph-.6))@ry(6*st-3); q['hD']=ypr(-2+4*math.cos(ph-.9),-6+3*math.sin(2*ph-1.2),9+4*math.cos(ph-1.1)); q['hands']={}
        for s,o,z in(('l',0,-.06),('r',math.pi,.12)): k=math.cos(ph+o+math.pi-.4); q['hands'][s]=hand(s,(.235,-.40-.085*k,z+.07*k),(-.04,-.86,.18+.22*k),(-.35,-.10,-.92),(.85,.45,-.30))
        q['cl']={'l':(8,16),'r':(14,18)}; q.pop('w',None); return q
    return f,T
def keyed(keys,T):
    """keys: list of (time, pose dict); smooth interpolation between whole poses"""
    def f(t):
        x=t*T; i=max(0,min(len(keys)-2,sum(1 for k in keys if k[0]<=x)-1)); (a,p),(b,r)=keys[i][:2],keys[i+1][:2]; e=keys[i+1][2] if len(keys[i+1])>2 else 1; k=min(1,max(0,(x-a)/(b-a))); k=(k*k*(3-2*k))**e
        o=dict(pp=lerp(p['pp'],r['pp'],k),feet={},hands={},cl={})
        for m in('pD','cD','hD'): o[m]=slerp(p[m],r[m],k)
        for s in 'lr':
            A,B=p['feet'][s],r['feet'][s]; mv=np.linalg.norm((A[0]-B[0])[:2]); o['feet'][s]=(lerp(A[0],B[0],k)+A3(0,0,min(.09,mv*.35)*math.sin(math.pi*k)),slerp(A[1],B[1],k),lerp(A[2],B[2],k),nrmz(lerp(A[3],B[3],k))); o['hands'][s]=blendh(p['hands'][s],r['hands'][s],k); o['cl'][s]=tuple(lerp(np.array(p['cl'][s],float),np.array(r['cl'][s],float),k))
        return o
    return f,T
def pose(**k): b=base(0); b.update(k); return b
def ft(**k): r=stand(); r.update({s:foot(s,*v) for s,v in k.items()}); return r
UP=dict(pos=(.30,-.16,.60),f=(-.05,-.45,.9),p=(-.2,-.95,-.2),pole=(1.,.35,-.1))
def lunge():
    # .00 crouch, .42 arms high (the tell), .56-.66 both claws come down and across, then hang there and recover
    crouch=pose(pp=A3(0,.07,-.17),pD=ypr(-10,8),cD=ypr(-12,16),hD=ypr(-4,-10,4),hands={'l':hand('l',(.38,-.16,.26),(.1,-.5,.8),(-.2,-.9,-.2),(1,.5,-.3)),'r':hand('r',**UP)},cl={'l':(14,0),'r':(22,-6)})
    high=pose(pp=A3(0,.10,-.15),pD=ypr(-14,3),cD=ypr(-20,4),hD=ypr(-3,-18,2),hands={'l':hand('l',**UP),'r':hand('r',(.30,-.02,.66),(.0,-.2,1),(-.2,-1,0),(1,.5,.1))},cl={'l':(24,-8),'r':(28,-12)})
    f1=ft(l=((.10,-.36),4),r=((-.13,.30),-18,-34,0,.8))
    strike=pose(pp=A3(0,-.13,-.25),pD=ypr(12,26),cD=ypr(20,50),hD=ypr(2,-6,0),feet=f1,hands={'l':hand('l',(.13,-.38,.40),(-.2,-.9,.2),(-.4,-.3,-.85),(.9,.2,-.4)),'r':hand('r',(.08,-.42,.30),(-.3,-.9,.0),(-.4,-.1,-.9),(.9,.2,-.4))},cl={'l':(6,24),'r':(6,28)})
    follow=pose(pp=A3(0,-.12,-.29),pD=ypr(16,30),cD=ypr(28,62),hD=ypr(4,24,0),feet=f1,hands={'l':hand('l',(.20,-.44,.02),(-.1,-.8,-.5),(-.6,.5,-.5),(.8,.6,-.2)),'r':hand('r',(.02,-.46,-.06),(-.5,-.6,-.5),(-.5,.6,-.6),(.8,.5,-.2))},cl={'l':(4,16),'r':(4,22)})
    return keyed([(0,pose()),(.24,crouch),(.44,high),(.52,high),(.66,strike,1.4),(.80,follow),(.98,follow),(1.45,pose())],1.45)
def hit():
    back=pose(pp=A3(.02,.13,-.13),pD=ypr(16,-4,-4),cD=ypr(34,-8,-6),hD=ypr(10,-22,-10),feet=ft(r=((-.13,.27),-26)),hands={'l':hand('l',(.36,-.22,-.02),(.3,-.7,.4),(-.3,-.8,-.3),(1,.4,-.4)),'r':hand('r',(.40,.02,-.12),(.6,-.3,.2),(0,-.9,-.3),(.9,.6,-.3))},cl={'l':(12,6),'r':(16,-14)})
    return keyed([(0,pose()),(.09,back,.6),(.20,back),(.55,pose())],.55)
def kneel(d=0): # both knees down
    fe={}
    for s in 'lr': sg=1 if s=='l' else -1; a=A3(sg*.12,.42+.02*sg,.075); D=rx(148)@rz(sg*6-FYAW[s]); fe[s]=(a,D,-8,nrmz(A3(sg*.12,-1,-.35)))
    return fe
KN=lambda **k:pose(**{**dict(pp=A3(0,.06,-.47),feet=kneel()),**k})
SLUMP=dict(pp=A3(0,.20,-.63),pD=ypr(4,62,4),cD=ypr(12,96,6),hD=ypr(26,112,10),hands={'l':hand('l',(.30,-.10,.10),(.2,-.1,1),(0,-1,.1),(1,.1,.2)),'r':hand('r',(.24,-.13,.24),(.1,-.1,1),(0,-1,.1),(1,.1,.1))},cl={'l':(6,10),'r':(10,10)})
def death():
    jolt=pose(pp=A3(0,.10,-.12),cD=ypr(-10,2,5),hD=ypr(-12,-24,12),hands={'l':hand('l',(.38,-.05,-.10),(.5,-.3,-.3),(0,-.9,-.2),(.9,.6,-.3)),'r':hand('r',(.40,-.02,-.05),(.5,-.4,-.1),(0,-.9,-.2),(.9,.6,-.3))})
    kn=KN(cD=ypr(-4,20,3),hD=ypr(-6,34,8),pD=ypr(0,6)); 
    return keyed([(0,pose()),(.12,jolt,.7),(.30,jolt),(.72,kn,1.3),(.92,KN(cD=ypr(2,30,3),hD=ypr(4,46,8),pD=ypr(0,10))),(1.40,KN(**SLUMP),1.5),(1.7,KN(**SLUMP))],1.7)
def rise():
    up=KN(cD=ypr(-6,40,2),hD=ypr(-10,18,10),pD=ypr(0,14)); half=pose(pp=A3(0,.02,-.30),pD=ypr(-4,30),cD=ypr(-4,58),hD=ypr(4,30,12),feet=ft(l=((.115,-.16),8),r=((-.12,.24),-14,-30,0,.8)))
    tall=pose(pp=A3(0,.03,-.07),cD=ypr(0,8),hD=ypr(-2,-16,6),hands={'l':hand('l',(.33,-.14,-.26),(.3,-.5,-.6),(-.3,-.7,-.3),(.9,.6,-.4)),'r':hand('r',(.35,-.12,-.24),(.3,-.5,-.6),(-.3,-.7,-.3),(.9,.6,-.4))},cl={'l':(16,-6),'r':(18,-8)})
    return keyed([(0,KN(**SLUMP)),(.35,KN(**SLUMP)),(.95,up),(1.45,half),(1.95,tall),(2.15,tall),(2.6,pose())],2.6)
def clips():
    C={'Idle':(idle,3.2,True)}; f,T=shamble(); C['Walk']=(f,T,True); f,T=charge(); C['Run']=(f,T,True)
    for n,g in(('Rise',rise),('Lunge',lunge),('Hit',hit),('Death',death)): f,T=g(); C[n]=(f,T,False)
    return C
motion.clips=clips
def ground(P):
    pts=[P.X['foot_'+s]+P.D['foot_'+s]@(FT[s][k]*A3(1,1,0)-FT[s]['a']) for s in 'lr' for k in 'bt']+[P.X['calf_'+s]+P.D['calf_'+s]@A3(0,-.045,0) for s in 'lr']+[P.X['head']+P.D['head']@A3(0,-.10,.10)]+[bones and P.X['hand_'+s] for s in 'lr']; return min(p[2] for p in pts)
if __name__=='__main__':
    bpy.ops.wm.open_mainfile(filepath=S+'/out/husk_geo.blend'); o=motion.rigup(); o.name=o.data.name='Husk'; motion.bake(o)
    for n,(f,T,l) in clips().items(): print(n,T,'lowest point %.3f'%min(ground(solve_h(f(i/30))) for i in range(31)))
    if len(sys.argv)>1:
        import rnd; from PIL import Image
        c=rnd.setup((230,300),3); rows=(sys.argv[2].split(',') if len(sys.argv)>2 else ['Idle','Walk','Run','Rise','Lunge','Hit','Death']); im=Image.new('RGB',(8*230,len(rows)*300))
        for r,a in enumerate(rows):
            o.animation_data.action=bpy.data.actions[a]; e=clips()[a][1]*FPS
            for i in range(8): t=e*i/(8 if a in('Idle','Walk','Run') else 7); bpy.context.scene.frame_set(int(t),subframe=t%1); fn=S+'/out/ha.png'; rnd.shot(c,fn,(0,0,.85),6.6,48,14,85); im.paste(Image.open(fn).convert('RGB'),(i*230,r*300))
        im.save(S+'/out/ha_sheet.png')
    else:
        o.animation_data.action=bpy.data.actions['Idle']; bpy.context.scene.frame_set(0)
        bpy.ops.export_scene.gltf(filepath=S+'/out/husk.glb',export_animations=True,export_animation_mode='ACTIONS',export_force_sampling=True,export_optimize_animation_size=True,export_yup=True,export_vertex_color='ACTIVE',export_skins=True,export_influence_nb=4,export_frame_range=False,export_anim_single_armature=True)
