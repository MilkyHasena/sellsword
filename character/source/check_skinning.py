from root import S
import bpy,numpy as np
bpy.ops.wm.open_mainfile(filepath=S+'/out/geo.blend')
bad=[]
for o in bpy.data.objects:
    if o.type!='MESH': continue
    m=o.data; m.calc_loop_triangles(); p=np.array([v.co for v in m.vertices]); t=np.array([x.vertices for x in m.loop_triangles])
    par=list(range(len(p)))
    def fd(x):
        while par[x]!=x: par[x]=par[par[x]]; x=par[x]
        return x
    for a,b in np.array([e.vertices for e in m.edges]): par[fd(a)]=fd(b)
    # weld by position first (edge split)
    key={}
    for i,q in enumerate(np.round(p,6)):
        k=tuple(q); 
        if k in key: par[fd(i)]=fd(key[k])
        else: key[k]=i
    r=np.array([fd(i) for i in range(len(p))]); 
    c={k:p[r==k].mean(0) for k in set(r[:400] if o.name=='hair' else r)}
    neg=0;tot=0
    for k,cc in c.items():
        tt=t[r[t[:,0]]==k]; q=p[tt]-cc; v=np.einsum('ij,ij->i',q[:,0],np.cross(q[:,1],q[:,2])).sum()/6; tot+=1; neg+=v<0
    if neg: bad.append((o.name,int(neg),tot))
print('INVERTED',bad)
