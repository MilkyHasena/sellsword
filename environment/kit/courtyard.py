from root import S
import bpy,bmesh,math,random,json,numpy as np
from mathutils import Vector,Matrix,noise
bpy.ops.wm.read_factory_settings(use_empty=True); random.seed(11); U=random.uniform
SC=bpy.context.scene; G={k:bmesh.new() for k in('floor','stone','iron','banner','wood','bark','grass','leaf','wax','water')}; COLS=[]; CAND=[]; COL4={'grass':[],'leaf':[]}
for _b in G.values(): _b.loops.layers.uv.new('UVMap')
def luv(b,s=1.2): # wood grain runs along the longest side of each piece
    L=b.loops.layers.uv.verify(); sz=[max(v.co[i] for v in b.verts)-min(v.co[i] for v in b.verts) for i in range(3)]; a=sz.index(max(sz)); o=(U(0,9),U(0,9)); ot=[i for i in range(3) if i!=a]
    b.normal_update()
    for f in b.faces:
        k=ot[0] if abs(f.normal[ot[0]])<abs(f.normal[ot[1]]) else ot[1]
        for l in f.loops: l[L].uv=(l.vert.co[a]/s+o[0],l.vert.co[k]/s+o[1])
def add(mat,tmp,M):
    if mat=='wood' and not getattr(add,'keep',0): luv(tmp)
    tmp.transform(M); me=bpy.data.meshes.new('t'); tmp.to_mesh(me); G[mat].from_mesh(me); bpy.data.meshes.remove(me); tmp.free()
def block(sx,sy,sz,M,bev=.03,cuts=1,amp=.02,mat='stone'):
    b=bmesh.new(); bmesh.ops.create_cube(b,size=1); bmesh.ops.scale(b,vec=(sx,sy,sz),verts=b.verts); bmesh.ops.bevel(b,geom=b.edges[:],offset=min(bev,sx*.3,sy*.3,sz*.3),segments=1,affect='EDGES')
    if cuts: bmesh.ops.subdivide_edges(b,edges=[e for e in b.edges if e.calc_length()>.3],cuts=cuts,use_grid_fill=True)
    o=Vector((U(0,99),U(0,99),0))
    for v in b.verts: v.co+=noise.noise_vector(v.co*2.6+o)*amp*1.6+noise.noise_vector(v.co*7+o)*amp*.5
    add(mat,b,M)
def rock(r,M,flat=.7):
    b=bmesh.new(); bmesh.ops.create_icosphere(b,subdivisions=2,radius=r); o=Vector((U(0,99),U(0,99),0))
    for v in b.verts:
        d=v.co.normalized(); q=max(abs(d.x),abs(d.y),abs(d.z)); v.co=v.co*(.62+.38/q*.72)*(1+.28*noise.noise(d*1.6+o)); v.co.z*=flat
    add('stone',b,M)
def drum(r0,r1,h,M,seg=22,amp=.018,mat='stone',rings=2,brk=0):
    cap=None; b=bmesh.new(); pr=[(0,r0*.97),(.04,r0)]+[(h*i/(rings+1),r0+(r1-r0)*i/(rings+1)) for i in range(1,rings+1)]+[(h-.04,r1),(h,r1*.97)]; o=Vector((U(0,99),U(0,99),0)); L=[]
    for z,r in pr: L.append([b.verts.new((r*math.cos(2*math.pi*k/seg),r*math.sin(2*math.pi*k/seg),z)) for k in range(seg)])
    for a,c in zip(L,L[1:]):
        for k in range(seg): b.faces.new((a[k],a[(k+1)%seg],c[(k+1)%seg],c[k]))
    cap=t=b.verts.new((0,0,h)); [b.faces.new((L[-1][k],L[-1][(k+1)%seg],t)) for k in range(seg)]; t=b.verts.new((0,0,0)); [b.faces.new((L[0][(k+1)%seg],L[0][k],t)) for k in range(seg)]
    for v in b.verts:
        v.co+=noise.noise_vector(v.co*2.2+o)*amp*1.5
        if brk and v.co.z>h*.25: v.co.z-=brk*.55*max(0,noise.noise(Vector((v.co.x*1.3,v.co.y*1.3,0))+o)+.45)*(v.co.z/h)**2+brk*.5*(v.co.x*.8+.3)*(v.co.z/h)**2
    if brk: cap.co.z=sum(v.co.z for v in L[-1])/len(L[-1])+.03
    add(mat,b,M)
