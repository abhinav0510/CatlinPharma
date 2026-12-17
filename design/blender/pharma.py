"""All 3D objects of the website and the admin panel.

  blender -b -P design/blender/pharma.py -- <output folder> [--quick] [asset ...]
  node design/blender/pack.mjs <output folder>          turns the result into client/public/3d

Every object is rendered twice: the parts in the customer's colour once black and once white.
  black                = everything that does not depend on the colour, including highlights
  white minus black    = the light that passes the colour
The browser lays the colour over the first picture, as strong as the second one says
(client/src/components/three/Render.js), so the same render fits every brand. Units are centimetres.
"""
import bpy, math, os, random, sys
import numpy as np
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:]
OUT = os.path.abspath(argv[0]); QUICK = '--quick' in argv; WANTED = [a for a in argv[1:] if not a.startswith('--')]
os.makedirs(OUT, exist_ok=True)
TAU = math.tau

# ---------------------------------------------------------------- scene
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'OPTIX'; prefs.get_devices()
    for d in prefs.devices: d.use = d.type == 'OPTIX'
    c = s.cycles
    c.device = 'GPU'; c.samples = 32 if QUICK else 160; c.use_adaptive_sampling = True; c.adaptive_threshold = 0.02
    c.use_denoising = True; c.denoiser = 'OPENIMAGEDENOISE'
    c.max_bounces = 14; c.transparent_max_bounces = 24; c.transmission_bounces = 12; c.caustics_reflective = False; c.caustics_refractive = False
    c.sample_clamp_indirect = 6; c.seed = 3
    s.render.film_transparent = True; c.film_transparent_glass = True
    s.view_settings.view_transform = 'Standard'
    s.render.image_settings.file_format = 'OPEN_EXR'; s.render.image_settings.color_mode = 'RGBA'; s.render.image_settings.color_depth = '16'
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (0.95, 0.97, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0.4
    MATS.clear(); return s

def softbox(loc, size, power, target=(0, 0, 0), size_y=None):
    l = bpy.data.lights.new('l', 'AREA'); l.shape = 'RECTANGLE'; l.size = size; l.size_y = size_y or size; l.energy = power
    o = bpy.data.objects.new('l', l); bpy.context.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o

def studio(r=10.0, k=1.0):
    """Key from the upper left, a long strip light on the right for the edge, fill from the front. r = radius of the subject"""
    e = r * r * k
    softbox((-1.5 * r, -1.1 * r, 2.4 * r), 1.7 * r, 27 * e)
    softbox((2.1 * r, 0.9 * r, 1.3 * r), 0.35 * r, 13 * e, size_y=2.6 * r)
    softbox((0.3 * r, -2.8 * r, 0.9 * r), 2.2 * r, 6 * e)

# ---------------------------------------------------------------- materials
MATS = {}
def principled(name, color, rough=0.4, metal=0.0, coat=0.0, trans=0.0, ior=1.5, sss=0.0, bump=None):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree; b = n.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    b.inputs['Coat Weight'].default_value = coat; b.inputs['Coat Roughness'].default_value = 0.08
    b.inputs['Transmission Weight'].default_value = trans; b.inputs['IOR'].default_value = ior; b.inputs['Subsurface Weight'].default_value = sss
    if sss: b.inputs['Subsurface Radius'].default_value = (0.15, 0.13, 0.12)
    if bump:
        kind, scale, strength = bump
        co = n.nodes.new('ShaderNodeTexCoord'); bn = n.nodes.new('ShaderNodeBump'); bn.inputs['Strength'].default_value = strength; bn.inputs['Distance'].default_value = 0.03
        if kind == 'noise': t = n.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = scale; n.links.new(co.outputs['Object'], t.inputs['Vector']); n.links.new(t.outputs[0], bn.inputs['Height'])
        else: # the embossed waffle of medicine foil
            mp = n.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (0, 0, math.radians(45)); mp.inputs['Scale'].default_value = (scale,) * 3
            sep = n.nodes.new('ShaderNodeSeparateXYZ'); n.links.new(co.outputs['Object'], mp.inputs['Vector']); n.links.new(mp.outputs[0], sep.inputs[0]); parts = []
            for axis in (0, 1):
                f = n.nodes.new('ShaderNodeMath'); f.operation = 'SINE'; n.links.new(sep.outputs[axis], f.inputs[0]); parts.append(f)
            mu = n.nodes.new('ShaderNodeMath'); mu.operation = 'MAXIMUM'; n.links.new(parts[0].outputs[0], mu.inputs[0]); n.links.new(parts[1].outputs[0], mu.inputs[1]); n.links.new(mu.outputs[0], bn.inputs['Height'])
        n.links.new(bn.outputs[0], b.inputs['Normal'])
    if trans: # Light passes to what is inside; without this the liquid in a bottle is black
        lp = n.nodes.new('ShaderNodeLightPath'); tr = n.nodes.new('ShaderNodeBsdfTransparent'); mx = n.nodes.new('ShaderNodeMixShader'); tr.inputs[0].default_value = (*[v ** 0.5 for v in color], 1)
        any_ = n.nodes.new('ShaderNodeMath'); any_.operation = 'MAXIMUM'; n.links.new(lp.outputs['Is Shadow Ray'], any_.inputs[0]); n.links.new(lp.outputs['Is Diffuse Ray'], any_.inputs[1])
        n.links.new(any_.outputs[0], mx.inputs[0]); n.links.new(b.outputs[0], mx.inputs[1]); n.links.new(tr.outputs[0], mx.inputs[2]); n.links.new(mx.outputs[0], n.nodes['Material Output'].inputs[0])
    MATS[name] = m; return m

def brand(rough=0.3, coat=0.5): return principled(f'BRAND{rough}{coat}', (1, 1, 1), rough, coat=coat)
def white(): return principled('white', (0.84, 0.85, 0.87), 0.42, coat=0.25)
def chalk(): return principled('chalk', (0.86, 0.87, 0.88), 0.72, bump=('noise', 26, 0.12))
def paper(): return principled('paper', (0.88, 0.89, 0.9), 0.78)
def ink(): return principled('ink', (0.07, 0.085, 0.11), 0.5)
def foil(): return principled('foil', (0.83, 0.85, 0.88), 0.3, metal=1, bump=('waffle', 34, 0.35))
def steel(): return principled('steel', (0.72, 0.75, 0.79), 0.22, metal=1)
def rubber(): return principled('rubber', (0.16, 0.18, 0.21), 0.6)
def kraft(): return principled('kraft', (0.78, 0.79, 0.8), 0.8, bump=('noise', 9, 0.05))
def glass(): return principled('glass', (0.97, 0.99, 1), 0.02, trans=1, ior=1.45)
def amber(): return principled('amber', (0.62, 0.2, 0.03), 0.04, trans=1, ior=1.45)

def film():
    """Thin clear plastic: see-through, with reflections that grow towards the edge of a curve"""
    if 'film' in MATS: return MATS['film']
    m = bpy.data.materials.new('film'); m.use_nodes = True; n = m.node_tree; n.nodes.clear()
    out = n.nodes.new('ShaderNodeOutputMaterial'); mix = n.nodes.new('ShaderNodeMixShader'); tr = n.nodes.new('ShaderNodeBsdfTransparent'); gl = n.nodes.new('ShaderNodeBsdfGlossy'); lw = n.nodes.new('ShaderNodeLayerWeight'); mr = n.nodes.new('ShaderNodeMapRange')
    tr.inputs[0].default_value = (0.95, 0.965, 0.98, 1); gl.inputs['Roughness'].default_value = 0.07; lw.inputs[0].default_value = 0.42
    mr.inputs['To Min'].default_value = 0.1; mr.inputs['To Max'].default_value = 0.85
    n.links.new(lw.outputs['Facing'], mr.inputs['Value']); n.links.new(mr.outputs[0], mix.inputs[0]); n.links.new(tr.outputs[0], mix.inputs[1]); n.links.new(gl.outputs[0], mix.inputs[2]); n.links.new(mix.outputs[0], out.inputs[0])
    MATS['film'] = m; return m

# ---------------------------------------------------------------- shapes
def link(me, mat, name='o', smooth=True):
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.data.materials.append(mat)
    if smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    return o

def box(size, mat, loc=(0, 0, 0), r=0.12, rot=(0, 0, 0)):
    x, y, z = (v / 2 for v in size)
    me = bpy.data.meshes.new('box'); me.from_pydata([(a * x, b * y, c * z) for a in (-1, 1) for b in (-1, 1) for c in (-1, 1)], [], [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)])
    o = link(me, mat); o.location = loc; o.rotation_euler = rot
    b = o.modifiers.new('b', 'BEVEL'); b.width = min(r, min(size) * 0.49); b.segments = 5; b.harden_normals = True
    return o

