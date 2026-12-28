#!/usr/bin/env python3
"""Sellsword: build, check, test and play.

Play
  python make.py serve            play at http://localhost:8000 (needs only Python)
Check
  python make.py check            do the parts still follow the contract?
  python make.py test             all browser tests (needs Playwright)
  python make.py test golden      one test, or several names
Build (each updates that workshop's export/ folder)
  python make.py character        body, clothes, textures, rig and clips (several minutes)
  python make.py animation        rig and clips only, keeps the textures
  python make.py clothes [NAME]   the outfits in clothes/source (the first outfit is made by character)
  python make.py husk             the husk: body and clips
  python make.py spider           the spider: body and skeleton
  python make.py courtyard        the courtyard, and the floor, stone and wood textures
  python make.py level            colonnade, hall, terrace, bridge and graveyard
Other
  python make.py run FILE ...     run one of the Blender scripts by itself, with its options
  python make.py pack             copy just what the web page needs into dist/
"""
import sys,os,subprocess,json,shutil,glob
R=os.path.dirname(os.path.abspath(__file__)); os.chdir(R)
CH,EN='character/export/','environment/export/'
def py(f,*a,**env):
    print('>',f,*a,flush=True); os.makedirs(os.path.join(os.path.dirname(f),'out'),exist_ok=True)
    subprocess.run([sys.executable,f,*map(str,a)],check=True,env={**os.environ,**env,'PYTHONPATH':os.path.join(R,'tools','blender')+os.pathsep+os.environ.get('PYTHONPATH','')})
def gltf(*a):
    x=shutil.which('gltf-transform',path=os.path.join(R,'node_modules','.bin')+os.pathsep+os.environ.get('PATH',''))
    if not x: sys.exit('gltf-transform not found: run "npm install" in this folder first')
    subprocess.run([x,*a],check=True,stdout=subprocess.DEVNULL)
Q=lambda **k:[x for n,v in k.items() for x in('--quantize-'+n,str(v))]
def character():
    s='character/source/'; py(s+'build.py'); py(s+'pack.py'); res=os.environ.get('BAKE_SIZE','2048')
    for m in('col','orm','nor'):
        for a in 'AB': py(s+'bake.py',a,m,res)
    from PIL import Image
    for a in 'AB':
        for m,q in(('col',90),('nor',90),('orm',86)): Image.open(f'{s}out/{a}_{m}.png').convert('RGB').save(f'{CH}tex/{a}_{m}.jpg',quality=q,subsampling=0 if m!='col' else 2)
    animation()
def animation():
    o='character/source/out/'; py('character/source/export.py'); gltf('quantize',o+'mercenary.glb',o+'m1.glb',*Q(position=16,normal=10,texcoord=14,weight=8)); gltf('resample',o+'m1.glb',CH+'mercenary.glb'); worn('sellsword',o+'sellsword.glb'); sizes()
def worn(n,f): gltf('quantize',f,f'clothes/export/{n}.glb',*Q(position=16,normal=10,texcoord=14,weight=8))
def clothes():
    from PIL import Image
    for n in sys.argv[2:] or ['warden','linen']:
        o='clothes/source/'; py(f'{o}{n}.py',RIG=RIG); worn(n,f'{o}out/{n}.glb')
        for m,q in(('col',90),('nor',88),('orm',85)): Image.open(f'{o}out/{n}_{m}.png').convert('RGB').save(f'clothes/export/tex/{n}_{m}.jpg',quality=q,subsampling=0 if m!='col' else 2)
    sizes()
def husk():
    o='enemies/husk/source/'; py(o+'model.py'); py(o+'clips.py'); gltf('quantize',o+'out/husk.glb',o+'out/m2.glb',*Q(position=14,normal=8,weight=8,color=8)); gltf('resample',o+'out/m2.glb','enemies/husk/export/husk.glb'); sizes()
