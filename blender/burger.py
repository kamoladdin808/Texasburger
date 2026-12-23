# Texas Burger: the cheeseburger modelled and lit in Blender. Run inside Blender: exec(open(path).read()).
import bpy, math, random
import numpy as np
from mathutils import Vector, noise, Matrix

random.seed(7)
TAU = math.tau

def fresh():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    for pool in (bpy.data.meshes, bpy.data.materials, bpy.data.lights, bpy.data.cameras):
        for item in list(pool):
            if not item.users: pool.remove(item)

def lin(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return np.array([v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in c])

def step(v, a, b):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)

def field(p, scale, seed=0., octaves=1):
    "Perlin noise for an array of points, about -1..1"
    s = Vector((seed * 13.7, seed * 7.1, seed * 3.3))
    flat = p.reshape(-1, 3)
    if octaves == 1:
        out = [noise.noise(Vector(v) * scale + s) for v in flat]
    else:
        out = [noise.fractal(Vector(v) * scale + s, .9, 2.1, octaves) for v in flat]
    return np.array(out).reshape(p.shape[:-1])

def cells(p, scale, seed=0.):
    "Distance to the nearest lump centre and gap between lumps"
    s = Vector((seed, seed * 2, seed * 3))
    near, gap = [], []
    for v in p.reshape(-1, 3):
        d = noise.voronoi(Vector(v) * scale + s)[0]
        near.append(d[0]); gap.append(d[1] - d[0])
    return np.array(near).reshape(p.shape[:-1]), np.array(gap).reshape(p.shape[:-1])

def mix(a, b, t):
    return a + (b - a) * t[..., None]

def make(name, points, colors, material, closed=True):
    "Surface from a grid of points [row][column]; columns wrap around"
    rows, cols = points.shape[:2]
    faces = []
    for i in range(rows - 1):
        for j in range(cols if closed else cols - 1):
            k = (j + 1) % cols
            faces.append((i * cols + j, i * cols + k, (i + 1) * cols + k, (i + 1) * cols + j))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points.reshape(-1, 3).tolist(), [], faces)
    paint(mesh, colors.reshape(-1, 3))
    mesh.shade_smooth()
    mesh.materials.append(material)
    o = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(o)
    return o

def paint(mesh, colors):
    layer = mesh.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    rgba = np.ones((len(colors), 4), dtype=np.float32)
    rgba[:, :3] = np.clip(colors, 0, 1)
    layer.data.foreach_set('color', rgba.ravel())

def revolve(profile, cols):
    "Profile [(r, z)] from the outer surface order given, turned around Z"
    profile = np.array(profile)
    a = np.arange(cols) / cols * TAU
    p = np.zeros((len(profile), cols, 3))
    p[..., 0] = profile[:, None, 0] * np.cos(a)
    p[..., 1] = profile[:, None, 0] * np.sin(a)
    p[..., 2] = profile[:, None, 1]
    return p

def resample(points, count):
    pts = np.array(points, dtype=float)
    for _ in range(4):  # corner cutting
        q = np.empty((2 * len(pts), 2)); q[0] = pts[0]; q[-1] = pts[-1]
        q[1:-1:2] = pts[:-1] * .75 + pts[1:] * .25; q[2:-1:2] = pts[:-1] * .25 + pts[1:] * .75
        pts = q
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(pts, axis=0).T))]
    t = np.linspace(0, d[-1], count)
    return np.c_[np.interp(t, d, pts[:, 0]), np.interp(t, d, pts[:, 1])]

# --- materials -------------------------------------------------------------

