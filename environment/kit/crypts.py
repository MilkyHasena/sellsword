from root import S
# The second level: the crypts. It uses the same kit as world.py, adds its own pieces, and stands far to the east of the ruins,
# so that walking, shooting and finding a way work the same in both.
_w=open(S+'/world.py').read(); _h,_r=_w.split('# ================= the plan'); _t=_r[_r.index('# ================= meshes'):]; exec(_h)
OX,OZ=90,9 # where local 0,0 lies in the world
NEW=[]
G['bone']=bmesh.new(); G['water']=bmesh.new() if 'water' not in G else G['water']
_piece=piece
def piece(name,fn,cols=()): NEW.append(name); _piece(name,fn,cols)
random.seed(41)
def skull(M,r=.105):
    b=bmesh.new(); bmesh.ops.create_icosphere(b,subdivisions=2,radius=1); o=U(0,99)
    for v in b.verts:
        x,y,z=v.co; f=max(0,-y); z2=z*(.92 if z>0 else .78); jaw=max(0,-z-.25)*f; eye=sum(math.exp(-(((x-sg*.36)/.20)**2+((z-.02)/.19)**2)) for sg in(-1,1))*f; nose=math.exp(-((x/.12)**2+((z+.30)/.14)**2))*f
        v.co=Vector((x*(.80-.16*jaw),y*(1.0)-.10*jaw+.36*eye+.16*nose,z2))*r
    add('bone',b,M)
    for sg in(-1,1): e=bmesh.new(); bmesh.ops.create_icosphere(e,subdivisions=1,radius=r*.23); add('iron',e,M@T((sg*r*.34,-r*.66,r*.02)))
    e=bmesh.new(); bmesh.ops.create_icosphere(e,subdivisions=1,radius=r*.13); add('iron',e,M@T((0,-r*.80,-r*.30)))
def bone(M,l=.38):
    b=bmesh.new(); bmesh.ops.create_cone(b,segments=6,radius1=.020,radius2=.018,depth=l,cap_ends=True); add('bone',b,M)
    for e in(-1,1):
        for sx in(-1,1): b=bmesh.new(); bmesh.ops.create_icosphere(b,subdivisions=1,radius=.028); add('bone',b,M@T((sx*.018,0,e*l/2)))
def niches(seed): # a wall with three rows of shelves cut into it, filled with the dead
    random.seed(seed); cells=[(-1.25,.72),(0,.72),(1.25,.72),(-1.25,1.62),(0,1.62),(1.25,1.62),(-1.25,2.52),(0,2.52),(1.25,2.52)]
    block(4.0,.30,3.9,T((0,.24,1.95)),.03,1,.012)
    for x in(-1.92,-.625,.625,1.92): 
        for k in range(7): block(.30 if abs(x)>1 else .28,.62,.53,T((x,U(-.015,.015),.27+k*.545)),.03,1,.012)
    for z in(.22,1.17,2.07,2.97): block(3.95,.60,.17,T((0,U(-.01,.01),z)),.025,2,.01)
    block(4.0,.70,.42,T((0,0,3.62)),.04,2,.014); block(4.0,.66,.20,T((0,0,.10)),.03,2,.012)
    for cx,cz in cells:
        if random.random()<.12: continue
        n=random.randint(2,3)
        for i in range(n): skull(T((cx-.28+.29*i+U(-.03,.03),-.16+U(-.03,.03),cz-.33))@RZ(U(-.45,.45))@RX(U(-.12,.1)),U(.095,.115))
        if random.random()<.55: [bone(T((cx+U(-.1,.1),-.10+U(-.06,.08),cz-.16+.045*k))@RZ(U(-.12,.12))@RY(math.pi/2),U(.36,.5)) for k in range(3)]
piece('wallN',lambda:niches(3)); piece('wallM',lambda:niches(8))
def pile(s,n):
    for i in range(n): a=U(0,6.3); d=abs(random.gauss(0,s)); h=max(0,.20-.28*d); (skull(T((d*math.cos(a),d*math.sin(a),h+.07))@RZ(U(0,6))@RX(U(-.6,.6))) if i%3==0 else bone(T((d*math.cos(a),d*math.sin(a),h+U(.02,.07)))@RZ(U(0,6))@RY(math.pi/2+U(-.2,.2)),U(.25,.45)))
piece('bones',lambda:pile(.34,30)); piece('bonesB',lambda:pile(.62,16))
def urn(x,y,h,r,broken=False):
    b=bmesh.new(); pr=[(0,.55),(.04,.62),(.22,.90),(.46,1.),(.66,.88),(.80,.55),(.88,.46),(.95,.60),(1.,.62)]; pr=pr[:5] if broken else pr; N=16; o=U(0,99)
    L=[[b.verts.new((x+r*q*math.cos(k*2*math.pi/N),y+r*q*math.sin(k*2*math.pi/N),h*z+(.07*noise.noise(Vector((k*.9,o,0))) if broken and z>.6 else 0))) for k in range(N)] for z,q in pr]
    for a,c in zip(L,L[1:]): [b.faces.new((a[k],a[(k+1)%N],c[(k+1)%N],c[k])) for k in range(N)]
    b.faces.new(L[0][::-1]); add('stone',b,I4)
