"""Gives every Unity asset a fixed id, so references survive when the project is opened on another computer. Never changes an existing one."""
import os,hashlib
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))+'/unity/'
for d,ds,fs in os.walk(R+'Assets'):
    for n in ds+[f for f in fs if not f.endswith('.meta') and not f.startswith('.')]:
        p=os.path.join(d,n)
        if os.path.exists(p+'.meta'): continue
        g=hashlib.md5(('sellsword/'+os.path.relpath(p,R)).encode()).hexdigest()
        open(p+'.meta','w').write(f'fileFormatVersion: 2\nguid: {g}\n'+('folderAsset: yes\n' if os.path.isdir(p) else ''))