T=Matrix.Translation; RZ=lambda a:Matrix.Rotation(a,4,'Z'); RX=lambda a:Matrix.Rotation(a,4,'X'); RY=lambda a:Matrix.Rotation(a,4,'Y')
# floor
bmesh.ops.create_grid(G['floor'],x_segments=104,y_segments=104,size=11.3)
for v in G['floor'].verts: v.co.z+=.018*noise.noise(v.co*.5)-.0
# walls. back walls x=-W and y=+W ; gate in the x=-W wall
W=10.5
def wall(ax,length,H,skip=lambda s,z,w:False,thick=.75,prof=lambda s:1.):
    z=0
    while z<H:
        h=U(.42,.56); s=-length/2-U(0,.6)
        while s<length/2:
            w=U(.7,1.35); c=s+w/2; top=H*prof(c)+.5*noise.noise(Vector((c*.45,ax,3)))
            if z+h*.5<top and not skip(c,z,w):
                p=U(-.045,.045); M=T((ax and -W-thick/2+p or c, c if ax else W+thick/2-p, z+h/2)) if ax else T((c,W+thick/2-p,z+h/2))
                block(thick if ax else w-.018, w-.018 if ax else thick, h-.018, M@RZ(U(-.012,.012)),.028,1,.017)
            s+=w
        z+=h
GY=-1.0 # gate centre along y
wall(1,24,4.3,lambda s,z,w:abs(s-GY)<1.45+w*.45 and z<3.4,prof=lambda s:1-.25*(s>6))
wall(0,24,4.3,prof=lambda s:1-.45*math.exp(-((s-5)/2.2)**2))
for sg in(-1,1): # gate piers + arch
    for i in range(5): block(1.0,.52,.5,T((-W-.30,GY+sg*1.62,.25+i*.5))@RZ(U(-.02,.02)),.04,1,.02)
for i in range(11):
    a=math.pi*(i+.5)/11; block(1.05,.62,.50,T((-W-.28,GY+math.cos(a)*1.62,2.5+math.sin(a)*1.35))@RX(a-math.pi/2),.035,1,.02)
for i in range(7): block(.05,.05,3.6,T((-W-.55,GY-1.2+i*.4,1.8)),.012,0,0,'iron')
for i in range(6): block(.06,2.9,.06,T((-W-.52,GY,.35+i*.55)),.012,0,0,'iron')
# low ruined front walls
def low(ax,a,b):
    s=a
    while s<b:
        w=U(.7,1.2); n=1+(noise.noise(Vector((s*.6,ax*9,1)))>-.05)
        for k in range(n): 
            c=s+w/2; block(.6 if ax else w-.02,w-.02 if ax else .6,.42,T((W+.2 if ax else c, c if ax else -W-.2,.21+.43*k))@RZ(U(-.05,.05)),.04,1,.022)
        s+=w
low(1,-9.5,-3); low(1,1.5,9.5); low(0,-9.5,-2.5); low(0,2.5,8)
# pillars
PL=[(-7.6,7.4,3.4,.6),(-5.6,-5.4,3.1,.9),(5.4,5.6,2.2,.8),(0,7.2,4.6,0),(-7.4,1.9,4.6,0),(6.2,-5.6,1.0,.5)]
for x,y,h,bk in PL:
    block(1.35,1.35,.28,T((x,y,.12))@RZ(U(-.03,.03)),.05,2,.02); block(1.12,1.12,.22,T((x,y,.36))@RZ(U(-.03,.03)),.05,2,.015); drum(.50,.46,.14,T((x,y,.46)),amp=.008,rings=0)
    z=.58; r=.40
    while z<h-.1:
        dh=min(U(.75,1.0),h-z); last=z+dh>=h-.15; drum(r,r-.012,dh-.008,T((x+U(-.012,.012),y+U(-.012,.012),z))@RZ(U(0,6)),amp=.014,rings=3,brk=bk if last else 0); z+=dh; r-=.012
    if not bk: drum(.37,.52,.26,T((x,y,z)),amp=.01); block(1.15,1.15,.24,T((x,y,z+.37)),.05,2,.02)
    COLS.append([x,-y,.74])
