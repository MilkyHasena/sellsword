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
for c in ['Idle','Sprint','Turn_L90','Turn_R90','Dodge_Roll']+re.findall(r"clip:'(\w+)'",rd('character/export/clips.js'))+['Walk_'+d for d in D]+['Jog_'+d for d in D]:
    if c not in have: bad.append(f'clips: the character has no {c}')
hc={a['name'] for a in glb('enemies/husk/export/husk.glb')['animations']}
for c in set(re.findall(r"this\.go\('(\w+)'",rd('enemies/husk/husk.js'))):
    if c not in hc: bad.append(f'clips: the husk has no {c}')
# who imports whom
MAY=dict(contract=['contract'],clothes=['clothes','contract'],character=['character','contract'],weapons=['weapons','contract'],environment=['environment','contract'],enemies=['enemies','contract','environment'],fx=['fx','contract','environment'],mechanics=['mechanics','contract','environment','weapons'],game=None)
OK={('character/viewer/inspect.js','mechanics/numbers.js'),('mechanics/systems/player.js','character/export/gaits.js'),('mechanics/systems/skills.js','character/export/clips.js')}
code=[f.replace(os.sep,'/') for d in MAY for f in glob.glob(d+'/**/*.js',recursive=True) if '/lib/' not in f.replace(os.sep,'/')]
for f in code:
    w=f.split('/')[0]
    for t in re.findall(r"from '(\.[^']+)'",rd(f)):
        q=os.path.normpath(os.path.join(os.path.dirname(f),t)).replace(os.sep,'/')
        if not os.path.exists(q): bad.append(f'imports: {f} asks for {q}, which does not exist')
        elif MAY[w] is not None and q.split('/')[0] not in MAY[w] and (f,q) not in OK: bad.append(f'imports: {f} may not use {q}')
    if w in('enemies','mechanics','character','clothes') and re.search(r'\bsnd\.|\bpuff\(',rd(f)): bad.append(f'events: {f} calls a sound or dust directly. Announce an event instead')
# every event is described, and every reaction answers a real event
doc=set(re.findall(r'`([a-z.]+)`',rd('contract/events.md'))); said=set()
for f in code:
    if f!='fx/reactions.js': said|=set(re.findall(r"(?:\bsay|\bemit)\('([a-z.]+)'",rd(f)))
for e in sorted(said-doc): bad.append(f'events: {e} is announced but not described in contract/events.md')
rx=rd('fx/reactions.js'); rx=rx[rx.index('const R={'):rx.index('// damage and death belong')]
answered=set(re.findall(r"'?([a-z.]+)'?\(e?\)\{",rx))-{'if'}
for e in sorted(answered-said): bad.append(f'events: fx/reactions.js answers {e}, which nobody announces')
made=set(re.findall(r'\bB\.([a-z_]+)=',rd('fx/sfx/sound.js')))
for s in sorted(set(re.findall(r"(?:from|snd\.play)\((?:e\.drag\?)?'([a-z_]+)'",rx))-made): bad.append(f'sounds: {s} is asked for but not made')
# skills: every name in a skill file leads somewhere
clipn=set(re.findall(r'^\s*(clip_\w+):',rd('character/export/clips.js'),re.M)); sockets=json.loads(rd('contract/sockets.json'))['sockets']; fxn={x for f in glob.glob('fx/vfx/*.js') for x in re.findall(r'^\s*(fx_\w+)\(',rd(f),re.M)}; keys={}
for n in json.loads(rd('mechanics/skills/index.json')):
    f=f'mechanics/skills/{n}.json'
    if not os.path.exists(f): bad.append(f'skills: index.json lists {n}, but there is no {f}'); continue
    d=json.loads(rd(f))
    if d['id']!=n: bad.append(f'skills: {f} calls itself {d["id"]}')
    many=lambda x:x if isinstance(x,list) else [x]
    for c in many(d['clip']):
        if c not in clipn: bad.append(f'skills: {n} asks for {c}, which is not in character/export/clips.js')
    if sum(k in d for k in('shot','area','rain'))!=1: bad.append(f'skills: {n} needs one of shot, area or rain')
    for c in many((d.get('shot') or d.get('area') or d.get('rain') or {}).get('socket')):
        if c not in sockets: bad.append(f'skills: {n} uses the socket {c}, which is not in the contract')
    keys[n]=d['key']
    for m,v in d['on'].items():
        if m not in('start','release','flight','fall','hit'): bad.append(f'skills: {n} has effects for "{m}", which never happens')
        if v.get('fx') and v['fx'] not in fxn: warn.append(f'skills: {n} asks for the effect {v["fx"]}, not made yet')
        if v.get('sfx') and v['sfx'] not in made: warn.append(f'skills: {n} asks for the sound {v["sfx"]}, not made yet')
# styles: their skills exist, share no key, and every skill belongs to one
used=set()
for i,main,l,rest in re.findall(r"\{id:'(\w+)'.*?main:'(\w+)',skills:\[([^\]]*)\](.*?)\}",rd('weapons/data/styles.js')):
    mine_=re.findall(r"'(\w+)'",l)+([main] if main!='shot' else []); used|=set(mine_)
    for n in mine_:
        if n not in keys: bad.append(f'styles: {i} uses {n}, which is not in mechanics/skills/index.json')
    k=[keys[n] for n in mine_ if n in keys]
    for x in {x for x in k if k.count(x)>1}: bad.append(f'styles: two skills of {i} share the key {x}')
    for x in re.findall(r"hands:'(\w+)'",rest):
        if x not in fxn: warn.append(f'styles: {i} asks for the effect {x}, not made yet')
