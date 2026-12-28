# The shared pose solver and gaits. The mercenary's clips (character/source/clips.py) and the husk's (enemies/husk/source/clips.py) both use it.
# RIG names the skeleton file in the calling script's out folder. The caller sets motion.clips to its own list of clips before baking.
from root import S
import sys
import bpy,json,math,numpy as np
from mathutils import Matrix,Vector,Quaternion
R=json.load(open(S+'/out/'+__import__('os').environ.get('RIG','rig.json'))); J={k[6:]:np.array(v) for k,v in R['J'].items()}; JT=R['JT']; BD=R['BD']
nrmz=lambda v:v/(np.linalg.norm(v)+1e-12)
def rx(d): a=math.radians(d); c,s=math.cos(a),math.sin(a); return np.array([[1,0,0],[0,c,-s],[0,s,c]])
def ry(d): a=math.radians(d); c,s=math.cos(a),math.sin(a); return np.array([[c,0,s],[0,1,0],[-s,0,c]])
def rz(d): a=math.radians(d); c,s=math.cos(a),math.sin(a); return np.array([[c,-s,0],[s,c,0],[0,0,1]])
def rax(ax,d): return np.array(Matrix.Rotation(math.radians(d),3,Vector(ax)))
# rotation order helper: yaw, pitch(+fwd), roll(+ to char right side down)
def ypr(y,p,r=0): return rz(y)@rx(p)@ry(r)
def sm(a,b,x): t=min(1,max(0,(x-a)/(b-a))); return t*t*(3-2*t)
def slerp(A,B,t): q=Matrix(A).to_quaternion().slerp(Matrix(B).to_quaternion(),t); return np.array(q.to_matrix())
# ---- bones
bones={} # name:(parent,head,tail)
def cj(d): return J[d['cube_name'][6:]] if d.get('strategy')=='CUBE' else None
for b,d in BD.items():
    h=cj(d['head']); t=cj(d['tail']) if 'tail' in d else None
    bones[b]=[d.get('parent') or None,h,t if t is not None and np.linalg.norm(t-h)>.004 else None]
bones['Root']=[None,np.zeros(3),np.array([0,.2,0])]
for b,v in bones.items():
    if v[2] is None: ch=[c for c in bones if bones[c][0]==b]; v[2]=bones[ch[0]][1] if ch else v[1]+np.array([0,0,.05])
bones['head'][2]=J['head-2']
for s in 'lr': bones['foot_'+s][2]=bones['ball_'+s][1]; bones['ball_'+s][2]=J[s+'-foot-2']
def chain(pre,pts,par):
    for i in range(4): nm=f'{pre}_{i+1:02d}'; bones[nm]=[par if i==0 else f'{pre}_{i:02d}',np.array(pts[i]),np.array(pts[i+1])]
for n in('fl','sl','bl','kl','kr','br','sr','fr'): chain('coat_'+n,JT[n],'pelvis')
chain('scarf',JT['scarf'],'spine_03')
for n in('pouch_l','pouch_r','satchel'): bones[n]=['pelvis',np.array(JT[n][0]),np.array(JT[n][1])]
WM=np.array(JT['weapon']); bones['weapon']=['hand_r',WM[:3,3],WM[:3,3]+WM[:3,1]*.2]
order=[]; 
def visit(b):
    order.append(b); [visit(c) for c in bones if bones[c][0]==b]
visit('Root')
H={b:bones[b][1] for b in bones}
def make_arm():
    a=bpy.data.armatures.new('Mercenary'); o=bpy.data.objects.new('Mercenary',a); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active=o; bpy.ops.object.mode_set(mode='EDIT')
    for b in order:
        e=a.edit_bones.new(b); e.head=bones[b][1]; e.tail=bones[b][2]; e.roll=0
        if bones[b][0]: e.parent=a.edit_bones[bones[b][0]]
    bpy.ops.object.mode_set(mode='OBJECT')
    for p in o.pose.bones: p.rotation_mode='QUATERNION'
    return o
