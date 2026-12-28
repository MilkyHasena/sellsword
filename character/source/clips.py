# The mercenary's own clips: idle, turns and the dodge roll. Walk, jog and sprint come from the shared gaits in tools/blender/motion.py.
# Preview some: python make.py run character/source/clips.py Jog_F,Sprint 8 -65 8   (clips, pictures per clip, camera angle, height)
from root import S
import sys,motion
from motion import *
def idle(t):
    w=2*math.pi; b=math.sin(w*2*t); sw=math.sin(w*t); pp=np.array([.012*sw-.006,.012,STAND-.012+.0045*math.sin(w*2*t-.5)]); pD=ypr(-14+1.2*sw,4,-.8*sw); cD=ypr(CB-1+1.*sw,6.5-1.5*b,.7*sw); hD=ypr(-1+1.5*math.sin(w*t+.8),4-.8*b,1.*sw)
    c=chestpos(pp,pD,cD); wp=c+WOFF+np.array([.004*sw,.004*b,.0055*math.sin(w*2*t-.4)-.03]); wD=wep(None,(.012*sw,-1,-.075+.012*b),0)
    return dict(pp=pp,pD=pD,cD=cD,hD=hD,feet={'l':foot('l',(.125,-.155),6),'r':foot('r',(-.135,.150),-34)},w=(wp,wD),cl={'l':(1+1.2*b,8),'r':(1+1.2*b,-4)})
def turn(sgn,ang=90,T=.8):
    y0=idle(0)
    def yaw(t): return sgn*ang*sm(.04,.86,t)
    first='l' if sgn>0 else 'r'
    def f(t):
        q=idle(0); y=yaw(t); U=rz(-y); feet={}
        home={'l':((.125,-.155),6),'r':((-.135,.150),-34)}
        for s,(xy,yw) in home.items():
            a,b=(.06,.50) if s==first else (.44,.90); k=sm(a,b,t); p0=np.array([*xy,0]); p1=rz(sgn*ang)@p0; w0=yw; pw=p0+(p1-p0)*k; pw=pw*(1+.10*math.sin(math.pi*k)); W=yw+sgn*ang*k
            p=U@pw; kk=min(1,max(0,(t-a)/(b-a))); a_=foot(s,p,W-y,-16*math.sin(math.pi*min(1,kk*1.4))*(kk<.714),.07*math.sin(math.pi*kk),.8); feet[s]=a_
        lead=sgn*13*math.sin(math.pi*sm(0,.9,t)); dip=-.030*math.sin(math.pi*t)
        k1,k2=[math.sin(math.pi*min(1,max(0,(t-a)/.45))) for a in(.05,.45)]; sd=(-1 if first=='l' else 1)
        q['pp']=q['pp']+np.array([sd*.03*(k1-k2),0,dip]); q['pD']=rz(-lead*.55)@q['pD']; q['cD']=rz(lead*.5)@q['cD']@rx(2*math.sin(math.pi*t)); q['hD']=rz(lead*1.2)@q['hD']; c=chestpos(q['pp'],q['pD'],q['cD']); wD=rz(lead*.4)@wep(None,(0,-1,-.075-.05*math.sin(math.pi*t))); q['w']=(c+rz(lead*.4)@WOFF+np.array([0,0,-.03-.015*math.sin(math.pi*t)]),wD); q['feet']=feet; return q
    return f,T
