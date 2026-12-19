"""Render every model as a transparent sprite at the Hay Day angle (45° turn, 30° down), with a soft baked shadow.
python3 iso_sprites.py <glb dir> <out dir> [names...]"""
import bpy, sys, os, json, math
from mathutils import Vector, Euler
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import paint

GLB, OUT = sys.argv[1], sys.argv[2]
names = sys.argv[3:] or sorted(f[:-4] for f in os.listdir(GLB) if f.endswith('.glb'))
os.makedirs(OUT, exist_ok=True)
PXM = 20.0                                  # pixels per metre (2 px per world unit)
FACE = {'villager_0', 'villager_1', 'villager_2', 'chicken', 'chicken_blink', 'chicken_peck', 'windmill', 'windmill_sails', 'scale',
        'scale_beam', 'sawbench', 'saw_blade', 'palm', 'pot', 'bush', 'rock', 'well',
        'npc_baker', 'npc_engineer', 'npc_teacher', 'npc_doctor', 'cat', 'rabbit', 'goat', 'sheep'}
PARTS = {'windmill_sails', 'scale_beam', 'saw_blade'}         # move in 2D: no shadow
FRONT = {'windmill_sails'}                                     # rendered face-on, they spin in the screen plane
SKIP = {'plot'}                                                # the square bed is replaced by bed9 on the iso grid
piv = json.load(open(os.path.join(GLB, 'pivots.json')))

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.samples = 40; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 4
sc.render.film_transparent = True; sc.view_settings.view_transform = 'Standard'
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = (0.55, 0.72, 1.0, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 0.75
sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 3.4; sun.angle = math.radians(6); sun.color = (1.0, 0.94, 0.84)
so = bpy.data.objects.new('sun', sun); sc.collection.objects.link(so); so.rotation_euler = (math.radians(42), 0, math.radians(-107))
LD = (so.rotation_euler.to_matrix() @ Vector((0, 0, -1))).normalized()
cam = bpy.data.cameras.new('cam'); cam.type = 'ORTHO'; cam.sensor_fit = 'HORIZONTAL'; cam.clip_end = 2000
co = bpy.data.objects.new('cam', cam); sc.collection.objects.link(co); sc.camera = co
bpy.ops.mesh.primitive_plane_add(size=400); catcher = bpy.context.active_object; catcher.is_shadow_catcher = True
cache, meta = {}, {}

for n in names:
    src, rot = n, None
    if ':' in n: n, src, rot = n.split(':'); rot = float(rot)          # out_name:glb:yaw  (e.g. camel_dn:camel:-90)
    if n in SKIP or not os.path.exists(os.path.join(GLB, src + '.glb')): continue
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(GLB, src + '.glb'))
    new = [o for o in bpy.data.objects if o not in before]
    root = bpy.data.objects.new('root_' + n, None); sc.collection.objects.link(root)
    for o in new:
        if o.parent is None: o.parent = root
    root.rotation_euler = (0, 0, math.radians(rot if rot is not None else 45 if n in FACE else 0))
    bpy.context.view_layer.update()
    paint.restyle(new, cache)
    front = n in FRONT
    co.rotation_euler = Euler((math.radians(90 if front else 60), 0, math.radians(45)))
    bpy.context.view_layer.update()
    R = co.matrix_world.to_3x3() @ Vector((1, 0, 0)); U = co.matrix_world.to_3x3() @ Vector((0, 1, 0)); F = co.matrix_world.to_3x3() @ Vector((0, 0, -1))
    catcher.hide_render = n in PARTS
    pts = []
    for o in new:
        if o.type != 'MESH': continue
        for c in o.bound_box:
            p = o.matrix_world @ Vector(c); pts.append(p)
            if not catcher.hide_render and p.z > 0.05: pts.append(p + LD * (p.z / -LD.z))   # shadow tip on the ground
    xs = [p.dot(R) for p in pts]; ys = [p.dot(U) for p in pts]
    x0, x1, y0, y1 = min(xs) - 0.4, max(xs) + 0.4, min(ys) - 0.4, max(ys) + 0.4
    cam.ortho_scale = x1 - x0
    sc.render.resolution_x = max(8, round((x1 - x0) * PXM)); sc.render.resolution_y = max(8, round((y1 - y0) * PXM))
    co.location = R * ((x0 + x1) / 2) + U * ((y0 + y1) / 2) - F * 400
    def px(p): return [(p.dot(R) - x0) * PXM, (y1 - p.dot(U)) * PXM]
    m = {'w': sc.render.resolution_x, 'h': sc.render.resolution_y, 'o': px(Vector((0, 0, 0)))}
    if n in piv:
        gx, gy, gz = piv[n]; p = root.matrix_world @ Vector((gx, -gz, gy)); m['pivot'] = px(p)
    sc.render.filepath = os.path.join(OUT, n + '.png'); bpy.ops.render.render(write_still=True)
    meta[n] = m; print('SPRITE', n, m['w'], m['h'])
    for o in new + [root]: bpy.data.objects.remove(o, do_unlink=True)
mp = os.path.join(OUT, 'meta.json'); old = json.load(open(mp)) if os.path.exists(mp) else {}
old.update(meta); json.dump(old, open(mp, 'w'))
