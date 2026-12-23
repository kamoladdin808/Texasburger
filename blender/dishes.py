# Hot dog, fries, double and triple burger, combo: scenes for the site's pictures.
# Run in Blender after burger.py is loaded as `ns` (see README). render('hotdog', path) builds and shoots one picture.
import bpy, math, os, random
import numpy as np
from mathutils import Vector, Matrix, Euler

g_ = globals()
for key in ('lin', 'step', 'field', 'cells', 'mix', 'make', 'paint', 'material', 'area', 'quality', 'shoot', 'resample', 'TAU'):
    g_[key] = ns[key]

def tubes(name, paths, radius, colours, look, sides=8, flat=1., taper=.25):
    "Many tubes in one mesh. paths: arrays (n, 3); radius: number or one per path"
    verts, faces, tint = [], [], []
    for k, path_ in enumerate(paths):
        p = np.asarray(path_, float); n = len(p)
        r = radius[k] if hasattr(radius, '__len__') else radius
        t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1)[:, None]
        up = np.array([.13, .21, 1.]); start = sum(len(v) for v in verts)
        ring = []
        for i in range(n):
            s = np.cross(t[i], up); s /= np.linalg.norm(s); u = np.cross(s, t[i])
            end = min(i, n - 1 - i) / (n * .12)
            w = r * (taper + (1 - taper) * min(1, math.sqrt(max(end, 0))))
            a = np.arange(sides) / sides * TAU
            ring.append(p[i] + w * (np.cos(a)[:, None] * s + np.sin(a)[:, None] * u * flat))
        ring = np.concatenate(ring); verts.append(ring)
        tint.append(np.broadcast_to(colours[k % len(colours)], ring.shape))
        for i in range(n - 1):
            for j in range(sides):
                a, b = start + i * sides + j, start + i * sides + (j + 1) % sides
                faces.append((a, b, b + sides, a + sides))
        faces.append(tuple(start + j for j in range(sides))[::-1]); faces.append(tuple(start + (n - 1) * sides + j for j in range(sides)))
    mesh = bpy.data.meshes.new(name); mesh.from_pydata(np.concatenate(verts).tolist(), [], faces)
    paint(mesh, np.concatenate(tint)); mesh.shade_smooth(); mesh.materials.append(look)
    o = bpy.data.objects.new(name, mesh); bpy.context.scene.collection.objects.link(o)
    return o

def group(name, before):
    "Parents everything made since `before` to one empty"
    holder = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(holder)
    for o in list(bpy.data.objects):
        if o.name not in before and o is not holder and not o.parent: o.parent = holder
    return holder

names = lambda: {o.name for o in bpy.data.objects}

# --- hot dog ---------------------------------------------------------------