def roll(T=.86):
    ax=nrmz(np.array([1.,.20,-.10]))
    def f(t):
        th=360*(sm(.10,.74,t)*.86+.14*sm(.05,.84,t)); tk=sm(.10,.28,t)*(1-sm(.60,.80,t)); cr=sm(0,.16,t)*(1-sm(.72,1,t)); I=idle(0)
        Rr=rax(ax,th); mid=Rr
        pD=Rr@slerp(I['pD'],rx(14),max(tk,cr*.6)); cD=Rr@slerp(I['cD'],rx(74),tk)@rx(16*cr*(1-tk)); hD=Rr@slerp(I['hD'],rx(118),tk)
        pp=I['pp']+np.array([0,0,-.40*cr])
        feet={}; X=H['pelvis']+pp
        for s in 'lr':
            sg=1 if s=='l' else -1; g0=foot(s,(.125,-.155) if s=='l' else (-.135,.150),6 if s=='l' else -34); hip=X+pD@(H['thigh_'+s]-H['pelvis']); ta=hip+pD@(np.array([sg*.035,-.17-(.05 if s=='l' else 0),-.36])); tD=pD@rz(sg*6-FYAW[s])@rax(np.array([1.,0,0]),28)
            k=sm(.06,.24,t)*(1-sm(.62,.76,t)); a=g0[0]*(1-k)+ta*k; feet[s]=[a,slerp(g0[1],tD,k),14*k,nrmz(g0[3]*(1-k)+(pD@np.array([sg*.28,-1.,.15]))*k)]
        c=chestpos(pp,pD,cD); k=max(tk,0); w0=wep(None,(0,-1,-.075)); w1=cD@wep(None,(.35,-.75,-.55)); wp=(c+I['w'][0]-chestpos(I['pp'],I['pD'],I['cD']))*(1-k)+(c+cD@np.array([-.10,-.29,.03]))*k; wD=slerp(w0,w1,k)
        q=dict(pp=pp,pD=pD,cD=cD,hD=hD,feet={s:tuple(v) for s,v in feet.items()},w=(wp,wD),cl={'l':(0,8+14*k),'r':(0,-4+14*k)},er=np.array([-.8,.2,-.7]),el=np.array([.8,.1,-.7]))
        # ground contact
        P=solve(q); pts=[P.X['head']+P.D['head']@np.array(o) for o in([0,0,.17],[0,.09,.10])]+[P.X['spine_03']+P.D['spine_03']@np.array(o) for o in([0,.13,.20],[.17,.09,.20],[-.17,.09,.20],[0,.12,0])]+[P.X['pelvis']+P.D['pelvis']@np.array(o) for o in([0,.16,.02],[0,.14,-.12])]+[P.X['calf_'+s]+P.D['calf_'+s]@np.array([0,-.07,0]) for s in 'lr']+[P.X['lowerarm_'+s] for s in 'lr']
        fz=[P.X['foot_'+s]+P.D['foot_'+s]@(np.array(o)-FT[s]['a']) for s in 'lr' for o in(FT[s]['t']*[1,1,0],FT[s]['a']*[1,1,0]+[0,.06,0])]
        lo=min(p[2] for p in pts+fz); g=sm(.12,.26,t)*(1-sm(.70,.84,t)); dz=-lo*g+ (max(0,-lo)*(1-g)); 
        q['pp']=q['pp']+np.array([0,0,dz]); q['w']=(q['w'][0]+np.array([0,0,dz]),wD)
        for s in 'lr': a=list(q['feet'][s]); k=sm(.06,.24,t)*(1-sm(.62,.76,t)); a[0]=a[0]+np.array([0,0,dz*k]); q['feet'][s]=tuple(a)
        return q
    return f,T
