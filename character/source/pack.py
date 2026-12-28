from root import S
import sys
from mats import *
bpy.ops.wm.open_mainfile(filepath=S+'/out/geo.blend'); attrs()
FAC={'head':2.3,'eye_l':2.5,'eye_r':1,'trousers':.7,'patch':1.6,'patchs':1.6,'scarf1':1.15,'scarf2':1.15}
# which slot each piece belongs to; what is not clothing stays with the body
SLOTS=['body','head','chest','hands','legs','feet','back']
# keep in step with clothes/outfits.json
def slot(n):
    if n in('head','eye_l','eye_r','patch','patchs') or n.startswith('xb_'): return 0
    if n.startswith('scarf'): return 6
    if n=='gloves' or n.startswith(('brac_','bsl','bsr','bsb')): return 3
    if n=='trousers' or n.startswith(('knee','kst')): return 4
    if n.startswith(('boot_','sole_','cuff','btl','btr','btb')): return 5
    return 2
A=[];B=[]
X2=lambda a,b:a[:,0]*b[:,1]-a[:,1]*b[:,0]
vl=bpy.context.view_layer
for o in list(bpy.data.objects):
    if o.type!='MESH' or o.name=='hair': continue
    if o.name in ATL['A'] or o.name.startswith(('patch','lapel','bando','bp','close','bkc','bkb')): A.append(o)
    else: B.append(o)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); vl.objects.active=o
    m=o.data; q=m.attributes.new('slot','INT','FACE'); q.data.foreach_set('value',[slot(o.name)]*len(m.polygons))
    if not m.uv_layers: m.uv_layers.new(name='UVMap')
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(70),island_margin=.002,correct_aspect=False,scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
    m.calc_loop_triangles(); uv=np.empty(len(m.loops)*2); m.uv_layers[0].data.foreach_get('uv',uv); uv=uv.reshape(-1,2)
    t=np.array([x.loops for x in m.loop_triangles]); a=uv[t]; ua=.5*np.abs(X2(a[:,1]-a[:,0],a[:,2]-a[:,0])).sum(); ga=sum(x.area for x in m.loop_triangles)
    uv*=math.sqrt(ga/ua)*FAC.get(o.name,1); m.uv_layers[0].data.foreach_set('uv',uv.ravel())
for nm,L in(('A',A),('B',B)):
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in L]; vl.objects.active=L[0]; bpy.ops.object.join(); o=vl.objects.active; o.name='atlas'+nm
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True,scale=True,margin_method='ADD',margin=.0016,shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT')
    m=o.data; m.calc_loop_triangles(); uv=np.empty(len(m.loops)*2); m.uv_layers[0].data.foreach_get('uv',uv); uv=uv.reshape(-1,2); a=uv[np.array([x.loops for x in m.loop_triangles])]; print(nm,'coverage',.5*np.abs(X2(a[:,1]-a[:,0],a[:,2]-a[:,0])).sum(), 'range',uv.min(),uv.max(),'islands verts',len(m.vertices))
bpy.ops.wm.save_as_mainfile(filepath=S+'/out/packed.blend')
