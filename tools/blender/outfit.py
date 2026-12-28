# From pieces to a finished outfit: sorts them into slots, lays out one shared texture, bakes it, and exports the pieces skinned to the mercenary's skeleton.
import bpy,os,sys,math,json,numpy as np
from root import S
from mats import build
SLOTS=['body','head','chest','hands','legs','feet','back']
def finish(name,PARTS,size,scale={},shots=None):
    """PARTS: {slot: [objects]}; size: texture size; scale: more texture for some pieces"""
    X2=lambda a,b:a[:,0]*b[:,1]-a[:,1]*b[:,0]; vl=bpy.context.view_layer; L=[]
    for o in list(bpy.data.objects):
        if o.type=='MESH' and not any(o in l for l in PARTS.values()): bpy.data.objects.remove(o)
    for sl,l in PARTS.items():
        for o in l:
            n=sum(len(q.vertices)-2 for q in o.data.polygons)
            if n>2200: d=o.modifiers.new('light','DECIMATE'); d.ratio=max(.42,2200/n); vl.objects.active=o; bpy.ops.object.modifier_apply(modifier='light')
            m=o.data; m.polygons.foreach_set('use_smooth',[True]*len(m.polygons)) if n>2200 else None; k=o['mat']; mt=bpy.data.materials.get(k) or bpy.data.materials.new(k); m.materials.clear(); m.materials.append(mt); m.polygons.foreach_set('material_index',[0]*len(m.polygons)); m.attributes.new('slot','INT','FACE').data.foreach_set('value',[SLOTS.index(sl)]*len(m.polygons)); L.append(o)
            if not m.uv_layers: m.uv_layers.new(name='UVMap')
            bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); vl.objects.active=o; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(70),island_margin=.002,correct_aspect=False,scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
            m.calc_loop_triangles(); uv=np.empty(len(m.loops)*2); m.uv_layers[0].data.foreach_get('uv',uv); uv=uv.reshape(-1,2); t=np.array([x.loops for x in m.loop_triangles]); a=uv[t]; ua=.5*np.abs(X2(a[:,1]-a[:,0],a[:,2]-a[:,0])).sum(); ga=sum(x.area for x in m.loop_triangles); uv*=(math.sqrt(ga/ua) if ua>1e-12 else .001)*scale.get(o.name,1); m.uv_layers[0].data.foreach_set('uv',uv.ravel())
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in L]; vl.objects.active=L[0]; bpy.ops.object.join(); o=vl.objects.active; o.name=name
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True,scale=True,margin_method='ADD',margin=.0018 if size>1500 else .003,shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT')
    s=bpy.context.scene; print(name,'triangles',sum(len(p.vertices)-2 for p in o.data.polygons)); bpy.ops.wm.save_as_mainfile(filepath=f'{S}/out/{name}_packed.blend')
    if shots: # a look at it before the slow part
        import rnd; build('pbr'); c=rnd.setup((620,900),14); shots(rnd,c); return
    s.render.engine='CYCLES'; s.cycles.use_denoising=False; s.render.bake.margin=8
    for mode in('col','orm','nor'):
        build(mode); s.cycles.samples={'col':6,'orm':8,'nor':5}[mode]; im=bpy.data.images.new('b_'+mode,size,size,float_buffer=False); im.colorspace_settings.name='sRGB' if mode=='col' else 'Non-Color'
        for m in o.data.materials: x=m.node_tree.nodes.new('ShaderNodeTexImage'); x.image=im; m.node_tree.nodes.active=x
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); vl.objects.active=o; bpy.ops.object.bake(type='NORMAL' if mode=='nor' else 'EMIT'); im.filepath_raw=f'{S}/out/{name}_{mode}.png'; im.file_format='PNG'; im.save(); print('baked',name,mode,flush=True)
    export(o,name)
def split(o,by=lambda sl:SLOTS[sl]):
    """one object per slot, named slot__object"""
    a=np.empty(len(o.data.polygons),int); o.data.attributes['slot'].data.foreach_get('value',a); out=[]
    for sl in sorted(set(a.tolist())):
        import bmesh
        q=o.copy(); q.data=o.data.copy(); q.name=q.data.name=by(sl)+'__'+o.name; bpy.context.scene.collection.objects.link(q); b=bmesh.new(); b.from_mesh(q.data); ly=b.faces.layers.int['slot']; bmesh.ops.delete(b,geom=[f for f in b.faces if f[ly]!=sl],context='FACES'); b.to_mesh(q.data); b.free(); q.data.attributes.remove(q.data.attributes['slot'])
        used={g.group for v in q.data.vertices for g in v.groups if g.weight>1e-5}; [q.vertex_groups.remove(g) for g in [g for g in q.vertex_groups if g.index not in used]]; out.append(q)
    bpy.data.objects.remove(o); return out
def export(o,name):
    from motion import make_arm
    mt=bpy.data.materials.new(name); o.data.materials.clear(); o.data.materials.append(mt); o.data.polygons.foreach_set('material_index',[0]*len(o.data.polygons)); L=split(o); arm=make_arm()
    for q in L: q.parent=arm; x=q.modifiers.new('Armature','ARMATURE'); x.object=arm
    bpy.ops.object.select_all(action='DESELECT'); [x.select_set(True) for x in L+[arm]]
    bpy.ops.export_scene.gltf(filepath=f'{S}/out/{name}.glb',export_animations=False,export_yup=True,export_skins=True,export_influence_nb=4,use_selection=True); bpy.ops.wm.save_as_mainfile(filepath=f'{S}/{name}.blend')
    print('pieces',{q.name:len(q.data.polygons) for q in L})