def lathe(profile, mat, loc=(0, 0, 0), rot=(0, 0, 0), n=96, smooth=True):
    """Turns (radius, height) points around the z axis"""
    v = [(r * math.cos(TAU * i / n), r * math.sin(TAU * i / n), z) for r, z in profile for i in range(n)]
    f = [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(len(profile) - 1) for i in range(n)]
    if profile[0][0] > 1e-4: f.append(tuple(reversed(range(n))))
    if profile[-1][0] > 1e-4: f.append(tuple(range((len(profile) - 1) * n, len(profile) * n)))
    me = bpy.data.meshes.new('lathe'); me.from_pydata(v, [], f)
    import bmesh
    b = bmesh.new(); b.from_mesh(me); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-4); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free()
    o = link(me, mat, smooth=smooth); o.location = loc; o.rotation_euler = rot
    if smooth:
        bpy.context.view_layer.objects.active = o; e = o.modifiers.new('e', 'EDGE_SPLIT'); e.split_angle = math.radians(38)
    return o

def arc(cx, cz, r, a0, a1, n=8): return [(cx + r * math.cos(math.radians(a0 + (a1 - a0) * i / n)), cz + r * math.sin(math.radians(a0 + (a1 - a0) * i / n))) for i in range(n + 1)]

def tablet(mat, loc=(0, 0, 0), rot=(0, 0, 0), r=0.55, h=0.42, score=True):
    """Round tablet, domed, with a break line pressed into the top"""
    nr, na = 40, 128; rings = []
    for side in (-1, 1):
        ring = []
        for k in range(nr + 1):
            q = k / nr; rr = r * q; edge = 0.93
            z = h / 2 - 0.11 * r * (q / edge) ** 2 if q < edge else h / 2 - 0.11 * r - 0.05 * ((q - edge) / (1 - edge)) ** 2
            ring.append((rr, side * z))
        rings.append(ring)
    prof = rings[0] + rings[1][::-1]; v = []; f = []
    for rr, z in prof:
        for i in range(na):
            x, y = rr * math.cos(TAU * i / na), rr * math.sin(TAU * i / na)
            v.append((x, y, z - (0.055 * math.exp(-(y / 0.045) ** 2) if score and z > 0 else 0)))
    for k in range(len(prof) - 1):
        for i in range(na): f.append((k * na + i, k * na + (i + 1) % na, (k + 1) * na + (i + 1) % na, (k + 1) * na + i))
    me = bpy.data.meshes.new('tablet'); me.from_pydata(v, [], f)
    import bmesh
    b = bmesh.new(); b.from_mesh(me); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free()
    o = link(me, mat); o.location = loc; o.rotation_euler = rot; return o

def group(objs, loc=(0, 0, 0), rot=(0, 0, 0)):
    e = bpy.data.objects.new('g', None); bpy.context.collection.objects.link(e)
    for o in objs: o.parent = e
    e.location = loc; e.rotation_euler = rot; return e

def capsule(loc=(0, 0, 0), rot=(0, 0, 0), L=2.1, r=0.38, gap=0.0, a=None, b=None):
    """Cap (slightly wider, in the brand colour) and body"""
    def half(R, length, hollow): 
        p = arc(0, 0, R, -90, 0, 14); p = [(x, z + R) for x, z in p] + [(R, length)]
        return p + ([(R - 0.035, length), (R - 0.035, R)] + [(x * (R - 0.035) / R, R - (R - z) * (R - 0.035) / R) for x, z in p[13::-1]] if hollow else [])
    cap = lathe(half(r + 0.03, L * 0.5, gap > 0), a or brand(0.14, 1), (0, 0, -L / 2 - gap / 2)); body = lathe(half(r, L * 0.62, gap > 0), b or white(), (0, 0, L / 2 + gap / 2), (math.pi, 0, 0))
    return group([cap, body], loc, rot)