# fallen column (drums)
fa=.5
for i,(dx,l) in enumerate(((0,.95),(1.05,.8),(2.0,.9))): drum(.38,.38,l,T((3.1+dx*math.cos(fa),7.0-dx*.12+dx*math.sin(-fa)*.3,.36))@RZ(-.16+U(-.1,.1))@RY(math.pi/2),rings=3,amp=.03,brk=.25); COLS.append([3.5+dx*.9,-(7.0-dx*.27),.5])
# rubble
sp=[(x,y,1.1) for x,y,h,b in PL if b]+[(-9.4,7.5,1.3),(8.2,9.2,1.3),(9.4,-1,1.0),(-9.3,-6.5,1.2),(0,-9.6,1.2),(5,9.4,1.2)]
for x,y,s in sp:
    for i in range(20):
        a=U(0,6.3); d=.62+abs(random.gauss(0,s*.65)); r=U(.03,.10) if i>4 else U(.12,.27); rock(r,T((x+d*math.cos(a),y+d*math.sin(a),r*.28))@RZ(U(0,6))@RX(U(-.3,.3)))
for i in range(130): r=U(.012,.035); rock(r,T((U(-10,10),U(-10,10),r*.3))@RZ(U(0,6)))
# braziers
BR=[(-2.1,6.0),(3.9,2.6),(-3.9,-3.4),(3.4,-4.6)]
for x,y in BR:
    b=bmesh.new(); pr=[(.0,.06),(.02,.20),(.10,.29),(.20,.335),(.225,.35),(.225,.315),(.13,.24),(.10,.0)]; L=[[b.verts.new((r*math.cos(k*math.pi/10),r*math.sin(k*math.pi/10),z)) for k in range(20)] for z,r in pr]
    for a,c in zip(L,L[1:]): [b.faces.new((a[k],a[(k+1)%20],c[(k+1)%20],c[k])) for k in range(20)]
    add('iron',b,T((x,y,.80)))
    for k in range(3):
        a=k*2.094+.4; block(.035,.05,1.02,T((x+.20*math.cos(a),y+.20*math.sin(a),.47))@RZ(a)@RY(.22),.008,0,0,'iron')
    drum(.20,.20,.03,T((x,y,.34)),seg=16,amp=0,mat='iron',rings=0)
    for k in range(7): a=U(0,6.3); block(.06,.36,.06,T((x+.07*math.cos(a),y+.07*math.sin(a),1.0+U(0,.06)))@RZ(U(0,3))@RX(U(-.4,.4)),.015,0,.006,'wood')
    COLS.append([x,-y,.36])
# banners on the back wall
for bx in(-8.1,-2.6,2.9):
    b=G['banner']; q=len(b.verts); w=1.0; H=2.7; nx,nz=8,18; vs=[]
    for i in range(nz+1):
        for k in range(nx+1):
            u=k/nx-.5; s=i/nz; z=3.55-H*s; 
            if i==nz: z+=.55*abs(u)*-1+.25+.16*noise.noise(Vector((u*8,bx,0)))
            vs.append(b.verts.new((bx+u*w*(1-.06*s),W-.10-.05*math.sin(u*14+bx)*s-.10*s*s-.03*noise.noise(Vector((u*3,s*4,bx))),z)))
    for i in range(nz):
        for k in range(nx): b.faces.new((vs[i*(nx+1)+k],vs[(i+1)*(nx+1)+k],vs[(i+1)*(nx+1)+k+1],vs[i*(nx+1)+k+1]))
    block(1.25,.05,.05,T((bx,W-.09,3.57)),.012,0,0,'wood')
# grass
b=G['grass']
for i in range(210):
    e=random.random(); 
    if e<.6:
        s=U(-10,10); x,y=random.choice([(-W+U(.05,.6),s),(s,W-U(.05,.6)),(W-U(.1,.5),s),(s,-W+U(.1,.5))])
    else: p=random.choice(PL); a=U(0,6.3); d=U(.7,1.1); x,y=p[0]+d*math.cos(a),p[1]+d*math.sin(a)
    for k in range(random.randint(6,13)):
        a=U(0,6.3); h=U(.06,.24); r=U(0,.09); bx,by=x+r*math.cos(a),y+r*math.sin(a); t=U(.02,.12); wx,wy=-math.sin(a)*.006,math.cos(a)*.006
        v=[b.verts.new(c) for c in((bx-wx,by-wy,-.01),(bx+wx,by+wy,-.01),(bx+wx*.7+t*.4*math.cos(a),by+wy*.7+t*.4*math.sin(a),h*.6),(bx-wx*.7+t*.4*math.cos(a),by-wy*.7+t*.4*math.sin(a),h*.6),(bx+t*math.cos(a),by+t*math.sin(a),h))]; b.faces.new(v[:4]); b.faces.new((v[3],v[2],v[4]))