# ---- pose solve with global deltas
def F(d,h): d=nrmz(d); h=nrmz(h-d*(h@d)); return np.stack([d,h,np.cross(d,h)],1)
class Pose:
    def __init__(s): s.D={}; s.X={}
    def fk(s,b,D=None,pos=None):
        p=bones[b][0]
        s.X[b]=(s.X[p]+s.D[p]@(H[b]-H[p]) if p else np.zeros(3)) if pos is None else pos
        s.D[b]=(s.D[p] if p else np.eye(3)) if D is None else D
    def ik(s,a,b,c,tgt,pole,prest,Dc):
        p=bones[a][0]; s.X[a]=s.X[p]+s.D[p]@(H[a]-H[p]); A=s.X[a]; v=tgt-A; L=np.linalg.norm(v); l1=np.linalg.norm(H[b]-H[a]); l2=np.linalg.norm(H[c]-H[b]); mx=(l1+l2)*.9985
        s.over=max(getattr(s,'over',0),L-mx); L2=min(L,mx); L2=max(L2,abs(l1-l2)+.02); d=v/max(L,1e-6); x=(l1*l1-l2*l2+L2*L2)/(2*L2); y=math.sqrt(max(0,l1*l1-x*x)); po=nrmz(pole-d*(pole@d)); K=A+d*x+po*y; T=A+d*L2
        d1,d2=H[b]-H[a],H[c]-H[b]; hr=np.cross(d1,prest); hp=np.cross(d,po)
        s.D[a]=F(K-A,hp)@F(d1,hr).T; s.D[b]=F(T-K,hp)@F(d2,hr).T; s.X[b]=K; s.X[c]=T; s.D[c]=Dc
# hand frames (rest)
def hf(s):
    hr=J[s+'-hand']; m1=J[s+'-finger-3-1']; f=nrmz(m1-hr); ac=nrmz(J[s+'-finger-2-1']-J[s+'-finger-5-1']); p=nrmz(np.cross(f,ac)); 
    if (J[s+'-finger-3-3']-m1)@p<0: p=-p
    ac=nrmz(ac-f*(ac@f)); return f,p,ac
HF={s:hf(s) for s in 'lr'}
CURL={'r':dict(index=(38,46,28),middle=(62,72,40),ring=(66,74,42),pinky=(68,74,42),thumb=(18,22,24)),'l':dict(index=(34,48,30),middle=(40,52,34),ring=(46,54,34),pinky=(50,54,34),thumb=(6,14,14))}
def fingers(P,s):
    f,p,a=HF[s]; ax=np.cross(f,p)
    for n,c in CURL[s].items():
        acc=np.eye(3)
        for i,x in enumerate(c):
            b=f'{n}_0{i+1}_{s}'; d=nrmz(bones[b][2]-bones[b][1]); axis=nrmz(np.cross(d,p)) if n!='thumb' else nrmz(np.cross(d,p*.5-a*1.))
            acc=acc@rax(axis,x) if i else rax(axis,x); P.fk(b,P.D['hand_'+s]@acc)
def solve(q):
    old=dict(CURL); CURL.update({s:q[s+'curl'] for s in 'lr' if s+'curl' in q}) # a pose may open or close a hand
    try: return _solve(q)
    finally: CURL.update(old)
