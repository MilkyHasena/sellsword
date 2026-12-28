from root import S
import sys,os
import bpy,json,math,numpy as np
J=json.load(open(S+'/out/'+os.environ.get('RIG','rig.json')))['J']
class N:
    def __init__(s,t): s.t=t; s.n=t.nodes; s.g=s.new('ShaderNodeNewGeometry'); s.P=s.g.outputs['Position']
    def new(s,k,**a):
        x=s.n.new(k)
        for q,v in a.items(): setattr(x,q,v)
        return x
    def put(s,i,v):
        if isinstance(v,bpy.types.NodeSocket): s.t.links.new(v,i)
        elif isinstance(v,tuple) and i.type=='RGBA': i.default_value=(*v,1) if len(v)==3 else v
        else: i.default_value=v
    def m(s,op,a,b=0,c=0,clamp=False):
        x=s.new('ShaderNodeMath',operation=op,use_clamp=clamp); s.put(x.inputs[0],a); s.put(x.inputs[1],b); s.put(x.inputs[2],c); return x.outputs[0]
    def mix(s,f,a,b,mode='MIX'):
        x=s.new('ShaderNodeMix',data_type='RGBA',blend_type=mode,clamp_factor=True); s.put(x.inputs[0],f); s.put(x.inputs[6],a); s.put(x.inputs[7],b); return x.outputs[2]
    def rng(s,v,a,b,c=0.,d=1.,smooth=True):
        x=s.new('ShaderNodeMapRange',interpolation_type='SMOOTHSTEP' if smooth else 'LINEAR'); 
        for i,q in enumerate((v,a,b,c,d)): s.put(x.inputs[i],q)
        return x.outputs[0]
    def scale(s,v): x=s.new('ShaderNodeVectorMath',operation='MULTIPLY'); s.put(x.inputs[0],s.P); x.inputs[1].default_value=v; return x.outputs[0]
    def noise(s,sc,det=3,rough=.55,vec=None,dist=0):
        x=s.new('ShaderNodeTexNoise'); s.put(x.inputs['Vector'],vec or s.P); x.inputs['Scale'].default_value=sc; x.inputs['Detail'].default_value=det; x.inputs['Roughness'].default_value=rough; x.inputs['Distortion'].default_value=dist; return x.outputs[0]
    def vor(s,sc,feat='F1',vec=None):
        x=s.new('ShaderNodeTexVoronoi',feature=feat); s.put(x.inputs['Vector'],vec or s.P); x.inputs['Scale'].default_value=sc; return x.outputs[0]
    def xyz(s,v=None): x=s.new('ShaderNodeSeparateXYZ'); s.put(x.inputs[0],v or s.P); return x.outputs
    def edge(s,r=.004):
        b=s.new('ShaderNodeBevel',samples=6); b.inputs[0].default_value=r; d=s.new('ShaderNodeVectorMath',operation='DOT_PRODUCT'); s.put(d.inputs[0],b.outputs[0]); s.put(d.inputs[1],s.g.outputs['Normal']); return s.rng(d.outputs['Value'],.995,.86)
    def ao(s,d=.03,n=8): a=s.new('ShaderNodeAmbientOcclusion',samples=n,only_local=False); a.inputs['Distance'].default_value=d; return a.outputs['AO']
