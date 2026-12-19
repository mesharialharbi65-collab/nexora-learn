"""Render the wide land (ground image) for ديرتي ?iso=1, from the same layout the game uses.
python3 iso_ground.py <glb dir> <out.png> [scale px/wu] [samples]"""
import bpy, bmesh, sys, os, json, math, random
from mathutils import Vector, Euler
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import paint

GLB, OUT = sys.argv[1], sys.argv[2]
PXW = float(sys.argv[3]) if len(sys.argv) > 3 else 1.25
SAMPLES = int(sys.argv[4]) if len(sys.argv) > 4 else 24
src = open('/home/claude/slice/iso-layout.js').read(); src = src[src.index('{'):src.rindex('}') + 1]
L = json.loads('\n'.join(l for l in src.split('\n') if not l.strip().startswith('//')))
OX, OY = L['origin']; WW, WH = L['world']
def S(gx, gy, h=0): return (OX + 7.0711 * (gx + gy), OY + 3.5355 * (gx - gy) - 8.6603 * h)
rnd = random.Random(7)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 3
sc.view_settings.view_transform = 'Standard'
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = (0.55, 0.72, 1.0, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0.75
sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 3.4; sun.angle = math.radians(6); sun.color = (1.0, 0.94, 0.84)
so = bpy.data.objects.new('sun', sun); sc.collection.objects.link(so); so.rotation_euler = (math.radians(42), 0, math.radians(-107))
cache = {}

def mat(name, col, rough=0.8, kind='plain'):
    k = ('m', name)
    if k not in cache: cache[k] = paint.node_mat(name, (*col, 1), rough=rough, kind=kind)
    return cache[k]
def srgb(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)
def obj_from_bm(name, bm, m):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(m)
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o

# ---------------------------------------------------------------- ground
bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=4, y_segments=4, size=480)
g = obj_from_bm('ground', bm, paint.node_mat('ground', None, ground=True))

def tight(pts, r=2.0):
    # add points r metres either side of every corner so the smoothing only rounds the corner itself
    out = [pts[0]]
    for i in range(1, len(pts) - 1):
        a, b, c = Vector(pts[i - 1]), Vector(pts[i]), Vector(pts[i + 1])
        out += [tuple(b + (a - b).normalized() * min(r, (a - b).length / 3)), tuple(b), tuple(b + (c - b).normalized() * min(r, (c - b).length / 3))]
    out.append(pts[-1]); return [(p[0], p[1]) for p in out]
def chaikin(pts, it=3, sharp=False):
    if sharp: pts = tight(pts)
    for _ in range(it):
        out = [pts[0]]
        for a, b in zip(pts, pts[1:]): out += [(a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25), (a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75)]
        out.append(pts[-1]); pts = out
    return pts
def ribbon(name, pts, width, z, m, smooth=True, wfn=None, sharp=False):
    pts = chaikin(pts, sharp=sharp) if smooth else pts
    bm = bmesh.new(); prev = None
    for i, p in enumerate(pts):
        P = Vector(p); A = Vector(pts[max(0, i - 1)]); B = Vector(pts[min(len(pts) - 1, i + 1)])
        d1 = (P - A).normalized() if (P - A).length > 1e-6 else (B - P).normalized(); d2 = (B - P).normalized() if (B - P).length > 1e-6 else d1
        n1 = Vector((-d1.y, d1.x)); n2 = Vector((-d2.y, d2.x)); mt = (n1 + n2); mt = mt.normalized() if mt.length > 1e-6 else n1
        ww = (wfn(i / max(1, len(pts) - 1)) if wfn else 1) * width / 2 / max(0.35, mt.dot(n1)); nrm = mt      # mitred join: never folds
        v1 = bm.verts.new((p[0] + nrm.x * ww, p[1] + nrm.y * ww, z)); v2 = bm.verts.new((p[0] - nrm.x * ww, p[1] - nrm.y * ww, z))
        if prev: bm.faces.new((prev[0], prev[1], v2, v1))
        prev = (v1, v2)
    for k in range(len(pts)):                                  # round caps
        pass
    return obj_from_bm(name, bm, m), pts