COLS, ROWS, PITCH = 5, 2, 1.72
def cavities(): return [((c - (COLS - 1) / 2) * PITCH, (w - (ROWS - 1) / 2) * PITCH) for c in range(COLS) for w in range(ROWS)]
SX, SY = COLS * PITCH + 0.6, ROWS * PITCH + 0.5
def sheet(height, mat, nx=430, ny=190, thick=0.0):
    """A rounded rectangle whose height is a function of x and y"""
    xs, ys = np.linspace(-SX / 2, SX / 2, nx), np.linspace(-SY / 2, SY / 2, ny); X, Y = np.meshgrid(xs, ys); rad = 0.42
    # squeeze the corners onto a circle
    ox, oy = np.abs(X) - (SX / 2 - rad), np.abs(Y) - (SY / 2 - rad); m = (ox > 0) & (oy > 0); d = np.hypot(ox, oy); s = np.where(m, np.maximum(ox, oy) / np.maximum(d, 1e-6), 1)
    X = np.where(m, np.sign(X) * (SX / 2 - rad + ox * s), X); Y = np.where(m, np.sign(Y) * (SY / 2 - rad + oy * s), Y)
    Z = height(X, Y); v = np.stack([X, Y, Z], -1).reshape(-1, 3); i = np.arange((ny - 1) * nx).reshape(ny - 1, nx)[:, :-1].ravel(); f = np.stack([i, i + 1, i + 1 + nx, i + nx], -1)
    me = bpy.data.meshes.new('sheet'); me.from_pydata(v.tolist(), [], f.tolist()); o = link(me, mat)
    if thick: t = o.modifiers.new('t', 'SOLIDIFY'); t.thickness = thick; t.offset = 0
    return o

def dome(X, Y):
    Z = np.zeros_like(X)
    for cx, cy in cavities():
        d = np.hypot(X - cx, Y - cy); t = np.clip((0.78 - d) / 0.2, 0, 1); Z = np.maximum(Z, 0.56 * (t * t * (3 - 2 * t)) + 0.04 * np.clip(1 - (d / 0.58) ** 2, 0, 1))
    return Z

def strip(gap=0.0, spread=1.0, mat=None, skip=()):
    """Film, tablets and foil. gap = distance between the layers (exploded view)"""
    f = sheet(dome, film()); f.location.z = 2 * gap
    base = sheet(lambda X, Y: np.zeros_like(X) - 0.02, foil(), 90, 40, thick=0.025)
    tabs = [tablet(mat or brand(0.28, 0.6), (x, y, 0.235 + gap), (0, 0, 0.5 + 0.0 * i)) for i, (x, y) in enumerate(cavities()) if i not in skip]
    return group([f, base, *tabs]), f, tabs, base

def carton(size=(6.4, 2.6, 10.0), loc=(0, 0, 0), rot=(0, 0, 0), open_top=False, band=0.34):
    """Folding box: white board with a band in the brand colour and a few printed lines"""
    x, y, z = size; parts = []
    if open_top:
        t = 0.06
        parts += [box((x, t, z), white(), (0, -y / 2, z / 2), 0.02), box((x, t, z), white(), (0, y / 2, z / 2), 0.02), box((t, y, z), white(), (-x / 2, 0, z / 2), 0.02), box((t, y, z), white(), (x / 2, 0, z / 2), 0.02), box((x, y, t), white(), (0, 0, t / 2), 0.02)]
        for s in (-1, 1): parts.append(box((t, y * 0.8, y * 0.62), white(), (s * (x / 2 + 0.42), 0, z + 0.32), 0.02, (0, s * math.radians(58), 0)))
        parts.append(box((x * 0.97, t, y * 0.95), white(), (0, y / 2 + 0.5, z + 0.78), 0.02, (math.radians(-32), 0, 0)))
    else: parts.append(box((x, y, z), white(), (0, 0, z / 2), 0.05))
    e = 0.012
    parts += [box((x * 1.004, e, z * band), brand(0.4, 0.3), (0, -y / 2 - e * 2.6, z * band / 2 + 0.03), 0.004), box((e, y * 1.004, z * band), brand(0.4, 0.3), (x / 2 + e * 2.6, 0, z * band / 2 + 0.03), 0.004)]
    front = -y / 2 - e * 2.8
    parts += [box((x * w, e, h), m, (-x / 2 + x * 0.09 + x * w / 2, front, z * p), 0.003) for w, h, p, m in ((0.5, z * 0.052, 0.82, ink()), (0.34, z * 0.026, 0.735, principled('grey', (0.45, 0.48, 0.52), 0.6)), (0.62, z * 0.014, 0.5, principled('grey', (0.45, 0.48, 0.52), 0.6)), (0.48, z * 0.014, 0.46, principled('grey', (0.45, 0.48, 0.52), 0.6)))]
    return group(parts, loc, rot)

def leaflet(loc=(0, 0, 0), rot=(0, 0, 0), w=5.2, panel=2.3, n=4):
    """Package leaflet, folded like an accordion"""
    v = []; f = []; a = math.radians(62); y = z = 0.0
    for k in range(n + 1):
        v += [(-w / 2, y, z), (w / 2, y, z)]
        y += panel * math.cos(a); z += panel * math.sin(a) * (1 if k % 2 == 0 else -1) * 0.42
    for k in range(n): f.append((2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2))
    me = bpy.data.meshes.new('leaf'); me.from_pydata(v, [], f); o = link(me, paper(), smooth=False); s = o.modifiers.new('t', 'SOLIDIFY'); s.thickness = 0.03
    objs = [o]; random.seed(4)
    for k in range(n):
        p, q = Vector(v[2 * k]), Vector(v[2 * k + 2]); d = (q - p); tilt = math.atan2(d.z, d.y); nrm = Vector((0, -math.sin(tilt), math.cos(tilt)))
        for j in range(7):
            if k == 0 and j == 0: continue
            l = w * random.uniform(0.55, 0.84); c = p.lerp(q, (j + 1) / 8.0) + nrm * 0.028; head = k == 0 and j == 6
            objs.append(box((l, 0.15 if head else 0.06, 0.008), brand(0.5, 0) if head else principled('grey', (0.45, 0.48, 0.52), 0.6), (-w * 0.42 + l / 2, c.y, c.z), 0.002, (tilt, 0, 0)))
    return group(objs, loc, rot)

