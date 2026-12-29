"""Textures for the Unity game. Unity wants metalness in red and smoothness in alpha, so the web game's packed maps are re-packed."""
import os
from PIL import Image, ImageOps
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); O=R+'/unity/Assets/Sellsword/Art/tex/'; os.makedirs(O,exist_ok=True)
C=R+'/character/export/tex/'; E=R+'/environment/export/tex/'
def copy(a,b): Image.open(a).convert('RGB').save(O+b,quality=92)
def mask(metal,rough,b):
    z=Image.new('L',rough.size,0); m=metal or z; Image.merge('RGBA',(m,m,m,ImageOps.invert(rough))).resize((1024,1024),Image.LANCZOS).save(O+b,optimize=True)
for k in 'AB':
    copy(C+k+'_col.jpg',f'hero_{k}_c.jpg'); copy(C+k+'_nor.jpg',f'hero_{k}_n.jpg'); ao,ro,me=Image.open(C+k+'_orm.jpg').convert('RGB').split(); mask(me,ro,f'hero_{k}_m.png'); ao.resize((1024,1024)).save(O+f'hero_{k}_o.jpg',quality=88)
for k in ('floor','stone'):
    copy(E+k+'_c.jpg',k+'_c.jpg'); copy(E+k+'_n.jpg',k+'_n.jpg'); mask(None,Image.open(E+k+'_r.jpg').convert('L'),k+'_m.png')