def disc(name, x, y, r, z, m, seg=20):
    bm = bmesh.new(); bmesh.ops.create_circle(bm, cap_ends=True, radius=r, segments=seg); bm.normal_update()
    for f in bm.faces:
        if f.normal.z < 0: f.normal_flip()
    o = obj_from_bm(name, bm, m); o.location = (x, y, z); return o

# ---------------------------------------------------------------- paths: sandy track + stepping stones
def cobble_mat():
    m = bpy.data.materials.new('cobble'); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; Lk = nt.links
    bs = N['Principled BSDF']; bs.inputs['Roughness'].default_value = 0.9
    tc = N.new('ShaderNodeTexCoord'); vo = N.new('ShaderNodeTexVoronoi'); vo.feature = 'DISTANCE_TO_EDGE'; vo.inputs['Scale'].default_value = 1.35
    Lk.new(tc.outputs['Object'], vo.inputs['Vector'])
    vc = N.new('ShaderNodeTexVoronoi'); vc.inputs['Scale'].default_value = 1.35; Lk.new(tc.outputs['Object'], vc.inputs['Vector'])
    gap = N.new('ShaderNodeMapRange'); gap.inputs['From Min'].default_value = 0.02; gap.inputs['From Max'].default_value = 0.09
    Lk.new(vo.outputs['Distance'], gap.inputs['Value'])
    ramp = N.new('ShaderNodeValToRGB'); cr = ramp.color_ramp
    cr.elements[0].position = 0.0; cr.elements[0].color = (*srgb('#D7C9AE'), 1); cr.elements[1].position = 1.0; cr.elements[1].color = (*srgb('#F2ECDF'), 1)
    Lk.new(vc.outputs['Color'], ramp.inputs['Fac'])
    mix = N.new('ShaderNodeMix'); mix.data_type = 'RGBA'; Lk.new(gap.outputs[0], mix.inputs['Factor'])
    mix.inputs[6].default_value = (*srgb('#B89C74'), 1); Lk.new(ramp.outputs['Color'], mix.inputs[7])
    Lk.new(mix.outputs[2], bs.inputs['Base Color'])
    bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.6; Lk.new(gap.outputs[0], bp.inputs['Height']); Lk.new(bp.outputs['Normal'], bs.inputs['Normal'])
    return m
dirt = cobble_mat()
all_paths = L['paths'] + [L['ring']]
for i, p in enumerate(all_paths):
    o, pts = ribbon('path%d' % i, p, 3.4, 0.03 + i * 0.05, dirt, sharp=True)
# sidewalks to every building lot (narrower), the lot pads themselves and the town square
for i, p in enumerate(L.get('walks', [])):
    ribbon('walk%d' % i, p, 2.4, 0.03 + (len(all_paths) + i) * 0.05, dirt, sharp=True)
def slab(name, x, y, h, z, m, r=1.2):
    bm = bmesh.new(); ring = []
    for cx, cy, a0 in [(h - r, h - r, 0), (-h + r, h - r, 90), (-h + r, -h + r, 180), (h - r, -h + r, 270)]:
        for k in range(5):
            a = math.radians(a0 + k * 22.5); ring.append(bm.verts.new((x + cx + math.cos(a) * r, y + cy + math.sin(a) * r, z)))
    bm.faces.new(ring); return obj_from_bm(name, bm, m)
padm = mat('lotpad', srgb('#D9C29A'), 0.95, 'plain'); edgem = mat('lotedge', srgb('#B89C74'), 0.95, 'plain')
for lot in L.get('lots', []):
    h = 6.4 if lot.get('big') else 4.8
    slab('lote_' + lot['id'], lot['g'][0], lot['g'][1], h + 0.5, 0.02, edgem); slab('lot_' + lot['id'], lot['g'][0], lot['g'][1], h, 0.06, padm)
