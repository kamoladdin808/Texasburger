# Light version of the burger for the browser. Run in Blender after burger.py has built the scene.
# Every part is a grid of points, so public/models/burger.bin holds only positions (int16) and a few colours;
# src/burger-asset.js rebuilds faces, normals and texture coordinates. Fine detail is baked into WebP maps.
import bpy, json, math, os, struct
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(path)))
OUT = os.path.join(ROOT, 'public', 'models')
H = ns  # helpers from burger.py
step, lin, field, mix = H['step'], H['lin'], H['field'], H['mix']
SCALE = 32767 / 2.4
parts, blobs, offset = {}, [], 0

def grid(name, cols):
    o = bpy.data.objects[name]
    p = np.empty(len(o.data.vertices) * 3, dtype=np.float32)
    o.data.vertices.foreach_get('co', p)
    return p.reshape(-1, cols, 3)

def tint(name, cols):
    o = bpy.data.objects[name]
    c = np.empty(len(o.data.vertices) * 4, dtype=np.float32)
    o.data.color_attributes['Col'].data.foreach_get('color', c)
    return c.reshape(-1, cols, 4)[..., :3]

def pick(a, rows, cols):
    r = np.unique(np.round(np.linspace(0, a.shape[0] - 1, rows)).astype(int)) if isinstance(rows, int) else np.array(rows)
    c = np.arange(cols) * a.shape[1] // cols
    return a[r][:, c], r

def yup(p):
    return np.stack([p[..., 0], p[..., 2], -p[..., 1]], -1)