def surf(k,n):
    x,y,z=n.xyz(); cav=n.ao(.035); big=n.noise(7,4); mid=n.noise(28,5); fine=n.noise(160,4)
    dust=n.m('MULTIPLY',n.rng(n.m('ADD',z,n.m('MULTIPLY',n.m('SUBTRACT',big,.5),.5)),.52,.0),.6)
    mud=(.105,.078,.052); met=0.; 
    def lea(base,dark,worn,rl=.62,grain=.5,er=.005,ea=1.):
        c=n.mix(n.rng(big,.3,.7),dark,base); c=n.mix(n.m('MULTIPLY',n.rng(mid,.5,.75),.45),c,dark)
        sc=n.noise(38,6,.7,n.scale((1,.35,.18)),1.2); wear=n.rng(sc,.60,.74)
        e=n.m('MULTIPLY',n.edge(er),ea); pt=n.rng(n.g.outputs['Pointiness'],.505,.56)
        em=n.m('MULTIPLY',n.m('MAXIMUM',e,n.m('MULTIPLY',pt,.8)),n.rng(mid,.25,.6))
        c=n.mix(n.m('MULTIPLY',wear,.35),c,worn); c=n.mix(em,c,worn); c=n.mix(n.rng(cav,.85,.35),c,tuple(q*.35 for q in dark))
        cr=n.vor(230,'DISTANCE_TO_EDGE'); g=n.rng(cr,0,.10)
        c=n.mix(n.m('SUBTRACT',1,g),c,n.mix(.35,c,(0,0,0)))
        h=n.m('ADD',n.m('MULTIPLY',g,.00035*grain),n.m('MULTIPLY',sc,.0022)); h=n.m('ADD',h,n.m('MULTIPLY',mid,.0022))
        r=n.m('ADD',n.m('SUBTRACT',rl,n.m('MULTIPLY',em,.18)),n.m('MULTIPLY',n.m('SUBTRACT',fine,.5),.35))
        return c,r,0.,h
    if k=='coat': c,r,met,h=lea((.074,.043,.028),(.030,.019,.014),(.21,.130,.078),.62)
    if k=='coat':
        hem=n.rng(n.m('ADD',z,n.m('MULTIPLY',n.m('SUBTRACT',big,.5),.34)),.72,.50); c=n.mix(n.m('MULTIPLY',hem,.55),c,(.050,.038,.028))
    elif k=='strap': c,r,met,h=lea((.036,.024,.019),(.015,.011,.009),(.11,.07,.046),.5,.5,.0018,.7)
    elif k=='strap2': c,r,met,h=lea((.170,.082,.036),(.080,.038,.018),(.33,.20,.11),.52,.5,.0022,.75)
    elif k=='boot': c,r,met,h=lea((.050,.033,.024),(.022,.015,.012),(.17,.11,.072),.5)
    elif k=='glove': c,r,met,h=lea((.060,.036,.025),(.028,.018,.014),(.17,.10,.065),.55)
    elif k=='patch': c,r,met,h=lea((.022,.016,.014),(.010,.008,.007),(.10,.07,.05),.45)
    elif k=='sole': c,r,met,h=lea((.030,.024,.020),(.015,.012,.010),(.09,.07,.05),.8)
    elif k in('steel','brass'):
        st=k=='steel'; e=n.edge(.004); sc=n.noise(60,7,.75,n.scale((1,.25,.6)),.8); scr=n.rng(sc,.58,.64)
        c=n.mix(n.rng(big,.3,.7),(.125,.13,.14) if st else (.25,.155,.06),(.20,.205,.215) if st else (.46,.31,.13))
        c=n.mix(n.m('MULTIPLY',scr,.5),c,(.40,.40,.40) if st else (.7,.52,.26)); c=n.mix(n.m('MULTIPLY',e,.8),c,(.66,.655,.64) if st else (.8,.6,.32))
        ru=n.m('MAXIMUM',n.m('MULTIPLY',n.rng(cav,.88,.45),n.rng(mid,.35,.6)),n.m('MULTIPLY',n.rng(n.noise(16,8,.7),.60,.70),.85))
        ru=n.m('MULTIPLY',ru,n.m('SUBTRACT',1,n.m('MULTIPLY',e,.7)))
        c=n.mix(ru,c,n.mix(fine,(.055,.030,.018),(.17,.075,.032)) if st else (.05,.045,.03))
        met=n.m('SUBTRACT',1,n.m('MULTIPLY',ru,.75)); r=n.m('ADD',n.rng(n.noise(45,6,.7),.3,.7,.40,.60),n.m('MULTIPLY',ru,.35))
        h=n.m('ADD',n.m('ADD',n.m('MULTIPLY',n.rng(n.vor(26),.0,.42),.0016),n.m('MULTIPLY',n.rng(n.noise(11,2),.60,.74),-.006)),n.m('ADD',n.m('MULTIPLY',ru,.0006),n.m('MULTIPLY',scr,-.0003)))
    elif k=='mail': # rows of small rings
        q=math.pi/.0085; a1=n.m('ABSOLUTE',n.m('SINE',n.m('MULTIPLY',n.m('ADD',n.m('ADD',x,y),z),q))); a2=n.m('ABSOLUTE',n.m('SINE',n.m('MULTIPLY',n.m('SUBTRACT',n.m('ADD',x,y),z),q))); d=n.m('MULTIPLY',a1,a2)
        c=n.mix(n.rng(d,.15,.75),(.020,.021,.024),(.21,.215,.225)); c=n.mix(n.m('MULTIPLY',n.rng(n.noise(18,6,.7),.52,.70),.6),c,(.09,.050,.030)); c=n.mix(n.rng(cav,.8,.35),c,(.012,.012,.014)); met=n.rng(d,.1,.5,.2,.9); r=n.m('ADD',.42,n.m('MULTIPLY',n.rng(big,.4,.7),.25)); h=n.m('MULTIPLY',d,.0022)
    elif k in('trouser','scarf','vest','quilt','tabard','trim','linen'):
        a,b={'trouser':((.046,.045,.040),(.020,.020,.019)),'scarf':((.205,.016,.013),(.075,.008,.008)),'vest':((.175,.155,.118),(.080,.070,.052)),'quilt':((.060,.062,.070),(.026,.027,.032)),'tabard':((.020,.062,.115),(.008,.024,.048)),'trim':((.42,.35,.23),(.20,.16,.10)),'linen':((.30,.265,.205),(.155,.130,.095))}[k]
        c=n.mix(n.rng(big,.3,.7),b,a); c=n.mix(n.m('MULTIPLY',n.rng(n.noise(45,6,.7),.45,.7),.4),c,b)
        w1=n.m('SINE',n.m('MULTIPLY',n.m('ADD',z,n.m('MULTIPLY',mid,.004)),1500)); w2=n.m('SINE',n.m('MULTIPLY',n.m('ADD',n.m('ADD',x,y),n.m('MULTIPLY',mid,.004)),1500)); wv=n.m('MULTIPLY',w1,w2)
        c=n.mix(n.m('MULTIPLY',n.rng(wv,.2,-1),.35),c,tuple(q*.5 for q in b)); h=n.m('ADD',n.m('MULTIPLY',wv,.00022),n.m('MULTIPLY',mid,.002)); r=.88
        if k in('vest','quilt'):
            q=math.pi/.042; d1=n.m('ABSOLUTE',n.m('SINE',n.m('MULTIPLY',n.m('ADD',x,z),q))); d2=n.m('ABSOLUTE',n.m('SINE',n.m('MULTIPLY',n.m('SUBTRACT',x,z),q))); d=n.m('POWER',n.m('MULTIPLY',d1,d2),.4)
            h=n.m('ADD',h,n.m('MULTIPLY',d,.0060)); c=n.mix(n.rng(d,.5,.12),c,tuple(q*.4 for q in b))
        pt=n.rng(n.g.outputs['Pointiness'],.51,.57); c=n.mix(n.m('MULTIPLY',pt,.35),c,tuple(min(1,q*1.9) for q in a)); c=n.mix(n.rng(cav,.85,.3),c,tuple(q*.3 for q in b))
    elif k=='wood':
        gr=n.noise(9,8,.7,n.scale((6,1,6)),2.); c=n.mix(n.rng(gr,.35,.65),(.045,.022,.012),(.155,.080,.038)); c=n.mix(n.m('MULTIPLY',n.edge(.005),.6),c,(.30,.19,.11)); c=n.mix(n.rng(cav,.8,.3),c,(.012,.008,.006)); h=n.m('MULTIPLY',gr,.0018); r=n.m('ADD',.45,n.m('MULTIPLY',gr,.25))
    elif k=='skin':
        def blob(px,py,pz,r0,r1):
            d=n.new('ShaderNodeVectorMath',operation='DISTANCE'); n.put(d.inputs[0],n.P); d.inputs[1].default_value=(px,py,pz); return n.rng(d.outputs['Value'],r1,r0)
        ez=J['joint-l-eye'][2]; c=n.mix(n.rng(n.noise(22,4),.3,.7),(.270,.135,.085),(.365,.200,.130)); 
        red=n.m('MAXIMUM',blob(0,-.185,ez-.032,.006,.030),n.m('MAXIMUM',blob(.045,-.135,ez-.035,.008,.034),blob(-.045,-.135,ez-.035,.008,.034)))
        red=n.m('MAXIMUM',red,n.m('MAXIMUM',blob(.08,-.04,ez-.01,.015,.03),blob(-.08,-.04,ez-.01,.015,.03)))
        c=n.mix(n.m('MULTIPLY',red,.5),c,(.42,.13,.085)); soc=n.m('MAXIMUM',blob(.032,-.16,ez,.012,.028),blob(-.032,-.16,ez,.012,.028)); c=n.mix(n.m('MULTIPLY',soc,.6),c,(.17,.075,.055))
        lip=blob(0,-.170,ez-.0735,.008,.020); c=n.mix(n.m('MULTIPLY',lip,.55),c,(.30,.105,.080))
        at=n.new('ShaderNodeAttribute',attribute_name='hm'); hmv=n.m('MULTIPLY',at.outputs['Fac'],n.rng(n.noise(420,2),.25,.6,.55,1.)); c=n.mix(n.m('MULTIPLY',hmv,.93),c,(.024,.016,.012))
        c=n.mix(n.m('MULTIPLY',n.rng(n.noise(60,5,.7),.55,.75),.35),c,(.16,.085,.055)); c=n.mix(n.rng(cav,.75,.2),c,(.075,.030,.020))
        def seg(a,b,r0,r1,wob=.0022): # soft line between two points, in the face plane
            wx=n.m('ADD',x,n.m('MULTIPLY',n.m('SUBTRACT',n.noise(95,3),.5),wob*2)); dx,dz=b[0]-a[0],b[1]-a[1]; L2=dx*dx+dz*dz
            px=n.m('SUBTRACT',wx,a[0]); pz=n.m('SUBTRACT',z,ez+a[1]); t=n.m('DIVIDE',n.m('ADD',n.m('MULTIPLY',px,dx),n.m('MULTIPLY',pz,dz)),L2,clamp=True)
            ex=n.m('SUBTRACT',px,n.m('MULTIPLY',t,dx)); ey=n.m('SUBTRACT',pz,n.m('MULTIPLY',t,dz)); d=n.m('SQRT',n.m('ADD',n.m('MULTIPLY',ex,ex),n.m('MULTIPLY',ey,ey)))
            return n.m('MULTIPLY',n.rng(d,r1,r0),n.rng(y,-.075,-.095))
        mx=lambda *v: v[0] if len(v)==1 else n.m('MAXIMUM',v[0],mx(*v[1:]))
        scar=mx(seg((-.020,.062),(-.040,-.050),.0005,.0024,.0045),seg((.050,-.022),(.040,-.040),.0004,.0017)); halo=mx(seg((-.020,.062),(-.040,-.050),.002,.010),seg((.050,-.022),(.040,-.040),.001,.005))
        c=n.mix(n.m('MULTIPLY',halo,.35),c,(.26,.075,.055)); c=n.mix(n.m('MULTIPLY',scar,.6),c,(.42,.235,.18))
        folds=mx(*[seg(a,b,.0002,.0050,.0030) for a,b in(((-.030,.046),(.005,.049)),((.005,.049),(.036,.045)),((-.024,.057),(.026,.058)),((.020,-.038),(.032,-.058)),((-.020,-.038),(-.032,-.058)),((.050,.004),(.060,.009)),((.050,-.001),(.061,-.003)),((.024,-.0135),(.042,-.012)))])
        folds=n.m('MULTIPLY',folds,n.rng(n.noise(70,3),.30,.65)); c=n.mix(n.m('MULTIPLY',folds,.32),c,(.14,.062,.043))
        grime=n.m('MULTIPLY',n.rng(n.noise(17,7,.72,None,.8),.53,.70),.55); c=n.mix(grime,c,(.085,.055,.038))
        po=n.vor(520); h=n.m('ADD',n.m('MULTIPLY',po,.00028),n.m('MULTIPLY',n.noise(75,5,.65),.0011)); h=n.m('ADD',h,n.m('ADD',n.m('MULTIPLY',scar,.0009),n.m('MULTIPLY',folds,-.0010))); r=n.m('ADD',.46,n.m('MULTIPLY',fine,.18))
    elif k=='eye':
        e=J['joint-l-eye']; dx=n.m('SUBTRACT',n.m('ABSOLUTE',x),e[0]); dz=n.m('SUBTRACT',z,e[2]); d=n.m('SQRT',n.m('ADD',n.m('POWER',dx,2),n.m('POWER',dz,2)))
        c=n.mix(n.rng(d,.0068,.0060),(.52,.45,.41),(.10,.19,.22)); c=n.mix(n.rng(d,.0030,.0025),c,(.004,.004,.004)); c=n.mix(n.rng(n.m('ABSOLUTE',n.m('SUBTRACT',d,.0062)),.0010,.0002),c,(.02,.03,.04)); h=0.; r=.12
    if k not in('skin','eye','wood'):
        c=n.mix(n.m('MULTIPLY',dust,n.rng(mid,.25,.6,.35,1.)),c,mud)
        if not isinstance(met,float): met=n.m('MULTIPLY',met,n.m('SUBTRACT',1,dust))
        r=n.m('ADD',r,n.m('MULTIPLY',dust,.25),clamp=True) if not isinstance(r,float) else r
    return c,r,met,h