def hotdog():
    before = names()
    # Bun: a thick U drawn along the loaf, closed at both ends.
    rows, half = 260, 2.75
    phi = np.linspace(math.radians(8), math.radians(-188), 130)
    R, h = .8, .3
    thick = h * (1 + .22 * np.cos(phi + math.pi / 2) ** 2)
    outer = np.c_[(R + thick) * np.cos(phi), (R + thick) * np.sin(phi)]
    inner = np.c_[(R - thick) * np.cos(phi), (R - thick) * np.sin(phi)][::-1]
    lip = lambda c, a0, a1, r: np.c_[c[0] + r * np.cos(np.linspace(a0, a1, 24)[1:-1]), c[1] + r * np.sin(np.linspace(a0, a1, 24)[1:-1])]
    left = R * np.array([math.cos(phi[-1]), math.sin(phi[-1])]); right = R * np.array([math.cos(phi[0]), math.sin(phi[0])])
    profile = np.concatenate([outer, lip(left, phi[-1], phi[-1] - math.pi, thick[-1]), inner, lip(right, phi[0] + math.pi, phi[0], thick[0])])
    inside = np.r_[np.zeros(len(outer)), np.linspace(0, 1, 22), np.ones(len(inner)), np.linspace(1, 0, 22)]
    u = np.sin(np.linspace(-math.pi / 2, math.pi / 2, rows))
    s = np.maximum(1 - np.abs(u) ** 3.2, 0) ** .42
    p = np.stack([np.broadcast_to((u * half)[:, None], (rows, len(profile))), s[:, None] * profile[None, :, 0] * .98, s[:, None] * profile[None, :, 1] * (.86)], -1)
    p[..., 2] += .02 * p[..., 0] ** 2
    p += (field(p, .7, 3, 2) * .07)[..., None] * np.array([.3, 1, 1]) + (field(p, 2.6, 5, 2) * .018)[..., None]
    v = field(p, 1.7, 8, 4) * .22
    level = p[..., 2]
    c = mix(lin('#a8571a'), lin('#e2a552'), step(level + v, -.95, -.2))
    c = mix(c, lin('#c97f2c'), step(field(p, 1.1, 12, 3), .05, .5) * .6)
    # grill marks on the shoulders
    wave = np.abs((p[..., 0] * 1.75 + np.abs(p[..., 1]) * .35 + field(p, 1.2, 15) * .16) % 1 - .5)
    bars = (1 - step(wave, .06, .13)) * step(level + field(p, 3, 16) * .3, -.42, -.12) * (1 - inside[None]) * step(-np.abs(u)[:, None], -.93, -.8)
    c = mix(c, lin('#3a1606'), bars * .86)
    c = mix(c, lin('#f6dfae'), np.broadcast_to(step(inside, .3, .85)[None], c.shape[:2]))
    make('Hot dog bun', p, c, material('Loaf', .55, .12, .4, .08, (1, .5, .25), .07, .4,
        [('noise', 5, .25, .05), ('noise', 16, .3, .02), ('noise', 55, .4, .01)], (14, .74, 1.16)))

    # Sausage
    n, L, r0 = 240, 3.0, .43
    t = np.sin(np.linspace(-math.pi / 2, math.pi / 2, n))
    rad = r0 * np.maximum(1 - np.abs(t) ** 14, 0) ** .5
    a = np.arange(96) / 96 * TAU
    q = np.stack([np.broadcast_to((t * L)[:, None], (n, 96)), rad[:, None] * np.cos(a), rad[:, None] * np.sin(a)], -1)
    q[..., 2] += .16 + .03 * q[..., 0] ** 2; q[..., 1] += .05 * np.sin(q[..., 0] * 1.1)
    q += (field(q, 1.4, 21, 2) * .025)[..., None]
    c = mix(lin('#a8361a'), lin('#7c1f0e'), step(field(q, 1.6, 22, 3), -.2, .5))
    cut = np.abs((q[..., 0] * 1.5 + q[..., 1] * 1.1) % 1 - .5)
    c = mix(c, lin('#2a0c05'), (1 - step(cut, .05, .12)) * step(q[..., 2], .3, .5) * .8)
    make('Sausage', q, c, material('Sausage', .26, .6, .14, .12, (1, .3, .12), .07, .5, [('noise', 7, .2, .03), ('noise', 40, .2, .006)], (10, .75, 1.2)))
    top = lambda x: .16 + .03 * x * x + r0

    # Lettuce frill on both sides
    for side in (-1, 1):
        cols, w = 900, np.linspace(0, 1, 50)[:, None]
        x = np.linspace(-2.4, 2.4, cols)[None, :]
        line = np.stack([x[0], np.full(cols, side * 3.), np.zeros(cols)], -1)
        wander = field(line, 1.1, 30 + side) * 4
        e = step(w, .35, 1) ** 1.2
        a1, a2 = x * 6.4 + wander, x * 19 + wander * 2.5
        y = side * (.6 + .36 * step(w, .3, 1) + np.cos(a1) * .07 * e + np.cos(a2) * .035 * e)
        z = -.05 + .62 * step(w, 0, .55) + (np.sin(a1) * .09 + np.sin(a2) * .045 + .07) * e + field(line, .9, 34)[None] * .06 * w + .025 * x * x
        p = np.stack([x + np.sin(2 * a1) * .05 * e, y, z], -1)
        p[..., 2] += field(p, 4, 36, 2) * .03
        v = field(p, 4, 37, 3) * .2
        c = mix(lin('#e4ee9c'), lin('#7fb92a'), step(w + v, .3, .75)); c = mix(c, lin('#3a8010'), step(w + v, .8, 1.1) * .7)
        o = make('Hot dog lettuce', p, c, material('Leaf', .42, .12, .3, .05, (.4, 1, .1), .04, .45, [('noise', 8, .5, .04), ('cells', 13, .4, .02)], (12, .8, 1.2), .45), closed=False)
        o.modifiers.new('Thick', 'SOLIDIFY').thickness = .008

    # Korean carrot, tucked along the sausage
    rng = random.Random(5); paths, radii = [], []
    for i in range(210):
        side = -1 if i % 2 else 1
        x0, length = rng.uniform(-2.45, 2.45), rng.uniform(.7, 1.5)
        turn, bend, twist = rng.uniform(-.75, .75), rng.uniform(-1.6, 1.6), rng.uniform(0, TAU)
        base = Vector((x0, side * rng.uniform(.34, .62), 0)); pts = []
        for k in np.linspace(-.5, .5, 16):
            ang = turn + bend * k
            x = base.x + k * length * math.cos(ang)
            y = base.y + side * (k * length * math.sin(ang) * .42)
            y = side * min(max(abs(y), .3), .82)
            lift = .14 + .03 * x * x + math.sqrt(max(0, .47 ** 2 - min(abs(y), .47) ** 2)) * .6 + rng.random() * .0
            pts.append((x, y, lift + (i / 210) * .3 + .07 * math.sin(k * 7 + twist)))
        paths.append(pts); radii.append(rng.uniform(.03, .044))
    tubes('Carrot', paths, radii, [lin('#d95c00'), lin('#c94c00'), lin('#e27000')], material('Carrot', .34, .25, .2, .08, (1, .4, .1), .04, .4, [('noise', 20, .2, .008)], (9, .85, 1.15)), 8, .62, .6)

    # Ketchup and mayo
    for name, colour, phase, r in (('Ketchup', '#b80d05', 0, .072), ('Mayo', '#fff3d6', math.pi, .066)):
        x = np.linspace(-2.45, 2.45, 420)
        y = np.sin(x * 5.2 + phase) * .3
        z = top(x) - r0 + np.sqrt(np.maximum(r0 ** 2 - y ** 2, .02)) + r * .55 + (.05 if phase else 0) * np.cos(x * 5.2) ** 2
        p = np.c_[x, y + .05 * np.sin(x * 1.1), z]
        tubes(name, [p], [r], [lin(colour)], material(name, .16, .7, .06, .3 if phase else .12, (1, .6, .4) if phase else (1, .1, .05), .05, .5, [('noise', 6, .08, .02)]), 20, .85)
    holder = group('Hot dog', before); holder.location.z = .92
    return holder