for n in sorted(set(keys)-used): warn.append(f'skills: {n} belongs to no style, so nobody can use it')
# items: each is a piece he can wear, and every bonus and power is one the game knows
LT=json.loads(rd('mechanics/items/loot.json')); OF=json.loads(rd('clothes/outfits.json'))['outfits']; st=rd('mechanics/stats.js'); pw=set(re.findall(r"'(\w+)'",re.search(r'POWERS=\[(.*?)\]',st).group(1))); known=set(re.findall(r"[vk]\('(\w+)'",st))
for k,x in LT['bases'].items():
    if x['slot'] not in OF.get(x['outfit'],{}).get('items',{}): bad.append(f'items: {k} should look like the {x["slot"]} of {x["outfit"]}, which does not exist')
for k in LT['stats']:
    if k not in known: bad.append(f'items: the bonus {k} does nothing, because mechanics/stats.js does not read it')
for w,l in [(k,x['stats']) for k,x in [*LT['bases'].items(),*LT['uniques'].items()]]+[('an affix',{a['stat']:1}) for a in LT['affixes']]:
    for k in l:
        if k not in LT['stats']: bad.append(f'items: {w} gives {k}, which is not in "stats"')
for k,x in LT['uniques'].items():
    if x['base'] not in LT['bases']: bad.append(f'items: {k} is made from {x["base"]}, which is not in "bases"')
    if x.get('power') and (x['power'] not in pw or x['power'] not in LT['powers']): bad.append(f'items: {k} has the power {x["power"]}, which nothing handles')
# clothes: every item has its piece, on bones he has, and nothing is left over
O=json.loads(rd('clothes/outfits.json')); parts={n['name'] for n in pl['nodes'] if 'mesh' in n}
for i,o in O['outfits'].items():
    f=f'clothes/export/{o["model"]}.glb'
    if not os.path.exists(f): bad.append(f'clothes: {i} needs {f}'); continue
    g=glb(f); have_={n['name'].split('__')[0] for n in g['nodes'] if 'mesh' in n}
    for s in o['items']:
        if s not in O['slots']: bad.append(f'clothes: {i} has an item for {s}, which is not a slot')
        elif s not in have_: bad.append(f'clothes: {i} names an item for {s}, but {f} has no piece for it')
    for s in have_-set(o['items']): bad.append(f'clothes: {f} has a piece for {s} that clothes/outfits.json does not name')
    for sk_ in g['skins']:
        lost=[g['nodes'][k]['name'] for k in sk_['joints'] if g['nodes'][k]['name'] not in b]
        if lost: bad.append(f'clothes: {i} uses bones he does not have: {", ".join(lost[:3])}'); break
    for l in o.get('hides',{}).values():
        for n in l:
            if not any(p.split('__')[0]==n for p in parts): bad.append(f'clothes: {i} hides {n}, which is not a part of his body')
    if o['texture']!='character':
        for m in('col','nor','orm'):
            if not os.path.exists(f'clothes/export/tex/{o["texture"]}_{m}.jpg'): bad.append(f'clothes: {i} has no texture {o["texture"]}_{m}')
for k in('bare','start'):
    if O[k] not in O['outfits']: bad.append(f'clothes: "{k}" names {O[k]}, which is not an outfit')
# packs: every kind exists, and each area has room for them
import math
P=json.loads(rd('environment/export/plan.js').split('PLAN=')[1].rstrip().rstrip(';')); room=lambda x,z:any(a<=x<=b and c<=z<=d for a,b,c,d in P['rects']) and all(math.hypot(x-u,z-v)>w+.55 for u,v,w in P['cols'])
kinds=set(re.findall(r'(\w+):\d',re.search(r'POOL=\{([^}]*)\}',rd('enemies/enemies.js'))[1]))
for lv in re.split(r"\n  \{id:'",rd('environment/encounters.js'))[1:]:
    name=lv.split("'")[0]; areas=[a[:4] for a in re.findall(r"\{id:'([^']+)',at:\[([-\d.]+),([-\d.]+)\],r:([\d.]+)([^}]*)\}",lv) if 'boss' not in a[4]]; waves=[{k:int(v) for k,v in re.findall(r'(\w+):(\d+)',w)} for w in re.findall(r'\{([^{}]*)\}',lv[lv.index('waves:'):])]
    if len(areas)!=len(waves): bad.append(f'packs: {name} has {len(areas)} areas but {len(waves)} waves')
    for w in waves:
        for k in w:
            if k not in kinds: bad.append(f'packs: a wave of {name} asks for {k}, which is not in enemies/enemies.js')
    most=max(sum(w.values()) for w in waves)
    for n,x,z,q in areas: # any wave can come up in any area
        x,z,q=float(x),float(z),float(q); free=sum(room(x+i*.5,z+j*.5) for i in range(-20,21) for j in range(-20,21) if math.hypot(i*.5,j*.5)<=q)*.25
        if free<2.2*most: bad.append(f'packs: {n} may have to hold {most} enemies but has only {free:.0f} square metres of free ground')
    for what,p in(('start',re.search(r'start:\[([-\d.]+),([-\d.]+)\]',lv)),('way',re.search(r'way:\{at:\[([-\d.]+),([-\d.]+)\]',lv))):
        if not room(float(p[1]),float(p[2])): bad.append(f'levels: the {what} of {name} is not on free ground')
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