def material(name, rough=.5, coat=0., coat_rough=.2, sss=0., radius=(1, .4, .2), scale=.1, spec=.5, bumps=(), spots=None, translucent=0.):
    m = bpy.data.materials.new(name)
    try: m.use_nodes = True
    except Exception: pass
    n, l = m.node_tree.nodes, m.node_tree.links
    b = next(x for x in n if x.type == 'BSDF_PRINCIPLED')
    out = next(x for x in n if x.type == 'OUTPUT_MATERIAL')
    col = n.new('ShaderNodeVertexColor'); col.layer_name = 'Col'
    source = col.outputs[0]
    where = n.new('ShaderNodeTexCoord').outputs['Object']
    if spots:  # fine colour variation (scale, darkest, lightest)
        t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = spots[0]; t.inputs['Detail'].default_value = 8
        l.new(where, t.inputs['Vector'])
        r = n.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = .3; r.inputs['From Max'].default_value = .7
        r.inputs['To Min'].default_value = spots[1]; r.inputs['To Max'].default_value = spots[2]
        l.new(t.outputs[0], r.inputs[0])
        v = n.new('ShaderNodeVectorMath'); v.operation = 'SCALE'
        l.new(source, v.inputs[0]); l.new(r.outputs[0], v.inputs['Scale'])
        source = v.outputs[0]
    l.new(source, b.inputs['Base Color'])
    for key, value in {'Roughness': rough, 'Coat Weight': coat, 'Coat Roughness': coat_rough, 'Subsurface Weight': sss,
                       'Subsurface Radius': radius, 'Subsurface Scale': scale, 'Specular IOR Level': spec}.items():
        b.inputs[key].default_value = value
    previous = None
    for kind, size, strength, distance in bumps:
        t = n.new('ShaderNodeTexVoronoi' if kind == 'cells' else 'ShaderNodeTexNoise')
        t.inputs['Scale'].default_value = size
        if kind != 'cells': t.inputs['Detail'].default_value = 6
        l.new(where, t.inputs['Vector'])
        k = n.new('ShaderNodeBump'); k.inputs['Strength'].default_value = strength; k.inputs['Distance'].default_value = distance
        l.new(t.outputs[0], k.inputs['Height'])
        if previous: l.new(previous, k.inputs['Normal'])
        previous = k.outputs[0]
    if previous:
        l.new(previous, b.inputs['Normal'])
        l.new(previous, b.inputs['Coat Normal'])
    if translucent:
        t = n.new('ShaderNodeBsdfTranslucent'); l.new(source, t.inputs[0])
        s = n.new('ShaderNodeMixShader'); s.inputs[0].default_value = translucent
        l.new(b.outputs[0], s.inputs[1]); l.new(t.outputs[0], s.inputs[2]); l.new(s.outputs[0], out.inputs[0])
    return m

# --- layers ----------------------------------------------------------------

CRUMB, GOLD, BROWN, DARK = lin('#f2cf8c'), lin('#dc8a2c'), lin('#a94e12'), lin('#5f2407')

def top_bun(z):
    side = [(1.7 * math.cos(a) ** .78, .42 + .92 * math.sin(a)) for a in np.linspace(math.pi / 2, 0, 90)]
    under = [(1.7 - .2 * (1 - math.cos(a)) ** 1.2, .42 - .4 * math.sin(a)) for a in np.linspace(0, math.pi / 2, 40)][1:]
    flat = [(r, .02) for r in np.linspace(1.5, .0, 40)][1:]
    p = revolve(side + under + flat, 360)
    n = field(p, .55, 1, 2)
    p *= (1 + n * .035)[..., None]
    p[..., 2] += field(p, 1.6, 2) * .03 + field(p, 4.2, 6) * .008
    h = p[..., 2]
    v = field(p, 1.5, 3, 4) * .16
    c = mix(CRUMB, GOLD, step(h + v * .8, .02, .2))
    c = mix(c, BROWN, step(h + v * 1.6, .2, .74))
    c = mix(c, DARK, step(h + v * 2, .7, 1.35) * .8)
    o = make('Bun top', p, c, material('Crust', .4, .42, .24, .06, (1, .45, .2), .06, .45,
        [('noise', 4, .3, .06), ('noise', 13, .28, .025), ('noise', 48, .4, .012), ('cells', 70, .14, .006)], (14, .68, 1.2)))
    o.location.z = z
    seeds(o, z)
    return o

