from root import S
# The rest of the level: a kit of ruin pieces, each built and shaded once, and a plan that places them. The game draws the pieces as instances.
import sys,json
_e=open(S+'/courtyard.py').read(); _cut=lambda a,b:_e[_e.index(a):_e.index(b)]
exec(_e.split('# floor\n')[0]); exec(_cut('def tube(mat','# ---- inlaid ring')); exec(_cut('def mourner():','FA=math.pi/4')); exec(_cut('def barrel(','barrel(-9.2')); exec(_cut('def grow(','grow(Vector(('))
random.seed(29); I4=Matrix.Identity(4); KIT={}; COLK={}; CK=[]; tips=[]
def piece(name,fn,cols=()):
    global CK
    for k in G: G[k]=bmesh.new(); G[k].loops.layers.uv.new('UVMap')
    COL4['grass']=[]; COL4['leaf']=[]; CK=[]; CAND.clear(); fn(); KIT[name]={k:b for k,b in G.items() if len(b.faces)}; KIT[name]['_leaf']=list(COL4['leaf']); COLK[name]=dict(c=list(cols),cand=[list(c) for c in CAND])
def candle(x,y,z,h):
    drum(.026,.022,h,T((x,y,z)),seg=9,amp=.002,mat='wax',rings=1); drum(.05,.036,.014,T((x,y,z)),seg=9,amp=.004,mat='wax',rings=0); CAND.append([round(x,3),round(z+h+.012,3),round(-y,3)])
def wall(L,H,prof,seed,win=None,thick=.72):
    z=0; row=0
    while z<H:
        h=U(.42,.56); s=-L/2-(U(.1,.5) if row%2 else 0)
        while s<L/2-.12:
            w=U(.7,1.3); a=max(s,-L/2); e=min(s+w,L/2); e=L/2 if L/2-e<.25 else e; w_=e-a; c=(a+e)/2; s=e if e>=L/2 else s+w
            top=H*prof(c)+.55*noise.noise(Vector((c*.6,seed,3)))
            if w_<.15 or z+h*.5>top: continue
            if win and win(c,z+h/2,w_): continue
            block(w_-.018,thick,h-.018,T((c,U(-.04,.04),z+h/2))@RZ(U(-.01,.01)),.028,1,.017)
        z+=h; row+=1
def arch(w,spring,n,cz,dep=.8,r2=.5):
    for i in range(n):
        a=math.pi*(i+.5)/n; R=w/2+.24; block(math.pi*R/n+.03,dep,r2,T((math.cos(a)*R,0,spring+math.sin(a)*R*cz))@RY(-a+math.pi/2),.035,1,.018)
piece('wallA',lambda:wall(4,4.2,lambda s:1-.10*(s>.8),1)); piece('wallB',lambda:wall(4,4.3,lambda s:1-.55*math.exp(-((s-.6)/.9)**2),2)); piece('wallC',lambda:wall(4,3.4,lambda s:.95-.50*sm_(s),3)) if False else None
sm_=lambda a,b,x:(lambda t:t*t*(3-2*t))(min(1,max(0,(x-a)/(b-a))))
piece('wallC',lambda:wall(4,4.0,lambda s:1-.72*sm_(-1.2,1.7,s),3))
def window():
    wall(4,4.4,lambda s:1-.06*(s<-.8),4,lambda c,z,w:abs(c)<.62+w*.42 and 1.05<z<3.55)
    for sg in(-1,1):
        for i in range(4): block(.30,.86,.46,T((sg*.78,0,1.25+i*.47)),.03,1,.012)
    arch(1.25,3.05,7,1.05,.88,.36); block(1.9,.95,.16,T((0,0,1.0)),.03,1,.01); block(.10,.14,2.1,T((0,0,2.05)),.02,1,.006)
piece('wallW',window)
def gate():
    for sg in(-1,1):
        for i in range(8): block(.95,1.05,.46,T((sg*2.98,0,.24+i*.465))@RZ(U(-.02,.02)),.04,1,.02)
        block(1.2,1.25,.18,T((sg*2.98,0,3.82)),.04,1,.012)
    arch(5.0,3.9,15,.62,1.0,.56)
piece('gate',gate,[[-2.98,0,.60],[2.98,0,.60]])
def low(L,seed,hi=.45):
    s=-L/2
    while s<L/2-.1:
        w=U(.7,1.15); w=L/2-s if L/2-s-w<.4 else w; n=1+(noise.noise(Vector((s*.7,seed,1)))>-hi+.35)+(noise.noise(Vector((s*.9,seed,7)))>.28)
        for k in range(n): block(w-.02,.58,.40,T((s+w/2,U(-.02,.02),.20+.41*k))@RZ(U(-.03,.03)),.04,1,.02)
        s+=w
piece('lowA',lambda:low(3,4.1)); piece('lowB',lambda:low(3,9.7,.7))
def balus(gap=False):
    for sx in(-1.28,): block(.44,.50,1.02,T((sx,0,.51)),.035,1,.012); block(.56,.62,.13,T((sx,0,1.07)),.03,1,.01)
    if gap: block(1.0,.34,.36,T((.0,.02,.18))@RZ(.03),.03,1,.02); block(.5,.32,.3,T((.75,.12,.13))@RZ(.5)@RX(.2),.03,1,.02); return
    block(2.56,.36,.16,T((.22,0,.08)),.025,1,.01); block(2.56,.40,.17,T((.22,0,.86)),.03,1,.012)
    for i in range(6): x=-.80+i*.41; drum(.095,.075,.30,T((x,0,.16)),seg=10,amp=.004,rings=1); drum(.075,.10,.33,T((x,0,.46)),seg=10,amp=.004,rings=1)