def bottle(mat, loc=(0, 0, 0), h=9.2, r=2.15, cap=None, label=True, fill=None):
    w = 0.16
    out = [(0.001, 0)] + arc(r - 0.35, 0.35, 0.35, -90, 0) + arc(r - 1.1, h * 0.66, 1.1, 0, 62, 10) + [(0.98, h * 0.79), (0.92, h * 0.82), (0.92, h * 0.93)]
    inn = [(0.92 - w, h * 0.93), (0.92 - w, h * 0.8)] + [(max(0.02, x - w), z - 0.05) for x, z in arc(r - 1.1, h * 0.66, 1.1, 62, 0, 10)] + [(r - w, 0.6), (r - 0.55, 0.22), (0.001, 0.2)]
    parts = [lathe(out + inn, mat)]
    if fill: parts.append(lathe([(0.001, 0.23), (r - 0.58, 0.25), (r - w - 0.02, 0.62), (r - w - 0.02, h * 0.6), (0.001, h * 0.6)], fill))
    ribs = []
    for k in range(48): ribs.append(box((0.07, 0.09, h * 0.135), cap or white(), (1.2 * math.cos(TAU * k / 48), 1.2 * math.sin(TAU * k / 48), h * 0.935), 0.03, (0, 0, TAU * k / 48)))
    parts += [lathe([(0.001, h * 1.0), (1.02, h * 1.0), (1.17, h * 0.988), (1.17, h * 0.86), (0.001, h * 0.86)][::-1], cap or white()), *ribs]
    if label:
        parts.append(lathe([(r + 0.015, h * 0.13), (r + 0.03, h * 0.13), (r + 0.03, h * 0.6), (r + 0.015, h * 0.6)], paper()))
        parts.append(lathe([(r + 0.032, h * 0.13), (r + 0.045, h * 0.13), (r + 0.045, h * 0.27), (r + 0.032, h * 0.27)], brand(0.4, 0.2)))
    return group(parts, loc)

def vial(loc=(0, 0, 0), h=4.6, r=1.15):
    w = 0.09; fluid = principled('fluid', (0.93, 0.96, 1), 0.02, trans=1, ior=1.33)
    out = [(0.001, 0)] + arc(r - 0.18, 0.18, 0.18, -90, 0) + arc(r - 0.5, h * 0.62, 0.5, 0, 70, 8) + [(0.55, h * 0.76), (0.55, h * 0.8), (0.72, h * 0.81), (0.72, h * 0.9)]
    inn = [(0.45, h * 0.9), (0.45, h * 0.74)] + [(x - w, z - 0.03) for x, z in arc(r - 0.5, h * 0.62, 0.5, 64, 0, 8)] + [(r - w, 0.25), (r - 0.25, 0.12), (0.001, 0.12)]
    return group([lathe(out + inn, glass()), lathe([(0.001, 0.13), (r - 0.26, 0.135), (r - w - 0.01, 0.26), (r - w - 0.01, h * 0.42), (0.001, h * 0.42)], fluid),
                  lathe([(0.001, h * 0.8), (0.44, h * 0.8), (0.44, h * 0.9), (0.7, h * 0.91), (0.7, h * 0.94), (0.001, h * 0.94)], rubber()),
                  lathe([(0.5, h * 0.79), (0.77, h * 0.795), (0.78, h * 0.81), (0.78, h * 0.95), (0.74, h * 0.965), (0.4, h * 0.965)], steel()),
                  lathe([(0.001, h * 0.965), (0.8, h * 0.97), (0.84, h * 0.985), (0.84, h * 1.02), (0.78, h * 1.04), (0.001, h * 1.04)], brand(0.25, 0.8)),
                  lathe([(r + 0.008, h * 0.14), (r + 0.02, h * 0.14), (r + 0.02, h * 0.5), (r + 0.008, h * 0.5)], paper()), lathe([(r + 0.021, h * 0.42), (r + 0.03, h * 0.42), (r + 0.03, h * 0.5), (r + 0.021, h * 0.5)], brand(0.4, 0.2))], loc)

def syringe(loc=(0, 0, 0), rot=(0, 0, 0), L=8.0):
    r = 0.52
    parts = [lathe([(r - 0.06, 0), (r, 0), (r, L), (r - 0.06, L)], glass()), lathe([(0.001, 0.02), (r - 0.07, 0.02), (r - 0.07, L * 0.5), (0.001, L * 0.5)], principled('fluid', (0.93, 0.96, 1), 0.02, trans=1, ior=1.33)),
             lathe([(0.001, L * 0.5), (r - 0.065, L * 0.5), (r - 0.065, L * 0.5 + 0.18), (r - 0.12, L * 0.5 + 0.24), (r - 0.065, L * 0.5 + 0.3), (r - 0.065, L * 0.5 + 0.5), (0.001, L * 0.5 + 0.5)], rubber()),
             box((0.5, 0.12, L * 0.82), white(), (0, 0, L * 0.5 + 0.5 + L * 0.41), 0.03), box((0.12, 0.5, L * 0.82), white(), (0, 0, L * 0.5 + 0.5 + L * 0.41), 0.03), lathe([(0.001, 0), (0.56, 0), (0.56, 0.13), (0.001, 0.13)], white(), (0, 0, L * 1.32 + 0.5)),
             box((2.1, 0.95, 0.14), white(), (0, 0, L), 0.06), lathe([(0.2, -0.7), (0.24, -0.3), (r, -0.04), (r, 0.05), (0.001, 0.05)], white()), lathe([(0.2, -1.5), (0.27, -1.4), (0.3, -0.5), (0.001, -0.5)], brand(0.3, 0.5)), lathe([(0.001, -4.1), (0.035, -3.9), (0.035, -1.4)], steel())]
    for k in range(9): parts.append(box((0.5 if k % 2 else 0.72, 0.02, 0.028), ink(), (0.1, -r - 0.004, 0.5 + k * L * 0.095), 0.002))
    return group(parts, loc, rot)

