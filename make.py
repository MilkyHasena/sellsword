#!/usr/bin/env python3
"""Build the mercenary and his courtyard.

  python make.py character   geometry, textures, rig, animation (bakes textures, takes several minutes)
  python make.py animation   rig and animation only, keeps the baked textures
  python make.py enemy       the husk: body, shroud and clips
  python make.py spider      the spider: body and skeleton
  python make.py courtyard   courtyard geometry and floor, stone and wood textures
  python make.py level       the colonnade, hall, terrace, bridge and graveyard
  python make.py site        pack the results into site/ (run by the commands above too)
  python make.py serve       play it at http://localhost:8000
  python make.py test        browser tests (needs Playwright)
"""
import sys,os,subprocess,json,re,shutil
R=os.path.dirname(os.path.abspath(__file__)); os.chdir(R)
def py(*a): print('>',*a,flush=True); subprocess.run([sys.executable,*map(str,a)],check=True)
def character():
    py('src/build.py'); py('src/pack.py'); res=os.environ.get('BAKE_SIZE','2048')
    for m in('col','orm','nor'):
        for a in 'AB': py('src/bake.py',a,m,res)
    animation(True)
def animation(tex=False): py('src/export.py'); site(tex)
def courtyard(): py('src/tex.py'); py('src/env.py'); site()
def level(): py('src/world.py'); site()
def enemy(): py('src/husk.py'); py('src/husk_anim.py'); site()
def spider(): py('src/spider.py'); site()
def gltf(*a):
    x=shutil.which('gltf-transform',path=os.path.join(R,'node_modules','.bin')+os.pathsep+os.environ.get('PATH',''))
    if not x: sys.exit('gltf-transform not found: run "npm install" in this folder first')
    subprocess.run([x,*a],check=True,stdout=subprocess.DEVNULL)
def site(tex=False):
    from PIL import Image
    if os.path.exists('out/mercenary.glb'):
        gltf('quantize','out/mercenary.glb','out/m1.glb','--quantize-position','16','--quantize-normal','10','--quantize-texcoord','14','--quantize-weight','8'); gltf('resample','out/m1.glb','site/mercenary.glb')
    if os.path.exists('out/env.glb'): gltf('quantize','out/env.glb','site/courtyard.glb','--quantize-position','14','--quantize-normal','8','--quantize-texcoord','16','--quantize-color','8')
    if os.path.exists('out/spider.glb'): gltf('quantize','out/spider.glb','site/spider.glb','--quantize-position','14','--quantize-normal','8','--quantize-weight','8','--quantize-color','8')
    if os.path.exists('out/husk.glb'): gltf('quantize','out/husk.glb','out/m2.glb','--quantize-position','14','--quantize-normal','8','--quantize-weight','8','--quantize-color','8'); gltf('resample','out/m2.glb','site/husk.glb')
    if tex:
        for a in 'AB':
            for m,q in(('col',90),('nor',90),('orm',86)): Image.open(f'out/{a}_{m}.png').convert('RGB').save(f'site/tex/{a}_{m}.jpg',quality=q,subsampling=0 if m!='col' else 2)
    if os.path.exists('out/world.glb'): gltf('quantize','out/world.glb','site/world.glb','--quantize-position','14','--quantize-normal','8','--quantize-texcoord','16','--quantize-color','8')
    if os.path.exists('out/world.json'): py('src/plan.py')
    s=open('site/game.js',encoding='utf8').read(); d=lambda v:json.dumps(v,separators=(',',':'))
    z={'./'+u:os.path.getsize('site/'+u) for u in ['mercenary.glb','courtyard.glb','world.glb','husk.glb','spider.glb']+['tex/'+x for x in sorted(os.listdir('site/tex'))]}
    s=re.sub(r'const SIZES=\{.*?\},total',lambda m:'const SIZES='+d(z)+',total',s,count=1); open('site/game.js','w',encoding='utf8').write(s); print('site/ updated,',round(sum(z.values())/1e6,1),'MB')
def serve():
    import http.server,functools; H=http.server.SimpleHTTPRequestHandler; H.extensions_map.update({'.js':'text/javascript','.glb':'model/gltf-binary'})
    print('http://localhost:8000  (Ctrl+C to stop)'); http.server.ThreadingHTTPServer(('127.0.0.1',8000),functools.partial(H,directory='site')).serve_forever()
def test():
    for t in('feel','metric','cloth','walkall','input','audio-rates','fight','spider-fight','dodge','gaits','level','controls'): print('---',t,flush=True); subprocess.run(['node',f'tests/{t}.cjs'],check=True)
if __name__=='__main__':
    c=dict(character=character,animation=animation,enemy=enemy,spider=spider,courtyard=courtyard,level=level,site=site,serve=serve,test=test).get(sys.argv[1] if len(sys.argv)>1 else '')
    if not c: sys.exit(__doc__)
    c()