def seeds(bun, z):
    bpy.context.view_layer.update()
    a = np.linspace(0, TAU, 14, endpoint=False)
    rows = []
    for t in np.linspace(-1, 1, 12):
        w = math.sqrt(max(0, 1 - t * t)) * (1 - .38 * (t + 1) / 2)
        rows.append(np.c_[np.cos(a) * w * .05, np.full(14, t * .086), np.sin(a) * w * .027])
    p = np.array(rows)
    tones = [material('Sesame ' + str(i), .42, .15, .3, .25, (1, .7, .4), .02, .5, [('noise', 60, .12, .003)]) for i in range(3)]
    shades = [lin('#f6e3b4'), lin('#efd093'), lin('#e2b671')]
    kinds = [make('Seed ' + str(i), p, np.broadcast_to(shades[i], p.shape), tones[i]).data for i in range(3)]
    for o in [o for o in bpy.data.objects if o.name.startswith('Seed ')]: bpy.data.objects.remove(o)
    placed, tries = [], 0
    while len(placed) < 250 and tries < 14000:
        tries += 1
        r, t = math.sqrt(random.random()) * 1.62, random.random() * TAU
        x, y = r * math.cos(t), r * math.sin(t)
        if random.random() < .45 * (r / 1.62) ** 4: continue
        if any(math.hypot(x - u, y - w) < .112 for u, w in placed): continue
        hit, spot, normal, _ = bun.ray_cast((x, y, 3), (0, 0, -1))
        if not hit: continue
        placed.append((x, y))
        o = bpy.data.objects.new('Seed', random.choice(kinds))
        turn = normal.to_track_quat('Z', 'Y').to_matrix().to_4x4()
        tilt = Matrix.Rotation(random.gauss(0, .12), 4, 'X') @ Matrix.Rotation(random.gauss(0, .12), 4, 'Y')
        o.matrix_world = Matrix.Translation(spot + normal * .008) @ turn @ Matrix.Rotation(random.random() * TAU, 4, 'Z') @ tilt @ Matrix.Scale(random.uniform(.85, 1.2), 4)
        bpy.context.scene.collection.objects.link(o)
        o.parent = bun

def bottom_bun():
    prof = resample([(0, .5), (1.35, .5), (1.6, .5), (1.72, .4), (1.74, .2), (1.6, .02), (1.3, 0), (0, 0)], 130)
    p = revolve(prof, 360)
    p *= (1 + field(p, .6, 9, 2) * .03)[..., None]
    h = p[..., 2]
    v = field(p, 1.7, 5, 4) * .12
    c = mix(BROWN, GOLD, step(h + v, .02, .24))
    c = mix(c, CRUMB, step(h + v * .7, .3, .46))
    return make('Bun bottom', p, c, material('Crumb', .6, .06, .4, .15, (1, .5, .25), .08, .35,
        [('noise', 6, .14, .05), ('noise', 45, .25, .012)], (11, .82, 1.12)))

def patty(z):
    prof = resample([(0, .62), (1.2, .62), (1.6, .62), (1.78, .46), (1.79, .17), (1.6, 0), (1.2, 0), (0, 0)], 230)
    p = revolve(prof, 720)
    r = np.hypot(p[..., 0], p[..., 1])
    # push lumps straight out of the surface: up on the faces, sideways on the edge
    along = np.gradient(prof, axis=0); along /= np.maximum(np.linalg.norm(along, axis=1), 1e-6)[:, None]
    a = np.arange(720) / 720 * TAU
    out = np.stack([-along[:, 1:] * np.cos(a), -along[:, 1:] * np.sin(a), np.repeat(along[:, :1], 720, 1)], -1)
    q = p + np.stack([field(p, 3, s) for s in (21, 22, 23)], -1) * .2  # bend the lumps so they stop looking like cells
    n1, g1 = cells(q * np.array([1, 1, 1.35]), 6.4, 3)
    n2, g2 = cells(q, 15, 8)
    big, fine = field(p, 1.3, 4, 2), field(p, 16, 6, 3)
    height = big * .06 + (.5 - n1) * .085 + (.45 - n2) * .06 + fine * .03 - (1 - step(g1, 0, .16)) * .03
    p = p + out * height[..., None] * np.array([1, 1, .7])
    deep = step(-height, -.03, .06)
    v = field(p, 5, 11, 4)
    c = mix(lin('#9a5a30'), lin('#6b3819'), step(v, -.3, .4))
    c = mix(c, lin('#bb7c4c'), step(field(p, 13, 12, 2), .22, .6) * .7)
    c = mix(c, lin('#1c0b05'), np.clip(deep * .9 + step(field(p, 2.2, 14, 2), .1, .6) * .5, 0, .94))
    o = make('Patty', p, c, material('Beef', .66, .16, .3, .05, (1, .3, .15), .05, .45,
        [('noise', 22, .9, .03), ('noise', 70, .8, .012)], (24, .55, 1.4)))
    o.location.z = z
    return o

