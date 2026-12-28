from root import TOOLS
import numpy as np, gzip, json, os, glob
D=TOOLS+'/ext/mpfb2/src/mpfb/data'
def load_base():
    V=[];VT=[];F=[];FT=[];G=[];g=None
    for l in open(D+'/3dobjs/base.obj'):
        p=l.split()
        if not p: continue
        if p[0]=='v': V.append([float(x) for x in p[1:4]])
        elif p[0]=='vt': VT.append([float(x) for x in p[1:3]])
        elif p[0]=='g': g=p[1]
        elif p[0]=='f':
            a=[q.split('/') for q in p[1:]]
            F.append([int(q[0])-1 for q in a]); FT.append([int(q[1])-1 if len(q)>1 and q[1] else 0 for q in a]); G.append(g)
    return np.array(V),np.array(VT),F,FT,G
def target(name):
    out={}
    fn=f'{D}/targets/{name}.target.gz'
    idx=[];d=[]
    for l in gzip.open(fn,'rt'):
        if l.startswith('#') or not l.strip(): continue
        a=l.split(); idx.append(int(a[0])); d.append([float(x) for x in a[1:4]])
    return np.array(idx,int),np.array(d).reshape(-1,3)
TARGETS=[
 ('macrodetails/caucasian-male-young',.62),('macrodetails/caucasian-male-old',.38),
 ('macrodetails/universal-male-young-maxmuscle-averageweight',.55),
 ('macrodetails/universal-male-young-averagemuscle-averageweight',.25),
 ('macrodetails/universal-male-old-maxmuscle-averageweight',.20),
 ('macrodetails/height/male-young-maxmuscle-averageweight-maxheight',.18),
 ('macrodetails/proportions/male-young-maxmuscle-averageweight-idealproportions',.8),
]
def body(extra=()):
    V,VT,F,FT,G=load_base()
    for n,w in list(TARGETS)+list(extra):
        i,d=target(n); V[i]+=w*d
    P=np.stack([V[:,0],-V[:,2],V[:,1]],1)*.1
    gi=sorted({v for f,g in zip(F,G) if g=='joint-ground' for v in f})
    P[:,2]-=P[gi,2].mean()
    return P,VT,F,FT,G
def joints(P,F,G):
    J={}
    acc={}
    for f,g in zip(F,G):
        if g.startswith('joint-'): acc.setdefault(g,set()).update(f)
    return {k:P[sorted(v)].mean(0) for k,v in acc.items()}