# ---- broken drums get a solid, rough top instead of a hollow one: handled in drum()
def tube(mat,pts,rad,seg=7,uvs=1.2):
    b=bmesh.new(); L=[]; Lu=b.loops.layers.uv.verify(); ln=0; ls=[]
    for i,p in enumerate(pts):
        t=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized(); u=t.orthogonal().normalized() if i==0 else (u-t*u.dot(t)).normalized(); w=t.cross(u); ls.append(ln); ln+=(pts[min(i+1,len(pts)-1)]-p).length
        L.append([b.verts.new(p+(u*math.cos(2*math.pi*k/seg)+w*math.sin(2*math.pi*k/seg))*rad[i]) for k in range(seg)])
    for i in range(len(L)-1):
        for k in range(seg):
            f=b.faces.new((L[i][k],L[i][(k+1)%seg],L[i+1][(k+1)%seg],L[i+1][k]))
            for l,(q,z) in zip(f.loops,((k,ls[i]),(k+1,ls[i]),(k+1,ls[i+1]),(k,ls[i+1]))): l[Lu].uv=(z/uvs,q/seg*.5)
    add.keep=1; add(mat,b,Matrix.Identity(4)); add.keep=0
def leaf(p,n,r,col,mat='leaf',fold=.25):
    n=n.normalized(); u=n.orthogonal().normalized(); u=Matrix.Rotation(U(0,6.28),3,n)@u; w=n.cross(u); b=G[mat]
    v=[b.verts.new(p+u*x*r+w*y*r+n*z*r) for x,y,z in((0,-1,0),(.55,-.25,fold),(.42,.45,fold),(0,1.05,0),(-.42,.45,fold),(-.55,-.25,fold))]
    b.faces.new((v[0],v[1],v[2],v[3])); b.faces.new((v[0],v[3],v[4],v[5])); COL4[mat]+=[(*col,1)]*6
# ---- inlaid ring at the heart of the yard
RC=(0,0)
for r0,r1,nseg,dz in((3.05,3.42,34,.012),(1.55,1.80,20,.010),(0,.62,1,.012)):
    for i in range(nseg):
        a0,a1=2*math.pi*i/nseg,2*math.pi*(i+1)/nseg; g=.012/max(r1,.1); b=bmesh.new(); top=[];n_=6 if nseg>1 else 40
        if random.random()<.10 and nseg>1: continue
        z=dz+U(-.004,.003); A=[a0+g+(a1-a0-2*g)*k/n_ for k in range(n_+1)] if nseg>1 else [2*math.pi*k/n_ for k in range(n_)]
        out=[b.verts.new((RC[0]+r1*math.cos(a),RC[1]+r1*math.sin(a),z)) for a in A]; ob=[b.verts.new((RC[0]+(r1+.012)*math.cos(a),RC[1]+(r1+.012)*math.sin(a),-.03)) for a in A]
        if nseg>1:
            inn=[b.verts.new((RC[0]+r0*math.cos(a),RC[1]+r0*math.sin(a),z)) for a in A]; ib=[b.verts.new((RC[0]+(r0-.012)*math.cos(a),RC[1]+(r0-.012)*math.sin(a),-.03)) for a in A]
            for k in range(n_): b.faces.new((inn[k],out[k],out[k+1],inn[k+1])); b.faces.new((out[k],ob[k],ob[k+1],out[k+1])); b.faces.new((inn[k+1],ib[k+1],ib[k],inn[k]))
            b.faces.new((inn[0],ib[0],ob[0],out[0])); b.faces.new((out[-1],ob[-1],ib[-1],inn[-1]))
        else:
            b.faces.new(out); [b.faces.new((out[k],ob[k],ob[(k+1)%n_],out[(k+1)%n_])) for k in range(n_)]
        add('stone',b,Matrix.Identity(4))
for i in range(8): # rays between the rings
    a=i*math.pi/4+.2; 
    for r,l_ in((2.13,.52),(2.72,.52)): block(l_,.15 if i%2 else .24,.05,T((RC[0]+r*math.cos(a),RC[1]+r*math.sin(a),-.014))@RZ(a),.008,0,.002)