def cheese(z):
    "A square slice that bends over the patty edge; the corners hang and cling to the side"
    n, half = 230, 1.76
    g = np.linspace(-1, 1, n)
    x, y = np.meshgrid(g, g)
    # rounded corners
    x, y = x * (1 - .045 * y ** 8), y * (1 - .045 * x ** 8)
    x, y = x * half, y * half
    r, a = np.hypot(x, y), np.arctan2(y, x)
    ring = np.stack([np.cos(a), np.sin(a), np.zeros_like(a)], -1)
    edge = 1.6 + field(ring, 1.6, 61) * .07
    bend = .2 + field(ring, 2.2, 63) * .05
    steep = 1.36 + field(ring, 2.6, 65) * .22
    over = np.maximum(0, r - edge)
    turn = np.minimum(over / bend, steep)
    rest = np.maximum(0, over - bend * steep)
    out = np.minimum(r, edge) + bend * np.sin(turn) + rest * np.cos(steep)
    down = bend * (1 - np.cos(turn)) + rest * np.sin(steep) * 1.06
    flat = np.stack([x, y, np.zeros_like(x)], -1)
    p = np.stack([out * np.cos(a), out * np.sin(a), z + .675 - down + field(flat, 1.1, 67, 2) * .03], -1)
    o = make('Cheese', p, np.broadcast_to(lin('#d99a00'), p.shape), material('Cheddar', .42, .14, .3, .12, (1, .5, .05), .08, .45,
        [('noise', 3, .1, .04), ('noise', 30, .05, .006)], (4, .93, 1.05)), closed=False)
    o.rotation_euler.z = .4
    t = o.modifiers.new('Thick', 'SOLIDIFY'); t.thickness = .075; t.offset = 1
    b = o.modifiers.new('Soft', 'BEVEL'); b.width = .024; b.segments = 3; b.limit_method = 'ANGLE'
    return o

def lettuce(z):
    pale, leaf, deep = lin('#e4ee9c'), lin('#86c02c'), lin('#3f8a12')
    look = material('Lettuce', .42, .12, .3, .05, (.4, 1, .1), .04, .45, [('noise', 8, .6, .04), ('cells', 13, .5, .02), ('noise', 40, .3, .006)], (12, .78, 1.2), .45)
    group = []
    for i, (size, lift, seed) in enumerate([(1.98, 0, 1.), (1.86, .07, 5.)]):
        cols, rows = 1500, 100
        t = np.linspace(.0, 1, rows)[:, None]
        a = (np.arange(cols) / cols * TAU)[None, :]
        ring = np.stack([np.cos(a[0]), np.sin(a[0]), np.zeros(cols)], -1)
        wander = field(ring, 1.7, seed) * 5
        amp = .7 + field(ring, 2.6, seed + 2) * .9
        reach = size * (1 + field(ring, 1.4, seed + 4) * .13)
        e, e2 = step(t, .55, 1) ** 1.3, step(t, .8, 1) ** 1.5
        w1, w2 = 16 * a + wander + seed, 53 * a + wander * 3 + seed * 3
        angle = a + (np.sin(2 * w1) * .045 * e + np.sin(2 * w2) * .017 * e2)
        r = t * reach + (np.cos(w1) * .05 * e + np.cos(w2) * .045 * e2) * amp
        h = (np.sin(w1) * .135 * e + np.sin(w2) * .075 * e2) * amp - .16 * step(t, .72, 1.15)
        p = np.stack([r * np.cos(angle), r * np.sin(angle), h], -1)
        p[..., 2] += field(p, 3.2, seed + 6, 2) * .03
        v = field(p, 4, seed + 7, 3) * .2
        c = mix(pale, leaf, step(t + v, .55, .9)); c = mix(c, deep, step(t + v, .88, 1.12) * .75)
        vein = np.abs(np.sin(a * 17 + wander * .7)) ** 14 * step(-t, -1, -.5)
        c = mix(c, pale, vein * .5)
        o = make('Lettuce ' + str(i), p, c, look)
        o.location.z = z + lift; o.rotation_euler.z = i * 1.3
        o.modifiers.new('Thick', 'SOLIDIFY').thickness = .007
        group.append(o)
    return group

def sauce(z):
    p = revolve(resample([(0, .12), (1.2, .12), (1.55, .11), (1.66, .05), (1.6, 0), (0, 0)], 70), 400)
    a = np.arctan2(p[..., 1], p[..., 0]); r = np.hypot(p[..., 0], p[..., 1])
    ring = np.stack([np.cos(a), np.sin(a), np.zeros_like(a)], -1)
    lobe = field(ring, 2.6, 31) + field(ring, 6, 33) * .4
    rim = step(r, .9, 1.55)
    p[..., :2] *= (1 + lobe * .13 * rim)[..., None]
    p[..., 2] -= np.maximum(0, lobe) * step(np.hypot(p[..., 0], p[..., 1]), 1.55, 1.8) * .7
    o = make('Sauce', p, np.broadcast_to(lin('#fbe3b8'), p.shape), material('Sauce', .2, .5, .08, .35, (1, .7, .4), .06, .5, [('noise', 5, .08, .03)]))
    o.location.z = z
    return o

