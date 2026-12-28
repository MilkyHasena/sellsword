from root import S
import bpy, math
from mathutils import Vector
def setup(res=(700,900),spp=24):
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples=spp; s.cycles.use_denoising=True; s.cycles.device='CPU'
    s.render.resolution_x,s.render.resolution_y=res; s.view_settings.view_transform='AgX'
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.25,.28,.33,1)
    def sun(rot,e,c):
        l=bpy.data.lights.new('s','SUN'); l.energy=e; l.color=c; l.angle=.15; o=bpy.data.objects.new('s',l); o.rotation_euler=rot; s.collection.objects.link(o)
    sun((.8,.1,-.6),3.2,(1,.93,.82)); sun((1.0,0,2.5),1.6,(.6,.75,1))
    c=bpy.data.cameras.new('cam'); o=bpy.data.objects.new('cam',c); s.collection.objects.link(o); s.camera=o
    return o
def shot(cam,fn,target,dist,az,el,lens=70):
    t=Vector(target); a=math.radians(az); e=math.radians(el)
    cam.data.lens=lens
    cam.location=t+Vector((math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e)))*dist
    cam.rotation_euler=(t-cam.location).to_track_quat('-Z','Y').to_euler()
    bpy.context.scene.render.filepath=fn; bpy.ops.render.render(write_still=True)