def _solve(q):
    """q: pelvis pos offset, pelvis D, chest D, head D, feet {l,r:(ankle pos,D foot,toe bend deg,knee pole)}, weapon pos/aimD, clav"""
    P=Pose(); P.fk('Root'); P.fk('pelvis',q['pD'],H['pelvis']+q['pp'])
    for b,t in(('spine_01',.28),('spine_02',.62),('spine_03',1.)): P.fk(b,slerp(q['pD'],q['cD'],t))
    P.fk('neck_01',slerp(q['cD'],q['hD'],.45)); P.fk('head',q['hD'])
    for s in 'lr':
        a,D,toe,pole=q['feet'][s]; P.ik('thigh_'+s,'calf_'+s,'foot_'+s,a,pole,np.array([0,-1.,0]),D); P.fk('ball_'+s,D@rx(-toe))
        cl=q.get('cl',{}).get(s,(0,0)); sg=1 if s=='l' else -1; P.fk('clavicle_'+s,q['cD']@ry(-sg*cl[0])@rz(sg*cl[1]*-1 if False else -sg*cl[1]))
    if 'rh' in q: # the right hand is empty too: the crossbow is on his back
        rh,ff,pp=q['rh']; f_,p_,_=HF['r']; ff=nrmz(ff); pp=nrmz(pp-ff*(pp@ff)); hD=np.stack([ff,pp,np.cross(ff,pp)],1)@np.stack([f_,p_,np.cross(f_,p_)],1).T; wD=hD@WM[:3,:3]; q['w']=(rh-hD@(H['hand_r']-WM[:3,3]),wD)
    wp,wD=q['w']; hD=wD@WM[:3,:3].T; hp=wp+hD@(H['hand_r']-WM[:3,3]); arm(P,'r',hp,hD,q.get('er',np.array([-.55,.25,-1.])))
    x,y,z=wD.T; lc=wp+x*q.get('lx',0)+y*.135+z*.020; f,p,a=HF['l']; ff=nrmz(y*.62+x*.70+z*.12); pp=nrmz(z*1.-ff*(z@ff)); T=np.stack([ff,pp,np.cross(ff,pp)],1)@np.stack([f,p,np.cross(f,p)],1).T
    lh=lc-T@(f*.075+p*.030)
    if 'lh' in q: # the left hand has let go of the stock
        lh,ff,pp=q['lh']; ff=nrmz(ff); pp=nrmz(pp-ff*(pp@ff)); T=np.stack([ff,pp,np.cross(ff,pp)],1)@np.stack([f,p,np.cross(f,p)],1).T
    arm(P,'l',lh,T,q.get('el',np.array([.55,.15,-1.])))
    P.fk('weapon',hD)
    for b in order:
        if b not in P.D: P.fk(b)
    return P
def arm(P,s,hp,hD,pole):
    sh,el,ha=J[s+'-shoulder'],J[s+'-elbow'],J[s+'-hand']; ax=nrmz(ha-sh); pr=nrmz((el-sh)-ax*((el-sh)@ax)); P.ik('upperarm_'+s,'lowerarm_'+s,'hand_'+s,hp,P.D['spine_03']@pole,pr,hD)
    d=nrmz(ha-el); rel=Matrix(P.D['lowerarm_'+s].T@hD).to_quaternion(); v=np.array([rel.x,rel.y,rel.z])@d; tw=2*math.degrees(math.atan2(v,rel.w)); tw=(tw+180)%360-180
    P.D['lowerarm_'+s]=P.D['lowerarm_'+s]@rax(d,tw*.55); fingers(P,s)
# ---- weapon default
def wep(P0c,aim=(0,-1,0),roll=0):
    y=nrmz(np.array(aim,float)); z=nrmz(np.array([0,0,1.])-y*y[2]); x=np.cross(y,z); D=np.stack([x,y,z],1); return D@ry(roll)
FT={s:dict(a=J[s+'-ankle'],b=J[s+'-foot-1'],t=J[s+'-foot-2']) for s in 'lr'}
FYAW={s:math.degrees(math.atan2((FT[s]['t']-FT[s]['a'])[0],-(FT[s]['t']-FT[s]['a'])[1])) for s in 'lr'}
def foot(s,xy,yaw,pitch=0,lift=0,toe=0):
    """xy: ankle ground pos when flat; yaw heading; pitch +toe up (pivot heel) / -heel up (pivot ball)"""
    D0=rz(yaw-FYAW[s]); a=np.array([xy[0],xy[1],FT[s]['a'][2]+lift]); hd=rz(yaw)@np.array([0,-1.,0]); ax=np.cross(hd,[0,0,1.])  # char right axis
    Dp=rax(nrmz(ax),pitch); 
    if pitch>=0: pv=a-hd*.055+np.array([0,0,-FT[s]['a'][2]])
    else: pv=a+D0@(FT[s]['b']-FT[s]['a']); 
    return pv+Dp@(a-pv),Dp@D0,(-pitch if pitch<0 else 0)*toe,hd