# ---- the mourner: a hooded, worn statue
SX,SY=-4.7,4.7
def mourner():
    b=bmesh.new()
    def ell(c,r,rot=None):
        q=bmesh.new(); bmesh.ops.create_icosphere(q,subdivisions=4,radius=1); M=T(c)@(rot or Matrix.Identity(4))@Matrix.Diagonal((*r,1)); q.transform(M); me=bpy.data.meshes.new('e'); q.to_mesh(me); b.from_mesh(me); q.free()
    pr=[(0,.52,.47),(.12,.50,.45),(.5,.42,.37),(1.0,.36,.30),(1.45,.33,.265),(1.72,.36,.26),(1.95,.375,.245),(2.10,.29,.21),(2.20,.17,.16)]; L=[]; seg=72
    for i in range(61):
        z=2.20*i/60; k=max(j for j in range(len(pr)-1) if pr[j][0]<=z+1e-9); t=(z-pr[k][0])/(pr[k+1][0]-pr[k][0]); t=t*t*(3-2*t); rx=pr[k][1]+(pr[k+1][1]-pr[k][1])*t; ry=pr[k][2]+(pr[k+1][2]-pr[k][2])*t; ring=[]
        for s in range(seg):
            a=2*math.pi*s/seg; fo=max(0,1-z/1.75)**.7; f=1+fo*(.075*math.sin(a*11+1.5*math.sin(z*1.7))+.045*math.sin(a*19+z*2)); ring.append(b.verts.new((rx*f*math.cos(a),ry*f*math.sin(a),z)))
        L.append(ring)
    for p,q in zip(L,L[1:]): [b.faces.new((p[s],p[(s+1)%seg],q[(s+1)%seg],q[s])) for s in range(seg)]
    b.faces.new(L[0][::-1]); b.faces.new(L[-1])
    ell((0,-.05,2.36),(.205,.235,.29),RX(.35)); ell((0,.06,2.25),(.22,.17,.24)); ell((0,-.02,2.12),(.30,.20,.13))
    for sx in(-1,1): # sleeves folding to clasped hands
        sh,el,ha=Vector((sx*.33,0,1.93)),Vector((sx*.42,-.13,1.50)),Vector((sx*.05,-.38,1.62))
        for p,q,r0,r1 in((sh,el,.13,.135),(el,ha,.135,.10)):
            for k in range(9): t=k/8; ell(p.lerp(q,t),(r0+(r1-r0)*t,)*3)
        for k in range(5): t=k/4; ell(el.lerp(ha,.35+.5*t)+Vector((0,0,-.10-.10*t)),(.055,.075,.12+.05*t))
    ell((0,-.42,1.68),(.055,.06,.10),RX(-.3))
    me=bpy.data.meshes.new('mo'); b.to_mesh(me); b.free(); o=bpy.data.objects.new('mo',me); SC.collection.objects.link(o)
    m=o.modifiers.new('r','REMESH'); m.mode='VOXEL'; m.voxel_size=.020; m=o.modifiers.new('s','SMOOTH'); m.iterations=3; m.factor=.5
    c=bpy.data.objects.new('cut',bpy.data.meshes.new('c')); q=bmesh.new(); bmesh.ops.create_icosphere(q,subdivisions=4,radius=1); q.transform(T((0,-.235,2.335))@RX(.25)@Matrix.Diagonal((.118,.16,.175,1))); q.to_mesh(c.data); SC.collection.objects.link(c)
    m=o.modifiers.new('b','BOOLEAN'); m.operation='DIFFERENCE'; m.object=c; m=o.modifiers.new('d','DECIMATE'); m.ratio=.22
    dg=bpy.context.evaluated_depsgraph_get(); me2=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); q=bmesh.new(); q.from_mesh(me2)
    for l in list(q.loops.layers.uv): q.loops.layers.uv.remove(l)
    q.loops.layers.uv.new('UVMap')
    for v in q.verts: v.co+=noise.noise_vector(v.co*3)*.016+noise.noise_vector(v.co*9)*.007
    for x in(o,c): bpy.data.objects.remove(x)
    return q
FA=math.pi/4 # face the camera side
block(2.1,2.1,.22,T((SX,SY,.10))@RZ(.03),.05,2,.02); block(1.70,1.70,.20,T((SX,SY,.31))@RZ(-.02),.045,2,.016); block(1.22,1.22,.36,T((SX,SY,.58)),.04,2,.014); block(1.40,1.40,.13,T((SX,SY,.81)),.04,2,.012)
add('stone',mourner(),T((SX,SY,.86))@RZ(FA)@Matrix.Scale(1.06,4)); COLS.append([SX,-SY,1.08])
def candle(x,y,z,h):
    drum(.026,.022,h,T((x,y,z)),seg=9,amp=.002,mat='wax',rings=1); drum(.05,.036,.014,T((x,y,z)),seg=9,amp=.004,mat='wax',rings=0); CAND.append([round(x,3),round(z+h+.012,3),round(-y,3)])
