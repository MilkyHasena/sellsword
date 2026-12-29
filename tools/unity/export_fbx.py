# Makes the Unity models from the same sources as the web game:  python tools/unity/export_fbx.py hero|husk
# The hero stays one whole figure in one file. Colours painted on vertices become a small texture, because Unity's standard material ignores them.
import bpy,sys,os,math
import numpy as np
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'..','..'));ART=os.path.join(ROOT,'unity/Assets/Sellsword/Art');os.makedirs(ART,exist_ok=True)
which=sys.argv[1]
if which=='hero':bpy.ops.wm.open_mainfile(filepath=os.path.join(ROOT,'character/source/blender/mercenary_rigged.blend'))
else:
    bpy.ops.wm.read_factory_settings(use_empty=True);bpy.context.scene.render.fps=60;bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT,'enemies/husk/export/husk.glb'))
sc=bpy.context.scene;sc.render.fps=60
arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]
for o in list(bpy.data.objects):
    if o.type not in('ARMATURE','MESH') or (o.type=='MESH' and not any(m.type=='ARMATURE' for m in o.modifiers)):bpy.data.objects.remove(o)
meshes=[o for o in bpy.data.objects if o.type=='MESH']
# painted colours -> a palette texture, one cell for each colour used
def palette(objs,name,cells=32):
    cols=[]
    for o in objs:
        me=o.data;a=me.color_attributes.active_color or me.color_attributes[0];n=len(a.data);c=np.empty(n*4,np.float32);a.data.foreach_get('color',c);c=c.reshape(-1,4)[:,:3]
        vi=np.empty(len(me.loops),np.int32);me.loops.foreach_get('vertex_index',vi);L=c[vi] if a.domain=='POINT' else c
        st=np.empty(len(me.polygons),np.int32);me.polygons.foreach_get('loop_start',st);tot=np.empty(len(me.polygons),np.int32);me.polygons.foreach_get('loop_total',tot)
        f=np.add.reduceat(L,st)/tot[:,None];cols.append((o,f,tot))
    allc=np.clip(np.concatenate([f for _,f,_ in cols]),0,1)**(1/2.2);rng=np.random.default_rng(1);k=cells*cells;C=allc[rng.choice(len(allc),k,replace=len(allc)<k)].copy()
    for _ in range(12):
        idx=np.concatenate([((b[:,None]-C[None])**2).sum(2).argmin(1) for b in np.array_split(allc,max(1,len(allc)//4000))]);cnt=np.bincount(idx,minlength=k)
        for d in range(3):C[:,d]=np.where(cnt>0,np.bincount(idx,allc[:,d],k)/np.maximum(cnt,1),C[:,d])
    px=8;img=bpy.data.images.new(name,cells*px,cells*px);P=np.ones((cells*px,cells*px,4),np.float32);P[...,:3]=C.reshape(cells,cells,3).repeat(px,0).repeat(px,1);img.pixels.foreach_set(P.ravel());img.filepath_raw=os.path.join(ART,name+'.png');img.file_format='PNG';img.save()
    at=0
    for o,f,tot in cols:
        i=idx[at:at+len(f)];at+=len(f);uv=np.stack([(i%cells+.5)/cells,(i//cells+.5)/cells],1).repeat(tot,0).astype(np.float32);me=o.data
        l=me.uv_layers.active or me.uv_layers.new(name='UVMap');l.data.foreach_set('uv',uv.ravel())
    print('palette',name,len(allc),'faces, error',float(np.abs(allc-C[idx]).mean()))
paint=[o for o in meshes if o.data.materials[0].name=='hair'] if which=='hero' else [o for o in meshes if o.data.materials[0].name=='husk']
if paint:palette(paint,which+('_hair' if which=='hero' else '')+'_c')
# clips the Unity game does not use yet stay out; take a name off this list when it needs one
SKIP=('Arms_','Cast_Dart','Cast_Rain','Cast_Wave','Cast_Swap')
for a in list(bpy.data.actions):
    if a.name.startswith(SKIP):bpy.data.actions.remove(a)
# every clip starts at frame 0 and ends on a whole frame, so that loops close exactly
for a in list(bpy.data.actions):
    if which=='husk':a.name=a.name.split('_Husk')[0].split('|')[-1]
    s,e=a.frame_range;n=round(e-s);k=n/(e-s)
    for layer in a.layers:
        for strip in layer.strips:
            for bag in strip.channelbags:
                for fc in bag.fcurves:
                    for p in fc.keyframe_points:
                        for h in(p.co,p.handle_left,p.handle_right):h[0]=(h[0]-s)*k
                    fc.update()
if arm.animation_data:
    for t in list(arm.animation_data.nla_tracks):arm.animation_data.nla_tracks.remove(t)
    arm.animation_data.action=None
for pb in arm.pose.bones:pb.matrix_basis.identity()
arm.name=which.capitalize();bpy.ops.object.select_all(action='DESELECT')
print('scale',arm.scale[:],arm.rotation_euler[:],'meshes',[(o.name,len(o.data.polygons)) for o in meshes],'clips',sorted((a.name,a.frame_range[1]) for a in bpy.data.actions))
bpy.ops.export_scene.fbx(filepath=os.path.join(ART,which+'.fbx'),object_types={'ARMATURE','MESH'},apply_scale_options='FBX_SCALE_ALL',axis_forward='-Z',axis_up='Y',use_mesh_modifiers=False,mesh_smooth_type='OFF',use_tspace=False,
  add_leaf_bones=False,primary_bone_axis='Y',secondary_bone_axis='X',use_armature_deform_only=False,bake_anim=True,bake_anim_use_all_bones=True,bake_anim_use_nla_strips=False,bake_anim_use_all_actions=True,bake_anim_force_startend_keying=True,bake_anim_step=1,bake_anim_simplify_factor=.5,path_mode='STRIP',embed_textures=False)
print('size',os.path.getsize(os.path.join(ART,which+'.fbx'))//1024,'KB')