CH=np.array([0,0,1.]); 
STAND=-.052
def chestpos(pp,pD,cD): # approx spine_03 pos
    X=H['pelvis']+pp; prev='pelvis'
    D=pD
    for b,t in(('spine_01',.28),('spine_02',.62),('spine_03',1.)): X=X+D@(H[b]-H[prev]); D=slerp(pD,cD,t); prev=b
    return X
WOFF=np.array([-.085,-.375,.105]) # weapon from spine_03
CB=-16 # chest base yaw
def hipyaw(phi): # deg, + left
    a=abs(phi); g=1 if phi>=0 else -1
    return g*(a*.42 if a<=91 else -(180-a)*.62)
WALK={} 
def params(phi):
    c=math.cos(math.radians(phi)); f=max(c,0); b=max(-c,0); s2=math.sin(math.radians(phi))**2
    v=1.55+.35*f-.10*b; T=.80+.13*f+.06*b; return v,T
def walk(phi):
    v,T=params(phi); psi=hipyaw(phi); d=rz(phi)@np.array([0,-1.,0]); ds=.61; ST=v*T*ds; rel=math.cos(math.radians(phi-psi)); lat=rz(psi)@np.array([1.,0,0]); hd=rz(psi)@np.array([0,-1.,0]); fw=max(rel,0); bk=max(-rel,0)
    def f(t):
        t=t%1; w=2*math.pi; feet={}
        for s,o in(('l',0.),('r',.5)):
            u=(t+o)%1; sg=1 if s=='l' else -1; base=lat*sg*.092-hd*.015
            if u<ds:
                k=u/ds; al=.5-k; lift=0
                pit=(24*fw)*(1-sm(0,.17,k))-(24*bk)*(1-sm(0,.22,k))-(50*fw)*sm(.55,1.0,k)**1.35+(13*bk)*sm(.75,1,k)-7*(1-fw-bk)*sm(.7,1,k)
            else:
                k=(u-ds)/(1-ds); m=-(1-ds)/ds*.75; h00=2*k**3-3*k*k+1; h10=k**3-2*k*k+k; h01=-2*k**3+3*k*k; h11=k**3-k*k; al=h00*-.5+h10*m+h01*.5+h11*m
                lift=(.058+.030*bk+.035*(1-fw-bk))*math.sin(math.pi*k**.85)**1.25
                e=24*fw-24*bk; st=-50*fw+13*bk-7*(1-fw-bk); pit=st+(e-st)*sm(0,.78,k)-10*fw*math.sin(math.pi*min(1,k*1.6))*(k<.625)
            xy=base+d*al*ST
            sp=0
            # slight outward circumduction in swing
            if u>=ds: xy=xy+lat*sg*.018*math.sin(math.pi*k)
            a=foot(s,xy,psi*1.0+sg*7,pit,lift,toe=.80); pole=nrmz(a[3]+lat*sg*.10); feet[s]=(a[0],a[1],a[2],pole)
        ph=w*t; # left contact at 0
        bob=-math.cos(2*(ph-w*.055)); imp=math.sin(2*ph+.4)
        sway=math.sin(ph-w*.03+.35) # + toward left foot during its stance (centre t=.3)
        sway=math.cos(w*(t-.30))
        pp=np.array([0,0,STAND-.020+.019*bob])+lat*.021*sway-d*.010*math.sin(2*ph+.9)-hd*.0+d*.012
        py=psi+ -8.*rel*math.cos(ph)*1.0; pr=3.2*math.cos(w*(t-.24)); pD=rz(py)@rx(5.5*fw+1.5*(1-fw)-2*bk+1.4*math.sin(2*ph+.6))@ry(pr*-1)
        cy=CB+.10*psi+4.5*rel*math.cos(ph-.35); cD=rz(cy)@rx(8.5-3.5*bk+1.9*math.sin(2*ph-.2))@ry(1.9*math.cos(w*(t-.30)-.5)+3*math.sin(math.radians(phi))*-.6)
        hD=ypr(-1+1.3*math.cos(ph-.5)+.05*psi,5+1.0*math.sin(2*ph-.7),.8*math.cos(w*(t-.3)-.7))
        c=chestpos(pp,pD,cD); lag=-math.cos(2*(ph-w*.055)-.9)
        wp=c+WOFF+np.array([.011*math.cos(w*(t-.30)-.9)+.012*math.sin(math.radians(cy-CB)),.010*math.sin(2*ph-.3),-.022+.010*lag*1.]); wD=wep(None,(.030*math.cos(ph-.7),-1,-.07-.030*lag),1.8*math.cos(ph-.6))
        return dict(pp=pp,pD=pD,cD=cD,hD=hD,feet=feet,w=(wp,wD),cl={'l':(1+1.8*lag*-1,8),'r':(1-1.8*lag,-4)})
    return f,T,v