piece('balus',balus); piece('balusB',lambda:balus(True))
def col(h,bk):
    block(1.30,1.30,.26,T((0,0,.12))@RZ(U(-.03,.03)),.05,2,.02); block(1.06,1.06,.2,T((0,0,.34)),.05,2,.015); drum(.49,.45,.14,T((0,0,.43)),amp=.008,rings=0); z=.55; r=.39
    while z<h-.1:
        dh=min(U(.75,1.0),h-z); last=z+dh>=h-.15; drum(r,r-.012,dh-.008,T((U(-.012,.012),U(-.012,.012),z))@RZ(U(0,6)),amp=.014,rings=3,brk=bk if last else 0); z+=dh; r-=.012
    if not bk: drum(.36,.51,.26,T((0,0,z)),amp=.01); block(1.12,1.12,.24,T((0,0,z+.37)),.05,2,.02)
piece('colA',lambda:col(4.5,0),[[0,0,.72]]); piece('colB',lambda:col(2.7,.8),[[0,0,.72]]); piece('colC',lambda:col(1.3,.6),[[0,0,.72]])
def fallen():
    for i,(x,l) in enumerate(((-1.1,.95),(0,.9),(1.05,.95))): drum(.38,.38,l,T((x,U(-.1,.1),.36))@RZ(U(-.12,.12))@RY(math.pi/2)@T((0,0,-l/2)),rings=3,amp=.03,brk=.25)