def add(name, p, colors=None, disc=None, seam=None):
    "disc: per row [centre u, centre v, radius u, radius v]"
    global offset
    data = np.round(yup(p) * SCALE).astype('<i2').tobytes()
    if colors is not None: data += np.round(np.clip(colors, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8).tobytes()
    data += b'\0' * (-len(data) % 4)
    parts[name] = {'rows': p.shape[0], 'cols': p.shape[1], 'at': offset, 'colors': colors is not None}
    if disc is not None: parts[name]['disc'] = np.round(disc, 5).tolist()
    if seam is not None: parts[name]['seam'] = seam
    blobs.append(data); offset += len(data)

def length(p):
    "Arc length down the first column"
    return np.r_[0, np.cumsum(np.linalg.norm(np.diff(p[:, 0], axis=0), axis=-1))]

def save(image, name, quality):
    image.filepath_raw = os.path.join(OUT, name + '.webp'); image.file_format = 'WEBP'
    image.save(quality=quality)
    print(name, os.path.getsize(image.filepath_raw) // 1024, 'KB')

def bake(name, p, disc, size, file, qualities):
    "Transfers colour and relief from the detailed part to the light one"
    source = bpy.data.objects[name]
    rows, cols = p.shape[:2]
    faces, uv = [], []
    ang = np.arange(cols + 1) / cols * math.tau
    where = lambda i, j: (disc[i][0] + disc[i][2] * math.cos(ang[j]), disc[i][1] + disc[i][3] * math.sin(ang[j]))
    for i in range(rows - 1):
        if np.allclose(p[i], p[i + 1]): continue
        for j in range(cols):
            k = (j + 1) % cols
            faces.append((i * cols + j, (i + 1) * cols + j, (i + 1) * cols + k, i * cols + k))
            uv += [where(i, j), where(i + 1, j), where(i + 1, j + 1), where(i, j + 1)]
    mesh = bpy.data.meshes.new('low')
    mesh.from_pydata(p.reshape(-1, 3).tolist(), [], faces); mesh.shade_smooth()
    mesh.uv_layers.new().data.foreach_set('uv', np.array(uv, dtype=np.float32).ravel())
    low = bpy.data.objects.new('low', mesh); low.location = source.location
    bpy.context.scene.collection.objects.link(low)
    m = bpy.data.materials.new('bake')
    try: m.use_nodes = True
    except Exception: pass
    mesh.materials.append(m)
    node = m.node_tree.nodes.new('ShaderNodeTexImage'); m.node_tree.nodes.active = node
    tree = source.data.materials[0].node_tree
    out = next(n for n in tree.nodes if n.type == 'OUTPUT_MATERIAL')
    surface = out.inputs[0].links[0].from_socket
    base = next(n for n in tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'].links[0].from_socket
    glow = tree.nodes.new('ShaderNodeEmission'); tree.links.new(base, glow.inputs[0])
    s = bpy.context.scene; s.cycles.samples = 8; s.cycles.use_denoising = False
    source.data.flip_normals()  # burger.py winds its grids inwards
    for o in bpy.context.selected_objects: o.select_set(False)
    source.select_set(True); low.select_set(True); bpy.context.view_layer.objects.active = low
    for kind, suffix, quality in (('EMIT', '', qualities[0]), ('NORMAL', '-normal', qualities[1])):
        image = bpy.data.images.new(file + suffix, *size)
        if kind == 'NORMAL': image.colorspace_settings.name = 'Non-Color'
        node.image = image
        tree.links.new(glow.outputs[0] if kind == 'EMIT' else surface, out.inputs[0])
        bpy.ops.object.bake(type=kind, use_selected_to_active=True, cage_extrusion=.12, max_ray_distance=.3, margin=12)
        save(image, file + suffix, quality)
        bpy.data.images.remove(image)
    tree.links.new(surface, out.inputs[0]); tree.nodes.remove(glow)
    source.data.flip_normals()
    bpy.data.objects.remove(low)

def places(prefix, z):
    out = []
    for o in bpy.data.objects:
        if not o.name.startswith(prefix): continue
        l, q, s = o.matrix_basis.decompose()
        out.append([round(v, 4) for v in (l.x, l.z - z, -l.y, q.x, q.z, -q.y, q.w, s.x)])
    return out

def slice_maps(file, colour, seed, radius, size):
    "Cut face painted straight into a texture"
    g = (np.arange(size) + .5) / size * 2 - 1
    x, y = np.meshgrid(g, g)
    t, a = np.minimum(np.hypot(x, y), 1), np.arctan2(y, x)
    c, dip = colour(a, t, np.stack([t * radius * np.cos(a), t * radius * np.sin(a), np.full_like(x, .05)], -1), seed)
    h = -dip
    k = size / 2 / radius
    dy, dx = np.gradient(h); n = np.stack([-dx * k, -dy * k, np.ones_like(h)], -1)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    for suffix, rgb, q in (('', np.where(c <= .0031308, c * 12.92, 1.055 * np.maximum(c, .0031308) ** (1 / 2.4) - .055), 84), ('-normal', n * .5 + .5, 86)):
        im = bpy.data.images.new(file + suffix, size, size)
        if suffix: im.colorspace_settings.name = 'Non-Color'
        im.pixels.foreach_set(np.concatenate([rgb, np.ones((size, size, 1))], -1).astype(np.float32).ravel())
        save(im, file + suffix, q); bpy.data.images.remove(im)

def full_disc(p, knee=None):
    "One disc from the top pole to the bottom pole; the underside past `knee` is squeezed"
    d = length(p) / length(p)[-1]
    if knee: d = np.interp(d, [0, knee, 1], [0, .86, 1])
    return np.array([[.5, .5, r * .49, r * .49] for r in d])

def cheese_grid(rows=34, cols=256):
    "The slice as a grid around its centre: top, rounded edge, underside"
    a = (np.arange(cols) / cols) * math.tau
    square = 1 / np.maximum(np.abs(np.cos(a)), np.abs(np.sin(a)))
    x, y = np.cos(a) * square, np.sin(a) * square
    x, y = x * (1 - .045 * np.abs(y) ** 8), y * (1 - .045 * np.abs(x) ** 8)
    rim = np.hypot(x, y) * 1.76; th = np.arctan2(y, x)
    ring = np.stack([np.cos(th), np.sin(th), np.zeros(cols)], -1)
    edge, bend = 1.6 + field(ring, 1.6, 61) * .07, .2 + field(ring, 2.2, 63) * .05
    steep = 1.36 + field(ring, 2.6, 65) * .22
    def sheet(f):
        r = f[:, None] * rim[None]
        over = np.maximum(0, r - edge); turn = np.minimum(over / bend, steep); rest = np.maximum(0, over - bend * steep)
        out = np.minimum(r, edge) + bend * np.sin(turn) + rest * np.cos(steep)
        down = bend * (1 - np.cos(turn)) + rest * np.sin(steep) * 1.06
        flat = np.stack([r * np.cos(th), r * np.sin(th), np.zeros_like(r)], -1)
        p = np.stack([out * np.cos(th), out * np.sin(th), .075 - down + field(flat, 1.1, 67, 2) * .03], -1)
        n = np.stack([np.sin(turn) * np.cos(th), np.sin(turn) * np.sin(th), np.cos(turn)], -1)
        return p, n
    f = np.r_[np.linspace(0, .75, 6)[:-1], np.linspace(.75, .985, rows - 8), 1]
    p, n = sheet(f)
    top = p + n * .075
    lip = [p[-1:] + n[-1:] * .062, p[-1:] + n[-1:] * .013]
    top[-1] = p[-2] * .4 + p[-1] * .6 + n[-1] * .075
    under = p[::-1][1:]
    return np.concatenate([top, *lip, under])

def export():
    global offset
    os.makedirs(OUT, exist_ok=True)
    p, r = pick(grid('Bun top', 360), 60, 120)
    disc = full_disc(p, length(p)[np.argmax(p[:, 0, 2] <= p[:, 0, 2].min() + .02)] / length(p)[-1])
    add('bun', p, disc=disc); bake('Bun top', p, disc, (1536, 1536), 'bun', (84, 80))
    p, r = pick(grid('Bun bottom', 360), 34, 120)
    disc = full_disc(p); add('base', p, disc=disc); bake('Bun bottom', p, disc, (1024, 1024), 'base', (82, 76))
    # The patty gets a disc for each side; the middle row is doubled.
    p, r = pick(grid('Patty', 720), 61, 240)
    mid = 30; p = np.concatenate([p[:mid + 1], p[mid:]])
    d = length(p); total = d[-1]
    disc = np.array([[.25, .5, d[i] / d[mid] * .243, d[i] / d[mid] * .486] if i <= mid else [.75, .5, (total - d[i]) / (total - d[mid]) * .243, (total - d[i]) / (total - d[mid]) * .486] for i in range(len(p))])
    add('patty', p - np.array([0, 0, .31]), disc=disc, seam=mid); bake('Patty', p, disc, (2048, 1024), 'patty', (80, 76))
    p, r = pick(grid('Lettuce 0', 1500), 34, 500)
    add('lettuce', p, tint('Lettuce 0', 1500)[r][:, np.arange(500) * 3])
    p, r = pick(grid('Sauce', 400), 24, 133); add('sauce', p)
    add('cheese', cheese_grid())
    for key, name, cols, n, radius, face, seed in (('tomato', 'Tomato 0', 260, 65, .87, H['tomato_face'], 1.), ('pickle', 'Pickle 0', 180, 180, .38, H['pickle_face'], 2.)):
        rows = [0, 30, 57] + list(range(59, 71)) + [72, 99, 129]
        p, r = pick(grid(name, cols), rows, n)
        d = np.minimum(np.hypot(p[:, 0, 0], p[:, 0, 1]) / radius, 1) * .49
        add(key, p, disc=np.array([[.5, .5, v, v] for v in d]))
        slice_maps(key, face, seed, radius, 512 if key == 'tomato' else 256)
    for i in range(6):
        p, r = pick(grid('Onion %d' % i, 200), [0, 3, 6, 9, 12, 15, 18, 21, 24, 28], 67)
        add('onion%d' % i, p, tint('Onion %d' % i, 200)[r][:, np.arange(67) * 200 // 67], seam=-1)
    head = {'scale': 1 / SCALE, 'parts': parts, 'seeds': places('Seed', 0), 'tomatoes': places('Tomato', 1.4), 'pickles': places('Pickle', 1.4), 'onions': places('Onion', 1.4)}
    text = json.dumps(head, separators=(',', ':')).encode(); text += b' ' * (-len(text) % 4)
    with open(os.path.join(OUT, 'burger.bin'), 'wb') as f:
        f.write(struct.pack('<I', len(text)) + text + b''.join(blobs))
    print('burger.bin', os.path.getsize(os.path.join(OUT, 'burger.bin')) // 1024, 'KB', len(head['seeds']), 'seeds')

export()
