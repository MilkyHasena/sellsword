from root import S
import os
import sys
from clips import *
from outfit import split,SLOTS
bpy.ops.wm.open_mainfile(filepath=S+'/out/packed.blend')
rng=np.random.default_rng(1)
# per-strand hair tint as vertex colour
h=bpy.data.objects['hair'].data; tn=np.empty(len(h.vertices)); h.attributes['tint'].data.foreach_get('value',tn); h.attributes.remove(h.attributes['tint']); ca=h.color_attributes.new('Color','FLOAT_COLOR','POINT')
ca.data.foreach_set('color',np.stack([tn,tn*.98,tn*.95,np.ones_like(tn)],1).ravel())
for nm in('atlasA','atlasB'):
    m=bpy.data.objects[nm].data; mt=bpy.data.materials.new(nm); m.materials.clear(); m.materials.append(mt); m.polygons.foreach_set('material_index',[0]*len(m.polygons))
    for a in list(m.attributes): 
        if a.name=='hm': m.attributes.remove(a)
# coat skirt: hold it still under the belts, then release gradually so the hips do not flare
_b=bpy.data.objects['atlasB']; _g={g.index:g.name for g in _b.vertex_groups}; _pv=_b.vertex_groups['pelvis']; _S=lambda a,b,x:(lambda t:t*t*(3-2*t))(min(1,max(0,(x-a)/(b-a)))); _n=0
for v in _b.data.vertices:
    cw=[g for g in v.groups if _g[g.group].startswith('coat_') and g.weight>1e-6]
    if not cw: continue
    q=(1.115-v.co.z)/.645; h1=_S(.14,.32,q); h2=_S(.18,.72,q); k=min(1,h2/h1) if h1>1e-4 else 0; mv=0
    for g in cw: d=g.weight*(1-k); g.weight-=d; mv+=d
    _pv.add([v.index],mv,'ADD'); _n+=1
print('skirt verts reweighted',_n)
# into slots: the body stays with the character, the rest becomes the first outfit
for nm in('atlasA','atlasB'): split(bpy.data.objects[nm])
h=bpy.data.objects['hair']; tp=np.empty(len(h.data.polygons),int); h.data.attributes['top'].data.foreach_get('value',tp); h.data.attributes.new('slot','INT','FACE').data.foreach_set('value',tp.tolist()); h.data.attributes.remove(h.data.attributes['top']); split(h,lambda k:('hair_face','hair_top')[k])
o=rigup(); bake(o); o.animation_data.action=bpy.data.actions['Idle']
meta={'clips':{n:{'T':T,'loop':l} for n,(f,T,l) in clips().items()},'walk':{n:dict(zip(('v','T'),params(p)),phi=p) for n,p in DIRS},'ds':.61}
json.dump(meta,open(S+'/out/meta.json','w'))
bpy.context.scene.frame_set(0)
BODY=[q for q in bpy.data.objects if q.type=='MESH' and q.name.startswith(('body__','hair_'))]; WORN=[q for q in bpy.data.objects if q.type=='MESH' and q not in BODY]; print('body',[q.name for q in BODY],'worn',[q.name for q in WORN])
def only(L): bpy.ops.object.select_all(action='DESELECT'); [q.select_set(True) for q in [*L,o]]
only(WORN); bpy.ops.export_scene.gltf(filepath=S+'/out/sellsword.glb',export_animations=False,export_yup=True,export_skins=True,export_influence_nb=4,use_selection=True)
only(BODY); bpy.ops.export_scene.gltf(filepath=S+'/out/mercenary.glb',use_selection=True,export_animations=True,export_animation_mode='ACTIONS',export_force_sampling=True,export_optimize_animation_size=True,export_yup=True,export_vertex_color='ACTIVE',export_skins=True,export_influence_nb=4,export_frame_range=False,export_anim_single_armature=True)

# Ready-to-open Blender file: rig, all clips and the baked textures (read from ../out).
def _mat(m,a):
    m.use_nodes=True; t=m.node_tree; t.nodes.clear(); N=t.nodes.new; o=N('ShaderNodeOutputMaterial'); b=N('ShaderNodeBsdfPrincipled'); t.links.new(b.outputs[0],o.inputs[0])
    def im(k,cs):
        x=N('ShaderNodeTexImage'); x.image=bpy.data.images.load(f'{S}/out/{a}_{k}.png',check_existing=True); x.image.colorspace_settings.name=cs; return x
    t.links.new(im('col','sRGB').outputs[0],b.inputs['Base Color']); q=N('ShaderNodeSeparateColor'); t.links.new(im('orm','Non-Color').outputs[0],q.inputs[0]); t.links.new(q.outputs[1],b.inputs['Roughness']); t.links.new(q.outputs[2],b.inputs['Metallic'])
    n=N('ShaderNodeNormalMap'); t.links.new(im('nor','Non-Color').outputs[0],n.inputs['Color']); t.links.new(n.outputs[0],b.inputs['Normal'])
if all(os.path.exists(f'{S}/out/{a}_{k}.png') for a in 'AB' for k in('col','orm','nor')):
    for a in 'AB': _mat(bpy.data.materials['atlas'+a],a)
    for m in bpy.data.objects['hair_top__hair'].data.materials:
        m.use_nodes=True; b=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value=(.047,.023,.013,1); b.inputs['Roughness'].default_value=.55
    os.makedirs(S+'/blender',exist_ok=True); bpy.context.scene.render.fps=60; bpy.context.scene.frame_end=240
    bpy.ops.wm.save_as_mainfile(filepath=S+'/blender/mercenary_rigged.blend',relative_remap=True); bpy.ops.file.make_paths_relative(); bpy.ops.wm.save_mainfile()