piece('fallen',fallen,[[-1.1,0,.46],[-.35,0,.46],[.4,0,.46],[1.1,0,.46]])
# ---- graves
def slab_shape(w,h,t,top,M):
    b=bmesh.new(); n=9; pts=[(-w/2,0),(w/2,0),(w/2,h-(w/2 if top else 0))]; pts+=[(w/2*math.cos(math.pi*k/n),h-w/2+w/2*math.sin(math.pi*k/n)) for k in range(1,n)] if top else []; pts+=[(-w/2,h-(w/2 if top else 0))]
    f=b.faces.new([b.verts.new((x,-t/2,z)) for x,z in pts]); e=bmesh.ops.extrude_face_region(b,geom=[f]); bmesh.ops.translate(b,vec=(0,t,0),verts=[v for v in e['geom'] if isinstance(v,bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(b,faces=b.faces); bmesh.ops.bevel(b,geom=[x for x in b.edges if x.calc_face_angle(0)>1],offset=.018,segments=1,affect='EDGES'); bmesh.ops.triangulate(b,faces=[f for f in b.faces if len(f.verts)>4])
    bmesh.ops.subdivide_edges(b,edges=[e for e in b.edges if e.calc_length()>.3],cuts=1)
    o=Vector((U(0,99),0,0))
    for v in b.verts: v.co+=noise.noise_vector(v.co*4+o)*.014
    add('stone',b,M)
def mound(w=.85,l=1.7): # raised earth edged with a few stones
    for i in range(9): a=i*.698; rock(U(.06,.13),T((w*.55*math.sin(a),-.95-l*.45*math.cos(a),.02))@RZ(U(0,6)))
piece('tombA',lambda:(slab_shape(.62,1.05,.15,True,T((0,0,-.05))@RX(-.07)@RY(.03)),block(.86,.34,.14,T((0,0,.05)),.03,1,.01),mound()),[[0,0,.38]])
piece('tombB',lambda:(slab_shape(.70,.86,.17,False,T((0,0,-.06))@RX(.13)@RY(-.09)),rock(.12,T((.4,-.25,.03)))),[[0,0,.38]])
def cross(): block(.17,.15,1.42,T((0,0,.70))@RY(.05),.025,2,.012); block(.74,.14,.17,T((.02,0,1.06))@RY(.05),.025,1,.01); block(.55,.45,.20,T((0,0,.08)),.04,1,.012); mound()
piece('tombC',cross,[[0,0,.34]])
def obel():
    block(.86,.86,.24,T((0,0,.12)),.04,1,.012); block(.62,.62,.30,T((0,0,.39)),.03,1,.01); b=bmesh.new(); bmesh.ops.create_cube(b,size=1)
    for v in b.verts: k=.42 if v.co.z<0 else .27; v.co=Vector((v.co.x*k,v.co.y*k,(v.co.z+.5)*1.5))
    q=b.verts.new((0,0,1.72)); t=[f for f in b.faces if f.normal.z>.9][0]; vs=list(t.verts); b.faces.remove(t); [b.faces.new((vs[i],vs[(i+1)%4],q)) for i in range(4)]; bmesh.ops.subdivide_edges(b,edges=b.edges[:],cuts=2,use_grid_fill=True)
    for v in b.verts: v.co+=noise.noise_vector(v.co*4)*.012
    add('stone',b,T((0,0,.53))@RY(.02))
piece('tombD',obel,[[0,0,.52]])
def sarc():
    block(1.02,2.2,.20,T((0,0,.10)),.04,2,.012); block(.82,1.96,.52,T((0,0,.46)),.035,2,.012); block(1.0,2.12,.15,T((.10,.05,.80))@RZ(.10)@RY(.02),.035,2,.012)
    for sy in(-.65,0,.65): block(.90,.09,.40,T((0,sy,.46)),.02,1,.006)
piece('sarc',sarc,[[0,-.72,.56],[0,0,.56],[0,.72,.56]])
def crypt():
    W2,D2,H2=3.6,3.4,2.5
    for ax,c in((0,D2/2),(1,-W2/2),(1,W2/2)):
        z=0
        while z<H2-.1:
            h=min(U(.44,.56),H2-z); L=W2 if ax==0 else D2; s=-L/2
            while s<L/2-.05:
                w=U(.7,1.1); w=L/2-s if L/2-s-w<.35 else w; m=s+w/2; block(w-.015 if ax==0 else .42,.42 if ax==0 else w-.015,h-.015,T((m,c,z+h/2) if ax==0 else (c,m,z+h/2)),.025,1,.012); s+=w
            z+=h
    for sg in(-1,1):
        for i in range(5): block(1.18,.46,.49,T((sg*1.21,-D2/2,.25+i*.5)),.03,1,.012)
        drum(.20,.18,2.25,T((sg*1.45,-D2/2-.42,.12)),seg=14,amp=.006,rings=3); block(.52,.52,.14,T((sg*1.45,-D2/2-.42,2.43)),.03,1,.006); block(.52,.52,.14,T((sg*1.45,-D2/2-.42,.07)),.03,1,.006)
    block(1.22,.1,2.2,T((0,-D2/2+.10,1.1)),.01,0,.002,'iron')
    for k in range(4): block(.05,.05,2.2,T((-.45+k*.3,-D2/2+.02,1.1)),.01,0,0,'iron')
    block(W2+.7,D2+1.25,.24,T((0,-.28,H2+.12)),.05,2,.014)
    for i in range(4): block(W2+.45-i*.95,D2+1.0-i*.18,.26,T((0,-.25,H2+.36+i*.25)),.05,2,.014)
    block(W2+.5,1.1,.12,T((0,-D2/2-.65,.04)),.03,2,.01)
piece('crypt',crypt,[[-1.1,-.9,1.05],[0,-1.0,1.0],[1.1,-.9,1.05],[-1.1,.3,1.05],[1.1,.3,1.05],[-1.0,1.0,1.1],[1.0,1.0,1.1],[0,.9,1.2],[-1.45,1.95,.42],[1.45,1.95,.42]])
def fence():
    block(3.0,.30,.22,T((0,0,.10)),.04,2,.015)
    for i in range(12):
        if i in(4,): continue
        x=-1.36+i*.25; block(.032,.032,1.35,T((x,0,.85))@RX(U(-.04,.04))@RY(U(-.03,.03)),.006,0,0,'iron'); b=bmesh.new(); bmesh.ops.create_cone(b,segments=4,radius1=.035,radius2=0,depth=.13); add('iron',b,T((x,0,1.57)))
    for z in(.38,1.32): block(3.0,.035,.045,T((0,0,z)),.006,0,0,'iron')
    block(.30,.30,1.55,T((-1.5,0,.75)),.03,1,.012)
piece('fence',fence)
# ---- trees, plants, rubble
def tree(seed,l,lean):
    random.seed(seed); grow(Vector((0,0,-.05)),Vector((*lean,1)),.19,l,0)
    for k in range(8):
        a=k*.785+U(-.2,.2); tube('bark',[Vector((math.cos(a+.2*i*U(-.6,.6))*(.12+.26*i),math.sin(a+.2*i*U(-.6,.6))*(.12+.26*i),.20*math.exp(-i*1.0)+.02-.02*i)) for i in range(5)],[.10,.075,.055,.04,.02],6,1.6)
piece('treeA',lambda:tree(7,2.3,(.10,.12)),[[0,0,.40]]); piece('treeB',lambda:tree(23,1.9,(-.2,.05)),[[0,0,.38]]); random.seed(5)
def rub(s,n,big):
    for i in range(n): a=U(0,6.3); d=abs(random.gauss(0,s)); r=U(.12,.27) if i<big else U(.03,.10); rock(r,T((d*math.cos(a),d*math.sin(a),r*.28))@RZ(U(0,6))@RX(U(-.3,.3)))
piece('rubA',lambda:rub(.62,22,5)); piece('rubB',lambda:rub(1.1,26,2)); piece('slabs',lambda:[block(U(.35,.75),U(.3,.6),.07,T((random.gauss(0,.65),random.gauss(0,.65),.03))@RZ(U(0,3))@RX(U(-.09,.09))@RY(U(-.09,.09)),.012,1,.008) for i in range(6)])
def tuft(b,x,y,n,hm):
    for k in range(n):
        a=U(0,6.3); h=U(.3,1)*hm; r=U(0,.09); bx,by=x+r*math.cos(a),y+r*math.sin(a); t=U(.02,.12); wx,wy=-math.sin(a)*.006,math.cos(a)*.006
        v=[b.verts.new(c) for c in((bx-wx,by-wy,-.01),(bx+wx,by+wy,-.01),(bx+wx*.7+t*.4*math.cos(a),by+wy*.7+t*.4*math.sin(a),h*.6),(bx-wx*.7+t*.4*math.cos(a),by-wy*.7+t*.4*math.sin(a),h*.6),(bx+t*math.cos(a),by+t*math.sin(a),h))]; b.faces.new(v[:4]); b.faces.new((v[3],v[2],v[4]))
piece('grass',lambda:[tuft(G['grass'],random.gauss(0,.75),random.gauss(0,.75),random.randint(6,12),.28) for i in range(17)])
piece('grassL',lambda:[tuft(G['grass'],U(-1.9,1.9),random.gauss(0,.13),random.randint(5,11),.24) for i in range(15)])
br_=lambda:(lambda t,k:(.10*k+.10*t*k,.050*k+.035*t*k,.018*k))(random.random(),U(.5,1.2)); gr_=lambda:(lambda t:(.040+.05*t,.062+.05*t,.022+.012*t))(random.random())
piece('leaves',lambda:[leaf(Vector((random.gauss(0,1.3),random.gauss(0,1.3),.012+U(0,.012))),Vector((U(-.35,.35),U(-.35,.35),1)),U(.030,.060),br_(),fold=U(.1,.4)) for i in range(150)])
def ivyp():
    n=Vector((0,-1,0)); up=Vector((0,0,1)); sd=up.cross(n)
    for s in range(11):
        q=Vector((random.gauss(0,.6),-.40,0)); d=(up+sd*U(-.5,.5)).normalized(); L=3.5*U(.35,1); st=[q.copy()]; o=U(0,99); k=0
        while k*.055<L:
            d=(d+sd*noise.noise(Vector((o,k*.13,0)))*.35+up*.05).normalized(); q=q+d*.055; k+=1
            if k%4==0: st.append(q+n*.008)
            for _ in range(2 if random.random()<.75*(1-k*.055/L)+.2 else 0): leaf(q+sd*random.gauss(0,.05)+up*random.gauss(0,.04)+n*U(.015,.06),(n+Vector((U(-.5,.5),U(-.5,.5),U(-.1,.7)))),U(.028,.055),gr_())
        if len(st)>2: tube('wood',st,[.007]*len(st),3)
piece('ivy',ivyp)
# ---- fittings
def brazier():
    b=bmesh.new(); pr=[(.0,.06),(.02,.20),(.10,.29),(.20,.335),(.225,.35),(.225,.315),(.13,.24),(.10,.0)]; L=[[b.verts.new((r*math.cos(k*math.pi/10),r*math.sin(k*math.pi/10),z)) for k in range(20)] for z,r in pr]
    for a,c in zip(L,L[1:]): [b.faces.new((a[k],a[(k+1)%20],c[(k+1)%20],c[k])) for k in range(20)]
    add('iron',b,T((0,0,.80)))
    for k in range(3): a=k*2.094+.4; block(.035,.05,1.02,T((.20*math.cos(a),.20*math.sin(a),.47))@RZ(a)@RY(.22),.008,0,0,'iron')
    drum(.20,.20,.03,T((0,0,.34)),seg=16,amp=0,mat='iron',rings=0)
    for k in range(7): a=U(0,6.3); block(.06,.36,.06,T((.07*math.cos(a),.07*math.sin(a),1.0+U(0,.06)))@RZ(U(0,3))@RX(U(-.4,.4)),.015,0,.006,'wood')
piece('brazier',brazier,[[0,0,.36]])
def pew(broken):
    L=2.3
    for y,z,w,t in((-.05,.45,.40,.05),): 
        for k in range(3): block(L if not(broken and k==1) else L*.55,.125,t,T((0 if not(broken and k==1) else -.4,y-.13+k*.135,z))@RZ(U(-.01,.01)),.01,1,.004,'wood')
    for k in range(3): block(L,.04,.12,T((0,.22+.02*k,.60+k*.15))@RX(-.13)@RY(U(-.02,.02)+(.10 if broken and k==2 else 0)),.01,1,.004,'wood')
    for sx in(-1,1): block(.07,.52,.46,T((sx*(L/2-.08),.0,.22)),.012,1,.004,'wood'); block(.075,.09,.95,T((sx*(L/2-.08),.24,.50))@RX(-.10),.012,1,.004,'wood')
pc=[[-.8,0,.36],[-.27,0,.36],[.27,0,.36],[.8,0,.36]]; piece('pewA',lambda:pew(False),pc); piece('pewB',lambda:pew(True),pc)
def altar():
    block(5.2,2.8,.17,T((0,.1,.06)),.04,3,.012); block(4.0,2.0,.17,T((0,.25,.22)),.04,3,.012); block(2.3,.86,.80,T((0,.35,.70)),.04,2,.014); block(2.7,1.10,.15,T((0,.35,1.17)),.035,2,.010)
    for i in range(9): candle(-1.15+i*.29+U(-.05,.05),.25+U(-.25,.3),1.245,U(.06,.20))
    for i in range(12): sx=random.choice((-1,1)); candle(sx*U(1.3,2.4),U(-1.1,.6),.145,U(.05,.2))
piece('altar',altar,[[-1.0,-.25,.72],[0,-.25,.80],[1.0,-.25,.72]])
def banner():
    b=G['banner']; w=1.0; H=2.7; nx,nz=8,18; vs=[]
    for i in range(nz+1):
        for k in range(nx+1):
            u=k/nx-.5; s=i/nz; z=3.55-H*s
            if i==nz: z+=.55*abs(u)*-1+.25+.16*noise.noise(Vector((u*8,3,0)))
            vs.append(b.verts.new((u*w*(1-.06*s),-.47-.05*math.sin(u*14)*s-.10*s*s-.03*noise.noise(Vector((u*3,s*4,1))),z)))
    for i in range(nz):
        for k in range(nx): b.faces.new((vs[i*(nx+1)+k],vs[(i+1)*(nx+1)+k],vs[(i+1)*(nx+1)+k+1],vs[i*(nx+1)+k+1]))
    block(1.25,.05,.05,T((0,-.46,3.57)),.012,0,0,'wood')
piece('banner',banner)
def shrine():
    block(2.1,2.1,.22,T((0,0,.10)),.05,2,.02); block(1.70,1.70,.20,T((0,0,.31)),.045,2,.016); block(1.22,1.22,.36,T((0,0,.58)),.04,2,.014); block(1.40,1.40,.13,T((0,0,.81)),.04,2,.012); add('stone',mourner(),T((0,0,.86))@RZ(math.pi/4)@Matrix.Scale(1.06,4))
    for i in range(15): s=U(-.95,.95); e,z=((.95,.21) if random.random()<.5 else (.74,.41)); s*=e; x,y=(e-.07,s) if random.random()<.5 else (s,-e+.07); candle(x,y,z,U(.05,.17))
piece('shrine',shrine,[[0,0,1.08]])
piece('crates',lambda:(crate(0,0,0,.85,.12),crate(.95,.25,0,.68,-.3,True),crate(.05,.05,.86,.52,.5),barrel(-.80,.15),barrel(-.45,-.72,h=.8)),[[0,0,.55],[.95,-.25,.48],[-.80,-.15,.32],[-.45,.72,.32]])
# ---- what holds it all up: masonry running down into the mist, and the bridge's arches
def cliff():
    z=-.02
    for r in range(9):
        h=U(.5,.62); s=-1.5-(.45 if r%2 else 0)
        while s<1.45:
            w=U(.8,1.3); a=max(s,-1.5); e=min(s+w,1.5); e=1.5 if 1.5-e<.25 else e
            if e-a>.15: block(e-a-.02,.7,h-.02,T(((a+e)/2,.28+U(-.05,.05)-.04*r,z-h/2)),.04,1,.022)
            s=s+w if e<1.5 else 9
        z-=h
piece('cliff',cliff)
def span():
    L=5.69; n=13; R=L/2-.42; b0=-.62
    for i in range(n): a=math.pi*(i+.5)/n; block(math.pi*R/n+.03,.62,.44,T((math.cos(a)*(R+.2),.2,b0-R*1.0+math.sin(a)*(R+.2)))@RY(-a+math.pi/2),.035,1,.016)
    s=-L/2
    while s<L/2-.05: w=U(.7,1.1); w=L/2-s if L/2-s-w<.4 else w; block(w-.015,.66,.44,T((s+w/2,.22,-.24)),.035,1,.016); s+=w
    for sg in(-1,1):
        for r in range(9):
            z=-.70-r*.46; dx=R*R-(b0-R-z)**2 if z>b0-R else R*R; x0=math.sqrt(max(0,dx))+(.40 if z>b0-R else 0); w=L/2-x0
            if w>.12: block(w-.01,.62,.44,T((sg*(x0+w/2),.24,z)),.03,1,.016)
piece('span',span)
# ================= the plan. x to the east, z to the south (toward the camera); angle turns a piece's front from +z toward +x
P=[]; put=lambda n,x,z,a=0,s=1,zone=None,m=0:P.append([n,round(x,3),round(z,3),round(a,4),round(s,3),zone or ZN,m]); H_=math.pi/2
FL=[('road',11.3,46.3,-4.9,6.1),('hall',46.3,66.5,-11.0,13.2),('terrace',47.3,64.7,13.2,31.4),('bridge',13.2,47.3,19.6,24.4),('graves',-11.3,13.2,11.3,32.2)]
BRZ=[]; fire=lambda x,z:(put('brazier',x,z,U(0,6)),BRZ.append([x,z]))
def inner(x): return random.choice(('grassL','grassL','rubB'))
ZN='roadW'
W_='AWBWACWAW'
for i in range(9):
    x=12.9+i*4; ZN='roadW' if x<29 else 'roadE'
    if x>46: break
    put('wall'+W_[i],x if x<44 else 44.3,-4.5,0,1); put('grassL',x+U(-.5,.5),-4.0+U(-.05,.1),0)
    if i in(1,4,7): put('banner',x+2.0,-4.5)
    if i in(0,3,5,6): put('ivy',x+U(-.8,.8),-4.47)
for i in range(12):
    x=12.8+i*2.93; ZN='roadW' if x<29 else 'roadE'; put('balusB' if i in(4,9) else 'balus',x,5.72); 
    if i%2: put('grassL',x,5.35)
for i,(a,b) in enumerate((('A','B'),('B','A'),('A','C'),('A','A'),('C','A'),('A','B'))):
    x=15.4+i*5; ZN='roadW' if x<29 else 'roadE'; put('col'+a,x,-2.75,U(0,6)); put('col'+b,x,4.25,U(0,6))
    if a!='A': put('rubA',x+.8,-2.2,U(0,6))
    if b!='A': put('rubA',x-.7,3.5,U(0,6))
ZN='roadW'; fire(17.9,-3.0); fire(22.9,4.6); put('fallen',26.6,3.2,.35); put('slabs',19.6,1.8,1); put('slabs',24.5,-1.2,2); put('leaves',14.2,2.5); put('leaves',22,-1.5,2); put('grass',13.2,-3.0); put('rubB',21,-3.4)
ZN='roadE'; fire(32.9,-3.0); fire(42.9,4.5); put('crates',38.3,-3.35,.1); put('slabs',35.5,2.4,2.5); put('leaves',34,3); put('leaves',44,-2,1); put('rubB',45,-3.2); put('grass',37.6,4.7)
# great hall
ZN='hallN'; hx=46.75
put('gate',hx,.75,H_)
put('wallW',hx,-9.0,H_); put('wallB',hx,-5.0,H_,1,None,1); put('wallC',hx,6.4,H_,1); put('wallA',hx,10.6,H_) 
for i,k in enumerate('AWWWA'): put('wall'+k,48.9+i*4,-10.6)
for x in(50.9,54.9,58.9,62.9): put('banner',x,-10.6)
put('ivy',48.2,-10.57); put('ivy',64.6,-10.57); put('ivy',hx+.03,-7.5,H_); 
ZN='hallS'
put('ivy',hx+.03,9.8,H_)
for i in range(8): ZN='hallN' if i<4 else 'hallS'; put('lowA' if i%2 else 'lowB',66.15,-9.5+i*3,H_); put('grassL',65.6,-9+i*3,H_)
ZN='hallS'
for x in(48.6,51.6,62.0,65.0): put('lowB' if x<60 else 'lowA',x,12.85); put('grassL',x,12.4)
put('gate',56.8,12.85,0)
for i,z in enumerate((-6.0,-1.6,3.9,8.6)):
    ZN='hallN' if z<1 else 'hallS'; a,b=('AB','AA','CA','AC')[i]; put('col'+a,51.6,z,U(0,6)); put('col'+b,62.0,z,U(0,6))
    if a!='A': put('rubA',52.4,z+.6)
    if b!='A': put('rubA',61.2,z-.6)
ZN='hallN'; put('altar',56.8,-7.9); fire(53.2,-7.4); fire(60.4,-7.4); put('sarc',49.1,-7.4,.05); put('sarc',64.0,-3.6,-.06); put('leaves',49.5,-4); put('slabs',58.8,-2.7,1)
ZN='hallS'
for i,z in enumerate((1.9,3.9,5.9,7.9)): put('pewB' if i in(1,) else 'pewA',54.6,z,U(-.06,.06)); put('pewA' if i!=2 else 'pewB',59.0,z,U(-.06,.06)+(.5 if i==3 else 0))
fire(49.0,3.9); fire(64.2,10.6); put('rubB',48.6,10.8); put('fallen',63.9,6.6,1.35); put('crates',49.2,7.2,H_); put('leaves',60,11); put('slabs',52.4,11,2); put('grass',65,1.2)
# terrace
ZN='terrace'
put('shrine',56.6,22.4)
for i in range(6): 
    z=14.8+i*2.9; put('balusB' if i==3 else 'balus',64.35,z,H_)
    if i%2: put('grassL',63.95,z,H_)
for i in range(6): put('balusB' if i==1 else 'balus',49.0+i*2.9,31.05); 
for z in(15.0,17.9): put('balus',47.65,z,H_)
for z in(25.9,28.8): put('balus',47.65,z,H_)
fire(52.0,18.0); fire(61.4,18.0); fire(52.0,27.4); fire(61.4,27.4); put('treeA',62.2,29.3,2.2); put('treeB',50.2,29.6,.8); put('leaves',61,28.4); put('leaves',51.4,28.6,1); put('colC',49.6,15.4); put('colB',63.0,15.4); put('sarc',50.0,22.0+5.0,.0) if False else None
for x,z in((48.6,30.2),(63.3,22.5),(56,30.4),(53,14.4)): put('grass',x,z,U(0,6))
put('slabs',54.5,26.5,1); put('slabs',59.6,19.2,2); put('rubB',62.8,24.6); put('rubA',50.5,15.9)
# bridge
for i in range(12):
    x=14.4+i*2.9; ZN='bridgeW' if x<30 else 'bridgeE'; put('balusB' if i in(3,8) else 'balus',x,19.95,math.pi); put('balusB' if i in(5,10) else 'balus',x,24.05)
for i in range(6): x=13.2+5.683*(i+.5); ZN='bridgeW' if x<30 else 'bridgeE'; put('span',x,24.4)
ZN='bridgeW'; fire(21.4,20.55); put('rubA',28.6,23.2); put('slabs',18.2,22.6,1); put('leaves',15.5,22,1)
ZN='bridgeE'; fire(38.6,23.45); put('rubA',33.0,20.7); put('slabs',35.5,21.6,2); put('leaves',44.5,22.4,2)
# graveyard: a path runs from the courtyard's south gap, then east to the bridge
ZN='gravesN'
for i in range(5): z=13.5+i*4; ZN='gravesN' if z<21 else 'gravesS'; put('wall'+'BACAB'[i],-10.75,z,H_,1,None,i%2); put('grassL',-10.2,z,H_)
ZN='gravesN'; put('ivy',-10.72,17.4,H_); put('crypt',-6.9,14.6,.5); fire(2.7,13.3); fire(-3.2,19.2); fire(10.6,18.9); put('gate',12.9,22.0,H_); put('treeA',6.6,14.6,.4,.95); put('leaves',7,15.6); put('leaves',5.6,17,2)
for i in range(3): put('fence',12.9,12.9+i*2.0+.6,H_) if i<2 else None
put('fence',12.9,16.9,H_)
def dpath(x,z): return min(math.hypot(x,z-min(max(z,11),22)),math.hypot(x-min(max(x,0),13),z-22))
occ=[(-6.9,14.6,3.2),(2.7,13.3,1.1),(-3.2,19.2,1.1),(10.6,18.9,1.1),(6.6,14.6,1.3),(-6.4,27.6,1.3),(8.2,28.6,1.3),(-8.6,23.0,1.2),(3.4,27.6,1.2)]
n=0
for gz in range(7):
    for gx in range(9):
        x=-8.9+gx*2.45+U(-.35,.35); z=13.4+gz*2.65+U(-.3,.3)
        if dpath(x,z)<1.9 or z>30.3 or any(math.hypot(x-a,z-b)<r for a,b,r in occ) or random.random()<.12: continue
        ZN='gravesN' if z<21 else 'gravesS'; k=random.choice('AAABBCCD') if n%7 else 's'; n+=1
        if k=='s': put('sarc',x,z,U(-.15,.15),.95)
        else: put('tomb'+k,x,z,U(-.18,.18),U(.92,1.15),None,random.randint(0,1))
        if random.random()<.55: put('grass',x+U(-.5,.5),z+U(-.2,.6),U(0,6))
ZN='gravesS'; fire(-8.6,23.0); fire(3.4,27.6); put('treeB',-6.4,27.6,1.1,1.1); put('treeA',8.2,28.6,3.5,1.05); put('leaves',-5.6,28.4); put('leaves',8.8,27.4,2); put('leaves',7.4,29.8,1)
for i in range(8): put('fence' if i!=2 else 'lowB',-9.6+i*3.0,31.9); put('grassL',-9.6+i*3,31.45)
for z in(26.4,29.4): put('fence',12.9,z+.4,H_)
for i in range(9): put('grass',U(-9.5,12),U(23.8,31),U(0,6))
for i in range(6): put('grass',U(3,12),U(12.6,19),U(0,6),1,'gravesN')
# masonry on every edge the camera can see
def edge(ax,c,a,b,zone,skip=()):
    n=max(1,round((b-a)/3)); w=(b-a)/n
    for i in range(n): put('cliff',(a+w*(i+.5)) if ax=='z' else c,c if ax=='z' else (a+w*(i+.5)),0 if ax=='z' else H_,round(w/3,3),zone)
edge('z',6.1,11.3,28.9,'roadW'); edge('z',6.1,28.9,46.3,'roadE'); edge('x',66.5,-11,1,'hallN'); edge('x',66.5,1,13.2,'hallS'); edge('z',13.2,64.7,66.5,'hallS'); edge('x',64.7,13.2,31.4,'terrace'); edge('z',31.4,47.3,64.7,'terrace'); edge('z',32.2,-11.3,13.2,'gravesS'); edge('x',13.2,24.4,32.2,'gravesS'); edge('x',13.2,11.3,19.6,'gravesN'); edge('x',11.3,6.1,11.3,'gravesN')
P=[p for p in P if p]
# ================= meshes, shading, export
objs=[]; tot={}
def mkobj(name,k,b,leafc=None):
    if k in('stone','iron','wood','bark','wax'): bmesh.ops.recalc_face_normals(b,faces=b.faces)
    m=bpy.data.meshes.new(name); b.to_mesh(m); b.free(); o=bpy.data.objects.new(name,m); SC.collection.objects.link(o); mt=bpy.data.materials.get(k) or bpy.data.materials.new(k); m.materials.append(mt); m.polygons.foreach_set('use_smooth',[True]*len(m.polygons)); uv=m.uv_layers.get('UVMap') or m.uv_layers.new(name='UVMap'); sc={'floor':6.4,'stone':2.4}.get(k,1.)
    if k not in('wood','bark'):
        d=np.empty(len(m.loops)*2)
        for p in m.polygons:
            n=p.normal; a=max(range(3),key=lambda q:abs(n[q]))
            for li in p.loop_indices: c=m.vertices[m.loops[li].vertex_index].co; q=(c.y,c.z) if a==0 else (c.x,c.z) if a==1 else (c.x,c.y); d[li*2]=q[0]/sc; d[li*2+1]=q[1]/sc
        uv.data.foreach_set('uv',d)
    if k in('stone','iron','wood','wax'):
        s=o.modifiers.new('e','EDGE_SPLIT'); s.split_angle=math.radians(38); bpy.context.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier='e')
    c=o.data.color_attributes.new('Color','FLOAT_COLOR','POINT'); n=len(o.data.vertices); c.data.foreach_set('color',[x for q in leafc for x in q] if leafc else [1.]*4*n); return o
OB={}
for i,(n,d) in enumerate(KIT.items()):
    for k,b in d.items():
        if k=='_leaf': continue
        o=mkobj(n+'__'+k,k,b,d['_leaf'] if k=='leaf' else None); OB.setdefault(n,[]).append(o); o.location=(i*14,200,0); tot[n]=tot.get(n,0)+len(o.data.polygons)
FO=[]
for n,x0,x1,z0,z1 in FL:
    b=bmesh.new(); b.loops.layers.uv.new('UVMap'); nx,nz=round((x1-x0)/.27),round((z1-z0)/.27); g=[[b.verts.new((x0+(x1-x0)*i/nx,-(z0+(z1-z0)*j/nz),0)) for i in range(nx+1)] for j in range(nz+1)]
    for v in b.verts: v.co.z=.018*noise.noise(v.co*.5)
    for j in range(nz): [b.faces.new((g[j][i],g[j+1][i],g[j+1][i+1],g[j][i+1])) for i in range(nx)]
    FO.append(mkobj('floor_'+n,'floor',b))
grd=bpy.data.meshes.new('grd'); grd.from_pydata([(-20,180,0),(len(KIT)*14+20,180,0),(len(KIT)*14+20,220,0),(-20,220,0)],[],[(0,1,2,3)]); go=bpy.data.objects.new('grd',grd); SC.collection.objects.link(go)
SC.render.engine='CYCLES'; SC.cycles.samples=16; w=bpy.data.worlds.new('w'); SC.world=w; w.light_settings.distance=1.6; SC.render.bake.target='VERTEX_COLORS'
def bakeAO(l):
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in l]; bpy.context.view_layer.objects.active=l[0]; bpy.ops.object.bake(type='AO')
hang=[o for n in('cliff','span') for o in OB[n]]
for o in hang: o.location.z=60
bakeAO([o for l in OB.values() for o in l if o.name.split('__')[1] not in('grass','leaf','water','banner')])
tmp=[]
for n,x,z,a,s,zn,m in P:
    if n in('grass','grassL','leaves','ivy','cliff','span'): continue
    for o in OB[n]: q=bpy.data.objects.new('i',o.data); SC.collection.objects.link(q); q.matrix_world=T((x,-z,0))@RZ(a)@Matrix.Diagonal((-s if m else s,s,s,1)); tmp.append(q)
bakeAO(FO)
for q in tmp+[go]: bpy.data.objects.remove(q)
for l in OB.values():
    for o in l: o.location=(0,0,0)
# ---- collision, tall things that stop shots, candles
C=[]; TALL=[]; WL=[]; CD=[]
def loc(x,z,a,s,m,cx,cz): cx*=-s if m else s; cz*=s; return x+cx*math.cos(a)+cz*math.sin(a),z-cx*math.sin(a)+cz*math.cos(a)
for n,x,z,a,s,zn,m in P:
    for cx,cz,r in COLK[n]['c']: X,Z=loc(x,z,a,s,m,cx,cz); C.append([round(X,2),round(Z,2),round(r*s,2)])
    for cx,cy,cz in COLK[n]['cand']: X,Z=loc(x,z,a,s,m,cx,cz); CD.append([round(X,3),cy,round(Z,3)])
    if n in('colA','colB'): TALL.append([x,z,.44])
    if n=='shrine': TALL.append([x,z,.62])
    if n in('treeA','treeB'): TALL.append([x,z,.2])
    if n=='crypt': TALL.append([x,z,1.7])
    if n=='gate': TALL+=[[*map(lambda q:round(q,2),loc(x,z,a,s,m,sg*2.98,0)),.55] for sg in(-1,1)]
    if n.startswith('wall'): hw,hd=(2.0,.36) if abs(a)<.1 else (.36,2.0); WL.append([round(x-hw,2),round(z-hd,2),round(x+hw,2),round(z+hd,2)])
B=.36
RECTS=[[-9.94,9.94,-9.94,9.94],[9.5,12.6,-1.05,2.55],[11.9,45.9,-3.65,5.05],[45.4,48.2,-1.35,2.85],[47.55,65.35,-9.75,12.1],[54.7,58.9,11.5,15],[48.35,63.65,14.0,30.4],[12.0,49.2,20.6,23.4],[-2.05,2.05,9.5,12.6],[-9.95,12.2,11.75,31.1]]
json.dump(dict(rects=RECTS,cols=C,tall=TALL,walls=WL,candles=CD,braziers=BRZ,put=P,trees=[[p[1],p[2]] for p in P if p[0].startswith('tree')]),open(S+'/out/world.json','w'),separators=(',',':'))
print('tris-ish',sum(tot.values()),'kit',len(KIT),'placed',len(P),'cols',len(C),'braziers',len(BRZ)); print({k:v for k,v in sorted(tot.items(),key=lambda q:-q[1])[:14]})
bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in [x for l in OB.values() for x in l]+FO]
bpy.ops.export_scene.gltf(filepath=S+'/out/world.glb',export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_active_vertex_color_when_no_material=True,export_tangents=False,export_yup=True,export_animations=False,use_selection=True)