if 'square' in L: slab('square_pad', L['square'][0], L['square'][1], 7.4, 0.04, edgem)

# ---------------------------------------------------------------- props from the Godot models (collection instances)
def prop(n, face=0):
    col = bpy.data.collections.get('P_' + n)
    if col: return col
    col = bpy.data.collections.new('P_' + n)
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(GLB, n + '.glb'))
    new = [o for o in bpy.data.objects if o not in before]
    paint.restyle(new, cache)
    for o in new:
        for c in list(o.users_collection): c.objects.unlink(o)
        col.objects.link(o)
    return col
def put(n, x, y, rot=0.0, s=1.0):
    e = bpy.data.objects.new('i_' + n, None); e.instance_type = 'COLLECTION'; e.instance_collection = prop(n)
    e.location = (x, y, 0); e.rotation_euler = (0, 0, rot); e.scale = (s, s, s); sc.collection.objects.link(e); return e
def run(n, a, b, seglen=4.0, gaps=()):
    A, B = Vector(a), Vector(b); L2 = (B - A).length; d = (B - A).normalized(); k = max(1, round(L2 / seglen))
    for i in range(k):
        c = A + d * (L2 * (i + 0.5) / k)
        if any((c - Vector(g)).length < 3.2 for g in gaps): continue
        put(n, c.x, c.y, math.atan2(d.y, d.x), L2 / k / seglen)

# field: picket fence on the outer edge of the ring (front + left), hedges at the back; gaps where paths leave
run('picket', (-24.5, -26.5), (31.5, -26.5), gaps=[(-10, -26.5), (3, -26.5)])
run('picket', (31.5, -26.5), (31.5, -13), gaps=[])
run('picket', (-24.5, -26.5), (-24.5, 2), gaps=[(-24.5, -12), (-24.5, -21)])
run('hedge', (-18, 7.2), (9, 7.2)); run('hedge', (19, 7.2), (26, 7.2))
# hen-house yard
run('picket', (29, 13.5), (42, 13.5), gaps=[(34, 13.5)]); run('picket', (42, 13.5), (42, 26)); run('picket', (29, 26), (42, 26)); run('picket', (29, 13.5), (29, 26))
for (x, y) in [(8, 13.2), (20.5, 13.2), (-12, 9.5)]: put('flowerbed', x, y)
put('hay', 25, 27); put('barrel', 26, 14.5); put('barrel', -33, -6)
put('bench2', 12, -29.5, math.pi); put('bench2', -16, -29.5, math.pi)

# ---------------------------------------------------------------- the wadi: a stream with sandy banks, palms, a plank bridge
wadi = [(-130, 70), (-96, 40), (-84, 6), (-70, -34), (-52, -66), (-26, -92), (-4, -108), (30, -128), (70, -150)]
sand = mat('sand', srgb('#EBCF95'), 1.0)
water = bpy.data.materials.new('water'); water.use_nodes = True
bsdf = water.node_tree.nodes['Principled BSDF']; bsdf.inputs['Base Color'].default_value = (*srgb('#2FB3C9'), 1); bsdf.inputs['Roughness'].default_value = 0.08
tex = water.node_tree.nodes.new('ShaderNodeTexNoise'); tex.inputs['Scale'].default_value = 0.9
bump = water.node_tree.nodes.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = 0.25
water.node_tree.links.new(tex.outputs['Fac'], bump.inputs['Height']); water.node_tree.links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
_, wpts = ribbon('bank', wadi, 15, 0.02, sand, wfn=lambda u: 1 + 0.25 * math.sin(u * 17))
ribbon('water', wadi, 8.5, 0.06, water, wfn=lambda u: 1 + 0.3 * math.sin(u * 23 + 1))
for i, q in enumerate(wpts[::3]):
    side = 1 if i % 2 else -1; j = wpts.index(q); a = Vector(wpts[max(0, j - 1)]); b = Vector(wpts[min(len(wpts) - 1, j + 1)]); d = (b - a).normalized(); nrm = Vector((-d.y, d.x))
    p = Vector(q) + nrm * side * rnd.uniform(9, 13)
    if rnd.random() < 0.55: put('palm', p.x, p.y, rnd.random() * 6.3, rnd.uniform(0.75, 1.0))
    elif rnd.random() < 0.5: put('rock', p.x, p.y, rnd.random() * 6.3, rnd.uniform(1.0, 1.6))