piece('urns',lambda:(urn(0,0,.78,.27),urn(.55,.12,.58,.21),urn(.22,-.48,.50,.19,True)),[[.15,0,.42]])
def stair(): # up toward the graves: it ends in the dark
    for i in range(11): block(3.6-.02*i,.46,.24*(i+1),T((0,.30+i*.40,.12*(i+1))),.03,2,.010)
    for sg in(-1,1):
        for i in range(6): block(.46,.84,.62+.48*i,T((sg*2.02,.45+i*.80,.31+.24*i)),.04,1,.014)
piece('stair',stair,[[-1.6,.5,.5],[-.8,.5,.5],[0,.5,.5],[.8,.5,.5],[1.6,.5,.5]])
def lights_(): # a stepped stone with candles
    block(.92,.92,.16,T((0,0,.08)),.03,1,.010); block(.62,.62,.18,T((0,0,.24)),.03,1,.010)
    for i in range(11): a=U(0,6.3); r=random.choice((.18,.24,.38)); candle(r*math.cos(a),r*math.sin(a),.33 if r<.3 else .16,U(.06,.20))
piece('candles',lights_,[[0,0,.50]])
def basin(): # still water in a low stone rim, sunk so far that he can wade through
    w,d=8.0,8.0
    for sg in(-1,1):
        for i in range(8):
            for M in(T((-3.5+i,sg*4.05,.03)),T((sg*4.05,-3.5+i,.03))@RZ(H_)): 
                if 2<i<5: continue
                block(.97,.34,.13,M,.03,1,.012)
    b=bmesh.new(); bmesh.ops.create_grid(b,x_segments=16,y_segments=16,size=3.95); bmesh.ops.translate(b,vec=(0,0,.034),verts=b.verts); add('water',b,I4)
H_=math.pi/2; piece('basin',basin)
# ================= the plan, in local metres
P=[]; ZN='c'; put=lambda n,x,z,a=0,s=1,zone=None,m=0:P.append([n,round(x+OX,3),round(z+OZ,3),round(a,4),round(s,3),zone or ZN,m])
FL=[]; BRZ=[]; fire=lambda x,z:(put('brazier',x,z,U(0,6)),BRZ.append([x+OX,z+OZ]))
def floor(n,x0,x1,z0,z1): FL.append((n,x0+OX,x1+OX,z0+OZ,z1+OZ))
def edge(ax,c,a,b,zone):
    n=max(1,round((b-a)/3)); w=(b-a)/n
    for i in range(n): put('cliff',(a+w*(i+.5)) if ax=='z' else c,c if ax=='z' else (a+w*(i+.5)),0 if ax=='z' else H_,round(w/3,3),zone)
def north(z,xs,kinds): [put('wall'+k,x,z+.4,0,1,None,i%2) for i,(x,k) in enumerate(zip(xs,kinds))]
def west(x,zs,kinds): [put('wall'+k,x+.45,z,H_,1,None,i%2) for i,(z,k) in enumerate(zip(zs,kinds))]
def rail(ax,c,a,b,kind='balus'): # along the open side
    n=max(1,round((b-a)/2.9))
    for i in range(n): q=a+(b-a)*(i+.5)/n; put(kind+('B' if kind=='balus' and random.random()<.18 else ''),q if ax=='z' else c,c if ax=='z' else q,0 if ax=='z' else H_)
