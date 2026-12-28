#!/usr/bin/env python3
"""Do the parts still follow the contract? Run with: python make.py check"""
import json,struct,re,os,glob,fnmatch,sys
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); bad=[]; warn=[]
rd=lambda f:open(f,encoding='utf8').read()
def glb(f): b=open(f,'rb').read(); return json.loads(b[20:20+struct.unpack('<I',b[12:16])[0]])
def bones(j):
    N=j['nodes']; J=j['skins'][0]['joints']; par={c:i for i,n in enumerate(N) for c in n.get('children',[])}; return {N[i]['name']:(N[par[i]]['name'] if par.get(i) in J else None) for i in J}
# skeleton: the player has every body bone in its place, and enemies built on it keep the names they use
sk=json.loads(rd('contract/skeleton.json'))['body']; pl=glb('character/export/mercenary.glb'); b=bones(pl)
for k,p in sk.items():
    if k not in b: bad.append(f'skeleton: the character has lost the bone {k}')
    elif b[k]!=p: bad.append(f'skeleton: {k} hangs from {b[k]}, the contract says {p}')
for k,v in json.loads(rd('contract/sockets.json'))['sockets'].items():
    if v['bone'] not in sk: bad.append(f'sockets: {k} uses the bone {v["bone"]}, which is not in skeleton.json')
# clips the code asks for exist
have={a['name'] for a in pl['animations']}; D='F FL L BL B BR R FR'.split()
for c in ['Idle','Sprint','Turn_L90','Turn_R90','Dodge_Roll']+['Walk_'+d for d in D]+['Jog_'+d for d in D]:
    if c not in have: bad.append(f'clips: the character has no {c}')
hc={a['name'] for a in glb('enemies/husk/export/husk.glb')['animations']}
for c in set(re.findall(r"this\.go\('(\w+)'",rd('enemies/husk/husk.js'))):
    if c not in hc: bad.append(f'clips: the husk has no {c}')
# who imports whom
MAY=dict(contract=['contract'],character=['character','contract'],weapons=['weapons','contract'],environment=['environment','contract'],enemies=['enemies','contract','environment'],fx=['fx','contract','environment'],mechanics=['mechanics','contract','environment','weapons'],game=None)
OK={('character/viewer/inspect.js','mechanics/numbers.js'),('mechanics/systems/player.js','character/export/gaits.js')}
code=[f.replace(os.sep,'/') for d in MAY for f in glob.glob(d+'/**/*.js',recursive=True) if '/lib/' not in f.replace(os.sep,'/')]
for f in code:
    w=f.split('/')[0]
    for t in re.findall(r"from '(\.[^']+)'",rd(f)):
        q=os.path.normpath(os.path.join(os.path.dirname(f),t)).replace(os.sep,'/')
        if not os.path.exists(q): bad.append(f'imports: {f} asks for {q}, which does not exist')
        elif MAY[w] is not None and q.split('/')[0] not in MAY[w] and (f,q) not in OK: bad.append(f'imports: {f} may not use {q}')
    if w in('enemies','mechanics','character') and re.search(r'\bsnd\.|\bpuff\(',rd(f)): bad.append(f'events: {f} calls a sound or dust directly. Announce an event instead')
# every event is described, and every reaction answers a real event
doc=set(re.findall(r'`([a-z.]+)`',rd('contract/events.md'))); said=set()
for f in code:
    if f!='fx/reactions.js': said|=set(re.findall(r"(?:\bsay|\bemit)\('([a-z.]+)'",rd(f)))
for e in sorted(said-doc): bad.append(f'events: {e} is announced but not described in contract/events.md')
rx=rd('fx/reactions.js'); rx=rx[rx.index('const R={'):rx.index('// damage and death belong')]
answered=set(re.findall(r"'?([a-z.]+)'?\(e?\)\{",rx))-{'if'}
for e in sorted(answered-said): bad.append(f'events: fx/reactions.js answers {e}, which nobody announces')
made=set(re.findall(r'^\s*B\.([a-z]+)=',rd('fx/sfx/sound.js'),re.M))|set(re.findall(r'\bB\.([a-z]+)=many',rd('fx/sfx/sound.js')))
for s in sorted(set(re.findall(r"from\((?:e\.drag\?)?'([a-z]+)'",rx))-made): bad.append(f'sounds: {s} is asked for but not made')
# sizes
B=json.loads(rd('contract/budgets.json')); tri=lambda j:sum(j['accessors'][p['indices']]['count']//3 for m in j['meshes'] for p in m['primitives'])
def size(what,n,q,unit):
    if n>q['most']: bad.append(f'budget: {what} has {n:,} {unit}, the most allowed is {q["most"]:,}')
    elif n>q['limit']: warn.append(f'budget: {what} has {n:,} {unit}, the goal is {q["limit"]:,}')
for pat,q in B['triangles'].items():
    for f in glob.glob(pat): size(f.replace(os.sep,'/'),tri(glb(f)),q,'triangles')
z=json.loads(re.search(r'\{.*\}',rd('game/sizes.js'))[0]); size('the whole page',round(sum(z.values())/1e6),B['megabytes']['the whole page'],'MB')
for f,n in z.items():
    if not os.path.exists(f) or os.path.getsize(f)!=n: bad.append(f'sizes: {f} has changed. Run python make.py sizes'); break
for x in warn: print('note  ',x)
for x in bad: print('BROKEN',x)
print('\nThe contract holds.' if not bad else f'\n{len(bad)} thing(s) to fix.'); sys.exit(1 if bad else 0)