def slab(name, radius, thick, cols, look, colour, crinkle=0., seed=0.):
    "Round slice with a painted cut face on both sides"
    b = min(.03, thick * .3)
    rim = [(radius - b + b * math.cos(t), thick / 2 - b + b * math.sin(t)) for t in np.linspace(math.pi / 2, 0, 6)]
    face = [(r, thick / 2) for r in np.linspace(0, radius - b, 60)[:-1]]
    prof = face + rim + [(r, -h) for r, h in reversed(rim)] + [(r, -h) for r, h in reversed(face)]
    p = revolve(prof, cols)
    a = np.arctan2(p[..., 1], p[..., 0]); t = np.hypot(p[..., 0], p[..., 1]) / radius
    ring = np.stack([np.cos(a), np.sin(a), np.zeros_like(a)], -1)
    p[..., :2] *= (1 + field(ring, 1.2, seed) * .05 + np.cos(a * 30) * crinkle * step(t, .8, 1))[..., None]
    c, dip = colour(a, t, p, seed)
    p[..., 2] -= np.sign(p[..., 2]) * dip
    return make(name, p, c, look)

def tomato_face(a, t, p, seed):
    n = field(p, 5, seed, 3)
    c = mix(lin('#f2674a'), lin('#e23a22'), step(t + n * .1, .2, .8))
    c = mix(c, lin('#a80f07'), step(t, .9, .97))
    c = mix(c, lin('#f0a078'), (1 - step(t, .0, .2)) * .7)
    parts = 5
    s = (a / TAU * parts + field(np.stack([np.cos(a), np.sin(a), t], -1), 1.1, seed + 3) * .18) % 1
    pocket = step(np.minimum(s, 1 - s), .1, .2) * step(t, .26, .38) * (1 - step(t, .7, .8))
    c = mix(c, lin('#c8290c'), pocket * .85)
    dip = pocket * .022
    q = np.stack([p[..., 0], p[..., 1], np.zeros_like(a)], -1)
    near, _ = cells(q, 9.5, seed + 2)
    pip = (1 - step(near, .2, .3)) * step(pocket, .5, .9)
    c = mix(c, lin('#f3cf7e'), pip * .9)
    return c, dip - pip * .016

def pickle_face(a, t, p, seed):
    n = field(p, 9, seed, 3)
    c = mix(lin('#c3c765'), lin('#9aa53a'), step(t + n * .15, .3, .85))
    c = mix(c, lin('#3d5212'), step(t + n * .05, .9, .98))
    star = np.cos(a * 3) * .08
    core = 1 - step(t + star + n * .1, .4, .55)
    c = mix(c, lin('#d9d88e'), core * .6)
    near, _ = cells(np.stack([p[..., 0], p[..., 1], np.zeros_like(a)], -1), 16, seed)
    pip = (1 - step(near, .2, .3)) * step(core, .3, .8)
    return mix(c, lin('#efe9b4'), pip * .8), core * .008 - pip * .008