# --- fries -----------------------------------------------------------------

def fry(length, rng):
    "One potato stick along Z, centre at the origin"
    n, w = 34, rng.uniform(.085, .112)
    c = .32
    a = np.arange(28) / 28 * TAU
    square = np.stack([np.sign(np.cos(a)) * np.abs(np.cos(a)) ** c, np.sign(np.sin(a)) * np.abs(np.sin(a)) ** c], -1)
    k = np.sin(np.linspace(-math.pi / 2, math.pi / 2, n)); end = np.maximum(1 - np.abs(k) ** 60, 0) ** .4
    seed = rng.random() * 90
    zed = np.stack([k, np.full(n, seed), np.zeros(n)], -1)
    width = w * (1 + field(zed, 1.3, 2) * .28)
    p = np.stack([square[None, :, 0] * (width * end)[:, None], square[None, :, 1] * (width * end)[:, None] * rng.uniform(.85, 1.1), np.broadcast_to((k * length / 2)[:, None], (n, 28))], -1)
    bend = rng.uniform(-.12, .12); p[..., 0] += bend * (k[:, None] ** 2) * length / 2
    p += (field(p + seed, 5, 1, 2) * .012)[..., None]
    v = field(p + seed, 3.2, 4, 3) * .5
    edge = step(np.abs(square[:, 0] * square[:, 1]), .72, .98)[None]
    tone = rng.random()
    col = mix(lin('#f0b62c'), lin('#d68e16'), np.clip(step(v, -.15, .5) * .8 + tone * .35, 0, 1))
    col = mix(col, lin('#8a4207'), np.clip(edge * .45 + step(np.abs(k), .86, 1)[:, None] * .75 + (tone > .85) * .2, 0, 1) * np.clip(.6 + v, 0, 1))
    return p, col