# A: the foot of the stairs
ZN='A'; floor('A',0,12,14,26); north(14,(2,6,10),'ANA'); west(0,(16.0,24.6),'MB'); put('stair',.9,20.2,H_); rail('z',25.6,.5,12); put('gate',12,20,H_); put('wallC',12,25.2,H_,.55) if False else None
fire(10.0,15.9); fire(2.6,24.4); put('urns',10.2,24.2,1); put('sarc',6.0,16.0,H_); put('bonesB',3.4,17.2); put('slabs',7.6,22.6,1); put('candles',2.3,16.1); edge('z',26,0,12,'A')
# B: the long ossuary
ZN='B'; floor('B',12,36,16,24); north(16,(14,26,30,34),'NMNM'); put('gate',20,16.2); rail('z',23.6,12.6,35.4)
for x in(16.5,25.0,31.0): put('col'+random.choice('AB'),x,22.6,U(0,6))
fire(24.6,17.6); fire(33.8,17.6); put('bones',28.0,17.5); put('bones',14.0,17.7,2); put('bonesB',31.8,18.0,1); put('candles',29.9,17.6); put('slabs',22,21.6,2); put('rubA',17.6,22.4); put('urns',34.2,22.5,2); edge('z',24,12,36,'B')
# G: the side chapel
ZN='G'; floor('G',14,26,4,16); north(4,(16,20,24),'MAN'); west(14,(6,10,14),'NMA'); rail('x',25.6,4.4,15.6); put('shrine',20,7.4,0,.92); fire(16.4,5.9); fire(24.0,12.6); put('sarc',17.0,11.4,.08); put('sarc',23.6,8.2,-.05); put('candles',22.4,5.9); put('bones',15.9,14.3,1); put('urns',24.3,14.6,3); edge('x',26,4,16,'G')
# C: the flooded hall
ZN='C'; floor('C',36,56,8,30); north(8,(38,50,54),'NMN'); put('gate',44,8.2); west(36,(10,14,26),'MNN'); put('wallC',36.45,28.6,H_,.7); put('gate',36.1,20,H_); rail('x',55.6,8.4,29.6)
for x in(37.6,51.0,54.0): put('lowA' if x<50 else 'lowB',x,29.8)
put('gate',44,30.0); put('basin',46,19)
for x,z,k in((40.6,13.4,'A'),(51.4,13.4,'A'),(40.6,24.6,'B'),(51.4,24.6,'A')): put('col'+k,x,z,U(0,6)); (put('rubA',x+.7,z+.6) if k=='B' else None)
fire(38.6,9.9); fire(53.4,9.9); fire(53.6,27.4); fire(39.0,27.6); put('bones',37.8,16.0); put('bonesB',49.0,10.2,1); put('candles',54.0,19.0); put('urns',38.0,24.2,1); put('slabs',47.5,26.4,1); put('rubB',52.6,16.0); edge('x',56,8,30,'C')
# E: the vault of the old order
ZN='E'; floor('E',36,56,30,46); west(36,(32,36,40,44),'NMNA'); rail('x',55.6,30.6,45.6); rail('z',45.6,36.6,55.4)
for i,x in enumerate((40.0,43.4,46.8,50.2)):
    for z in(34.8,40.6): put('sarc',x+U(-.1,.1),z+U(-.1,.1),U(-.06,.06)) if (i,z)!=(2,40.6) else put('rubA',x,z)
fire(38.0,38.0); fire(53.6,33.0); fire(53.4,43.6); fire(38.2,44.0); put('colB',53.0,38.4); put('bones',47.0,40.2,1); put('bones',52.0,44.4); put('candles',41.8,44.2); put('bonesB',38.4,33.2,1); put('urns',51.6,31.8,.5); edge('x',56,30,46,'E'); edge('z',46,36,56,'E')
# F: the choir, where the last of them wait
ZN='F'; floor('F',36,56,-16,8); north(-16,(38,42,46,50,54),'MNANM'); west(36,(-14,-10,-6,-2,2,6),'NMNMNM'); rail('x',55.6,-15.6,7.6); put('altar',46,-12.7); put('shrine',39.6,-12.2,0,.9); put('shrine',52.4,-12.2,0,.9)
for z,k in((-6.4,'AA'),(-.8,'AB'),(4.6,'BA')): put('col'+k[0],41,z,U(0,6)); put('col'+k[1],51,z,U(0,6))
for x in(38.0,54.0): put('candles',x,-4.0); put('bones',x,1.0,x)
for x in(42.0,50.0): fire(x,-11.6)
fire(38.4,-8.2); fire(53.8,-8.2); fire(38.4,5.4); fire(53.6,4.4); put('bones',44.2,-9.9,1); put('bonesB',48.4,-10.2,2); put('banner',42,-15.6); put('banner',50,-15.6); put('slabs',47.6,2.4,1); put('rubB',43.2,1.6); edge('x',56,-16,8,'F')
R_=[[1.25,11.2,15.25,24.95],[10.8,13.4,17.9,22.1],[12.9,35.2,17.25,22.95],[17.9,22.1,14.8,17.6],[15.25,24.95,5.25,15.15],[34.8,37.7,17.9,22.1],[37.25,54.95,9.25,29.0],[41.9,46.1,6.8,9.6],[37.25,54.95,-14.75,7.1],[41.9,46.1,28.6,31.4],[37.25,54.95,30.9,44.95]]
for a,b in[("('stone','iron','wood','bark','wax')","('stone','iron','wood','bark','wax','bone')"),("('stone','iron','wood','wax')","('stone','iron','wood','wax','bone')"),("('grass','leaf','water','banner')","('grass','leaf','water','banner')"),("for x in [x for l in OB.values() for x in l]+FO]","for x in [x for n,l in OB.items() if n in NEW for x in l]+FO]") if False else ("[x for l in OB.values() for x in l]+FO","[x for n,l in OB.items() if n in NEW for x in l]+FO"),("/out/world.json","/out/crypts.json"),("/out/world.glb","/out/crypts.glb")]: assert a in _t,a; _t=_t.replace(a,b)
i=_t.index('RECTS=['); j=_t.index('\n',i); _t=_t[:i]+'RECTS=[[round(a+OX,2),round(b+OX,2),round(c+OZ,2),round(d+OZ,2)] for a,b,c,d in R_]'+_t[j:]; exec(_t)
