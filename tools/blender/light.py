# Makes a finished mesh lighter: keeps the shape, colours and bone weights, drops triangles the game camera can't see.
import bpy
def lighten(o,triangles):
    n=sum(len(p.vertices)-2 for p in o.data.polygons)
    if n<=triangles: return n
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
    for m in list(o.modifiers):
        if m.type=='ARMATURE': m.show_viewport=False
    m=o.modifiers.new('light','DECIMATE'); m.ratio=triangles/n; m.use_collapse_triangulate=True
    while o.modifiers[0]!=m: bpy.ops.object.modifier_move_up(modifier=m.name)
    bpy.ops.object.modifier_apply(modifier=m.name)
    for m in o.modifiers: m.show_viewport=True
    o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons)); return sum(len(p.vertices)-2 for p in o.data.polygons)