# ---- casting: the left hand lets go of the stock, draws back while the fire gathers, throws, and settles. The crossbow drops to his side.
# Only the arms of this clip are used (rig.js lays them over whatever his legs are doing), so the body keeps the idle pose.
CAST=(.66,.28) # length, and the moment the fire leaves the hand: the same numbers are in character/export/clips.js
def cast():
    T,rel=CAST; k0=dict(p=(.27,-.10,-.20),f=(-.10,-.80,.35),n=(-.55,.0,.85),e=(.75,.75,-.35),o=.35); A=[
      (0,k0),(.10,dict(p=(.34,.02,.02),f=(-.10,-.55,.80),n=(-.55,-.35,.55),e=(.85,.70,-.25),o=.8)),
      (rel-.06,dict(p=(.33,.11,.20),f=(-.05,-.35,.95),n=(-.35,-.80,.30),e=(.95,.55,-.15),o=1.)),
      (rel+.03,dict(p=(.10,-.60,.27),f=(.05,-.30,.95),n=(-.05,-1.,-.15),e=(.70,.35,-.55),o=1.)),
      (rel+.13,dict(p=(.10,-.61,.23),f=(.05,-.42,.90),n=(-.05,-1.,-.30),e=(.70,.35,-.55),o=1.)),
      (T,dict(p=(.20,-.34,-.14),f=(-.20,-.90,.10),n=(-.45,-.25,.70),e=(.65,.45,-.70),o=.4))]
    OPEN=dict(index=(6,12,10),middle=(10,14,10),ring=(14,18,12),pinky=(16,20,14),thumb=(-6,6,6)); SHUT=dict(CURL['l'])
    def f(t):
        x=t*T; i=max(0,min(len(A)-2,sum(1 for a in A if a[0]<=x)-1)); (a,p),(b,q_)=A[i],A[i+1]; k=min(1,max(0,(x-a)/(b-a))); k=k**2.0 if i==2 else k*k*(3-2*k)
        g={n:np.array(p[n],float)*(1-k)+np.array(q_[n],float)*k for n in p}; q=idle(0); C=q['cD']; c=chestpos(q['pp'],q['pD'],C); lo=sm(0,.12,x)*(1-sm(T-.20,T,x))
        q['lh']=(c+C@g['p'],C@g['f'],C@g['n']); q['el']=g['e']; o=float(g['o']); q['lcurl']={n:tuple(s*(1-o)+w*o for s,w in zip(SHUT[n],OPEN[n])) for n in SHUT}
        q['w']=(q['w'][0]+np.array([-.075,.13,-.12])*lo,wep(None,(.22*lo,-1,-.075-.52*lo),-8*lo)); q['er']=np.array([-.62,.55*lo+.25*(1-lo),-.9]); q['cl']={'l':(1+6*o,8+10*sm(rel-.06,rel+.03,x)*(1-sm(rel+.13,T,x))),'r':(1,-4)}; return q
    return f,T
# ---- the fall: struck back, down on his knees, and forward onto his hands
def death(T=1.75):
    def feet(l,r): return {'l':l,'r':r}
    st=lambda **k:{**idle(0),**k}; I=idle(0)
    def kn(s): sg=1 if s=='l' else -1; return (np.array([sg*.13,.43+.03*sg,.085]),rx(146)@rz(sg*6-FYAW[s]),-8,nrmz(np.array([sg*.16,-1.,-.35])))
    K=feet(kn('l'),kn('r')); down=dict(lcurl=dict(index=(6,14,10),middle=(6,14,10),ring=(8,16,12),pinky=(10,18,12),thumb=(0,8,8)))
    A=[(0,st()),(.13,st(pp=I['pp']+np.array([0,.09,-.03]),cD=ypr(CB+14,-9,5),hD=ypr(8,-20,8),w=(I['w'][0]+np.array([.02,.13,.10]),wep(None,(.15,-1,.25),-12)))),
      (.30,st(pp=np.array([.02,.10,-.13]),pD=ypr(-10,2),cD=ypr(CB+8,8,4),hD=ypr(4,6,8),feet=feet(foot('l',(.13,-.10),8,-14,0,.8),foot('r',(-.14,.26),-24,-34,0,.8)),w=(I['w'][0]+np.array([-.05,.12,-.12]),wep(None,(.25,-1,-.35),-14)))),
      (.62,st(pp=np.array([.0,.06,-.475]),pD=ypr(-3,5),cD=ypr(-6,16,3),hD=ypr(0,30,7),feet=K,w=(np.array([-.24,-.30,.62]),wep(None,(.30,-1,-.55),-18)))),
      (.80,st(pp=np.array([.0,.07,-.485]),pD=ypr(-2,8),cD=ypr(-4,24,3),hD=ypr(3,44,8),feet=K,w=(np.array([-.25,-.33,.55]),wep(None,(.32,-1,-.55),-18)))),
      (1.20,st(pp=np.array([.0,.17,-.60]),pD=ypr(2,52,2),cD=ypr(6,86,4),hD=ypr(14,104,10),feet=K,w=(np.array([-.27,-.50,.16]),wep(None,(.38,-1,-.03),-6)))),
      (1.34,st(pp=np.array([.0,.18,-.625]),pD=ypr(3,57,2),cD=ypr(8,93,5),hD=ypr(18,112,12),feet=K,w=(np.array([-.27,-.51,.13]),wep(None,(.40,-1,.0),-4)))),
      (T,st(pp=np.array([.0,.18,-.618]),pD=ypr(3,56,2),cD=ypr(8,91,5),hD=ypr(18,110,12),feet=K,w=(np.array([-.27,-.51,.13]),wep(None,(.40,-1,.0),-4))))]
    G=[None]*len(A); fall=(np.array([.26,-.56,.075]),np.array([-.15,-1.,-.05]),np.array([-.1,.05,-1.])); air=(np.array([.38,-.30,1.02]),np.array([.2,-.8,.3]),np.array([-.4,-.2,-.9]))
    LH=[None,None,air,(np.array([.30,-.34,.62]),np.array([.0,-.8,-.5]),np.array([-.5,.1,-.8])),(np.array([.30,-.38,.50]),np.array([.0,-.8,-.5]),np.array([-.4,.1,-.9])),fall,fall,fall]
    def f(t):
        x=t*T; i=max(0,min(len(A)-2,sum(1 for a in A if a[0]<=x)-1)); (a,p),(b,r)=A[i],A[i+1]; k=min(1,max(0,(x-a)/(b-a))); k={0:1-(1-k)**2,2:k**1.6,4:k**1.9}.get(i,k*k*(3-2*k)); L=lambda u,v:u+(v-u)*k
        q=dict(pp=L(p['pp'],r['pp']),feet={},cl={'l':(1+5*sm(.3,1.2,x),8),'r':(1,-4+8*sm(.3,1.2,x))},er=np.array([-.8,.25,-.35]),el=np.array([.85,.2,-.35]))
        for m in('pD','cD','hD'): q[m]=slerp(p[m],r[m],k)
        for s in 'lr': u,v=p['feet'][s],r['feet'][s]; mv=np.linalg.norm((u[0]-v[0])[:2]); q['feet'][s]=(L(u[0],v[0])+np.array([0,0,min(.07,mv*.3)*math.sin(math.pi*k)]),slerp(u[1],v[1],k),L(u[2],v[2]),nrmz(L(u[3],v[3])))
        q['w']=(L(p['w'][0],r['w'][0]),slerp(p['w'][1],r['w'][1],k)); u,v=LH[i],LH[i+1]
        if u is not None or v is not None:
            if u is None: P=solve(dict(p)); u=(P.X['hand_l'],*[P.D['hand_l']@h for h in HF['l'][:2]])
            q['lh']=tuple(L(g,h) for g,h in zip(u,v)); q['lcurl']=down['lcurl'] if x>.3 else CURL['l']
        return q
    return f,T