# ---- jog (eight ways, still facing the aim) and sprint (forward only): both feet leave the ground between steps
def jparams(phi):
    c=math.cos(math.radians(phi)); f=max(c,0); b=max(-c,0); return 2.9+.6*f-.4*b,.64+.06*f+.02*b,.48-.06*f
SPRINT=(5.8,.56,.30)
def run(phi,spr=0):
    v,T,ds=SPRINT if spr else jparams(phi); a_=abs(phi); g_=1 if phi>=0 else -1; psi=g_*(a_*.50 if a_<=91 else -(180-a_)*.62); d=rz(phi)@np.array([0,-1.,0]); ST=v*T*ds
    rel=math.cos(math.radians(phi-psi)); lat=rz(psi)@np.array([1.,0,0]); hd=rz(psi)@np.array([0,-1.,0]); fw=max(rel,0)**1.5; bk=max(-rel,0); sd=max(0,1-fw-bk); w=2*math.pi; mid=ds/2
    lift_=(.34 if spr else .17)*fw+.105*bk+.10*sd; kick=(40 if spr else 30)*fw; off_=-60*fw+16*bk-14*sd; on_=5*fw-22*bk; wid=.060 if spr else .078
    def f(t):
        t=t%1; feet={}
        for s,o in(('l',0.),('r',.5)):
            u=(t+o)%1; sg=1 if s=='l' else -1; base=lat*sg*wid-hd*.015
            if u<ds:
                k=u/ds; al=.5-k; lift=0; pit=on_*(1-sm(0,.22,k))+off_*sm(.45,1,k)**1.25
            else:
                k=(u-ds)/(1-ds); m=-(1-ds)/ds*.62; al=(2*k**3-3*k*k+1)*-.5+(k**3-2*k*k+k)*m+(-2*k**3+3*k*k)*.5+(k**3-k*k)*m
                lift=lift_*math.sin(math.pi*k**.80)**1.3; pit=off_+(on_-off_)*sm(.22,.92,k)-kick*math.sin(math.pi*min(1,k*1.9))*(k<.527)
            xy=base+d*(al*ST-(.05 if spr else .03)*fw)
            if u>=ds: xy=xy+lat*sg*.02*math.sin(math.pi*k)*(1-fw)
            a=foot(s,xy,psi+sg*(3 if spr else 5),pit,lift,toe=.75); feet[s]=(a[0],a[1],a[2],nrmz(a[3]+lat*sg*.08))
        ph=w*t; bob=-math.cos(2*w*(t-mid)); st_=math.cos(w*(t-mid)) # + while the left foot carries him
        amp=.040 if spr else .030; low=-.082 if spr else -.098
        pp=np.array([0,0,low+amp*bob])+lat*.014*st_+d*(.05 if spr else .02)*fw
        py=psi-(13 if spr else 9)*rel*math.cos(ph-.15); pD=rz(py)@rx((13 if spr else 8)*fw+3*sd-3*bk+1.8*math.sin(2*w*(t-mid)))@ry(-2.6*st_)
        if spr:
            cy=-3+15*math.cos(ph-.25); cD=rz(cy)@rx(21+2.0*math.sin(2*w*(t-mid)-.4))@ry(2.0*st_); hD=ypr(1.5*math.cos(ph-.4),9+1.2*math.sin(2*w*(t-mid)-.8),.6*st_); c=chestpos(pp,pD,cD); C=rz(cy*.75)@rx(10)
            s_=-math.cos(ph-.15); k=.5+.5*s_ # left arm: back when the left foot lands
            hp=np.array([.255,.13,-.265])*(1-k)+np.array([.105,-.345,.015])*k+np.array([.03,0,-.03])*math.sin(math.pi*k); ff=np.array([.05,-.62,-.78])*(1-k)+np.array([-.28,-.66,.70])*k
            kr=1-k; wo=np.array([-.275,.015,-.285])*(1-kr)+np.array([-.205,-.200,-.165])*kr # the crossbow swings low in the right hand
            wD=C@wep(None,(.20+.16*kr,-1,-.62+.34*kr),-14); wp=c+C@wo
            return dict(pp=pp,pD=pD,cD=cD,hD=hD,feet=feet,w=(wp,wD),cl={'l':(1,6+10*k),'r':(1,-6+10*kr)},lh=(c+C@hp,C@ff,C@np.array([-1.,.1,-.05])),el=np.array([.50,.85,-.45]),er=np.array([-.62,.9,-.55]))
        cy=CB+.12*psi+7*rel*math.cos(ph-.3); lag=math.cos(2*w*(t-mid)-.7); cD=rz(cy)@rx(13*fw+7*sd+3*bk+2.2*math.sin(2*w*(t-mid)-.3))@ry(2.2*st_-3.5*math.sin(math.radians(phi))); hD=ypr(-1+1.8*math.cos(ph-.45)+.05*psi,6+1.4*math.sin(2*w*(t-mid)-.8),.9*st_)
        c=chestpos(pp,pD,cD); wp=c+WOFF+np.array([.020*math.cos(ph-.5)+.012*math.sin(math.radians(cy-CB))+.015,.05+.014*math.sin(2*ph-.3),-.085+.018*lag]); wD=wep(None,(.13+.055*math.cos(ph-.6),-1,-.26+.045*lag),5+3*math.cos(ph-.5))
        return dict(pp=pp,pD=pD,cD=cD,hD=hD,feet=feet,w=(wp,wD),cl={'l':(1-2.5*lag,8),'r':(1-2.5*lag,-4)})
    return f,T,v