def tube(loc=(0, 0, 0), rot=(0, 0, 0), L=9.0, r=1.35):
    nz, na = 60, 96; v = []; f = []
    for k in range(nz + 1):
        t = k / nz; q = t * t * (3 - 2 * t); a, b = r * (1 - q) + (r * TAU / 4) * q, r * (1 - q) + 0.05 * q
        v += [(a * math.cos(TAU * i / na), b * math.sin(TAU * i / na), 1.1 + L * t) for i in range(na)]
    for k in range(nz):
        for i in range(na): f.append((k * na + i, k * na + (i + 1) % na, (k + 1) * na + (i + 1) % na, (k + 1) * na + i))
    me = bpy.data.meshes.new('tube'); me.from_pydata(v, [], f); body = link(me, white()); body.data.materials.append(brand(0.3, 0.6))
    body.data.polygons.foreach_set('material_index', [1 if 0.2 < (i // na) / nz < 0.52 else 0 for i in range(len(f))])
    ribs = [box((0.08, 0.09, 1.2), white(), (0.92 * math.cos(TAU * k / 36), 0.92 * math.sin(TAU * k / 36), 0.2), 0.03, (0, 0, TAU * k / 36)) for k in range(36)]
    return group([body, box((r * TAU / 2 * 1.0, 0.13, 0.55), white(), (0, 0, 1.1 + L + 0.2), 0.04), lathe([(0.8, 0.85), (r, 1.1)], white()), lathe([(0.001, -0.45), (0.8, -0.45), (0.88, -0.38), (0.9, 0.85), (0.001, 0.85)], white()), *ribs], loc, rot)

def flask(loc=(0, 0, 0), h=9.0, r=3.3, level=0.36, mat=None):
    w = 0.09; neck = 0.82
    def wall(d): return [(max(0.001, r - 0.5 - d), d)] + [(x - d, z) for x, z in arc(r - 0.5, 0.5, 0.5, -80, 20, 8)] + [(neck + 0.25 - d, h * 0.62), (neck - d, h * 0.7), (neck - d, h * 0.97)]
    o = [(0.001, 0)] + wall(0) + arc(neck + 0.06, h * 0.985, 0.1, -60, 120, 8); i = wall(w)[::-1] + [(0.001, w)]
    top = level * h; rr = r - (r - neck - 0.25) * max(0, (top - 0.7)) / (h * 0.62 - 0.7) - w * 1.6
    return group([lathe(o + i, glass()), lathe([(0.001, w * 1.2), (r - 0.6, w * 1.3), (r - 0.18, 0.45), (r - 0.2, 0.75), (rr, top), (0.001, top)], mat or principled('BRANDliquid', (1, 1, 1), 0.08, coat=1))], loc)

def beaker(loc=(0, 0, 0), h=5.4, r=2.0, level=0.5, mat=None):
    w = 0.08; o = [(0.001, 0)] + arc(r - 0.25, 0.25, 0.25, -90, 0) + [(r, h * 0.96), (r + 0.14, h)]; i = [(r + 0.06, h), (r - w, h * 0.95), (r - w, 0.3), (r - 0.3, w), (0.001, w)]
    parts = [lathe(o + i, glass()), lathe([(0.001, w * 1.2), (r - 0.31, w * 1.2), (r - w - 0.012, 0.31), (r - w - 0.012, h * level), (0.001, h * level)], mat or white())]
    for k in range(5): parts.append(box((0.5 if k % 2 else 0.8, 0.02, 0.035), white(), (-0.2, -r - 0.004, h * 0.2 + k * h * 0.14), 0.002))
    return group(parts, loc)

def shipper(loc=(0, 0, 0), size=(6, 4.4, 4.2), rz=0.0):
    """Shipping box with brand tape and a label"""
    x, y, z = size; e = 0.014
    return group([box(size, kraft(), (0, 0, z / 2), 0.07), box((x * 1.002, 0.95, e), brand(0.35, 0.3), (0, 0, z + e * 1.2), 0.003), *[box((e, 0.95, 1.0), brand(0.35, 0.3), (s * (x / 2 + e * 1.2), 0, z - 0.5), 0.003) for s in (-1, 1)], box((x, 0.03, 0.02), ink(), (0, 0, z + 0.001), 0.002) if False else box((0.02, 0.02, 0.02), kraft(), (0, 0, z / 2)),
                  box((1.9, e, 1.3), paper(), (x * 0.22, -y / 2 - e * 1.5, z * 0.42), 0.003), *[box((0.05 + 0.05 * (k * 7 % 3), e, 0.55), ink(), (x * 0.22 - 0.7 + k * 0.16, -y / 2 - e * 2.6, z * 0.42 - 0.15), 0.001) for k in range(10)], box((1.2, e, 0.12), ink(), (x * 0.22 - 0.2, -y / 2 - e * 2.6, z * 0.42 + 0.4), 0.001)], loc, (0, 0, rz))

# ---------------------------------------------------------------- pictures
def powder(r, h, loc=(0, 0, 0)):
    n, na = 50, 120; v = []; f = []; rng = np.random.default_rng(2); ph = rng.uniform(0, 6, 8)
    for k in range(n + 1):
        q = k / n
        for i in range(na):
            a = TAU * i / na; wob = 1 + 0.05 * math.sin(3 * a + ph[0]) + 0.03 * math.sin(7 * a + ph[1]); z = h * (math.exp(-(q * 1.9) ** 2) - math.exp(-3.61)) + 0.03 * math.sin(9 * a + 8 * q + ph[2]) * q * (1 - q) * 4
            v.append((r * q * wob * math.cos(a), r * q * wob * math.sin(a), max(0, z)))
    for k in range(n):
        for i in range(na): f.append((k * na + i, k * na + (i + 1) % na, (k + 1) * na + (i + 1) % na, (k + 1) * na + i))
    me = bpy.data.meshes.new('powder'); me.from_pydata(v, [], f); o = link(me, principled('powder', (0.87, 0.88, 0.9), 0.95, bump=('noise', 60, 0.5))); o.location = loc; return o

def a_tablets():
    random.seed(1); tablet(brand(0.28, 0.6), (0, 0, 0.5), (0, 0, 0.6), 1.5, 1.0); tablet(chalk(), (2.5, 0.7, 0.42), (0, 0, 1.9), 1.2, 0.85); tablet(chalk(), (1.05, -1.75, 1.0), (math.radians(64), 0, 0.5), 1.2, 0.8); tablet(brand(0.28, 0.6), (-2.0, 1.35, 0.36), (0, 0, 0.2), 1.0, 0.72); return dict(az=-24, el=34)
def a_capsules():
    for p, rz, s in (((0, 0, 0.82), 0.5, 1), ((1.6, 1.7, 0.82), -0.5, 1), ((-1.5, -1.6, 0.82), -1.1, 1), ((0.5, 0.75, 2.2), 1.45, 1)): capsule(p, (math.pi / 2, 0, rz), 4.4, 0.78)
    return dict(az=-18, el=32)
def a_injectables(): vial((-1.3, 0.6, 0)); vial((1.5, 1.6, 0), 3.8, 0.98); syringe((-0.9, -2.5, 0.56), (math.pi / 2, 0, math.radians(84)), 4.6); return dict(az=-16, el=24)
def a_syrups():
    bottle(amber(), fill=principled('syrup', (0.4, 0.07, 0.01), 0.03, trans=1, ior=1.4)); cup = [(0.001, 0), (0.85, 0), (1.12, 2.0), (1.06, 2.0), (0.8, 0.08), (0.001, 0.08)]
    lathe(cup, glass(), (3.2, -1.6, 0)); lathe([(0.001, 0.09), (0.79, 0.09), (0.93, 1.1), (0.001, 1.1)], principled('syrup', (0.4, 0.07, 0.01), 0.03, trans=1, ior=1.4), (3.2, -1.6, 0)); return dict(az=-18, el=17)
def a_creams(): tube((-0.4, 0.3, 1.37), (math.pi / 2, 0, math.radians(122))); carton((2.9, 2.9, 10), (1.2, 2.9, 0), (0, 0, math.radians(-14))); return dict(az=-20, el=24)
def a_drops(): bottle(white(), (0, 0, 0), 5.2, 1.25, brand(0.3, 0.5), True); bottle(white(), (2.9, 1.2, 0), 4.2, 1.1, brand(0.3, 0.5), True); return dict(az=-18, el=18)
def a_carton(): carton((6.2, 2.3, 8.2), (0, 0.8, 0), (0, 0, 0.12)); g, *_ = strip(); g.location = (1.6, -2.9, 0.03); g.rotation_euler = (0, 0, math.radians(-16)); return dict(az=-28, el=26)
def a_strip(): g, *_ = strip(); g.rotation_euler = (0, 0, math.radians(-12)); tablet(brand(0.28, 0.6), (4.4, -3.0, 0.21), (0, 0, 1)); return dict(az=-22, el=40)

def a_about():
    """Exploded pack: box, leaflet and strips on one axis"""
    carton((10.2, 4.6, 4.4), (0, 0, 0), (0, 0, 0), True, 0.4)
    leaflet((0, -2.4, 8.0), (math.radians(4), 0, 0), 8.6, 2.9, 3)
    for z, r in ((11.6, 0.03), (14.6, -0.03)): g, *_ = strip(); g.location = (0, 0, z); g.rotation_euler = (0, 0, r); g.scale = (0.98,) * 3
    return dict(az=-30, el=27, size=(1400, 1500))
def a_research(): flask((0, 0.4, 0), 7.6, 2.8, 0.34); beaker((3.9, -1.4, 0), 3.6, 1.5, 0.4, principled('powder', (0.87, 0.88, 0.9), 0.95)); return dict(az=-12, el=16)
def a_formulation():
    lathe([(0.001, 0), (1.5, 0), (1.7, 0.25), (1.35, 0.7), (2.6, 2.0), (3.0, 3.4), (2.7, 3.4), (2.3, 2.1), (0.001, 1.2)], white(), n=128); powder(2.35, 0.9, (0, 0, 2.15)); lathe([(0.001, 0), (0.55, 0.1), (0.72, 0.5), (0.5, 1.2), (0.36, 2.6), (0.42, 5.2), (0.3, 5.6), (0.001, 5.7)], brand(0.3, 0.6), (0.4, 0.1, 2.75), (math.radians(8), math.radians(34), 0)); return dict(az=-20, el=30)
def a_press():
    """Upper punch, tablet, die and lower punch of a tablet press"""
    d = 1.6
    lathe([(d + 0.05, 0), (3.3, 0), (3.45, 0.15), (3.45, 1.75), (3.3, 1.9), (d + 0.15, 1.9), (d + 0.02, 1.75)] + [(d + 0.02, 0.05)], steel(), (0, 0, 0)); lathe([(0.001, -2.6), (2.0, -2.6), (2.1, -2.5), (2.1, -1.9), (d - 0.02, -1.6), (d - 0.02, 0.9), (0.001, 0.9)], steel())
    tablet(brand(0.28, 0.6), (0, 0, 2.6), (0, 0, 0.3), d, 1.05); up = [(0.001, 4.25), (d - 0.1, 4.12), (d - 0.02, 4.2), (d - 0.02, 5.6), (1.15, 6.0), (1.15, 8.1), (2.1, 8.4), (2.1, 9.1), (2.0, 9.2), (0.001, 9.2)]; lathe(up, steel()); return dict(az=-20, el=20)
def a_quality():
    """A tablet between the jaws of a vernier caliper"""
    s = steel(); t = 0.34; r = 1.5
    bar = box((12.5, 1.25, t), s, (2.2, 1.9, 0.6)); box((0.9, 4.2, t), s, (-r - 0.45, -0.2, 0.6), 0.08); box((0.9, 4.2, t), s, (r + 0.45, -0.2, 0.6), 0.08); box((4.2, 1.95, t * 1.5), s, (r + 1.9, 1.9, 0.64), 0.08); box((2.5, 0.95, 0.1), ink(), (r + 2.1, 2.0, 0.94), 0.05); box((2.1, 0.62, 0.05), brand(0.3, 0.6), (r + 2.1, 2.0, 1.0), 0.04)
    for k in range(34): box((0.028, 0.5 if k % 5 == 0 else 0.3, 0.02), ink(), (-2.6 + k * 0.12, 1.52 if k % 5 else 1.62, 0.775), 0.002)
    lathe([(0.001, 0), (0.42, 0), (0.46, 0.1), (0.46, 0.55), (0.4, 0.6), (0.001, 0.6)], brand(0.3, 0.6), (r + 1.2, 1.0, 0.75)); tablet(brand(0.28, 0.6), (0, -0.7, 0.62), (0, 0, 1.1), r, 1.0); return dict(az=-12, el=52)
def a_packaging():
    carton((10.0, 3.6, 5.2), (0, 0, 0), (0, 0, 0), True, 0.4); g, *_ = strip(); g.location = (0, 0.1, 5.4); g.rotation_euler = (math.radians(90), 0, 0); g.scale = (0.95,) * 3; return dict(az=-26, el=24)
def a_distribution():
    shipper((0, 0, 0.9)); shipper((6.3, 0.2, 0.9), rz=0.03); shipper((3.0, 0, 5.15), rz=-0.12)
    for y in (-1.8, 0, 1.8): box((13.4, 0.9, 0.22), paper(), (3.1, y, 0.78), 0.03)
    for x in (-2.8, 3.1, 9.0): box((0.8, 4.6, 0.5), paper(), (x, 0, 0.4), 0.03)
    return dict(az=-28, el=20)
def a_dealers():
    for x, y, z, r in ((0, 0, 0, 0.05), (6.4, 0.6, 0, -0.06), (3.0, 0.2, 4.2, 0.1), (-3.6, -5.0, 0, 0.3)): shipper((x, y, z), rz=r)
    carton((6.0, 2.3, 8.0), (3.4, -5.0, 0), (0, 0, -0.22)); g, *_ = strip(); g.location = (9.6, -5.2, 0.03); g.rotation_euler = (0, 0, 0.35); return dict(az=-24, el=22, size=(1500, 1100))
def a_login():
    """One capsule pulled apart, the granules in between"""
    capsule((0, 0, 0), (0, 0, 0), 7.2, 1.35, 3.6); random.seed(5); m = [brand(0.35, 0.4), chalk(), brand(0.35, 0.4)]
    me = {}
    for k in range(230):
        z = random.gauss(0, 1.25); rr = 1.15 * math.sqrt(random.random()) * (1 + 0.28 * max(0, 1 - abs(z) / 2)); a = random.uniform(0, TAU); q = k % 3; rr = min(rr, 1.06) if abs(z) > 1.45 else rr
        if q not in me: me[q] = lathe(arc(0, 0, 0.16, -90, 90, 10), m[q], (0, 0, -99)).data
        o = bpy.data.objects.new('g', me[q]); bpy.context.collection.objects.link(o); o.location = (rr * math.cos(a), rr * math.sin(a), z); o.scale = (random.uniform(0.7, 1.15),) * 3
    for o in list(bpy.context.scene.objects):
        if o.location.z < -50: bpy.data.objects.remove(o)
    return dict(az=0, el=6, floor=False, roll=32, size=(1300, 1500), light=1.1)
def a_line():
    """Strips and tablets on a conveyor: the wide picture of the factory section"""
    belt = principled('belt', (0.36, 0.385, 0.42), 0.55); box((90, 7.4, 0.35), belt, (0, 0, -0.2), 0.1)
    for s in (-1, 1): box((90, 0.7, 1.3), steel(), (0, s * 4.1, -0.25), 0.15)
    for k in range(18): lathe([(0.001, 0), (0.26, 0.02), (0.26, 0.2), (0.001, 0.22)], rubber(), (-38 + k * 4.5, -4.46, -0.25), (math.pi / 2, 0, 0))
    for k in range(9):
        x = -41 + k * 10.1
        if k < 5: # tablets in the formed film, before the foil goes on
            f = sheet(dome, film()); f.location = (x, 0, 0.62); f.scale = (1, 1, -1)
            for i, (a, b) in enumerate(cavities()):
                if k < 4 or i < 7: tablet(brand(0.28, 0.6), (x + a, b, 0.3), (0, 0, i))
        else: g, *_ = strip(); g.location = (x, 0, 0.05)
    return dict(az=-52, el=25, floor=False, lens=40, size=(2000, 1150), margin=1.0, fit=[(-9, -5, 0), (12, -5, 0), (-9, 5, 0), (12, 5, 0)], light=0.8)
def a_careers():
    """Badge on a lanyard: the person, not the machine"""
    box((6.2, 0.2, 8.8), white(), (0, 0, 4.4), 0.35); box((6.22, 0.21, 2.5), brand(0.35, 0.4), (0, -0.01, 7.45), 0.2); box((1.5, 0.3, 0.28), ink(), (0, 0, 8.25), 0.12); box((2.9, 0.1, 3.2), principled('photo', (0.6, 0.64, 0.7), 0.6), (0, -0.1, 4.35), 0.3)
    lathe(arc(0, 0, 0.62, -90, 90, 14), white(), (0, -0.16, 4.95)); lathe([(0.001, 0), (1.05, 0), (1.02, 0.5), (0.7, 0.85), (0.001, 0.95)], white(), (0, -0.16, 2.95)).scale = (1, 0.35, 1)
    box((3.6, 0.1, 0.32), ink(), (0, -0.1, 2.05), 0.05); box((2.4, 0.1, 0.18), principled('grey', (0.45, 0.48, 0.52), 0.6), (0, -0.1, 1.45), 0.04)
    lathe([(0.28, -0.06), (0.4, 0), (0.28, 0.06)], steel(), (0, 0, 8.75), (math.pi / 2, 0, 0)); box((0.5, 0.3, 1.0), steel(), (0, 0, 9.45), 0.1)
    for s in (-1, 1):
        c = bpy.data.curves.new('c', 'CURVE'); c.dimensions = '3D'; sp = c.splines.new('BEZIER'); pts = [((0, 0, 9.9), (0.1 * s, 0, 0.6)), ((2.6 * s, 0.6, 14.2), (0.9 * s, 0.2, 2.0)), ((1.2 * s, 1.4, 18.0), (-1.5 * s, 0.1, 0.8))]; sp.bezier_points.add(2)
        for p, (co, h) in zip(sp.bezier_points, pts): p.co = co; p.handle_left = Vector(co) - Vector(h); p.handle_right = Vector(co) + Vector(h)
        c.extrude = 0.32; c.bevel_depth = 0.04; o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o); c.materials.append(brand(0.55, 0))
    return dict(az=-20, el=7, floor=False, roll=-6, size=(1200, 1500), fit=[(-3.4, 0, -0.2), (3.4, 0, -0.2), (-3.4, 0, 13.5), (3.4, 0, 13.5)])
def a_news(): leaflet((0, 0, 0.05), (0, 0, 0.1), 7.4, 2.9, 5); tablet(brand(0.28, 0.6), (5.0, 0.6, 0.35), (0, 0, 0.6), 0.95, 0.7); return dict(az=-34, el=34)
def a_clipboard():
    box((7.4, 0.25, 10), principled('board', (0.3, 0.33, 0.38), 0.5, coat=0.3), (0, 0, 5), 0.3); box((6.6, 0.08, 8.6), paper(), (0, -0.17, 4.6), 0.02); box((2.8, 0.45, 0.9), steel(), (0, -0.2, 9.55), 0.12)
    for k in range(5):
        z = 7.6 - k * 1.45; box((0.62, 0.06, 0.62), brand(0.4, 0.3) if k < 3 else principled('grey2', (0.72, 0.75, 0.79), 0.6), (-2.4, -0.23, z), 0.1); box((3.6 - (k % 2) * 0.9, 0.04, 0.2), principled('grey', (0.45, 0.48, 0.52), 0.6), (0.15 - (k % 2) * 0.45, -0.22, z), 0.03)
    return dict(az=-24, el=12, floor=False, roll=-8)
def a_founders(): beaker((0, 0, 0), 5.6, 2.1, 0.42, principled('BRANDliquid', (1, 1, 1), 0.08, coat=1)); flask((-4.6, 1.8, 0), 8.2, 2.9, 0.3, white()); vial((3.4, -0.9, 0), 4.2, 1.05); tablet(brand(0.28, 0.6), (-1.6, -3.0, 0.35), (0, 0, 0.3), 1.0, 0.7); tablet(chalk(), (0.9, -3.3, 0.35), (0, 0, 1.3), 1.0, 0.7); return dict(az=-14, el=15, size=(1500, 1200))

ASSETS = {k[2:]: v for k, v in list(globals().items()) if k.startswith('a_')}

# ---------------------------------------------------------------- camera and rendering
def bounds():
    dg = bpy.context.evaluated_depsgraph_get(); pts = []
    for o in bpy.context.scene.objects:
        if o.type in ('MESH', 'CURVE') and o.name != 'floor':
            m = o.matrix_world; pts += [m @ Vector(c) for c in o.evaluated_get(dg).bound_box]
    return pts

def shoot(az, el, size=(1200, 1200), fit=None, floor=True, roll=0, light=1.0, margin=1.12, lens=85, ground=None):
    s = bpy.context.scene; bpy.context.view_layer.update(); pts = [Vector(p) for p in fit] if fit else bounds()
    lo, hi = (Vector([f(p[i] for p in pts) for i in range(3)]) for f in (min, max)); mid = (lo + hi) / 2; r = max((p - mid).length for p in pts)
    e = bpy.data.objects.new('lights', None); s.collection.objects.link(e); before = set(s.objects); studio(r, light * 1.45)
    for o in set(s.objects) - before: o.location += mid
    cam = bpy.data.cameras.new('c'); cam.lens = lens; c = bpy.data.objects.new('c', cam); s.collection.objects.link(c); s.camera = c; s.render.resolution_x, s.render.resolution_y = (int(v * (0.4 if QUICK else 1)) for v in size)
    a, b = math.radians(az), math.radians(el); d = Vector((math.sin(a) * math.cos(b), -math.cos(a) * math.cos(b), math.sin(b))); q = (-d).to_track_quat('-Z', 'Y'); c.rotation_mode = 'QUATERNION'; c.rotation_quaternion = q @ __import__('mathutils').Quaternion((0, 0, 1), math.radians(roll)); c.location = mid + d * r * 6
    bpy.context.view_layer.update(); flat = [v for p in pts for v in mid + (p - mid) * margin]; loc, _ = c.camera_fit_coords(bpy.context.evaluated_depsgraph_get(), flat); c.location = loc
    if floor:
        z = lo.z if ground is None else ground; me = bpy.data.meshes.new('floor'); k = r * 40; me.from_pydata([(-k, -k, z), (k, -k, z), (k, k, z), (-k, k, z)], [], [(0, 1, 2, 3)]); o = bpy.data.objects.new('floor', me); s.collection.objects.link(o); o.visible_camera = False; o.data.materials.append(principled('floor', (0.55, 0.56, 0.58), 0.9))
    return c

def render(path):
    s = bpy.context.scene
    for old in ('black', 'white', 'shadow'):
        if os.path.exists(f'{path}.{old}.exr'): os.remove(f'{path}.{old}.exr')
    for part, v in (('black', 0.0), ('white', 1.0)):
        for m in bpy.data.materials:
            if m.name.startswith('BRAND'): m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (v, v, v, 1)
        s.render.filepath = f'{path}.{part}.exr'; bpy.ops.render.render(write_still=True)
    floor = bpy.data.objects.get('floor')
    if floor: # the shadow on its own: a shadow catcher in the same picture leaves a bright line around every object
        floor.visible_camera = True; floor.is_shadow_catcher = True; n = s.cycles.samples; s.cycles.samples = n // 2
        s.render.filepath = f'{path}.shadow.exr'; bpy.ops.render.render(write_still=True); s.cycles.samples = n

def hero():
    """The signature: an exploded strip that closes while the visitor scrolls"""
    frames = 8 if QUICK else 40
    for i in range(frames):
        reset(); t = i / (frames - 1); u = t * t * (3 - 2 * t); gap = 3.1 * (1 - u); g, f, tabs, base = strip(gap)
        for n, o in enumerate(tabs): # each tablet falls a little later than its neighbour
            k = min(1, max(0, (t * 1.5 - (n // 2) * 0.1))); k = k * k * (3 - 2 * k); o.location.z = 0.235 + 3.1 * (1 - k) * 1.0; o.rotation_euler = ((1 - k) * 0.5 * math.sin(n * 2.1), (1 - k) * 0.5 * math.cos(n * 1.7), 0.5 + (1 - k) * n)
        f.location.z = max(f.location.z, max(o.location.z for o in tabs) - 0.235)
        shoot(-34 + 12 * u, 24 + 20 * u, (860, 860), fit=[(x, y, z) for x in (-5.2, 5.2) for y in (-2.6, 2.6) for z in (-0.6, 7.4 - 5.2 * u)], margin=1.02, ground=-0.35); render(os.path.join(OUT, f'hero-{i:02d}')); print('HERO', i, flush=True)

for name, build in ASSETS.items():
    if WANTED and name not in WANTED: continue
    reset(); shoot(**build()); render(os.path.join(OUT, name)); print('DONE', name, flush=True)
if not WANTED or 'hero' in WANTED: hero()