def clips():
    C={'Idle':(idle,4.0,True)}
    for n,p in DIRS: f,T,v=walk(p); C['Walk_'+n]=(f,T,True)
    for n,p in DIRS: f,T,v=run(p); C['Jog_'+n]=(f,T,True)
    f,T,v=run(0,1); C['Sprint']=(f,T,True)
    for n,g in(('Turn_L90',1),('Turn_R90',-1)): f,T=turn(g); C[n]=(f,T,False)
    f,T=roll(); C['Dodge_Roll']=(f,T,False); f,T=cast(); C['Cast_Fire']=(f,T,False); f,T=death(); C['Death']=(f,T,False); return C
motion.clips=clips
if __name__=='__main__':
    import rnd
    bpy.ops.wm.open_mainfile(filepath=S+'/out/packed.blend'); o=rigup(); want=sys.argv[1].split(','); bake(o,want)
    c=rnd.setup((300,420),5); sh=[]
    n=int(sys.argv[2]); az=float(sys.argv[3]); el=float(sys.argv[4])
    from PIL import Image
    for a in want:
        act=bpy.data.actions[a]; o.animation_data.action=act; e=act.frame_range[1]; loop=not a.startswith(('Turn','Dodge','Cast','Death'))
        for i in range(n): 
            t=e*i/(n if loop else n-1); bpy.context.scene.frame_set(int(t),subframe=t%1); fn=f'{S}/out/an_{a}_{i}.png'; rnd.shot(c,fn,(0,0,.88),6.4,az,el,85); sh.append(fn)
    W=n; H_=len(want); im=Image.new('RGB',(300*W,420*H_)); [im.paste(Image.open(f),(300*(i%W),420*(i//W))) for i,f in enumerate(sh)]; im.save(S+'/out/an.png')