for i in range(17):
    s=U(-.95,.95); side=random.random()<.5; lv=random.random(); e,z=((.95,.21) if lv<.5 else (.74,.41)); s*=e; x,y=(SX+e-.07,SY+s) if side else (SX+s,SY-e+.07); candle(x,y,z,U(.05,.17))
for i in range(9): a=U(-1.5,.1); d=U(1.25,1.6); candle(SX+d*math.cos(a),SY+d*math.sin(a),.0,U(.05,.14))
# ---- ruined well
WX,WY=6.7,-.7
for lv in range(3):
    for i in range(12):
        a=2*math.pi*(i+.5*(lv%2))/12+U(-.02,.02)
        if lv==2 and i in(1,2,3,8): continue
        block(.30,.44,.24,T((WX+.78*math.cos(a),WY+.78*math.sin(a),.12+lv*.25))@RZ(a+U(-.05,.05)),.03,1,.016)
b=bmesh.new(); bmesh.ops.create_circle(b,cap_ends=True,radius=.70,segments=28); add('water',b,T((WX,WY,.30)))
for s in(-1,1): block(.11,.11,1.95 if s<0 else 1.25,T((WX,WY+s*.86,.97 if s<0 else .62))@RX(.05*s),.015,1,.008,'wood')
block(.10,1.5,.10,T((WX+.02,WY-.18,1.62))@RX(-.42),.015,1,.008,'wood'); COLS.append([WX,-WY,1.02])
# ---- barrels, crates, a broken wheel
def barrel(x,y,z=0,M=None,h=.86,r=.29):
    M=M or T((x,y,z)); b=bmesh.new(); Lu=b.loops.layers.uv.verify(); seg=20; pr=[(0,r*.80),(h*.12,r*.90),(h*.3,r*.98),(h*.5,r),(h*.7,r*.98),(h*.88,r*.90),(h,r*.80)]
    L=[[b.verts.new((q*math.cos(2*math.pi*k/seg),q*math.sin(2*math.pi*k/seg),z_)) for k in range(seg)] for z_,q in pr]; o=U(0,5)
    for i in range(len(L)-1):
        for k in range(seg):
            f=b.faces.new((L[i][k],L[i][(k+1)%seg],L[i+1][(k+1)%seg],L[i+1][k]))
            for l,(kk,zz) in zip(f.loops,((k,pr[i][0]),(k+1,pr[i][0]),(k+1,pr[i+1][0]),(k,pr[i+1][0]))): l[Lu].uv=(zz/1.2+o+(k//2)*.37,kk*.11)
    top=[b.verts.new((r*.75*math.cos(2*math.pi*k/seg),r*.75*math.sin(2*math.pi*k/seg),h-.035)) for k in range(seg)]
    [b.faces.new((L[-1][k],L[-1][(k+1)%seg],top[(k+1)%seg],top[k])) for k in range(seg)]; f=b.faces.new(top)
    for l in f.loops: l[Lu].uv=(l.vert.co.x/1.2,l.vert.co.y/1.2)
    add.keep=1; add('wood',b,M); add.keep=0
    for z_,q in((.10,.895),(.30,.985),(.70,.985),(.90,.895)): drum(r*q+.006,r*q+.006,.045,M@T((0,0,h*z_-.02)),seg=20,amp=0,mat='iron',rings=0)
def crate(x,y,z,s,a,open_=False):
    M=T((x,y,z+s/2))@RZ(a); t=.028; nb=4; w=s/nb
    for ax in range(3):
        for sg in(-1,1):
            if ax==2 and sg>0 and open_: continue
            for k in range(nb):
                if random.random()<.06: continue
                c=[0,0,0]; c[ax]=sg*(s/2-t/2); p=[t]*3; al,ac=[i for i in range(3) if i!=ax]; 
                if ax!=2: al,ac=[i for i in range(2) if i!=ax][0],2
                p[al]=s-.004; p[ac]=w-.008; c[ac]=-s/2+w*(k+.5); block(*p,M@T(c)@RX(U(-.01,.01)),.005,0,.003,'wood')
    for sx in(-1,1):
        for sy in(-1,1): block(.055,.055,s+.01,M@T((sx*(s/2-.01),sy*(s/2-.01),0)),.008,0,.002,'wood')
barrel(-9.2,8.3); barrel(-8.5,8.9,h=.92,r=.31); barrel(-8.35,8.15,M=T((-8.25,8.0,.29))@RZ(.7)@RX(math.pi/2)); COLS+= [[-9.2,-8.3,.32],[-8.5,-8.9,.34],[-8.05,-7.65,.42]]
crate(8.9,8.2,0,.85,.12); crate(9.0,7.2,0,.7,-.25,True); crate(8.85,8.15,.86,.55,.5); COLS+=[[8.9,-8.2,.55],[9.0,-7.2,.48]]
crate(-9.55,-7.6,0,.8,.1); barrel(-8.8,-8.1); barrel(-9.3,-6.75,h=.8); COLS+=[[-9.55,7.6,.52],[-8.8,8.1,.32],[-9.3,6.75,.32]]
b_=[Vector((.62*math.cos(k*2*math.pi/26),.62*math.sin(k*2*math.pi/26),0)) for k in range(24)]; MW=T((8.2,9.85,.60))@RZ(.25)@RX(1.32)
tube('wood',[MW@p for p in b_],[.045]*24,6); drum(.10,.10,.14,MW@T((0,0,-.07)),seg=12,amp=.002,mat='wood',rings=0)
for k in range(8):
    if k!=5: block(.52,.05,.04,MW@RZ(k*math.pi/4)@T((.33,0,0)),.008,0,.003,'wood')
# ---- dead tree
TX,TY=-8.7,-4.9; tips=[]
def grow(p,d,r,l,dep):
    n=7 if dep==0 else 5; pts=[p.copy()]; rad=[r*(1.55 if dep==0 else 1)]; o=Vector((U(0,50),U(0,50),U(0,50)))
    for i in range(1,n+1):
        d=(d+noise.noise_vector(pts[-1]*1.1+o)*(.34 if dep else .22)+Vector((.05,.03,.02 if dep<2 else -.02))).normalized(); p=p+d*l/n; pts.append(p.copy()); rad.append(r*(1-.42*i/n) if dep<4 else r*(1-.9*i/n))
    tube('bark',pts,rad,(11,8,6,5,4)[min(dep,4)],1.6)
    if dep>=4: tips.append(p); return
    for k in range((3,3,3,2)[dep]):
        i=n-(k%3)*(1 if dep else 1); q=pts[i]; ax=d.orthogonal().normalized(); ax=Matrix.Rotation(U(0,6.28),3,d)@ax; nd=(d+ax*U(.55,1.05)).normalized(); grow(q,nd,rad[i]*U(.62,.80),l*U(.62,.80),dep+1)
grow(Vector((TX,TY,-.05)),Vector((.16,.06,1)),.21,2.5,0)
for k in range(8): # roots
    a=k*.785+U(-.2,.2); pts=[Vector((TX+math.cos(a+.2*i*U(-.6,.6))*(.12+.26*i),TY+math.sin(a+.2*i*U(-.6,.6))*(.12+.26*i),.20*math.exp(-i*1.0)+.02-.02*i)) for i in range(5)]; tube('bark',pts,[.10,.075,.055,.04,.02],6,1.6)
COLS.append([TX,-TY,.42])
# ---- loose slabs, heaved up around the breaks
for x,y,n_ in((5.0,-7.2,7),(-1.8,-7.4,6),(7.8,3.8,6),(-6.8,-1.6,5),(1.6,8.6,5)):
    for i in range(n_): block(U(.35,.75),U(.3,.6),.07,T((x+random.gauss(0,.65),y+random.gauss(0,.65),.03))@RZ(U(0,3))@RX(U(-.09,.09))@RY(U(-.09,.09)),.012,1,.008)
# ---- ivy on walls, pillars and the plinth; leaves on the ground
gr_=lambda:(lambda t:(.040+.05*t,.062+.05*t,.022+.012*t))(random.random())
def ivy(p,n,up,spread,cnt,h):
    # wandering strands that climb from p
    for s in range(cnt):
        q=p+up.cross(n)*random.gauss(0,spread); d=(up+up.cross(n)*U(-.5,.5)).normalized(); L=h*U(.35,1); st=[q.copy()]; o=U(0,99); k=0
        while k*.055<L:
            d=(d+up.cross(n)*noise.noise(Vector((o,k*.13,0)))*.35+up*.05).normalized(); q=q+d*.055; k+=1
            if k%4==0: st.append(q+n*.008)
            for _ in range(2 if random.random()<.75*(1-k*.055/L)+.25 else 0): leaf(q+up.cross(n)*random.gauss(0,.05)+up*random.gauss(0,.04)+n*U(.015,.06),(n+Vector((U(-.5,.5),U(-.5,.5),U(-.1,.7)))),U(.028,.055),gr_())
        if len(st)>2: tube('wood',st,[.007]*len(st),3)
Z=Vector((0,0,1)); NY=Vector((0,-1,0)); NX=Vector((1,0,0))
for x,sp_,c_,h_ in((-9.6,.5,9,3.6),(-5.0,.45,8,3.0),(.6,.6,12,3.7),(5.6,.7,10,2.2),(8.6,.4,6,2.6)): ivy(Vector((x,W-.03,0)),NY,Z,sp_,c_,h_)
for y,sp_,c_,h_ in((8.6,.5,9,3.4),(4.2,.6,11,3.8),(-4.4,.5,8,3.2),(-8.0,.5,7,2.8)): ivy(Vector((-W+.03,y,0)),NX,Z,sp_,c_,h_)
for x,y,r in((0,7.2,.41),(-7.4,1.9,.41)):
    for s in range(7):
        a=U(-2.4,.8); q=.55; o=U(0,99); k=0; H_=U(1.4,3.6)
        while q<H_:
            a+=.05*noise.noise(Vector((o,k*.2,0)))*2+.022; q+=.05; k+=1; n=Vector((math.cos(a),math.sin(a),0))
            for _ in range(2): leaf(Vector((x,y,q+U(-.04,.04)))+n*(r+U(.01,.06)),n+Vector((U(-.5,.5),U(-.5,.5),U(0,.6))),U(.026,.05),gr_())
br_=lambda:(lambda t,k:(.10*k+.10*t*k,.050*k+.035*t*k,.018*k))(random.random(),U(.5,1.2))
for i in range(1500):
    if i<700: a=U(0,6.3); d=abs(random.gauss(0,2.3)); x,y=TX+1.2+d*math.cos(a),TY+.4+d*math.sin(a)
    elif i<1100: s=U(-10,10); e=abs(random.gauss(0,.45))+.05; x,y=random.choice([(-W+e,s),(s,W-e)])
    else: x,y=U(-10,10),U(-10,10)
    if abs(x)>10.2 or abs(y)>10.2: continue
    leaf(Vector((x,y,.012+U(0,.012))),Vector((U(-.35,.35),U(-.35,.35),1)),U(.030,.060),br_(),fold=U(.1,.4))
objs=[]
for k,b in G.items():
    bmesh.ops.recalc_face_normals(b,faces=b.faces) if k in('stone','iron','wood','bark','wax') else None
    m=bpy.data.meshes.new(k); b.to_mesh(m); o=bpy.data.objects.new(k,m); SC.collection.objects.link(o); objs.append(o); mt=bpy.data.materials.new(k); m.materials.append(mt)
    m.polygons.foreach_set('use_smooth',[True]*len(m.polygons)); uv=m.uv_layers.get('UVMap') or m.uv_layers.new(name='UVMap'); sc={'floor':6.4,'stone':2.4}.get(k,1.)
    d=np.empty(len(m.loops)*2); i=0
    for p in m.polygons:
        n=p.normal; a=max(range(3),key=lambda q:abs(n[q])); 
        for li in p.loop_indices:
            c=m.vertices[m.loops[li].vertex_index].co; q=(c.y,c.z) if a==0 else (c.x,c.z) if a==1 else (c.x,c.y); d[li*2]=q[0]/sc; d[li*2+1]=q[1]/sc
    if k not in('wood','bark'): uv.data.foreach_set('uv',d)

    if k in('stone','iron','wood','wax'):
        s=o.modifiers.new('e','EDGE_SPLIT'); s.split_angle=math.radians(38); bpy.context.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier='e')
    o.data.color_attributes.new('Color','FLOAT_COLOR','POINT')
SC.render.engine='CYCLES'; SC.cycles.samples=20; w=bpy.data.worlds.new('w'); SC.world=w; w.light_settings.distance=1.6
bpy.ops.object.select_all(action='DESELECT')
for o in objs: 
    if o.name in('grass','leaf','water'): c_=[x for q in COL4['leaf'] for x in q] if o.name=='leaf' else [1.]*4*len(o.data.vertices); o.data.color_attributes[0].data.foreach_set('color',c_); continue
    o.select_set(True)
bpy.context.view_layer.objects.active=objs[0]
SC.render.bake.target='VERTEX_COLORS'; bpy.ops.object.bake(type='AO')
for o in objs: o.select_set(True)
print({o.name:len(o.data.polygons) for o in objs}); json.dump({'candles':CAND,'cols':COLS,'braziers':[[x,-y] for x,y in BR],'half':W-.1},open(S+'/out/env.json','w'))
bpy.ops.export_scene.gltf(filepath=S+'/out/env.glb',export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_active_vertex_color_when_no_material=True,export_tangents=False,export_yup=True,export_animations=False,use_selection=True)
