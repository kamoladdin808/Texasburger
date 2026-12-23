# Layers of the burger for the preloader: six transparent frames in one strip, bottom bun first.
# Run inside Blender: exec(open(path).read(), {'BURGER': '.../burger.py', 'OUT': '.../public/images/loader.webp'}).
import bpy, numpy as np
from mathutils import Vector

ns = {}
exec(open(BURGER, encoding='utf8').read(), ns)
W, H = 720, 540

def names(): return set(o.name for o in bpy.data.objects)

def layers():
    out = []
    def add(*jobs):
        before = names()
        for job, z in jobs: ns[job](z) if z is not None else ns[job]()
        out.append([bpy.data.objects[n] for n in names() - before])
    add(('bottom_bun', None)); add(('sauce', .47), ('lettuce', .66)); add(('patty', .7))
    add(('cheese', .7)); add(('salad', 1.4)); add(('top_bun', 1.68))
    return out

ns['fresh']()
s = bpy.context.scene
stack = layers()
c = (0, 0, 1.2)
ns['area']('Key', (-6, -4.2, 6.6), c, 2.4, 950, (1, .93, .84))
ns['area']('Fill', (6.5, -6, 3), c, 4, 220, (1, .92, .85))
ns['area']('Rim', (4.5, 5.2, 6.4), c, 2, 900, (1, .88, .74))
ns['area']('Front', (0, -8, 2), c, 3, 120, (1, .95, .9))
world = s.world or bpy.data.worlds.new('World'); s.world = world
bg = next(n for n in world.node_tree.nodes if n.type == 'BACKGROUND')
bg.inputs[0].default_value = (1, .88, .78, 1); bg.inputs[1].default_value = .3
data = bpy.data.cameras.new('Camera'); data.lens = 137
cam = bpy.data.objects.new('Camera', data); cam.location = (0, -19, 3.4)
cam.rotation_euler = (Vector((0, 0, 1.32)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
s.collection.objects.link(cam); s.camera = cam
ns['quality'](96, W, H)
s.render.film_transparent = True
i = s.render.image_settings; i.file_format = 'PNG'; i.color_mode = 'RGBA'; i.color_depth = '8'
frames = []
for shown in stack:
    for group in stack:
        for o in group: o.hide_render = group is not shown
    s.render.filepath = bpy.app.tempdir + 'layer.png'
    bpy.ops.render.render(write_still=True)
    img = bpy.data.images.load(s.render.filepath); px = np.empty(W * H * 4, 'f4'); img.pixels.foreach_get(px)
    frames.append(px.reshape(H, W, 4).copy()); bpy.data.images.remove(img)
# Blender keeps rows bottom-up, so the first frame goes last to end up on top.
strip = np.concatenate(frames[::-1])
img = bpy.data.images.new('Strip', W, H * len(frames), alpha=True)
img.pixels.foreach_set(strip.ravel()); img.update()
img.filepath_raw = OUT; img.file_format = 'WEBP'
img.save(quality=80)
for k, f in enumerate(frames):
    ys, xs = np.where(f[..., 3] > .5); print(k, 'x', xs.min(), xs.max(), 'y', H - 1 - ys.max(), H - 1 - ys.min())
bpy.data.images.remove(img)