# plank bridge where the entrance path meets the wadi
bridge = mat('plank', srgb('#B97A43'), 0.8, 'wood')
for k in range(7):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); o = obj_from_bm('pl', bm, bridge)
    o.location = (-10 + (k - 3) * 0.95, -98.5, 0.35); o.scale = (0.85, 12, 0.3); o.rotation_euler = (0, 0, math.radians(-8))
run('picket', (-14, -92), (-14, -105)); run('picket', (-6, -92), (-6, -105))
o, _ = ribbon('entr', [(-10, -78), (-10, -92)], 3.2, 0.03, dirt, smooth=False)
o, _ = ribbon('entr2', [(-10, -105), (-10, -160)], 3.2, 0.03, dirt, smooth=False)

# ---------------------------------------------------------------- sandstone mesa (behind the mine) and dunes (far back right)
def strata():
    if 'strata' in cache: return cache['strata']
    m = bpy.data.materials.new('strata'); m.use_nodes = True; nt = m.node_tree; N = nt.nodes; Lk = nt.links
    bs = N['Principled BSDF']; bs.inputs['Roughness'].default_value = 0.95
    tc = N.new('ShaderNodeTexCoord'); sep = N.new('ShaderNodeSeparateXYZ'); Lk.new(tc.outputs['Object'], sep.inputs[0])
    no = N.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 0.35; Lk.new(tc.outputs['Object'], no.inputs['Vector'])
    ad = N.new('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; Lk.new(no.outputs['Fac'], ad.inputs[0]); ad.inputs[1].default_value = 1.6; Lk.new(sep.outputs['Z'], ad.inputs[2])
    fr = N.new('ShaderNodeMath'); fr.operation = 'FRACT'; dv = N.new('ShaderNodeMath'); dv.operation = 'DIVIDE'; dv.inputs[1].default_value = 2.6
    Lk.new(ad.outputs[0], dv.inputs[0]); Lk.new(dv.outputs[0], fr.inputs[0])
    ramp = N.new('ShaderNodeValToRGB'); cr = ramp.color_ramp
    cr.elements[0].position = 0.0; cr.elements[0].color = (*srgb('#C9864A'), 1); cr.elements[1].position = 0.55; cr.elements[1].color = (*srgb('#E3AE72'), 1)
    e = cr.elements.new(0.8); e.color = (*srgb('#F0C893'), 1)
    Lk.new(fr.outputs[0], ramp.inputs['Fac']); Lk.new(ramp.outputs['Color'], bs.inputs['Base Color'])
    bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.5; Lk.new(no.outputs['Fac'], bp.inputs['Height']); Lk.new(bp.outputs['Normal'], bs.inputs['Normal'])
    cache['strata'] = m; return m
def mesa(cx, cy, rx, ry, h, seed):
    r2 = random.Random(seed); n = 40; bm = bmesh.new(); ring = []
    for i in range(n):
        a = i / n * math.tau; k = 1 + r2.uniform(-0.12, 0.12)
        ring.append(bm.verts.new((cx + math.cos(a) * rx * k, cy + math.sin(a) * ry * k, 0)))
    f = bm.faces.new(ring); r = bmesh.ops.extrude_face_region(bm, geom=[f])
    top = [v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)]
    for v in top: v.co.z = h * r2.uniform(0.92, 1.05); v.co.x = cx + (v.co.x - cx) * 0.9; v.co.y = cy + (v.co.y - cy) * 0.9
    bm.normal_update()
    o = obj_from_bm('mesa', bm, strata()); return o