def salad(z):
    red = material('Tomato', .2, .5, .06, .3, (1, .25, .1), .09, .5, [('noise', 14, .16, .012), ('noise', 60, .1, .004)])
    for i in range(3):
        a = i / 3 * TAU - 2.0
        o = slab('Tomato ' + str(i), .87, .14, 260, red, tomato_face, 0, i * 4 + 1.)
        o.location = (math.cos(a) * .92, math.sin(a) * .92, z + .06 + i * .04)
        o.rotation_euler = (-math.sin(a) * .1, math.cos(a) * .1, i * 2.1)
    green = material('Pickle', .18, .55, .08, .3, (.6, 1, .2), .06, .5, [('noise', 20, .2, .01)])
    for i in range(7):
        a = i / 7 * TAU + .2
        r = 1.1 + (i % 2) * .16
        o = slab('Pickle ' + str(i), .38, .085, 180, green, pickle_face, .03, i * 3 + 2.)
        o.location = (math.cos(a) * r, math.sin(a) * r, z + .24 + (i % 2) * .035)
        o.rotation_euler = (random.uniform(-.12, .12), random.uniform(-.12, .12) , random.random() * 6)
    skin = material('Onion', .2, .5, .1, .35, (1, .5, .8), .07, .5, [('noise', 25, .1, .006)])
    for i in range(6):
        R = random.uniform(.6, .95)
        u = np.linspace(0, TAU, 28, endpoint=False)
        g = np.arange(200) / 200 * TAU
        circle = np.stack([np.cos(g), np.sin(g), np.zeros(200)], -1)
        wob = R * (1 + field(circle, 1.1, i + 40.) * .16)
        rr = wob[None] + np.cos(u)[:, None] * .035
        hh = np.sin(u)[:, None] * .062 + field(circle, 1.5, i + 50.)[None] * .05
        p = np.stack([rr * np.cos(g), rr * np.sin(g), np.broadcast_to(hh, rr.shape)], -1)
        p = np.concatenate([p, p[:1]])
        outer = np.r_[np.cos(u), 1.]
        c = mix(lin('#f1dbe4'), lin('#8e2358'), step(np.broadcast_to(outer[:, None], p.shape[:2]), .25, .95))
        o = make('Onion ' + str(i), p, c, skin)
        a = i / 6 * TAU + .5
        o.location = (math.cos(a) * .82, math.sin(a) * .82, z + .3 + i * .012)
        o.rotation_euler = (random.uniform(-.07, .07), random.uniform(-.07, .07), 0)

def build():
    fresh()
    bottom_bun()
    sauce(.47)
    lettuce(.66)
    patty(.7)
    cheese(.7)
    salad(1.4)
    top_bun(1.68)

# --- light, camera, render -------------------------------------------------

def area(name, place, target, size, power, colour):
    light = bpy.data.lights.new(name, 'AREA'); light.shape = 'DISK'
    light.size, light.energy, light.color = size, power, colour
    o = bpy.data.objects.new(name, light)
    o.location = place
    o.rotation_euler = (Vector(target) - Vector(place)).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.collection.objects.link(o)

def studio():
    scene = bpy.context.scene
    wall = lin('#d3200f') * .8
    # seamless paper: floor that curves up into the wall
    prof = [(-14, 0)] + [(5 + 4 * math.sin(t), 4 - 4 * math.cos(t)) for t in np.linspace(0, math.pi / 2, 24)] + [(9, 22)]
    p = np.array([[(x, y, h) for x in np.linspace(-26, 26, 30)] for y, h in prof])
    make('Paper', p, np.broadcast_to(wall, p.shape), material('Paper', .75, spec=.2), closed=False)
    c = (0, 0, 1.6)
    area('Key', (-6, -4.2, 6.2), c, 2.2, 900, (1, .93, .84))
    area('Fill', (6.5, -6, 2.6), c, 4, 130, (1, .9, .82))
    area('Rim', (4.5, 5.5, 6), c, 2, 1300, (1, .86, .7))
    area('Front', (0, -8, 1.2), c, 3, 60, (1, .95, .9))
    world = scene.world or bpy.data.worlds.new('World'); scene.world = world
    try: world.use_nodes = True
    except Exception: pass
    bg = next(n for n in world.node_tree.nodes if n.type == 'BACKGROUND')
    bg.inputs[0].default_value = (1, .82, .7, 1); bg.inputs[1].default_value = .22
    data = bpy.data.cameras.new('Camera'); data.lens = 85
    cam = bpy.data.objects.new('Camera', data)
    cam.location = (0, -12.6, 2.75)
    cam.rotation_euler = (Vector((0, 0, 1.5)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    data.dof.use_dof = True; data.dof.focus_distance = 11; data.dof.aperture_fstop = 1.2
    scene.collection.objects.link(cam); scene.camera = cam

def quality(samples, width, height):
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'OPTIX'; prefs.get_devices()
    s.cycles.device = 'GPU'
    s.cycles.samples = samples; s.cycles.use_denoising = True; s.cycles.use_adaptive_sampling = True
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = width, height, 100
    s.view_settings.view_transform = 'AgX'
    s.view_settings.look = 'AgX - High Contrast'
    s.view_settings.exposure = .25

def shoot(path):
    s = bpy.context.scene
    s.render.image_settings.file_format = 'PNG'
    s.render.filepath = path
    bpy.ops.render.render(write_still=True)
