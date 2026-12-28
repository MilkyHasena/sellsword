from root import S,REPO
import json
e=json.load(open(S+'/out/env.json')); w=json.load(open(S+'/out/world.json')); k=json.load(open(S+'/out/crypts.json'))
yard=[[x,z,.44] for x,z,r in e['cols'] if r==.74]+[[-4.7,-4.7,.62]]
def zones(l):
    g={}
    for n,x,z,a,s,zn,m in l: g.setdefault(zn,{}).setdefault(n,[]).append([x,z,round(a+(3.14159 if m else 0),3),s])
    return g
# both levels stand in one world, so ground, solid things and walls are single lists. What is only looked at is kept apart, to draw one level at a time
d=dict(rects=w['rects']+k['rects'],cols=[[round(v,3) for v in c] for c in e['cols']]+w['cols']+k['cols'],braziers=e['braziers']+w['braziers']+k['braziers'],tall=yard+w['tall']+k['tall'],walls=[[-11.6,-11.6,-10.4,11],[-11.6,-11.6,11,-10.4]]+w['walls']+k['walls'],trees=[[-8.7,4.9]]+w['trees'],
  look=[dict(braziers=e['braziers']+w['braziers'],candles=e['candles']+w['candles'],put=zones(w['put'])),dict(braziers=k['braziers'],candles=k['candles'],put=zones(k['put']))])
open(REPO+'/environment/export/plan.js','w').write('// Written by environment/kit/plan.py from the level builders: walkable ground, solid things, fires, candles and where every piece stands.\nexport const PLAN='+json.dumps(d,separators=(',',':'))+';\n')