mesa(-92, 32, 26, 20, 13, 1); mesa(-70, 58, 18, 14, 10, 2); mesa(-110, -6, 16, 22, 11, 3)
for i in range(40):
    a = rnd.random() * math.tau; c = [(-92, 32, 26), (-70, 58, 18), (-110, -6, 18)][i % 3]
    put('rock', c[0] + math.cos(a) * c[2] * 1.05, c[1] + math.sin(a) * c[2] * 0.85, rnd.random() * 6, rnd.uniform(1.2, 2.4))
dune = mat('dune', srgb('#F1D08E'), 1.0)
for i in range(16):
    x = rnd.uniform(70, 200); y = rnd.uniform(70, 200)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=(x, y, -2)); d = bpy.context.active_object
    d.scale = (rnd.uniform(14, 26), rnd.uniform(9, 16), rnd.uniform(4, 8)); d.rotation_euler = (0, 0, rnd.random() * 3); d.data.materials.append(dune)
    bpy.ops.object.shade_smooth()
bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=2, y_segments=2, size=1); sd = obj_from_bm('sandfield', bm, dune)
sd.location = (150, 150, 0.04); sd.scale = (90, 90, 1); sd.rotation_euler = (0, 0, math.radians(45))

# ---------------------------------------------------------------- forest border (outside the play area only) and a few garden trees
PLAY = (L['view'][0] - 40, L['view'][1] - 60, L['view'][0] + L['view'][2] + 40, L['view'][1] + L['view'][3] + 90)
def inplay(x, y):
    sx, sy = S(x, y); return PLAY[0] < sx < PLAY[2] and PLAY[1] < sy < PLAY[3]
def near_feature(x, y):
    for p in [Vector(q) for q in wpts]:
        if (p - Vector((x, y))).length < 13: return True
    for (cx, cy, r) in [(-92, 32, 30), (-70, 58, 22), (-110, -6, 24)]:
        if math.hypot(x - cx, y - cy) < r: return True
    if x > 62 and y > 62: return True
    return False
count = 0
for i in range(9000):
    x = rnd.uniform(-215, 215); y = rnd.uniform(-215, 215)
    sx, sy = S(x, y)
    if not (-120 < sx < WW + 120 and -160 < sy < WH + 60): continue
    if inplay(x, y) or near_feature(x, y): continue
    dist = min(abs(sx - PLAY[0]), abs(sx - PLAY[2]), abs(sy - PLAY[1]), abs(sy - PLAY[3]))
    if rnd.random() > min(1.0, 0.25 + dist / 260): continue
    k = rnd.random()
    n = 'pine' if k < 0.35 else 'tree_a' if k < 0.5 else 'tree_b' if k < 0.9 else 'palm'
    put(n, x, y, rnd.random() * 6.3, rnd.uniform(0.8, 1.3)); count += 1
    if count > 900: break
for i in range(260):
    x = rnd.uniform(-160, 160); y = rnd.uniform(-160, 160)
    if inplay(x, y) or near_feature(x, y): continue
    put(['bush', 'flowerbed', 'rock'][i % 3], x, y, rnd.random() * 6.3, rnd.uniform(0.8, 1.2))
META = json.load(open('/home/claude/gd/iso/raw/meta.json'))
def srect(key, gx, gy, s=1.0):
    m = META[key]; sx, sy = S(gx, gy); ox, oy = m['o']
    return (sx - ox / 2 * s, sy - oy / 2 * s, sx + (m['w'] - ox) / 2 * s, sy + (m['h'] - oy) / 2 * s, sy)
SPR = []
for k, key in [('barn', 'barn'), ('coop', 'coop'), ('mill', 'windmill'), ('stall', 'market'), ('mine', 'mine'), ('saw', 'sawbench'), ('scale', 'scale'), ('well', 'well')]:
    SPR.append(srect(key, *L[k]))