SPOTS = [(-1.75, -1.0, .11, .35), (-1.25, -1.35, .11, -.5), (1.75, -.9, .11, -1.1), (1.35, -1.35, .11, .15), (2.1, -1.3, .11, .9), (-2.1, -.6, .11, 1.2), (-1.55, -1.15, .32, 1.3)]

def fries(count=88, spots=SPOTS, seed=3):
    before = names(); rng = random.Random(seed)
    look = material('Fries', .42, .2, .3, .07, (1, .55, .15), .05, .45, [('noise', 9, .35, .03), ('noise', 45, .5, .01)], (16, .8, 1.16))
    def put(m, length):
        p, c = fry(length, rng); o = make('Fry', p, c, look); o.matrix_world = m
    for i in range(count):
        x, y = rng.uniform(-1, 1), rng.uniform(-1, 1)
        length = rng.uniform(2.2, 3.3)
        low = Vector((x * .6, y * .22, rng.uniform(.25, .75) + (1 - x * x) * .25 + (y + 1) * .12))
        way = Vector((x * .62 + rng.gauss(0, .16), y * .16 + rng.gauss(0, .05), length)).normalized()
        turn = way.to_track_quat('Z', 'Y').to_matrix().to_4x4() @ Matrix.Rotation(rng.uniform(0, 1.5), 4, 'Z')
        put(Matrix.Translation(low + way * length / 2) @ turn, length)
    for x, y, z, turn in spots:
        put(Matrix.Translation((x, y, z)) @ Euler((math.pi / 2, 0, turn)).to_matrix().to_4x4(), rng.uniform(1.3, 1.9))
    # Carton: rounded box that widens upwards, low scooped front and tall back
    rows, cols = 60, 320
    a = np.arange(cols) / cols * TAU; k = .3
    sx, sy = np.sign(np.cos(a)) * np.abs(np.cos(a)) ** k, np.sign(np.sin(a)) * np.abs(np.sin(a)) ** k
    back = step(sy, -.85, .85)
    height = (1.62 + .5 * np.abs(sx) ** 2.2) * (1 - back) + (2.62 - .55 * np.abs(sx) ** 2.4) * back
    v = np.linspace(0, 1, rows)[:, None]
    z = v * height
    grow = z / 2.2
    p = np.stack([sx * (.78 + .34 * grow), sy * (.4 + .12 * grow) - .04 * np.cos(sx * 1.5) * (sy < 0), z], -1)
    red, white = lin('#c9190c'), lin('#fff4e2')
    c = np.broadcast_to(red, p.shape).copy()
    c = mix(c, white, 1 - step(z, .1, .115)); c = mix(c, red, 1 - step(z, .045, .055))
    o = make('Carton', p, c, material('Paper box', .5, .12, .35, 0, spec=.4, bumps=[('noise', 30, .06, .004)]))
    t = o.modifiers.new('Thick', 'SOLIDIFY'); t.thickness = .025
    curve = bpy.data.curves.new('Word', 'FONT'); curve.body = 'TEXAS'
    curve.font = bpy.data.fonts.load(FONT, check_existing=True)
    curve.align_x = 'CENTER'; curve.align_y = 'CENTER'; curve.extrude = .002; curve.offset = .012
    word = bpy.data.objects.new('Word', curve); bpy.context.scene.collection.objects.link(word)
    bpy.context.view_layer.update()
    word.scale = [1.36 / word.dimensions.x] * 3
    tilt = math.atan(.12 / 2.2)
    word.rotation_euler = (math.pi / 2 + tilt, 0, 0); word.location = (0, -.4 - .12 * .86 / 2.2 - .062, .86)
    white_ink = bpy.data.materials.new('Ink')
    try: white_ink.use_nodes = True
    except Exception: pass
    b = next(n for n in white_ink.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*white, 1); b.inputs['Roughness'].default_value = .5
    curve.materials.append(white_ink)
    return group('Fries box', before)

