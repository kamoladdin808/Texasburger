# The classic glass Coca-Cola bottle. Run after burger.py and dishes.py (see README): cola() adds it to the scene.
# src/cola.js draws the same bottle in the browser from the same numbers. Heights and radii in millimetres.
import bpy, math
import numpy as np

UNIT = 5.5 / 195  # the bottle is 5.5 burger units tall
OUTLINE = [(0, 24), (1.5, 26.6), (6, 28), (20, 28.8), (45, 27.4), (65, 25.6), (84, 27.6), (103, 30), (119, 28.8), (135, 24.2), (150, 18.4), (164, 14.8), (176, 13.2), (180, 13.2), (182, 14.4), (185, 14.4), (187, 13)]
RIBS, FILL = 12, 166

def outline(y):
    "Smooth curve through OUTLINE that never overshoots (Fritsch-Carlson)"
    x, r = np.array(OUTLINE, float).T
    h, d = np.diff(x), np.diff(r) / np.diff(x)
    m = np.zeros(len(x)); m[0], m[-1] = d[0], d[-1]
    for i in range(1, len(x) - 1):
        if d[i - 1] * d[i] > 0:
            a, b = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]
            m[i] = (a + b) / (a / d[i - 1] + b / d[i])
    y = np.asarray(y, float); i = np.clip(np.searchsorted(x, y, 'right') - 1, 0, len(h) - 1); t = (y - x[i]) / h[i]
    return (2*t**3 - 3*t**2 + 1) * r[i] + (t**3 - 2*t**2 + t) * h[i] * m[i] + (-2*t**3 + 3*t**2) * r[i+1] + (t**3 - t**2) * h[i] * m[i+1]

def ribbed(y, a):
    "Radius with the ribs: round panels with narrow grooves, rounded at both ends, none under the lettering"
    panel = np.abs(np.cos(a * RIBS / 2)); round_ = 6 * panel ** .7
    st = ns['step']
    low = st(y, 9 - round_, 15 - round_) * (1 - st(y, 78 + round_, 84 + round_))
    high = st(y, 124 - round_, 130 - round_) * (1 - st(y, 146, 170))
    return outline(y) - (1 - panel ** .55) * (2.4 * low + 2.2 * high)

def shell(name, ys, cols, look, inset=0., ribs=True, tint=(1, 1, 1)):
    ys = np.asarray(ys, float); a = np.arange(cols) / cols * math.tau
    y, a = np.meshgrid(ys, a, indexing='ij')
    r = (ribbed(y, a) if ribs else outline(y)) - inset
    p = np.stack([np.sin(a) * r, -np.cos(a) * r, y], -1) * UNIT
    return make(name, p, np.broadcast_to(np.array(tint, float), p.shape), look)

def principled(name, **values):
    m = plain(name, '#ffffff'); b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    for key, value in values.items(): b.inputs[key.replace('_', ' ')].default_value = value
    return m, b

def cola(label):
    before = names()
    glass, _ = principled('Bottle glass', Base_Color=(.93, .98, .95, 1), Roughness=.02, IOR=1.5, Transmission_Weight=1.)
    drink, _ = principled('Cola', Base_Color=(.045, .009, .002, 1), Roughness=.05, IOR=1.33, Transmission_Weight=.55)
    paint_, b = principled('White print', Base_Color=(.95, .93, .9, 1), Roughness=.35)
    red, _ = principled('Cap', Base_Color=(*lin('#c4000c'), 1), Roughness=.28, Metallic=.25, Coat_Weight=.6)
    ys = np.r_[0, 1.5, 3, np.linspace(6, 187, 220)]
    body = shell('Bottle', ys, RIBS * 32, glass)
    # Closed bottom and an inner wall make it real glass.
    inner = shell('Inside', np.linspace(7, 187, 160), 96, glass, 2.2, False)
    inner.data.flip_normals()
    bottle_floor = [(0, 4), (12, 3), (22, .6), (24, 0)]
    q = ns['revolve']([(r * UNIT, z * UNIT) for r, z in bottle_floor], 96); make('Punt', q, np.ones(q.shape), glass)
    r7 = float(outline(7)) - 2.2
    q = ns['revolve']([(0, 8 * UNIT), (r7 * UNIT, 7 * UNIT)], 96); make('Inner floor', q, np.ones(q.shape), glass)
    shell('Drink', np.linspace(7.2, FILL, 150), 96, drink, 2.12, False)
    top = float(outline(FILL)) - 2.12
    for z, r in ((FILL, top), (7.2, r7)):
        q = ns['revolve']([(0, z * UNIT), (r * UNIT, z * UNIT)], 96); make('Drink end', q, np.ones(q.shape), drink)
    # The lettering is printed on the widest part of the bottle.
    half, rows, cols = 1.06, 24, 90
    tall = 2 * half * 30 * 192.94 / 615.08
    p, uv = np.zeros((rows, cols, 3)), []
    for i in range(rows):
        y = 103.5 + (i / (rows - 1) - .5) * tall; r = float(outline(y)) + .12
        for j in range(cols):
            a = (j / (cols - 1) * 2 - 1) * half; p[i, j] = (math.sin(a) * r * UNIT, -math.cos(a) * r * UNIT, y * UNIT)
    word = make('Lettering', p, np.ones(p.shape), paint_, closed=False)
    layer = word.data.uv_layers.new()
    for loop in word.data.loops:
        i, j = divmod(loop.vertex_index, cols); layer.data[loop.index].uv = (j / (cols - 1), i / (rows - 1))
    t = paint_.node_tree.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(label, check_existing=True)
    paint_.node_tree.links.new(t.outputs['Alpha'], b.inputs['Alpha'])
    # Crown cap with 21 teeth
    teeth = 21; a = np.arange(teeth * 10) / (teeth * 10) * math.tau
    rings = [(0, 194.6, 0), (11, 194.4, 0), (13.6, 193.4, 0), (14.7, 191.6, .15), (15.2, 188.5, .7), (15.9, 184.6, 1), (15.2, 184.4, 1), (14.5, 188, .5)]
    p = np.array([[(math.sin(x) * (r + math.cos(x * teeth) * .75 * w), -math.cos(x) * (r + math.cos(x * teeth) * .75 * w), z) for x in a] for r, z, w in rings]) * UNIT
    make('Crown cap', p, np.ones(p.shape), red)
    # Cold bottle: beads of water
    wet, _ = principled('Water', Roughness=.0, IOR=1.33, Transmission_Weight=1.)
    rng = np.random.default_rng(5)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=8, radius=1); seed = bpy.context.object; seed.data.shade_smooth(); seed.data.materials.append(wet)
    for k in range(230):
        a, y = rng.uniform(-1.7, 1.7), rng.uniform(8, 172); size = rng.uniform(.35, 1.05) ** 1.6 * 1.15
        if abs(y - 103.5) < tall / 2 and abs(a) < half and rng.random() < .75: continue
        r = float(ribbed(np.array(y), np.array(a)))
        o = seed.copy(); o.location = np.array([math.sin(a) * r, -math.cos(a) * r, y]) * UNIT
        o.rotation_euler = (0, 0, a); o.scale = np.array([size, size * .5, size * rng.uniform(1, 1.35)]) * UNIT; o.name = 'Bead'
        bpy.context.scene.collection.objects.link(o)
    bpy.data.objects.remove(seed)
    return group('Cola', before)