DIRS=[('F',0),('FL',45),('L',90),('BL',135),('B',180),('BR',-135),('R',-90),('FR',-45)]
FPS=60
def bake(o,only=None):
    RB={b:np.array(o.data.bones[b].matrix_local.to_3x3()) for b in order}; o.animation_data_create(); rep={}
    skip=set(b for b in order if b.startswith(('coat','scarf','pouch','satchel')) or b in('weapon','Root'))
    for n,(f,T,loop) in clips().items():
        if only and n not in only: continue
        N=max(8,round(T*FPS)) if n!='Idle' else 60; act=bpy.data.actions.new(n); act.use_fake_user=True; o.animation_data.action=act
        keys={b:[] for b in order if b not in skip}; pos=[]; over=0
        for i in range(N+1):
            t=i/N; P=solve(f(t)); over=max(over,P.over)
            for b in keys:
                p=bones[b][0]; L=RB[b].T@P.D[p].T@P.D[b]@RB[b]; q=Matrix(L).to_quaternion()
                if keys[b] and keys[b][-1].dot(q)<0: q.negate()
                keys[b].append(q)
            pos.append(RB['pelvis'].T@(P.X['pelvis']-H['pelvis']))
        rep[n]=round(over,3); tm=np.arange(N+1)*(T*FPS/N)+0.
        def fc(path,idx,vals):
            c=act.fcurve_ensure_for_datablock(o,path,index=idx); c.keyframe_points.add(N+1); c.keyframe_points.foreach_set('co',np.stack([tm,vals],1).ravel()); [setattr(k,'interpolation','LINEAR') for k in c.keyframe_points]; c.update()
        for b,q in keys.items():
            for i in range(4): fc(f'pose.bones["{b}"].rotation_quaternion',i,[x[i] for x in q])
        for i in range(3): fc('pose.bones["pelvis"].location',i,[x[i] for x in pos])
    print('IK overreach (m):',rep); return o
def rigup():
    o=make_arm()
    for m in bpy.data.objects:
        if m.type=='MESH': m.parent=o; x=m.modifiers.new('Armature','ARMATURE'); x.object=o
    bpy.context.scene.render.fps=FPS; return o