ATL={'A':('head','eye_l','eye_r','coat','vest','scarf1','scarf2','scarft','gloves')}
def build(mode):
    for m in list(bpy.data.materials):
        k=m.name
        if k=='hair': continue
        m.use_nodes=True; t=m.node_tree; t.nodes.clear(); n=N(t); c,r,me,h=surf(k,n); out=n.new('ShaderNodeOutputMaterial')
        if mode in('pbr','nor'):
            b=n.new('ShaderNodeBsdfPrincipled'); bp=n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=1; bp.inputs['Distance'].default_value=1; n.put(bp.inputs['Height'],h); t.links.new(bp.outputs[0],b.inputs['Normal']); n.put(b.inputs['Base Color'],c); n.put(b.inputs['Roughness'],r); n.put(b.inputs['Metallic'],me); t.links.new(b.outputs[0],out.inputs[0])
        else:
            e=n.new('ShaderNodeEmission')
            if mode=='col': n.put(e.inputs[0],c)
            else:
                q=n.new('ShaderNodeCombineColor'); n.put(q.inputs[0],n.m('POWER',n.ao(.16,12),1.15)); n.put(q.inputs[1],r); n.put(q.inputs[2],me); n.put(e.inputs[0],q.outputs[0])
            t.links.new(e.outputs[0],out.inputs[0])
