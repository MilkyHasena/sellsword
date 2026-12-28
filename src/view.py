from root import S
import sys
import bpy,rnd; bpy.ops.wm.open_mainfile(filepath=S+'/out/'+sys.argv[1]); c=rnd.setup((620,900),10)
V={'f':((0,0,.95),6,20,8,85),'k':((0,0,.95),6,200,12,85),'h':((0,-.05,1.68),1.5,25,8,85),'i':((0,0,.9),7,-40,50,85),'t':((0,0,1.35),2.6,-25,10,85),'w':((-.55,-.25,1.1),1.4,-20,15,85),'l':((0,0,.4),2.8,30,10,85)}
for k in sys.argv[2]: rnd.shot(c,f'{S}/out/v_{k}.png',*V[k][:4],lens=V[k][4])
from PIL import Image
im=[Image.open(f'{S}/out/v_{k}.png') for k in sys.argv[2]]; a=Image.new('RGB',(620*len(im),900)); [a.paste(x,(620*i,0)) for i,x in enumerate(im)]; a.save(S+'/out/v.png')
