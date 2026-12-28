from root import S
import sys
from mats import *
a,mode=sys.argv[1],sys.argv[2]; R=int(sys.argv[3])
bpy.ops.wm.open_mainfile(filepath=S+'/out/packed.blend'); build(mode)
s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples={'col':6,'orm':8,'nor':5}[mode]; s.cycles.use_denoising=False; s.render.threads_mode='FIXED'; s.render.threads=2
im=bpy.data.images.new('b',R,R,float_buffer=False); im.colorspace_settings.name='sRGB' if mode=='col' else 'Non-Color'
o=bpy.data.objects['atlas'+a]
for m in o.data.materials:
    x=m.node_tree.nodes.new('ShaderNodeTexImage'); x.image=im; m.node_tree.nodes.active=x
bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
s.render.bake.margin=8
bpy.ops.object.bake(type='NORMAL' if mode=='nor' else 'EMIT')
im.filepath_raw=f'{S}/out/{a}_{mode}.png'; im.file_format='PNG'; im.save(); print('done',a,mode)
