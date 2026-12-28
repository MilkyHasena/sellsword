# Plain underclothes and bare hands and feet: what he wears in a slot when nothing else is on.
from tailor import *
from outfit import finish
L_={'chest':[],'hands':[],'legs':[],'feet':[]}
def soften(p,f,k,a=.5):
    N=[set() for _ in p]
    for q in f:
        for i in range(len(q)): N[q[i]].add(q[i-1]); N[q[i-1]].add(q[i])
    N=[list(x) for x in N]; p=p.copy()
    for _ in range(k): p=p*(1-a)+a*np.array([p[x].mean(0) if x else p[i] for i,x in enumerate(N)])
    return p
fold=lambda p,a,s: np.array([a*(nz(x,s)+.6*nz(x,s*2.2,4)) for x in p])[:,None]
at=lambda x:armt(x,'l' if x[0]>0 else 'r') if abs(x[0])>.2 else 0
# a loose shirt with a tie at the neck, worn over the breeches
f=[q for q in T if .985<P[q].mean(0)[2]<1.585+LIFT and at(P[q].mean(0))<1.90]; p,f,w=compact(P,f,Wt); p=p+nrm(p,f)*np.array([.018+.010*sm(1.25,1.0,x[2])+.010*math.exp(-((at(x)-1.7)/.18)**2) for x in p])[:,None]; p,f,w=sub(p,f,w,2); p=soften(p,f,5); p=p+nrm(p,f)*fold(p,.011,13); SH=(p,f,w); L_['chest'].append(mk('shirt',p,f,w,'linen')); solid(PARTS['shirt'],.003,rim=True,off=0)

strip('sash',ring(bvh(SH[:2]),[0,.01,1.10],[0,0,1],72,off=.002,smooth=2),.034,.005,'strap',TS,{'pelvis':.8,'spine_01':.2}); L_['chest'].append(PARTS['sash'])
f=[q for q in T if .40<P[q].mean(0)[2]<1.15]; p,f,w=compact(P,f,Wt); p=p+nrm(p,f)*np.array([.013+.012*sm(.62,.45,x[2]) for x in p])[:,None]; p,f,w=sub(p,f,w,2); p=soften(p,f,4); p=p+nrm(p,f)*fold(p,.010,12); L_['legs'].append(mk('breeches',p,f,w,'linen')); solid(PARTS['breeches'],.003,rim=True,off=0)
f=pick('body',lambda c,q:handw[q].mean()>.42 or (abs(c[0])>.3 and armw[q].mean()>.6 and at(c)>1.70)); p,f,w=compact(P,f,Wt); L_['hands'].append(mk('bare_hands',p,f,w,'skin'))
f=pick('body',lambda c,q:c[2]<.50); p,f,w=compact(P,f,Wt); L_['feet'].append(mk('bare_feet',p,f,w,'skin'))
def shots(rnd,c):
    from PIL import Image
    from root import S
    V=[((0,0,.95),6,20,8),((0,0,.95),6,200,10)]
    for i,v in enumerate(V): rnd.shot(c,f'{S}/out/wv{i}.png',*v,85)
    im=Image.new('RGB',(1240,900)); [im.paste(Image.open(f'{S}/out/wv{i}.png').convert('RGB'),(620*i,0)) for i in range(2)]; im.save(S+'/out/look.png')
finish('linen',L_,1024,{},shots if len(sys.argv)>1 else None)
