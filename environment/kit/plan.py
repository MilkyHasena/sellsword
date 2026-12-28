from root import S,REPO
import json
e=json.load(open(S+'/out/env.json')); w=json.load(open(S+'/out/world.json')); g={}
yard=[[x,z,.44] for x,z,r in e['cols'] if r==.74]+[[-4.7,-4.7,.62]]
for n,x,z,a,s,zn,m in w['put']: g.setdefault(zn,{}).setdefault(n,[]).append([x,z,round(a+(3.14159 if m else 0),3),s])
d=dict(rects=w['rects'],cols=[[round(v,3) for v in c] for c in e['cols']]+w['cols'],braziers=e['braziers']+w['braziers'],tall=yard+w['tall'],walls=[[-11.6,-11.6,-10.4,11],[-11.6,-11.6,11,-10.4]]+w['walls'],candles=e['candles']+w['candles'],trees=[[-8.7,4.9]]+w['trees'],put=g)
open(REPO+'/environment/export/plan.js','w').write('// Written by environment/kit/plan.py from the level builder: walkable ground, solid things, fires, candles and where every piece stands.\nexport const PLAN='+json.dumps(d,separators=(',',':'))+';\n')