# --- burgers ---------------------------------------------------------------

def burger(storeys):
    before = names()
    ns['bottom_bun'](); ns['sauce'](.47); ns['lettuce'](.66)
    for i in range(storeys):
        z = .7 + i * .69
        if i:
            for name, turn in (('Patty', 1.9 * i), ('Cheese', .75 * i)):
                source = bpy.data.objects[name]; o = source.copy(); o.location.z += i * .69; o.rotation_euler.z += turn
                bpy.context.scene.collection.objects.link(o)
        else: ns['patty'](z); ns['cheese'](z)
    rise = (storeys - 1) * .69
    ns['salad'](1.4 + rise); ns['top_bun'](1.68 + rise)
    return group('Burger', before)

# --- pictures --------------------------------------------------------------

def set_light(paper, place, target, lens, size, shift=0, focus=None, reach=1.):
    s = bpy.context.scene
    prof = [(-14, 0)] + [(5 + 4 * math.sin(t), 4 - 4 * math.cos(t)) for t in np.linspace(0, math.pi / 2, 24)] + [(9, 26)]
    p = np.array([[(x, y, h) for x in np.linspace(-30, 30, 30)] for y, h in prof])
    make('Paper', p, np.broadcast_to(lin(paper), p.shape), material('Paper', .8, spec=.15), closed=False)
    c = target
    area('Key', (-6, -4.2, 6.6), c, 2.4, 950 * reach, (1, .93, .84))
    area('Fill', (6.5, -6, 3), c, 4, 150 * reach, (1, .92, .85))
    area('Rim', (4.5, 5.2, 6.4), c, 2, 1200 * reach, (1, .88, .74))
    area('Front', (0, -8, 2), c, 3, 70 * reach, (1, .95, .9))
    world = s.world or bpy.data.worlds.new('World'); s.world = world
    bg = next(n for n in world.node_tree.nodes if n.type == 'BACKGROUND')
    bg.inputs[0].default_value = (1, .88, .78, 1); bg.inputs[1].default_value = .25
    data = bpy.data.cameras.new('Camera'); data.lens = lens
    cam = bpy.data.objects.new('Camera', data); cam.location = place
    cam.rotation_euler = (Vector(target) - Vector(place)).to_track_quat('-Z', 'Y').to_euler()
    data.dof.use_dof = True; data.dof.aperture_fstop = 1.6
    data.dof.focus_distance = focus or (Vector(target) - Vector(place)).length - 1.2
    s.collection.objects.link(cam); s.camera = cam

SIZES = {'double': (1600, 1600), 'triple': (1600, 1600), 'fries': (1600, 1600), 'combo': (1600, 1500), 'hotdog': (1200, 1600)}