for v in L['vill']: SPR.append(srect('villager_0', *v))
for p in L['palms']: SPR.append(srect('palm', *p))
f = L['field']
for r in range(2):
    for c in range(4): SPR.append(srect('bed9', f['x'] + c * f['step'], f['y'] - r * f['step']))
for lot in L.get('lots', []) + ([{'g': L['square'], 'big': True}] if 'square' in L else []):
    h = 8.5 if lot.get('big') else 6.5; gx, gy = lot['g']; ax = S(gx - h, gy - h)[0]; bx = S(gx + h, gy + h)[0]; ay = S(gx - h, gy + h)[1]; by = S(gx + h, gy - h)[1]
    SPR.append((ax, ay - 190, bx, by, ay - 190))      # room for the tallest building on the lot
cx0, cy0 = S(*L['coop']); SPR.append((cx0 - 90, cy0 - 70, cx0 + 90, cy0 + 60, cy0 - 70))      # wandering hens
sx0, sy0 = S(*L['barn']); SPR.append((sx0 - 200, sy0 - 260, sx0 + 220, sy0 - 120, sy0 - 260))   # Saqqour's roof perches / flights stay clear
def path_d(x, y):
    best = 1e9
    for p in all_paths + L.get('walks', []) + [[(-10, -78), (-10, -160)]] + [L['ring']]:
        for a, b in zip(p, p[1:]):
            A, B, P = Vector(a), Vector(b), Vector((x, y)); AB = B - A; t = max(0, min(1, (P - A).dot(AB) / max(1e-6, AB.length_squared)))
            best = min(best, (A + AB * t - P).length)
    return best
def safe(key, x, y, s=1.0, pad=4):
    r = srect(key, x, y, s)
    for q in SPR:
        if r[0] < q[2] + pad and r[2] > q[0] - pad and r[1] < q[3] + pad and r[3] > q[1] - pad and q[4] <= r[4] + 2: return False
    return True
fx0, fy0, fx1, fy1 = f['x'] - 8, f['y'] - f['step'] - 8, f['x'] + 3 * f['step'] + 8, f['y'] + 8
placed = 0
for i in range(5000):
    x = rnd.uniform(-75, 80); y = rnd.uniform(-75, 70)
    if not inplay(x, y) or near_feature(x, y): continue
    if fx0 - 4 < x < fx1 + 4 and fy0 - 4 < y < fy1 + 4: continue
    k = rnd.random()
    key = 'tree_a' if k < 0.24 else 'tree_b' if k < 0.5 else 'pine' if k < 0.6 else 'bush' if k < 0.8 else 'flowerbed' if k < 0.86 else 'rock' if k < 0.985 else 'hay'
    s = rnd.uniform(0.85, 1.15)
    if path_d(x, y) < 4.5 + (3 if key in ('tree_a', 'tree_b', 'pine') else 1): continue
    if not safe(key, x, y, s): continue
    SPR.append(srect(key, x, y, s))
    put(key, x, y, rnd.random() * 6.3 if key not in ('flowerbed',) else rnd.choice([0, math.pi / 2]), s); placed += 1
    if placed > 130: break
print('trees', count, 'garden', placed)

# ---------------------------------------------------------------- camera: the whole world rectangle, ground origin at its centre
cam = bpy.data.cameras.new('cam'); cam.type = 'ORTHO'; cam.sensor_fit = 'HORIZONTAL'; cam.ortho_scale = WW / 10; cam.clip_end = 3000
co = bpy.data.objects.new('cam', cam); sc.collection.objects.link(co); sc.camera = co
co.rotation_euler = Euler((math.radians(60), 0, math.radians(45))); bpy.context.view_layer.update()
F = co.matrix_world.to_3x3() @ Vector((0, 0, -1)); co.location = -F * 1200
sc.render.resolution_x = round(WW * PXW); sc.render.resolution_y = round(WH * PXW)
sc.render.image_settings.file_format = 'PNG'; sc.render.filepath = OUT
bpy.ops.render.render(write_still=True)
print('WROTE', OUT)