def attrs():
    o=bpy.data.objects['head']; m=o.data; p=np.array([v.co for v in m.vertices]); ez=J['joint-l-eye'][2]; x,y,z=p.T; z=z-ez
    hl=.066-.020*np.clip((np.abs(x)-.035)/.03,0,1)-np.clip((y+.115)/.03,0,1)*.030-np.clip((y+.045)/.05,0,1)*.075
    f=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
    ear=np.exp(-(((np.abs(x)-.082)/.012)**2+((y+.03)/.025)**2+((z+.012)/.04)**2)*1.2)
    h=f(-.006,.012,z-hl)*(1-ear); bd=f(-.045,-.062,z)*f(-.150,-.128,z)*f(-.045,-.075,y)*(1-f(-.052,-.035,z+.35*np.maximum(0,-.085-y))*(np.abs(x)>.03)); lip=np.exp(-((x/.022)**4+((z+.073)/.008)**2)); bd=bd*(1-lip)
    br=np.exp(-(((np.abs(x)-.031)/.02)**4+((z-.020)/.005)**2))*(y<-.12)*.7
    a=m.attributes.new('hm','FLOAT','POINT'); a.data.foreach_set('value',np.clip(np.maximum.reduce([h,bd*.8,br]),0,1))
if __name__=='__main__':
    import rnd
    bpy.ops.wm.open_mainfile(filepath=S+'/out/geo.blend'); attrs(); build('pbr')
    c=rnd.setup((620,900),16)
    exec(open(S+'/view.py').read().split("V=")[1].join(["V=",""]).split("for k in sys")[0])
    for k in sys.argv[1]: rnd.shot(c,f'{S}/out/m_{k}.png',*V[k][:4],lens=V[k][4])
    from PIL import Image
    im=[Image.open(f'{S}/out/m_{k}.png') for k in sys.argv[1]]; a=Image.new('RGB',(620*len(im),900)); [a.paste(x,(620*i,0)) for i,x in enumerate(im)]; a.save(S+'/out/m.png')