def compose(kind):
    ns['fresh']()
    if kind in ('double', 'triple'):
        n = 2 if kind == 'double' else 3
        burger(n).rotation_euler.z = .1
        set_light('#c01a0c', (0, -19, 4.6 + n * .2), (0, 0, 1.35 + n * .36), 130 - n * 9, 0)
    elif kind == 'fries':
        fries(); set_light('#e9b45e', (0, -17, 4.9), (0, 0, 1.8), 96, 0, reach=.85)
    elif kind == 'combo':
        b = burger(2); b.location = (-2.15, -.2, 0); b.rotation_euler.z = .25
        f = fries(spots=[(-.55, -1.5, .11, 1.25), (.55, -1.35, .11, .5), (.1, -1.6, .3, -1.2)]); f.location = (1.35, .75, 0); f.rotation_euler.z = -.2; f.scale = [1.12] * 3
        c = g_['cola'](COLA); c.location = (3.75, .1, 0); c.rotation_euler.z = -.16; c.scale = [.93] * 3  # from cola.py
        set_light('#e8a200', (0, -21, 5), (.25, 0, 2.15), 66, 0, reach=1.15)
        s = bpy.context.scene; s.cycles.transmission_bounces = 16; s.cycles.max_bounces = 20
    elif kind == 'hotdog':
        h = hotdog(); h.rotation_euler = (0, 0, math.radians(62))
        set_light('#0d5230', (0, -11.5, 13.5), (0, .1, .8), 98, 0, reach=1.05)

def render(kind, out, samples=200, scale=1.):
    compose(kind)
    w, h = SIZES[kind]; quality(samples, int(w * scale), int(h * scale))
    shoot(out)

# --- dark studio stills for the About page --------------------------------

def plain(name, colour, rough=.4, metal=0., glow=0.):
    m = bpy.data.materials.new(name)
    try: m.use_nodes = True
    except Exception: pass
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*lin(colour), 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if glow: b.inputs['Base Color'].default_value = (.01, .004, .002, 1); b.inputs['Emission Color'].default_value = (*lin(colour), 1); b.inputs['Emission Strength'].default_value = glow
    return m

FILMS = {'hero': (2400, 1350), 'macro': (1400, 1750)}

def film(kind, out, samples=160, scale=1.):
    """Low-key stills: black set, light from behind, shallow focus."""
    ns['fresh'](); s = bpy.context.scene
    burger(2 if kind == 'hero' else 1).rotation_euler.z = .1 if kind == 'hero' else .5
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, 0))
    bpy.context.object.data.materials.append(plain('Table', '#0a0807', .7))
    next(n for n in bpy.data.materials['Table'].node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Specular IOR Level'].default_value = .06
    top = 1.9 if kind == 'hero' else 1.3
    aim = (0, 0, top)
    area('Back left', (-5.5, 5, 5), aim, 2.2, 1250, (1, .80, .60))
    area('Back right', (6, 4, 3.6), aim, 1.6, 1100, (1, .74, .52))
    area('Top', (0, 1.2, 8), aim, 3, 420, (1, .92, .84))
    area('Front', (-5, -7, 2.6), aim, 3.5, 330 if kind == 'hero' else 420, (1, .88, .76))
    world = s.world or bpy.data.worlds.new('World'); s.world = world
    bg = next(n for n in world.node_tree.nodes if n.type == 'BACKGROUND')
    bg.inputs[0].default_value = (.02, .014, .012, 1); bg.inputs[1].default_value = .3
    data = bpy.data.cameras.new('Camera'); cam = bpy.data.objects.new('Camera', data)
    if kind == 'hero': place, look, data.lens = (0, -17.5, 2.3), (-2.15, 0, 1.72), 70
    else: place, look, data.lens = (-1.2, -9, 2.3), (0, 0, 1.25), 105
    cam.location = place; cam.rotation_euler = (Vector(look) - Vector(place)).to_track_quat('-Z', 'Y').to_euler()
    data.dof.use_dof = True; data.dof.aperture_fstop = .9 if kind == 'hero' else .7
    data.dof.focus_distance = -place[1] - 1.75
    s.collection.objects.link(cam); s.camera = cam
    w, h = FILMS[kind]; quality(samples, int(w * scale), int(h * scale))
    i = s.render.image_settings; i.file_format = 'WEBP'; i.color_mode = 'RGB'; i.quality = 88
    s.render.film_transparent = False; s.render.filepath = out
    bpy.ops.render.render(write_still=True)