def spider(): o='enemies/spider/source/'; py(o+'model.py'); gltf('quantize',o+'out/spider.glb','enemies/spider/export/spider.glb',*Q(position=14,normal=8,weight=8,color=8)); sizes()
def mourner(): o='enemies/mourner/source/'; py(o+'model.py'); gltf('quantize',o+'out/mourner.glb','enemies/mourner/export/mourner.glb',*Q(position=14,normal=8,weight=8,color=8)); sizes()
def king(): o='enemies/king/source/'; py(o+'model.py'); gltf('quantize',o+'out/king.glb','enemies/king/export/king.glb',*Q(position=14,normal=8,weight=8,color=8)); sizes()
def courtyard(): k='environment/kit/'; py(k+'tex.py'); py(k+'courtyard.py'); gltf('quantize',k+'out/env.glb',EN+'courtyard.glb',*Q(position=14,normal=8,texcoord=16,color=8)); py(k+'plan.py'); sizes()
def level(): k='environment/kit/'; py(k+'world.py'); gltf('quantize',k+'out/world.glb',EN+'world.glb',*Q(position=14,normal=8,texcoord=16,color=8)); py(k+'plan.py'); sizes()
def crypts(): k='environment/kit/'; py(k+'crypts.py'); gltf('quantize',k+'out/crypts.glb',EN+'crypts.glb',*Q(position=14,normal=8,texcoord=16,color=8)); py(k+'plan.py'); sizes()
def sizes():
    """file sizes for the loading bar"""
    f=[CH+'mercenary.glb',EN+'courtyard.glb',EN+'world.glb',EN+'crypts.glb',*sorted(glob.glob('enemies/*/export/*.glb')),*sorted(glob.glob(CH+'tex/*')),*glob.glob('clothes/export/sellsword.glb'),*sorted(glob.glob(EN+'tex/*'))]; z={'./'+x.replace(os.sep,'/'):os.path.getsize(x) for x in f}
    open('game/sizes.js','w',encoding='utf8').write('// Written by make.py.\nexport const SIZES='+json.dumps(z,separators=(',',':'))+';\n'); print('the page loads',round(sum(z.values())/1e6,1),'MB')
def serve():
    import http.server; H=http.server.SimpleHTTPRequestHandler; H.extensions_map.update({'.js':'text/javascript','.glb':'model/gltf-binary'})
    print('http://localhost:8000  (Ctrl+C to stop)'); http.server.ThreadingHTTPServer(('127.0.0.1',8000),H).serve_forever()
ALL=['golden','feel','metric','cloth','walkall','input','audio-rates','fight','spider-fight','dodge','gaits','level','controls','skill','style','loot','mourner','king','reach','menu','run','clothes']
def test():
    os.makedirs('tools/tests/out',exist_ok=True)
    for t in sys.argv[2:] or ALL: print('---',t,flush=True); subprocess.run(['node',f'tools/tests/{t}.cjs'],check=True)
def check(): subprocess.run([sys.executable,'tools/check.py'],check=True)
RIG='../../../character/source/out/rig.json' # the mercenary's skeleton, as seen from another workshop's out folder
def run(): py(*sys.argv[2:],**({'RIG':RIG} if sys.argv[2].startswith('clothes/') else {}))
def page_files():
    f=['index.html']
    for d in('contract','character','clothes','environment','fx','enemies','mechanics','weapons','game'):
        for b,_,n in os.walk(d):
            p=b.replace(os.sep,'/').split('/')
            if 'source' in p or 'kit' in p or 'out' in p: continue
            f+=[b.replace(os.sep,'/')+'/'+x for x in sorted(n) if x.endswith(('.js','.glb','.jpg')) or 'LICENSE' in x or x=='sockets.json' or (p[-1]=='skills' and x.endswith('.json')) or x in('outfits.json','loot.json')]
    return f
def pack():
    shutil.rmtree('dist',ignore_errors=True)
    for f in page_files(): os.makedirs(os.path.dirname('dist/'+f),exist_ok=True); shutil.copy(f,'dist/'+f)
    print('dist/:',len(page_files()),'files,',round(sum(map(os.path.getsize,page_files()))/1e6,1),'MB')
if __name__=='__main__':
    c=dict(character=character,animation=animation,clothes=clothes,husk=husk,spider=spider,mourner=mourner,king=king,courtyard=courtyard,level=level,crypts=crypts,sizes=sizes,serve=serve,test=test,check=check,run=run,pack=pack).get(sys.argv[1] if len(sys.argv)>1 else '')
    if not c: sys.exit(__doc__)
    c()
