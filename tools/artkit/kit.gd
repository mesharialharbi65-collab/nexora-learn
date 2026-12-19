extends SceneTree
# Dirati art kit: models every village piece from shaded 3D primitives and renders transparent sprites.
# Run:  godot --path /home/claude/gd/kit --rendering-driver vulkan -s kit.gd -- <names|all>
# Units: 1 metre = 10 game world units. Every model has its ground anchor at the origin.
const OUT := "/home/claude/gd/raw/"
const PITCH := 35.0          # camera elevation for every object (the reference's high 3/4 view)
const PPM := 60.0            # render pixels per metre (6 px per world unit = 2x supersample of the 3x export)
var vp: SubViewport
var cam: Camera3D
var holder: Node3D
var T := {}                  # greyscale detail textures
var meshes := {}
var meta := {}

# ---------------------------------------------------------------- palette (art bible)
const SAND := Color("#E9D1A6"); const SAND2 := Color("#D8B886"); const CREAM := Color("#FFF3DC")
const TERRA := Color("#D9663A"); const TERRA2 := Color("#BF5330"); const TERRA3 := Color("#E98A55")
const WOOD := Color("#B97A43"); const WOOD2 := Color("#8C5A2E"); const WOOD3 := Color("#D9A066")
const STONE := Color("#C2BBAE"); const STONE2 := Color("#9D958A"); const ROCK := Color("#A9A398")
const TEAL := Color("#2E9C9A"); const TEAL2 := Color("#22807F"); const CORAL := Color("#F0735A")
const GOLD := Color("#F2BE3C"); const BRASS := Color("#D9A93A"); const LEAF := Color("#4FA24A"); const LEAF2 := Color("#357F38")
const SOIL := Color("#8A5531"); const SOIL2 := Color("#6E4226"); const GLASS := Color("#5DB8C9"); const DARK := Color("#3A2416")

func _init() -> void:
	var args := OS.get_cmdline_user_args()
	await setup()
	var todo: Array = args if args.size() > 0 and args[0] != "all" else BUILDS.keys()
	for n in todo:
		if n == "city": await export_city()
		elif n == "glbs": await export_glbs()
		elif n == "scene": await render_scene()
		elif n == "island": await render_island()
		else: await render(n)
	var f := FileAccess.open(OUT + "meta_%s.json" % str(Time.get_ticks_msec()), FileAccess.WRITE)
	f.store_string(JSON.stringify(meta)); f.close()
	print("DONE ", meta.keys())
	quit()

# ---------------------------------------------------------------- scene, lights, textures
func setup() -> void:
	DirAccess.make_dir_recursive_absolute(OUT)
	vp = SubViewport.new(); vp.transparent_bg = true; vp.msaa_3d = Viewport.MSAA_4X
	vp.render_target_update_mode = SubViewport.UPDATE_ALWAYS; vp.size = Vector2i(512, 512)
	root.add_child(vp)
	var env := Environment.new()
	env.background_mode = Environment.BG_CLEAR_COLOR
	env.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.ambient_light_color = Color(0.82, 0.87, 1.0); env.ambient_light_energy = 0.62
	env.tonemap_mode = Environment.TONE_MAPPER_FILMIC; env.tonemap_exposure = 1.08; env.tonemap_white = 5.0
	env.ssao_enabled = true; env.ssao_radius = 0.9; env.ssao_intensity = 1.4; env.ssao_power = 1.3; env.ssao_detail = 0.6
	env.adjustment_enabled = true; env.adjustment_saturation = 1.2; env.adjustment_contrast = 1.02
	var we := WorldEnvironment.new(); we.environment = env; vp.add_child(we)
	var key := DirectionalLight3D.new(); key.light_color = Color(1.0, 0.93, 0.80); key.light_energy = 1.45
	key.shadow_enabled = true; key.light_angular_distance = 2.5; key.shadow_blur = 1.6
	key.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL; key.directional_shadow_max_distance = 220.0
	vp.add_child(key); key.look_at_from_position(Vector3(-13, 15, 7), Vector3.ZERO)
	var fill := DirectionalLight3D.new(); fill.light_color = Color(0.72, 0.84, 1.0); fill.light_energy = 0.32
	vp.add_child(fill); fill.look_at_from_position(Vector3(10, 4, 6), Vector3.ZERO)
	var rim := DirectionalLight3D.new(); rim.light_color = Color(1.0, 0.86, 0.66); rim.light_energy = 0.45
	vp.add_child(rim); rim.look_at_from_position(Vector3(4, 8, -12), Vector3.ZERO)
	cam = Camera3D.new(); cam.projection = Camera3D.PROJECTION_ORTHOGONAL; cam.near = 0.1; cam.far = 400.0
	cam.keep_aspect = Camera3D.KEEP_HEIGHT; vp.add_child(cam)
	holder = Node3D.new(); vp.add_child(holder)
	T.fine = ntex(3, 0.03, FastNoiseLite.TYPE_SIMPLEX_SMOOTH, [0.0, 0.92, 1.0, 1.0])
	T.soft = ntex(9, 0.012, FastNoiseLite.TYPE_SIMPLEX_SMOOTH, [0.0, 0.88, 1.0, 1.0])
	T.stone = ntex(5, 0.035, FastNoiseLite.TYPE_CELLULAR, [0.0, 0.62, 0.10, 0.93, 1.0, 1.0])
	T.wood = ntex(11, 0.05, FastNoiseLite.TYPE_SIMPLEX, [0.0, 0.80, 0.5, 0.95, 1.0, 0.88])
	for k in T: await T[k].changed

func ntex(seed: int, freq: float, kind: int, ramp: Array) -> NoiseTexture2D:
	var n := FastNoiseLite.new(); n.seed = seed; n.frequency = freq; n.noise_type = kind
	if kind == FastNoiseLite.TYPE_CELLULAR:
		n.cellular_return_type = FastNoiseLite.RETURN_DISTANCE2_SUB; n.cellular_jitter = 0.85
	var g := Gradient.new(); g.offsets = PackedFloat32Array(); g.colors = PackedColorArray()
	for i in range(0, ramp.size(), 2):
		g.add_point(ramp[i], Color(ramp[i + 1], ramp[i + 1], ramp[i + 1]))
	var t := NoiseTexture2D.new(); t.width = 512; t.height = 512; t.seamless = true; t.noise = n; t.color_ramp = g
	return t

var mcache := {}
func M(c: Color, tex := "fine", sc := 0.35, rough := 0.86, metal := 0.0) -> StandardMaterial3D:
	var k := "%s|%s|%s|%s|%s" % [c.to_html(), tex, sc, rough, metal]
	if mcache.has(k): return mcache[k]
	var m := StandardMaterial3D.new(); m.albedo_color = c; m.roughness = rough; m.metallic = metal
	m.diffuse_mode = BaseMaterial3D.DIFFUSE_LAMBERT_WRAP
	if tex != "": m.albedo_texture = T[tex]; m.uv1_triplanar = true; m.uv1_scale = Vector3(sc, sc, sc)
	if tex == "wood": m.uv1_scale = Vector3(sc * 0.25, sc * 2.5, sc * 0.25)
	mcache[k] = m; return m

# ---------------------------------------------------------------- primitives
func put(p: Node3D, mesh: Mesh, m: Material, pos: Vector3, rot := Vector3.ZERO, scl := Vector3.ONE) -> MeshInstance3D:
	var mi := MeshInstance3D.new(); mi.mesh = mesh; mi.material_override = m
	mi.position = pos; mi.rotation_degrees = rot; mi.scale = scl; p.add_child(mi); return mi

func rbox_mesh(size: Vector3, r: float) -> Mesh:
	var key := "b%s%s" % [size, r]
	if meshes.has(key): return meshes[key]
	r = min(r, min(size.x, min(size.y, size.z)) * 0.5 - 0.001)
	var b := BoxMesh.new(); b.size = size; b.subdivide_width = 9; b.subdivide_height = 9; b.subdivide_depth = 9
	var arr := b.get_mesh_arrays()
	var v: PackedVector3Array = arr[Mesh.ARRAY_VERTEX]; var nn: PackedVector3Array = arr[Mesh.ARRAY_NORMAL]
	var S := size * 0.5; var h := S - Vector3(r, r, r); var k := 0.55
	for i in v.size():
		var p := v[i]; var q := Vector3()
		for a in 3:
			var t: float = p[a] / S[a]; var at: float = abs(t)
			q[a] = sign(t) * ((at / k) * h[a] if at <= k else h[a] + (at - k) / (1.0 - k) * r)
		var c := q.clamp(-h, h); var d := q - c
		if d.length() > 0.00001: v[i] = c + d.normalized() * r; nn[i] = d.normalized()
		else: v[i] = q
	arr[Mesh.ARRAY_VERTEX] = v; arr[Mesh.ARRAY_NORMAL] = nn; arr[Mesh.ARRAY_TANGENT] = null
	var am := ArrayMesh.new(); am.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr); meshes[key] = am; return am

func box(p: Node3D, size: Vector3, m: Material, pos: Vector3, rot := Vector3.ZERO, r := -1.0) -> MeshInstance3D:
	if r < 0: r = min(size.x, min(size.y, size.z)) * 0.18
	return put(p, rbox_mesh(size, r), m, pos, rot)

func cyl(p: Node3D, rt: float, rb: float, h: float, m: Material, pos: Vector3, rot := Vector3.ZERO, seg := 28) -> MeshInstance3D:
	var key := "c%s|%s|%s|%s" % [rt, rb, h, seg]
	if not meshes.has(key):
		var c := CylinderMesh.new(); c.top_radius = rt; c.bottom_radius = rb; c.height = h; c.radial_segments = seg; c.rings = 3; meshes[key] = c
	return put(p, meshes[key], m, pos, rot)

func sph(p: Node3D, r: float, m: Material, pos: Vector3, scl := Vector3.ONE, seg := 24) -> MeshInstance3D:
	var key := "s%s|%s" % [r, seg]
	if not meshes.has(key):
		var s := SphereMesh.new(); s.radius = r; s.height = r * 2; s.radial_segments = seg; s.rings = seg / 2; meshes[key] = s
	return put(p, meshes[key], m, pos, Vector3.ZERO, scl)

func torus(p: Node3D, ri: float, ro: float, m: Material, pos: Vector3, rot := Vector3.ZERO) -> MeshInstance3D:
	var t := TorusMesh.new(); t.inner_radius = ri; t.outer_radius = ro; t.rings = 40; t.ring_segments = 14
	return put(p, t, m, pos, rot)

func prism(p: Node3D, size: Vector3, m: Material, pos: Vector3, rot := Vector3.ZERO) -> MeshInstance3D:
	var pr := PrismMesh.new(); pr.size = size
	return put(p, pr, m, pos, rot)

func lumpy(p: Node3D, r: float, m: Material, pos: Vector3, scl := Vector3.ONE, amp := 0.18, seed := 1, seg := 28, flat := false) -> MeshInstance3D:
	var key := "l%s|%s|%s|%s|%s" % [r, amp, seed, seg, flat]
	if not meshes.has(key):
		var s := SphereMesh.new(); s.radius = r; s.height = r * 2; s.radial_segments = seg; s.rings = seg / 2
		var arr := s.get_mesh_arrays(); var v: PackedVector3Array = arr[Mesh.ARRAY_VERTEX]
		var n := FastNoiseLite.new(); n.seed = seed; n.frequency = 0.55 / r
		for i in v.size(): v[i] = v[i] + v[i].normalized() * n.get_noise_3dv(v[i] * 1.0) * amp * r
		arr[Mesh.ARRAY_VERTEX] = v; arr[Mesh.ARRAY_NORMAL] = null; arr[Mesh.ARRAY_TANGENT] = null
		var st := SurfaceTool.new(); st.create_from_arrays(arr)
		if flat: st.deindex()
		st.generate_normals(flat); meshes[key] = st.commit()
	return put(p, meshes[key], m, pos, Vector3.ZERO, scl)

func node(p: Node3D, pos := Vector3.ZERO, rot := Vector3.ZERO, scl := Vector3.ONE) -> Node3D:
	var n := Node3D.new(); n.position = pos; n.rotation_degrees = rot; n.scale = scl; p.add_child(n); return n

# tiled roof slope: rows of slightly overlapping tile courses running along x
func tiles(p: Node3D, width: float, length: float, ang: float, ridge: Vector3, front := true, c1 := TERRA, c2 := TERRA2, rows := 5) -> void:
	var s := 1.0 if front else -1.0
	var d := Vector3(0, -sin(deg_to_rad(ang)), s * cos(deg_to_rad(ang)))
	var step := length / rows
	for i in rows:
		var col := c1 if i % 2 == 0 else c1.lerp(c2, 0.55)
		box(p, Vector3(width, 0.32, step * 1.18), M(col, "fine", 0.6), ridge + d * (step * (i + 0.55)) + Vector3(0, 0.06 * i, 0), Vector3(s * ang, 0, 0), 0.14)

func flowers(p: Node3D, pos: Vector3, r := 0.8, col := Color("#F26D8F"), n := 7, seed := 1) -> void:
	var rng := RandomNumberGenerator.new(); rng.seed = seed
	lumpy(p, r, M(LEAF, "fine", 0.8), pos, Vector3(1, 0.8, 1), 0.22, seed)
	for i in n:
		var a := rng.randf() * TAU; var rr := rng.randf_range(0.35, 0.85) * r
		sph(p, r * 0.16, M(col if i % 3 else Color("#FFF1F5"), "", 1.0, 0.7), pos + Vector3(cos(a) * rr, r * rng.randf_range(0.25, 0.75), sin(a) * rr + r * 0.2), Vector3.ONE, 10)

func pot_at(p: Node3D, pos: Vector3, s := 1.0, plant := true, seed := 2) -> void:
	var n := node(p, pos, Vector3.ZERO, Vector3(s, s, s))
	cyl(n, 0.62, 0.42, 1.0, M(TERRA3, "fine", 0.7), Vector3(0, 0.5, 0))
	torus(n, 0.52, 0.72, M(TERRA, "fine", 0.7), Vector3(0, 1.0, 0))
	cyl(n, 0.55, 0.55, 0.05, M(SOIL2), Vector3(0, 1.02, 0))
	if plant: flowers(n, Vector3(0, 1.45, 0), 0.62, Color("#F2667C"), 6, seed)

# ---------------------------------------------------------------- render
func render(name: String) -> void:
	for c in holder.get_children(): c.free()
	var spec: Dictionary = BUILDS[name]
	var obj := Node3D.new(); holder.add_child(obj)
	call(spec.fn, obj)
	obj.rotation_degrees.y = spec.get("yaw", 0.0)
	var pitch: float = spec.get("pitch", PITCH)
	await process_frame
	cam.rotation_degrees = Vector3(-pitch, 0, 0)
	var R := cam.global_transform.basis.x; var U := cam.global_transform.basis.y; var F := -cam.global_transform.basis.z
	var lo := Vector2(1e9, 1e9); var hi := Vector2(-1e9, -1e9)
	for mi in obj.find_children("*", "MeshInstance3D", true, false):
		var ab: AABB = mi.global_transform * mi.mesh.get_aabb()
		for i in 8:
			var c := ab.get_endpoint(i); var q := Vector2(c.dot(R), c.dot(U))
			lo = lo.min(q); hi = hi.max(q)
	lo -= Vector2(0.3, 0.3); hi += Vector2(0.3, 0.3)
	var size := hi - lo; var ctr := (lo + hi) * 0.5
	vp.size = Vector2i(int(ceil(size.x * PPM)), int(ceil(size.y * PPM)))
	cam.size = vp.size.y / PPM
	cam.global_position = R * ctr.x + U * ctr.y - F * 150.0
	for i in 4: await process_frame
	await RenderingServer.frame_post_draw
	var img := vp.get_texture().get_image()
	img.save_png(OUT + name + ".png")
	var o := cam.unproject_position(Vector3.ZERO)
	var piv: Vector3 = spec.get("pivot", Vector3.ZERO)
	var pv := cam.unproject_position(obj.to_global(piv))
	meta[name] = {"w": vp.size.x, "h": vp.size.y, "ox": o.x, "oy": o.y, "pvx": pv.x, "pvy": pv.y, "ppm": PPM}
	print("rendered ", name, " ", vp.size)

# ---------------------------------------------------------------- models
var BUILDS := {
	"barn": {"pivot": Vector3(-1.0, 12.4, -5.7), "yaw": 24, "fn": "m_barn"}, "market": {"pivot": Vector3(5.6, 7.6, -3.9), "yaw": 16, "fn": "m_market"}, "plot": {"fn": "m_bed"},
	"mine": {"yaw": 18, "fn": "m_mine"}, "windmill": {"pivot": Vector3(0, 14.3, -0.2), "yaw": 0, "fn": "m_mill"}, "windmill_sails": {"fn": "m_sails", "pitch": 0.0},
	"well": {"pivot": Vector3(0, 7.85, -2.6), "yaw": 22, "fn": "m_well"}, "scale": {"pivot": Vector3(0, 7.3, 0.0), "yaw": 18, "fn": "m_scale"}, "scale_beam": {"fn": "m_beam", "pitch": 12.0},
	"sawbench": {"yaw": 14, "fn": "m_bench"}, "saw_blade": {"fn": "m_saw", "pitch": 20.0}, "coop": {"pivot": Vector3(0, 7.3, -2.9), "yaw": -24, "fn": "m_coop"},
	"chicken": {"fn": "m_chick"}, "chicken_blink": {"fn": "m_chick_blink"}, "chicken_peck": {"fn": "m_chick_peck"},
	"palm": {"fn": "m_palm"}, "villager_0": {"fn": "m_v0", "pitch": 20.0}, "villager_1": {"fn": "m_v1", "pitch": 20.0}, "villager_2": {"fn": "m_v2", "pitch": 20.0},
	"bush": {"fn": "m_bush"}, "rock": {"fn": "m_rock"}, "pot": {"fn": "m_pot"}, "crate": {"yaw": 20, "fn": "m_crate"},
}

func window(p: Node3D, pos: Vector3, w := 1.9, h := 2.1, shutters := true) -> void:
	box(p, Vector3(w + 0.5, h + 0.5, 0.3), M(CREAM), pos, Vector3.ZERO, 0.12)
	box(p, Vector3(w, h, 0.32), M(GLASS.darkened(0.25), "", 1.0, 0.35), pos + Vector3(0, 0, 0.04), Vector3.ZERO, 0.08)
	box(p, Vector3(0.14, h, 0.36), M(CREAM), pos + Vector3(0, 0, 0.05)); box(p, Vector3(w, 0.14, 0.36), M(CREAM), pos + Vector3(0, 0, 0.05))
	box(p, Vector3(w + 0.8, 0.28, 0.6), M(CREAM), pos + Vector3(0, -h / 2 - 0.3, 0.15), Vector3.ZERO, 0.1)
	if shutters:
		for sx in [-1, 1]:
			var sh := box(p, Vector3(w * 0.52, h + 0.3, 0.18), M(TEAL, "wood", 0.5), pos + Vector3(sx * (w * 0.5 + w * 0.3 + 0.2), 0, 0.12), Vector3(0, sx * -8, 0), 0.06)
			for k in 3: box(sh, Vector3(w * 0.4, 0.08, 0.05), M(TEAL2), Vector3(0, -h * 0.3 + k * h * 0.3, 0.1))

func m_barn(o: Node3D) -> void:
	var W := 14.6; var D := 8.6; var H := 8.0; var z0 := -1.4
	box(o, Vector3(W + 1.2, 0.7, D + 1.0), M(STONE, "stone", 0.25), Vector3(0, 0.35, z0 - D / 2), Vector3.ZERO, 0.25)
	box(o, Vector3(W, H, D), M(SAND, "fine", 0.25), Vector3(0, 0.7 + H / 2, z0 - D / 2), Vector3.ZERO, 0.35)
	for i in 6: box(o, Vector3(1.1, 0.5, 0.2), M(SAND2, "fine"), Vector3(-6.2 + i * 2.5 + (i % 2) * 0.6, 1.6 + (i % 3) * 2.1, z0 + 0.06), Vector3.ZERO, 0.15)
	box(o, Vector3(W + 0.2, 0.45, D + 0.2), M(CREAM, "fine"), Vector3(0, 0.7 + H - 0.1, z0 - D / 2), Vector3.ZERO, 0.18)
	var ry := 0.7 + H + 0.1; var ang := 33.0; var half := D / 2 + 0.8; var rh := half * tan(deg_to_rad(ang)); var L := half / cos(deg_to_rad(ang))
	var ridge := Vector3(0, ry + rh, z0 - D / 2)
	prism(o, Vector3(D, rh, W - 0.4), M(SAND, "soft", 0.3), Vector3(0, ry + rh / 2, z0 - D / 2), Vector3(0, 90, 0))
	tiles(o, W + 1.6, L, ang, ridge, true, TERRA, TERRA2, 5)
	tiles(o, W + 1.6, L, ang, ridge, false, TERRA, TERRA2, 5)
	cyl(o, 0.32, 0.32, W + 1.8, M(TERRA2, "fine"), ridge + Vector3(0, 0.15, 0), Vector3(0, 0, 90))
	var ch := Vector3(4.2, ry + rh * 0.55, z0 - D / 2 - 1.6)
	box(o, Vector3(1.3, 4.2, 1.3), M(SAND2, "stone", 0.5), ch + Vector3(0, 1.4, 0), Vector3.ZERO, 0.15)
	box(o, Vector3(1.7, 0.4, 1.7), M(CREAM), ch + Vector3(0, 3.55, 0), Vector3.ZERO, 0.12)
	# Najdi parapet tower at the back left, the Saudi accent of the house
	var tw := Vector3(-5.6, 0, z0 - D + 1.6)
	box(o, Vector3(4.2, 12.4, 4.2), M(SAND, "soft", 0.3), tw + Vector3(0, 6.2, 0), Vector3.ZERO, 0.3)
	box(o, Vector3(4.6, 0.45, 4.6), M(CREAM), tw + Vector3(0, 12.4, 0), Vector3.ZERO, 0.12)
	for i in 4:
		for sgn in [-1, 1]:
			prism(o, Vector3(0.8, 0.9, 0.3), M(CREAM), tw + Vector3(-1.6 + i * 1.07, 13.05, sgn * 2.15))
			prism(o, Vector3(0.8, 0.9, 0.3), M(CREAM), tw + Vector3(sgn * 2.15, 13.05, -1.6 + i * 1.07), Vector3(0, 90, 0))
	for i in 3: prism(o, Vector3(0.55, 0.7, 0.12), M(DARK.lightened(0.15)), tw + Vector3(-1.1 + i * 1.1, 10.6, 2.16))
	window(o, tw + Vector3(0, 8.6, 2.16), 1.2, 1.4, false)
	# front: door under a little porch, two windows with teal shutters
	var fz := z0 + 0.15
	box(o, Vector3(3.0, 4.4, 0.3), M(CREAM), Vector3(-1.2, 0.7 + 2.2, fz), Vector3.ZERO, 0.12)
	box(o, Vector3(2.3, 3.9, 0.34), M(WOOD, "wood", 0.6), Vector3(-1.2, 0.7 + 1.95, fz + 0.06), Vector3.ZERO, 0.1)
	for k in 3: box(o, Vector3(0.09, 3.6, 0.4), M(WOOD2), Vector3(-1.95 + k * 0.75, 0.7 + 1.95, fz + 0.08))
	sph(o, 0.13, M(BRASS, "", 1.0, 0.35, 0.6), Vector3(-0.35, 2.6, fz + 0.3))
	window(o, Vector3(-5.2, 4.6, fz), 2.0, 2.0)
	window(o, Vector3(4.0, 4.6, fz), 2.0, 2.0)
	for px in [-3.4, 1.0]: cyl(o, 0.2, 0.22, 4.4, M(WOOD, "wood", 0.6), Vector3(px, 2.2, z0 + 2.2))
	tiles(o, 5.6, 2.6, 18.0, Vector3(-1.2, 5.25, z0 + 0.25), true, TERRA3, TERRA, 2)
	box(o, Vector3(5.2, 0.4, 2.2), M(STONE, "stone", 0.4), Vector3(-1.2, 0.2, z0 + 1.3), Vector3.ZERO, 0.15)
	pot_at(o, Vector3(-4.6, 0.0, z0 + 1.6), 1.0, true, 3)
	pot_at(o, Vector3(2.4, 0.0, z0 + 1.7), 0.85, true, 5)
	# climbing vine at the right corner, hay and a barrel by the side
	for i in 7: lumpy(o, 0.75 - i * 0.05, M(LEAF.darkened(0.05 * (i % 2)), "fine", 0.8), Vector3(7.3 - (i % 2) * 0.4, 1.4 + i * 1.05, z0 + 0.2), Vector3(1, 1, 0.6), 0.25, 20 + i)
	for i in 3: sph(o, 0.14, M(Color("#F7A8C0")), Vector3(7.0 + (i % 2) * 0.6, 2.4 + i * 2.0, z0 + 0.65), Vector3.ONE, 10)
	cyl(o, 0.9, 0.9, 1.8, M(GOLD.darkened(0.05), "fine", 1.2), Vector3(8.8, 0.9, z0 - 2.0), Vector3(90, 0, 0))
	cyl(o, 0.75, 0.82, 2.0, M(WOOD, "wood", 0.6), Vector3(8.6, 1.0, z0 + 0.4))
	for yy in [0.35, 1.65]: torus(o, 0.74, 0.88, M(STONE2, "", 1, 0.5, 0.5), Vector3(8.6, yy, z0 + 0.4))

func stall_one(o: Node3D, x: float, c1: Color, c2: Color, seed: int) -> void:
	var n := node(o, Vector3(x, 0, 0))
	for px in [-4.2, 4.2]:
		for pz in [-3.6, 0.4]: cyl(n, 0.2, 0.22, 6.2, M(WOOD, "wood", 0.6), Vector3(px, 3.3, pz))
	box(n, Vector3(9.0, 2.6, 2.6), M(WOOD, "wood", 0.5), Vector3(0, 1.3, -0.6), Vector3.ZERO, 0.18)
	box(n, Vector3(9.2, 0.35, 2.9), M(WOOD3, "wood", 0.5), Vector3(0, 2.7, -0.6), Vector3.ZERO, 0.12)
	box(n, Vector3(8.4, 1.4, 0.2), M(CREAM, "fine"), Vector3(0, 1.4, 0.72), Vector3.ZERO, 0.08)
	for k in 7: box(n, Vector3(0.6, 1.2, 0.24), M(c1 if k % 2 == 0 else CREAM), Vector3(-3.6 + k * 1.2, 1.4, 0.75), Vector3.ZERO, 0.08)
	box(n, Vector3(8.8, 3.4, 0.3), M(WOOD2, "wood", 0.5), Vector3(0, 4.5, -3.7), Vector3.ZERO, 0.1)
	# striped awning with a scalloped valance
	var ang := 30.0; var top := Vector3(0, 7.6, -3.9); var d := Vector3(0, -sin(deg_to_rad(ang)), cos(deg_to_rad(ang)))
	for k in 9:
		var col := c1 if k % 2 == 0 else c2
		box(n, Vector3(1.12, 0.28, 3.4), M(col, "fine", 0.9), top + d * 1.7 + Vector3(-4.45 + k * 1.11, 0, 0), Vector3(ang, 0, 0), 0.12)
	var edge := top + d * 3.4
	for k in 9:
		var col := c1 if k % 2 == 0 else c2
		cyl(n, 0.55, 0.55, 0.22, M(col, "fine", 0.9), edge + Vector3(-4.45 + k * 1.11, -0.35, 0.05), Vector3(90, 0, 0), 20)
	# produce crates on the counter
	var fruit := [Color("#F59B2B"), Color("#E5483A"), Color("#8CC63F"), Color("#7B3F2A"), Color("#9B59B6"), Color("#F5D142")]
	var rng := RandomNumberGenerator.new(); rng.seed = seed
	for k in 3:
		var cx := -2.9 + k * 2.9; var col: Color = fruit[(k + seed) % fruit.size()]
		box(n, Vector3(2.4, 0.9, 1.7), M(WOOD3, "wood", 0.6), Vector3(cx, 3.3, -0.6), Vector3.ZERO, 0.1)
		for j in 9:
			sph(n, 0.36, M(col, "", 1.0, 0.55), Vector3(cx - 0.75 + (j % 3) * 0.75 + rng.randf_range(-0.08, 0.08), 3.85 + rng.randf_range(0.0, 0.15), -1.15 + (j / 3) * 0.55), Vector3.ONE, 14)
	cyl(n, 0.9, 0.7, 0.9, M(WOOD3, "wood", 0.8), Vector3(-3.6, 0.45, 1.5))
	for j in 5: sph(n, 0.32, M(fruit[(seed + 2) % 6], "", 1.0, 0.55), Vector3(-3.6 + (j - 2) * 0.32, 1.05, 1.5 + (j % 2) * 0.2), Vector3.ONE, 12)
	box(n, Vector3(1.6, 1.2, 1.4), M(WOOD3, "wood", 0.6), Vector3(3.4, 0.6, 1.4), Vector3(0, 12, 0), 0.1)
	if seed % 2 == 0:
		for j in 3: sph(n, 0.18, M(GOLD), Vector3(-2.0 + j * 2.0, 5.0, 0.9 + 0.1), Vector3.ONE, 12)

func m_market(o: Node3D) -> void:
	stall_one(o, -5.6, CORAL, CREAM, 1)
	stall_one(o, 5.6, TEAL, CREAM, 4)

func m_bed(o: Node3D) -> void:
	var W := 10.0; var D := 11.6
	box(o, Vector3(W, 0.55, D), M(SOIL, "soft", 0.7), Vector3(0, 0.3, -D / 2), Vector3.ZERO, 0.2)
	for i in 5: box(o, Vector3(W - 1.6, 0.35, 1.1), M(SOIL.lightened(0.06), "fine", 0.9), Vector3(0, 0.62, -1.4 - i * 2.2), Vector3.ZERO, 0.17)
	for sx in [-1, 1]: box(o, Vector3(0.7, 1.1, D + 0.7), M(WOOD, "wood", 0.5), Vector3(sx * (W / 2), 0.55, -D / 2), Vector3.ZERO, 0.16)
	for sz in [0.0, -D]: box(o, Vector3(W + 0.7, 1.1, 0.7), M(WOOD3.lerp(WOOD, 0.4), "wood", 0.5), Vector3(0, 0.55, sz), Vector3.ZERO, 0.16)
	for sx in [-1, 1]:
		for sz in [0.0, -D]: cyl(o, 0.45, 0.45, 1.5, M(WOOD2, "wood", 0.5), Vector3(sx * W / 2, 0.75, sz), Vector3.ZERO, 16)

func m_mine(o: Node3D) -> void:
	var rk := M(Color("#B8AC9A"), "stone", 0.3); var rk2 := M(Color("#9E9282"), "stone", 0.3); var rk3 := M(Color("#C9BDA8"), "stone", 0.3)
	lumpy(o, 6.0, rk, Vector3(0, 2.2, -8.6), Vector3(1.3, 1.0, 0.8), 0.2, 4, 14, true)
	lumpy(o, 3.8, rk2, Vector3(-5.4, 1.4, -5.6), Vector3(1.1, 0.9, 1.0), 0.22, 7, 12, true)
	lumpy(o, 3.4, rk3, Vector3(5.4, 1.2, -5.4), Vector3(1.1, 0.85, 1.0), 0.22, 9, 12, true)
	lumpy(o, 2.6, rk2, Vector3(2.4, 7.4, -9.6), Vector3(1.0, 0.8, 1.0), 0.24, 12, 10, true)
	lumpy(o, 1.6, rk3, Vector3(-7.2, 0.7, -2.4), Vector3(1.1, 0.7, 1.0), 0.25, 13, 9, true)
	lumpy(o, 1.2, rk, Vector3(6.8, 0.5, -2.0), Vector3(1.1, 0.7, 1.0), 0.25, 17, 9, true)
	for i in 7: lumpy(o, 0.5 + (i % 3) * 0.18, M(LEAF, "fine"), Vector3(-6.6 + i * 2.2, 3.4 + (i % 2) * 2.6, -5.6 - (i % 3) * 0.8), Vector3(1, 0.7, 1), 0.3, 30 + i)
	# timber-framed entrance with a dark tunnel
	box(o, Vector3(5.2, 5.6, 3.0), M(Color("#2A1A10"), "", 1.0, 0.95), Vector3(0, 2.8, -4.2), Vector3.ZERO, 0.6)
	lumpy(o, 3.2, rk, Vector3(-3.6, 2.4, -4.4), Vector3(0.7, 1.0, 0.8), 0.2, 21, 10, true)
	lumpy(o, 3.2, rk3, Vector3(3.6, 2.4, -4.4), Vector3(0.7, 1.0, 0.8), 0.2, 22, 10, true)
	lumpy(o, 3.0, rk2, Vector3(0, 6.6, -5.0), Vector3(1.3, 0.55, 0.8), 0.2, 23, 10, true)
	for px in [-2.6, 2.6]: box(o, Vector3(0.85, 6.0, 0.85), M(WOOD, "wood", 0.5), Vector3(px, 3.0, -2.4), Vector3(0, 0, px * -1.0), 0.15)
	box(o, Vector3(7.0, 0.9, 1.0), M(WOOD, "wood", 0.5), Vector3(0, 6.2, -2.4), Vector3.ZERO, 0.15)
	for px in [-2.0, 2.0]: box(o, Vector3(0.5, 1.8, 0.5), M(WOOD2, "wood", 0.5), Vector3(px, 5.2, -2.3), Vector3(0, 0, px * 22), 0.1)
	sph(o, 0.45, M(Color("#FFD36B"), "", 1.0, 0.5), Vector3(1.6, 4.6, -1.9))
	cyl(o, 0.05, 0.05, 1.0, M(DARK), Vector3(1.6, 5.3, -1.9))
	# rails and an ore cart
	for px in [-0.9, 0.9]: box(o, Vector3(0.18, 0.18, 7.0), M(STONE2, "", 1.0, 0.5, 0.6), Vector3(px, 0.25, 0.4), Vector3.ZERO, 0.05)
	for i in 7: box(o, Vector3(2.6, 0.2, 0.42), M(WOOD2, "wood", 0.6), Vector3(0, 0.12, -2.8 + i * 1.0), Vector3.ZERO, 0.06)
	var cart := node(o, Vector3(0, 0, 2.6))
	box(cart, Vector3(3.0, 1.6, 2.2), M(WOOD, "wood", 0.5), Vector3(0, 1.3, 0), Vector3.ZERO, 0.2)
	for yy in [0.75, 1.9]: box(cart, Vector3(3.1, 0.18, 2.3), M(STONE2, "", 1, 0.5, 0.6), Vector3(0, yy, 0), Vector3.ZERO, 0.06)
	for px in [-1.1, 1.1]:
		for pz in [-1.15, 1.15]: cyl(cart, 0.45, 0.45, 0.22, M(DARK.lightened(0.2), "", 1, 0.5, 0.4), Vector3(px, 0.45, pz), Vector3(90, 0, 90), 18)
	var gems := [Color("#FFC93C"), Color("#5FD0E6"), Color("#E86A9A"), Color("#FFC93C"), STONE2]
	var rng := RandomNumberGenerator.new(); rng.seed = 3
	for j in 9: lumpy(cart, 0.42, M(gems[j % gems.size()], "", 1.0, 0.35, 0.15 if j % 5 != 4 else 0.0), Vector3(-0.9 + (j % 3) * 0.9, 2.2 + rng.randf() * 0.3, -0.6 + (j / 3) * 0.6), Vector3.ONE, 0.3, 40 + j, 10)
	for j in 4: lumpy(o, 0.5, M(gems[j], "", 1.0, 0.35, 0.15), Vector3(-3.6 + j * 0.7, 0.4, 0.4 + (j % 2) * 0.6), Vector3.ONE, 0.3, 60 + j, 10)
	box(o, Vector3(0.2, 2.6, 0.2), M(WOOD2), Vector3(4.6, 1.3, 0.6), Vector3(0, 0, -20), 0.05)
	box(o, Vector3(1.4, 0.5, 0.3), M(STONE2, "", 1, 0.5, 0.6), Vector3(5.1, 2.6, 0.6), Vector3(0, 0, -20), 0.08)

func m_mill(o: Node3D) -> void:
	var st := M(STONE.lerp(SAND, 0.45), "stone", 0.32)
	cyl(o, 2.55, 3.25, 13.0, st, Vector3(0, 6.5, -3.3), Vector3.ZERO, 36)
	for yy in [0.3, 4.6, 9.0]: torus(o, 2.6 + (13.0 - yy) * 0.05, 3.35 - yy * 0.055, M(CREAM, "fine"), Vector3(0, yy, -3.3))
	cyl(o, 3.55, 3.15, 0.5, M(CREAM), Vector3(0, 13.1, -3.3), Vector3.ZERO, 36)
	cyl(o, 0.0, 3.6, 3.6, M(TERRA, "fine", 0.6), Vector3(0, 15.1, -3.3), Vector3.ZERO, 36)
	for i in 8: cyl(o, 0.0, 3.62, 3.62, M(TERRA2, "fine", 0.6), Vector3(0, 15.1, -3.3), Vector3(0, i * 45 + 3, 0), 8).scale = Vector3(1, 1, 0.02)
	sph(o, 0.45, M(BRASS, "", 1.0, 0.35, 0.6), Vector3(0, 17.0, -3.3))
	cyl(o, 0.55, 0.55, 1.6, M(WOOD2, "wood", 0.6), Vector3(0, 14.3, -1.0), Vector3(90, 0, 0))
	# door and windows
	box(o, Vector3(2.2, 3.6, 0.5), M(WOOD, "wood", 0.6), Vector3(0, 1.8, -0.1), Vector3.ZERO, 0.2)
	cyl(o, 1.1, 1.1, 0.5, M(WOOD, "wood", 0.6), Vector3(0, 3.6, -0.1), Vector3(90, 0, 0))
	box(o, Vector3(1.2, 1.5, 0.4), M(GLASS.darkened(0.25), "", 1, 0.35), Vector3(0, 8.2, -0.65), Vector3.ZERO, 0.2)
	box(o, Vector3(1.6, 0.25, 0.6), M(CREAM), Vector3(0, 7.35, -0.55), Vector3.ZERO, 0.08)
	box(o, Vector3(3.2, 0.4, 1.4), M(STONE, "stone", 0.4), Vector3(0, 0.2, 0.3), Vector3.ZERO, 0.12)
	for k in 2: cyl(o, 0.55, 0.55, 1.1, M(Color("#F4EBD6"), "fine"), Vector3(2.6 + k * 0.6, 0.55, 0.0 - k * 0.9), Vector3.ZERO, 16)
	box(o, Vector3(1.4, 1.2, 1.2), M(WOOD3, "wood", 0.6), Vector3(-2.7, 0.6, 0.0), Vector3(0, 15, 0), 0.1)

func m_sails(o: Node3D) -> void:
	var fr := M(WOOD, "wood", 0.6); var cl := M(Color("#FBF2DE"), "fine", 0.9)
	for i in 4:
		var a := node(o, Vector3.ZERO, Vector3(0, 0, i * 90 + 12))
		box(a, Vector3(0.45, 6.4, 0.35), fr, Vector3(0, 3.3, 0), Vector3.ZERO, 0.08)
		box(a, Vector3(1.75, 4.6, 0.12), cl, Vector3(1.05, 3.85, -0.05), Vector3.ZERO, 0.05)
		for k in 6: box(a, Vector3(1.85, 0.12, 0.22), fr, Vector3(1.05, 1.55 + k * 0.92, 0.06), Vector3.ZERO, 0.03)
		box(a, Vector3(0.12, 4.7, 0.22), fr, Vector3(1.95, 3.85, 0.06), Vector3.ZERO, 0.03)
	cyl(o, 0.75, 0.75, 0.7, M(WOOD2, "wood", 0.6), Vector3(0, 0, 0.2), Vector3(90, 0, 0))
	sph(o, 0.4, M(BRASS, "", 1, 0.35, 0.6), Vector3(0, 0, 0.6))

func m_well(o: Node3D) -> void:
	var st := M(STONE, "stone", 0.45)
	cyl(o, 2.4, 2.55, 2.0, st, Vector3(0, 1.0, -2.6), Vector3.ZERO, 32)
	torus(o, 1.9, 2.75, M(STONE.lightened(0.12), "stone", 0.45), Vector3(0, 2.05, -2.6))
	cyl(o, 1.95, 1.95, 0.1, M(Color("#3C8FB0"), "", 1, 0.15), Vector3(0, 1.75, -2.6), Vector3.ZERO, 32)
	for px in [-2.3, 2.3]: box(o, Vector3(0.5, 6.0, 0.5), M(WOOD, "wood", 0.6), Vector3(px, 3.4, -2.6), Vector3.ZERO, 0.1)
	cyl(o, 0.22, 0.22, 5.0, M(WOOD2, "wood", 0.6), Vector3(0, 5.3, -2.6), Vector3(0, 0, 90))
	cyl(o, 0.33, 0.33, 1.6, M(Color("#D9C08A"), "fine", 2.0), Vector3(0.5, 5.3, -2.6), Vector3(0, 0, 90))
	cyl(o, 0.04, 0.04, 2.2, M(Color("#CDB27C")), Vector3(0.5, 4.2, -2.6))
	var bk := node(o, Vector3(0.5, 2.9, -2.6))
	cyl(bk, 0.5, 0.4, 0.8, M(WOOD, "wood", 0.8), Vector3.ZERO)
	torus(bk, 0.42, 0.55, M(STONE2, "", 1, 0.5, 0.6), Vector3(0, 0.35, 0))
	var ang := 34.0; var ridge := Vector3(0, 7.7, -2.6)
	tiles(o, 6.4, 2.6, ang, ridge, true, TERRA, TERRA2, 3); tiles(o, 6.4, 2.6, ang, ridge, false, TERRA, TERRA2, 3)
	cyl(o, 0.2, 0.2, 6.6, M(TERRA2), ridge + Vector3(0, 0.15, 0), Vector3(0, 0, 90))
	flowers(o, Vector3(2.4, 0.5, -0.4), 0.7, Color("#FFD34E"), 6, 8)

func m_scale(o0: Node3D) -> void:
	var o := node(o0, Vector3(0, 0, 1.6))
	var w := M(WOOD, "wood", 0.5)
	box(o, Vector3(7.6, 0.6, 3.0), M(WOOD3, "wood", 0.5), Vector3(0, 2.6, -1.6), Vector3.ZERO, 0.18)
	for px in [-3.3, 3.3]:
		for pz in [-2.8, -0.4]: box(o, Vector3(0.45, 2.4, 0.45), w, Vector3(px, 1.2, pz), Vector3.ZERO, 0.1)
	box(o, Vector3(6.8, 0.3, 0.3), w, Vector3(0, 0.6, -0.4), Vector3.ZERO, 0.08)
	cyl(o, 1.3, 1.5, 0.6, M(STONE2, "", 1, 0.5, 0.5), Vector3(0, 3.2, -1.6))
	var br := M(BRASS, "fine", 1.0, 0.35, 0.65)
	cyl(o, 0.28, 0.34, 3.9, br, Vector3(0, 5.3, -1.6))
	sph(o, 0.45, br, Vector3(0, 7.3, -1.6))
	for k in 3: box(o, Vector3(0.7, 0.5, 0.7), M(Color("#E7D3A6"), "fine"), Vector3(-2.6 + k * 0.8, 3.15 + (k % 2) * 0.0, -1.0), Vector3(0, k * 20, 0), 0.12)

func m_beam(o: Node3D) -> void:
	var br := M(BRASS, "fine", 1.0, 0.32, 0.7)
	box(o, Vector3(11.4, 0.42, 0.42), br, Vector3.ZERO, Vector3.ZERO, 0.18)
	sph(o, 0.62, br, Vector3.ZERO)
	for sx in [-1, 1]:
		sph(o, 0.3, br, Vector3(sx * 5.6, 0, 0))
		for dx in [-1, 1]: cyl(o, 0.035, 0.035, 2.75, M(BRASS.darkened(0.2), "", 1, 0.4, 0.6), Vector3(sx * 5.2 + dx * 0.7, -1.3, 0), Vector3(0, 0, dx * 15))
		cyl(o, 1.75, 1.2, 0.45, br, Vector3(sx * 5.2, -2.75, 0), Vector3.ZERO, 32)
		cyl(o, 1.55, 1.55, 0.05, M(BRASS.lightened(0.15), "", 1, 0.3, 0.7), Vector3(sx * 5.2, -2.5, 0), Vector3.ZERO, 32)

func m_bench(o: Node3D) -> void:
	var w := M(WOOD, "wood", 0.5)
	for px in [-3.6, 3.6]:
		for dz in [-1, 1]:
			box(o, Vector3(0.5, 3.6, 0.5), w, Vector3(px, 1.7, -1.6 + dz * 0.9), Vector3(dz * 16, 0, 0), 0.1)
		box(o, Vector3(0.6, 0.5, 2.6), w, Vector3(px, 3.3, -1.6), Vector3.ZERO, 0.12)
	box(o, Vector3(12.8, 0.9, 2.1), M(Color("#E2B57E"), "wood", 0.45), Vector3(0, 4.0, -1.6), Vector3.ZERO, 0.2)
	box(o, Vector3(1.6, 0.12, 2.2), M(Color("#F1D2A2")), Vector3(4.4, 4.48, -1.6), Vector3.ZERO, 0.03)
	for i in 5: box(o, Vector3(0.6, 0.1, 0.4), M(Color("#F0D6A8")), Vector3(-1.5 + i * 0.7, 0.06, -0.3 + (i % 2) * 0.5), Vector3(0, i * 37, 0), 0.03)
	cyl(o, 0.7, 0.7, 1.2, M(WOOD3, "wood", 0.5), Vector3(-5.6, 0.6, 0.4), Vector3.ZERO, 20)

func m_saw(o: Node3D) -> void:
	var steel := M(Color("#C9D2D8"), "", 1, 0.3, 0.75)
	var b := node(o, Vector3(0.6, 0, 0))
	prism(b, Vector3(6.2, 1.5, 0.08), steel, Vector3(0.4, 0.05, 0), Vector3(0, 0, 0)).scale = Vector3(1, 1, 1)
	box(b, Vector3(6.4, 1.1, 0.08), steel, Vector3(0.0, -0.1, 0), Vector3(0, 0, 4), 0.02)
	for i in 16: prism(b, Vector3(0.38, 0.3, 0.08), M(Color("#AEB8C0"), "", 1, 0.3, 0.75), Vector3(-3.0 + i * 0.4, -0.78, 0), Vector3(0, 0, 180))
	var h := node(o, Vector3(-3.4, 0, 0))
	box(h, Vector3(1.6, 1.9, 0.6), M(WOOD, "wood", 0.6), Vector3(0, 0, 0), Vector3.ZERO, 0.4)
	box(h, Vector3(0.7, 0.9, 0.7), M(DARK), Vector3(0.05, 0.05, 0), Vector3.ZERO, 0.3)
	for yy in [-0.5, 0.5]: sph(h, 0.12, M(BRASS, "", 1, 0.35, 0.6), Vector3(0.75, yy, 0.25))

func m_coop(o: Node3D) -> void:
	var w := M(WOOD, "wood", 0.55)
	for px in [-2.4, 2.4]:
		for pz in [-4.4, -1.4]: box(o, Vector3(0.45, 2.2, 0.45), M(WOOD2, "wood", 0.5), Vector3(px, 1.1, pz), Vector3.ZERO, 0.1)
	box(o, Vector3(6.0, 3.6, 3.8), M(Color("#E7B57A"), "wood", 0.5), Vector3(0, 3.9, -2.9), Vector3.ZERO, 0.2)
	for k in 6: box(o, Vector3(0.1, 3.4, 0.2), M(WOOD.darkened(0.1)), Vector3(-2.5 + k * 1.0, 3.9, -0.98))
	var ang := 34.0; var ridge := Vector3(0, 7.15, -2.9)
	prism(o, Vector3(3.8, 1.4, 5.8), M(Color("#E7B57A"), "wood", 0.5), Vector3(0, 6.35, -2.9), Vector3(0, 90, 0))
	tiles(o, 7.0, 2.8, ang, ridge, true, Color("#C9463A"), Color("#A83A30"), 3); tiles(o, 7.0, 2.8, ang, ridge, false, Color("#C9463A"), Color("#A83A30"), 3)
	box(o, Vector3(1.4, 1.6, 0.3), M(DARK), Vector3(0.8, 3.3, -0.9), Vector3.ZERO, 0.3)
	box(o, Vector3(1.0, 0.9, 0.3), M(CREAM), Vector3(-1.5, 4.4, -0.9), Vector3.ZERO, 0.2)
	box(o, Vector3(1.3, 0.18, 4.2), w, Vector3(0.8, 1.2, 0.9), Vector3(32, 0, 0), 0.06)
	for k in 4: box(o, Vector3(1.3, 0.12, 0.12), M(WOOD2), Vector3(0.8, 0.5 + k * 0.5, 2.3 - k * 0.8))
	for k in 6: sph(o, 0.5, M(GOLD.lightened(0.15), "fine", 2), Vector3(-2.4 + k * 0.4, 0.3, 0.4 + (k % 2) * 0.4), Vector3(1, 0.4, 1), 10)
	sph(o, 0.32, M(Color("#F7F0E2")), Vector3(-1.0, 5.6, -0.8), Vector3(1, 1.25, 1), 12)

func chick(o: Node3D, blink := false, peck := false) -> void:
	var wh := M(Color("#FBF7F0"), "fine", 1.2)
	var body := node(o, Vector3(0, 0, -0.4), Vector3(18 if peck else 0, 0, 0))
	sph(body, 1.0, wh, Vector3(0, 1.3, 0), Vector3(1.0, 0.9, 1.1))
	sph(body, 0.55, wh, Vector3(0.1, 1.7, -0.9), Vector3(0.7, 1.3, 0.7))
	for sx in [-1, 1]: sph(body, 0.5, M(Color("#EDE4D3"), "fine", 1.2), Vector3(sx * 0.82, 1.3, -0.05), Vector3(0.35, 0.7, 1.0))
	var hp := Vector3(0, 2.5, 0.45) if not peck else Vector3(0, 1.45, 1.25)
	var head := node(body, hp)
	sph(head, 0.55, wh, Vector3.ZERO)
	for k in 3: sph(head, 0.2, M(Color("#E8483A")), Vector3(0, 0.55, -0.15 + k * 0.17), Vector3(0.6, 1, 1), 12)
	sph(head, 0.16, M(Color("#E8483A")), Vector3(0, -0.4, 0.38), Vector3(0.7, 1.2, 0.7), 12)
	cyl(head, 0.0, 0.2, 0.45, M(Color("#F5B52E")), Vector3(0, -0.05, 0.68), Vector3(90, 0, 0), 12)
	for sx in [-1, 1]:
		if blink: box(head, Vector3(0.22, 0.05, 0.05), M(DARK), Vector3(sx * 0.3, 0.12, 0.45), Vector3(0, sx * 25, 0), 0.02)
		else:
			sph(head, 0.1, M(DARK, "", 1, 0.3), Vector3(sx * 0.3, 0.12, 0.44), Vector3.ONE, 10)
			sph(head, 0.035, M(Color.WHITE, "", 1, 0.3), Vector3(sx * 0.3 + 0.03, 0.16, 0.53), Vector3.ONE, 8)
	for sx in [-1, 1]:
		cyl(o, 0.08, 0.08, 0.6, M(Color("#F5B52E")), Vector3(sx * 0.35, 0.3, -0.4))
		box(o, Vector3(0.45, 0.08, 0.4), M(Color("#F5B52E")), Vector3(sx * 0.35, 0.04, -0.25), Vector3.ZERO, 0.03)

func m_chick(o: Node3D) -> void: chick(o)
func m_chick_blink(o: Node3D) -> void: chick(o, true)
func m_chick_peck(o: Node3D) -> void: chick(o, false, true)

func frond(p: Node3D, yaw: float, droop: float, L := 6.0, col := LEAF) -> void:
	var f := node(p, Vector3.ZERO, Vector3(0, yaw, 0))
	var n := 9; var pos := Vector3.ZERO; var ang := 18.0
	for i in n:
		var t := float(i) / n
		var a := ang - droop * t * t * 1.4
		var d := Vector3(0, sin(deg_to_rad(a)), cos(deg_to_rad(a)))
		var seg := L / n
		box(f, Vector3(0.12, 0.12, seg * 1.1), M(LEAF2), pos + d * seg * 0.5, Vector3(-a, 0, 0), 0.04)
		var lw := 1.0 * sin(PI * (0.15 + t * 0.85)) + 0.25
		for sx in [-1, 1]:
			box(f, Vector3(lw, 0.06, seg * 0.8), M(col.lerp(LEAF2, t * 0.5), "fine", 1.0), pos + d * seg * 0.5 + Vector3(sx * lw * 0.45, -0.08 - lw * 0.15, 0), Vector3(-a, 0, sx * -22), 0.03)
		pos += d * seg

func m_palm(o: Node3D) -> void:
	var tr := M(Color("#A87A4C"), "stone", 1.1)
	var pos := Vector3(0, 0, -0.5); var lean := 0.0
	for i in 12:
		lean = i * 0.7
		var seg := node(o, pos, Vector3(0, 0, -lean))
		cyl(seg, 0.62 - i * 0.02, 0.7 - i * 0.02, 1.15, tr if i % 2 == 0 else M(Color("#9A6C40"), "stone", 1.1), Vector3(0, 0.55, 0), Vector3.ZERO, 16)
		pos += Vector3(sin(deg_to_rad(lean)), cos(deg_to_rad(lean)), 0) * 1.05
	var crown := node(o, pos + Vector3(0, 0.2, 0))
	sph(crown, 0.9, M(Color("#7C5A34"), "fine"), Vector3.ZERO, Vector3(1, 0.7, 1))
	var k := 0
	for yaw in [0, 40, 80, 125, 165, 205, 245, 290, 330]:
		frond(crown, yaw, 70.0 + (k % 3) * 18, 6.6 - (k % 2) * 0.6, LEAF.lerp(Color("#7CC24F"), (k % 3) * 0.3)); k += 1
	for yaw in [20, 150, 270]: frond(crown, yaw, 15.0, 4.2, Color("#8AD05A"))
	for c in [Vector3(0.7, -0.9, 0.6), Vector3(-0.8, -0.85, 0.3), Vector3(0.1, -0.95, -0.8)]:
		for j in 10: sph(crown, 0.2, M(GOLD.lerp(Color("#E08A2A"), (j % 3) * 0.3), "", 1, 0.5), c + Vector3((j % 3 - 1) * 0.22, -(j / 3) * 0.24, (j % 2) * 0.18), Vector3.ONE, 10)

func villager(o: Node3D, robe: Color, kind: int) -> void:
	var skin := M(Color("#D9A27A"), "", 1, 0.7)
	var rb := M(robe, "fine", 0.8)
	cyl(o, 1.0, 1.55, 3.6, rb, Vector3(0, 1.8, -0.6), Vector3.ZERO, 28)
	sph(o, 1.08, rb, Vector3(0, 3.7, -0.6), Vector3(1.05, 0.75, 0.95))
	for sx in [-1, 1]:
		var arm := node(o, Vector3(sx * 1.15, 3.85, -0.6), Vector3(0, 0, sx * 18))
		cyl(arm, 0.3, 0.36, 2.0, rb, Vector3(0, -0.95, 0.1), Vector3.ZERO, 14)
		sph(arm, 0.3, skin, Vector3(0, -2.05, 0.15), Vector3.ONE, 14)
	var hd := node(o, Vector3(0, 5.3, -0.4))
	sph(hd, 1.15, skin, Vector3.ZERO)
	for sx in [-1, 1]:
		sph(hd, 0.14, M(DARK, "", 1, 0.3), Vector3(sx * 0.42, 0.05, 1.03), Vector3(1, 1.2, 0.6), 10)
		sph(hd, 0.045, M(Color.WHITE, "", 1, 0.3), Vector3(sx * 0.42 + 0.05, 0.12, 1.11), Vector3.ONE, 8)
		sph(hd, 0.2, M(Color("#F19C8C"), "", 1, 0.8), Vector3(sx * 0.68, -0.32, 0.88), Vector3(1, 0.6, 0.4), 10)
	torus(hd, 0.16, 0.24, M(Color("#8C4A32")), Vector3(0, -0.45, 1.02), Vector3(80, 0, 0)).scale = Vector3(1, 1, 0.4)
	if kind == 0:   # أم سعد: teal hijab and abaya with a gold trim
		sph(hd, 1.32, M(TEAL2, "fine", 0.8), Vector3(0, 0.12, -0.18), Vector3(1.0, 1.02, 0.95))
		box(hd, Vector3(2.1, 1.4, 0.4), M(TEAL2, "fine", 0.8), Vector3(0, -1.05, 0.2), Vector3(10, 0, 0), 0.3)
		torus(o, 1.38, 1.6, M(GOLD), Vector3(0, 0.25, -0.6))
		var bas := node(o, Vector3(1.6, 1.4, 0.2))
		cyl(bas, 0.75, 0.55, 0.7, M(WOOD3, "wood", 1.0), Vector3.ZERO)
		for j in 4: sph(bas, 0.25, M(Color("#E5483A")), Vector3((j % 2 - 0.5) * 0.4, 0.45, (j / 2 - 0.5) * 0.4), Vector3.ONE, 10)
	elif kind == 1: # أبو فهد: shemagh with an agal, magenta bisht over a white thobe
		box(o, Vector3(1.0, 3.2, 0.3), M(Color("#FAF7F0")), Vector3(0, 2.0, 0.85), Vector3(-6, 0, 0), 0.12)
		sph(hd, 1.28, M(Color("#F7F2EA"), "fine", 1.0), Vector3(0, 0.25, -0.2), Vector3(1.04, 0.95, 1.0))
		for k in 8: box(hd, Vector3(0.06, 0.06, 1.5), M(Color("#D23B3B")), Vector3(-1.0 + k * 0.28, 0.9, -0.3), Vector3(0, 0, 0), 0.02)
		torus(hd, 0.95, 1.2, M(DARK.darkened(0.3)), Vector3(0, 0.85, -0.1), Vector3(-12, 0, 0))
		for sx in [-1, 1]: box(hd, Vector3(0.7, 2.2, 0.6), M(Color("#F7F2EA"), "fine"), Vector3(sx * 1.05, -0.9, -0.2), Vector3(0, 0, sx * -8), 0.25)
		box(hd, Vector3(1.3, 0.35, 0.35), M(Color("#5A3A28")), Vector3(0, -0.75, 0.98), Vector3.ZERO, 0.15)
	elif kind == 9: pass
	else:           # نورة: blue dress, dark hair with a yellow bow, carries a notebook
		sph(hd, 1.22, M(Color("#3B2418"), "fine"), Vector3(0, 0.22, -0.22), Vector3(1.03, 1.0, 0.95))
		sph(hd, 0.55, M(Color("#3B2418")), Vector3(0, 0.25, -1.25))
		for sx in [-1, 1]: sph(hd, 0.36, M(Color("#FFD24A")), Vector3(sx * 0.4, 1.15, -0.5), Vector3(1.2, 0.8, 0.7), 12)
		box(o, Vector3(1.1, 1.4, 0.25), M(Color("#F0735A")), Vector3(0.9, 2.2, 0.75), Vector3(0, -20, 0), 0.08)

func m_v0(o: Node3D) -> void: villager(o, Color("#2E8C7A"), 0)
func m_v1(o: Node3D) -> void: villager(o, Color("#B5468B"), 1)
func m_v2(o: Node3D) -> void: villager(o, Color("#3B6FB6"), 2)

func m_bush(o: Node3D) -> void:
	lumpy(o, 2.2, M(LEAF, "fine", 0.7), Vector3(0, 1.6, -1.6), Vector3(1.3, 0.85, 0.9), 0.28, 2)
	lumpy(o, 1.6, M(LEAF.lightened(0.08), "fine", 0.7), Vector3(-1.4, 1.2, -0.9), Vector3(1, 0.85, 0.9), 0.3, 3)
	lumpy(o, 1.5, M(LEAF2.lightened(0.1), "fine", 0.7), Vector3(1.6, 1.1, -0.9), Vector3(1, 0.85, 0.9), 0.3, 5)
	var rng := RandomNumberGenerator.new(); rng.seed = 6
	for i in 14:
		var a := rng.randf_range(-2.6, 2.6)
		sph(o, 0.22, M(Color("#FF8FB1") if i % 3 else Color("#FFF4F7"), "", 1, 0.6), Vector3(a, 1.2 + rng.randf() * 1.6, -0.2 - rng.randf() * 0.6), Vector3.ONE, 10)

func m_rock(o: Node3D) -> void:
	lumpy(o, 1.5, M(Color("#BDB3A2"), "stone", 0.6), Vector3(0, 0.6, -1.2), Vector3(1.2, 0.62, 0.9), 0.28, 14, 10, true)
	lumpy(o, 0.7, M(Color("#A79C8A"), "stone", 0.6), Vector3(1.3, 0.3, -0.5), Vector3(1.2, 0.7, 1.0), 0.3, 15, 8, true)
	lumpy(o, 0.35, M(LEAF, "fine"), Vector3(-1.2, 0.3, -0.4), Vector3(1, 0.7, 1), 0.3, 16)

func m_pot(o: Node3D) -> void:
	var n := node(o, Vector3(0, 0, -1.0), Vector3.ZERO, Vector3(1.6, 1.6, 1.6))
	cyl(n, 0.85, 0.55, 1.6, M(TERRA3, "fine", 0.7), Vector3(0, 0.8, 0))
	torus(n, 0.72, 0.98, M(TERRA, "fine", 0.7), Vector3(0, 1.6, 0))
	box(n, Vector3(1.5, 0.1, 0.1), M(CREAM), Vector3(0, 1.05, 0.72), Vector3.ZERO, 0.04)
	flowers(n, Vector3(0, 2.05, 0), 0.75, Color("#F2667C"), 7, 4)

func m_crate(o: Node3D) -> void:
	var n := node(o, Vector3(0, 0, -1.4))
	box(n, Vector3(3.4, 2.2, 2.6), M(WOOD3, "wood", 0.6), Vector3(0, 1.1, 0), Vector3.ZERO, 0.18)
	for yy in [0.45, 1.75]: box(n, Vector3(3.5, 0.32, 2.7), M(WOOD, "wood", 0.6), Vector3(0, yy, 0), Vector3.ZERO, 0.08)
	box(n, Vector3(1.4, 0.9, 0.1), M(CREAM), Vector3(0, 1.1, 1.32), Vector3.ZERO, 0.05)
	for j in 6: sph(n, 0.42, M([Color("#F59B2B"), Color("#E5483A"), Color("#8CC63F")][j % 3], "", 1, 0.55), Vector3(-1.0 + (j % 3) * 1.0, 2.4, -0.5 + (j / 3) * 0.9), Vector3.ONE, 12)

# ---------------------------------------------------------------- island ground (exact game projection)
# The game draws the island as an ellipse cx 600, cy 470, rx 545, ry 255 with a 70-unit cliff, i.e. a ground circle
# of radius 54.5 m seen from a 28° (asin 255/545) camera. The image covers GROUND_RECT = [30,190,1140,640].
const ISL_PITCH := 27.9
func ctex(seed: int, freq: float, cols: Array, offs: Array) -> NoiseTexture2D:
	var n := FastNoiseLite.new(); n.seed = seed; n.frequency = freq; n.noise_type = FastNoiseLite.TYPE_SIMPLEX_SMOOTH
	n.fractal_octaves = 4
	var g := Gradient.new(); g.offsets = PackedFloat32Array(offs); g.colors = PackedColorArray(cols)
	var t := NoiseTexture2D.new(); t.width = 1024; t.height = 1024; t.seamless = true; t.noise = n; t.color_ramp = g
	return t

func rad_at(a: float, n: FastNoiseLite, base: float, amp: float) -> float:
	return base * (1.0 + amp * n.get_noise_2d(cos(a) * 40.0, sin(a) * 40.0))

func ring_mesh(rin: Callable, y0: float, y1: float, seg: int, col0: Color, col1: Color, out0 := 0.0, out1 := 0.0) -> ArrayMesh:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in seg:
		var a0 := TAU * i / seg; var a1 := TAU * (i + 1) / seg
		var r00: float = rin.call(a0) + out0; var r01: float = rin.call(a0) + out1
		var r10: float = rin.call(a1) + out0; var r11: float = rin.call(a1) + out1
		var p00 := Vector3(cos(a0) * r00, y0, sin(a0) * r00); var p01 := Vector3(cos(a0) * r01, y1, sin(a0) * r01)
		var p10 := Vector3(cos(a1) * r10, y0, sin(a1) * r10); var p11 := Vector3(cos(a1) * r11, y1, sin(a1) * r11)
		for v in [[p00, col0], [p11, col1], [p10, col0], [p00, col0], [p01, col1], [p11, col1]]:
			st.set_color(v[1]); st.add_vertex(v[0])
	st.generate_normals(); return st.commit()

func disc_mesh(rfn: Callable, y: float, seg: int, rings: int, colfn: Callable) -> ArrayMesh:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in seg:
		var a0 := TAU * i / seg; var a1 := TAU * (i + 1) / seg
		var R0: float = rfn.call(a0); var R1: float = rfn.call(a1)
		for k in rings:
			var t0 := float(k) / rings; var t1 := float(k + 1) / rings
			var q := [Vector3(cos(a0) * R0 * t0, y, sin(a0) * R0 * t0), Vector3(cos(a1) * R1 * t0, y, sin(a1) * R1 * t0),
				Vector3(cos(a1) * R1 * t1, y, sin(a1) * R1 * t1), Vector3(cos(a0) * R0 * t1, y, sin(a0) * R0 * t1)]
			for idx in [0, 2, 1, 0, 3, 2]:
				st.set_normal(Vector3.UP); st.set_color(colfn.call(q[idx])); st.add_vertex(q[idx])
	return st.commit()

func render_island() -> void:
	for c in holder.get_children(): c.free()
	var o := Node3D.new(); holder.add_child(o)
	var R := 54.5; var CH := 70.0 / 10.0 / cos(deg_to_rad(ISL_PITCH))
	var en := FastNoiseLite.new(); en.seed = 21; en.frequency = 0.06
	var redge := func(a: float) -> float: return rad_at(a, en, R, 0.012)
	var big := FastNoiseLite.new(); big.seed = 5; big.frequency = 0.035
	# grass top: painterly patches (texture) lit by a soft sunny gradient (vertex colour)
	var gtex := ctex(8, 0.010, [Color("#4F9535"), Color("#68AD42"), Color("#80C150"), Color("#9ACF5E")], [0.0, 0.35, 0.65, 1.0])
	await gtex.changed
	var gm := StandardMaterial3D.new(); gm.albedo_texture = gtex; gm.uv1_triplanar = true; gm.uv1_scale = Vector3(0.012, 0.012, 0.012)
	gm.vertex_color_use_as_albedo = true; gm.vertex_color_is_srgb = true; gm.roughness = 0.95; gm.diffuse_mode = BaseMaterial3D.DIFFUSE_LAMBERT_WRAP
	gm.detail_enabled = true; gm.detail_albedo = T.fine; gm.detail_blend_mode = BaseMaterial3D.BLEND_MODE_MUL
	var colfn := func(p: Vector3) -> Color:
		var d := Vector2(p.x + 14.0, p.z + 10.0).length() / R
		var k := clampf(1.08 - d * 0.26 + big.get_noise_2d(p.x, p.z) * 0.09, 0.74, 1.1)
		return Color(k, k, k * 0.97)
	put(o, disc_mesh(redge, 0.0, 240, 30, colfn), gm, Vector3.ZERO)
	# rounded grass lip over the cliff
	var lipm := StandardMaterial3D.new(); lipm.vertex_color_use_as_albedo = true; lipm.vertex_color_is_srgb = true; lipm.roughness = 0.95; lipm.diffuse_mode = BaseMaterial3D.DIFFUSE_LAMBERT_WRAP
	lipm.albedo_texture = T.fine; lipm.uv1_triplanar = true; lipm.uv1_scale = Vector3(0.3, 0.3, 0.3)
	put(o, ring_mesh(redge, 0.02, -0.55, 240, Color("#7DB84A"), Color("#5E9638"), 0.0, 0.35), lipm, Vector3.ZERO)
	put(o, ring_mesh(redge, -0.55, -1.0, 240, Color("#5E9638"), Color("#4C7E2E"), 0.35, 0.15), lipm, Vector3.ZERO)
	# earthy cliff in soft strata
	var cm := StandardMaterial3D.new(); cm.vertex_color_use_as_albedo = true; cm.vertex_color_is_srgb = true; cm.roughness = 0.95; cm.diffuse_mode = BaseMaterial3D.DIFFUSE_LAMBERT_WRAP
	cm.albedo_texture = T.stone; cm.uv1_triplanar = true; cm.uv1_scale = Vector3(0.09, 0.09, 0.09)
	var strata := [Color("#D7A26A"), Color("#C68D55"), Color("#B97E48"), Color("#A9703F"), Color("#96623A"), Color("#865634")]
	var y := -0.9; var hh := (CH - 0.9) / strata.size()
	for i in strata.size():
		var sn := FastNoiseLite.new(); sn.seed = 40 + i; sn.frequency = 0.09
		var rl := func(a: float) -> float: return rad_at(a, en, R, 0.012) + 0.12 + sn.get_noise_1d(a * 60.0) * 0.32 + i * 0.12
		put(o, ring_mesh(rl, y, y - hh * 0.55, 240, strata[i].lightened(0.06), strata[i], 0.0, 0.18), cm, Vector3.ZERO)
		put(o, ring_mesh(rl, y - hh * 0.55, y - hh - 0.02, 240, strata[i], strata[i].darkened(0.08), 0.18, 0.0), cm, Vector3.ZERO)
		y -= hh
	# boulders and pebbles at the cliff foot, sand beach, shallows, foam
	var rng := RandomNumberGenerator.new(); rng.seed = 77
	for i in 46:
		var a := rng.randf_range(0.05, PI - 0.05)
		var rr: float = redge.call(a) + rng.randf_range(0.4, 1.8); var s := rng.randf_range(0.5, 1.6)
		var col: Color = [Color("#B9A78E"), Color("#A49279"), Color("#C9B79C")][i % 3]
		lumpy(o, s, M(col, "stone", 0.5), Vector3(cos(a) * rr, -CH + s * 0.35, sin(a) * rr), Vector3(1.2, 0.7, 1.0), 0.25, 100 + i, 9, true)
	var sandm := StandardMaterial3D.new(); sandm.vertex_color_use_as_albedo = true; sandm.vertex_color_is_srgb = true; sandm.roughness = 1.0; sandm.diffuse_mode = BaseMaterial3D.DIFFUSE_LAMBERT_WRAP
	sandm.albedo_texture = T.fine; sandm.uv1_triplanar = true; sandm.uv1_scale = Vector3(0.5, 0.5, 0.5)
	var bn := FastNoiseLite.new(); bn.seed = 9; bn.frequency = 0.05
	var rsand := func(a: float) -> float: return R + 1.6 + 1.0 * (0.5 + 0.5 * bn.get_noise_1d(a * 80.0))
	put(o, disc_mesh(rsand, -CH - 0.02, 240, 4, func(p): return Color("#F1D49B")), sandm, Vector3.ZERO)
	put(o, ring_mesh(rsand, -CH - 0.02, -CH - 0.3, 240, Color("#E5C285"), Color("#D9B274"), 0.0, 0.5), sandm, Vector3.ZERO)
	var wm := StandardMaterial3D.new(); wm.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA; wm.vertex_color_use_as_albedo = true; wm.vertex_color_is_srgb = true
	wm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; wm.cull_mode = BaseMaterial3D.CULL_DISABLED
	var rsh := func(a: float) -> float: return R + 3.6 + 1.2 * (0.5 + 0.5 * bn.get_noise_1d(a * 50.0 + 3.0))
	put(o, ring_mesh(rsand, -CH - 0.25, -CH - 0.25, 240, Color(0.62, 0.92, 0.92, 0.0), Color(0.62, 0.92, 0.92, 0.0)), wm, Vector3.ZERO)
	var shal := SurfaceTool.new(); shal.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in 240:
		var a0 := TAU * i / 240.0; var a1 := TAU * (i + 1) / 240.0
		var q := [[Vector3(cos(a0), 0, sin(a0)) * (rsand.call(a0) - 0.2), Color(0.66, 0.94, 0.93, 0.85)], [Vector3(cos(a1), 0, sin(a1)) * (rsand.call(a1) - 0.2), Color(0.66, 0.94, 0.93, 0.85)],
			[Vector3(cos(a1), 0, sin(a1)) * rsh.call(a1), Color(0.45, 0.85, 0.88, 0.0)], [Vector3(cos(a0), 0, sin(a0)) * rsh.call(a0), Color(0.45, 0.85, 0.88, 0.0)]]
		for idx in [0, 1, 2, 0, 2, 3]: shal.set_color(q[idx][1]); shal.add_vertex(q[idx][0] + Vector3(0, -CH - 0.3, 0))
	put(o, shal.commit(), wm, Vector3.ZERO)
	var foam := SurfaceTool.new(); foam.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in 240:
		var a0 := TAU * i / 240.0; var a1 := TAU * (i + 1) / 240.0
		var w0 := 0.35 + 0.35 * (0.5 + 0.5 * bn.get_noise_1d(a0 * 140.0)); var w1 := 0.35 + 0.35 * (0.5 + 0.5 * bn.get_noise_1d(a1 * 140.0))
		var r0: float = rsand.call(a0) + 0.1; var r1: float = rsand.call(a1) + 0.1
		var q := [[Vector3(cos(a0), 0, sin(a0)) * r0, Color(1, 1, 1, 0.95)], [Vector3(cos(a1), 0, sin(a1)) * r1, Color(1, 1, 1, 0.95)],
			[Vector3(cos(a1), 0, sin(a1)) * (r1 + w1), Color(1, 1, 1, 0.0)], [Vector3(cos(a0), 0, sin(a0)) * (r0 + w0), Color(1, 1, 1, 0.0)]]
		for idx in [0, 1, 2, 0, 2, 3]: foam.set_color(q[idx][1]); foam.add_vertex(q[idx][0] + Vector3(0, -CH - 0.22, 0))
	put(o, foam.commit(), wm, Vector3.ZERO)
	# grass tufts and wildflowers (instanced)
	var tuft := CylinderMesh.new(); tuft.top_radius = 0.0; tuft.bottom_radius = 0.16; tuft.height = 0.55; tuft.radial_segments = 5; tuft.rings = 1
	var tm := StandardMaterial3D.new(); tm.vertex_color_use_as_albedo = true; tm.vertex_color_is_srgb = true; tm.roughness = 1.0; tm.diffuse_mode = BaseMaterial3D.DIFFUSE_LAMBERT_WRAP
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_colors = true; mm.mesh = tuft
	var N := 14000; mm.instance_count = N
	var gcols := [Color("#4E8F33"), Color("#64A93F"), Color("#78BC4B"), Color("#8FCB58"), Color("#5A9C38")]
	for i in N:
		var a := rng.randf() * TAU; var rr := sqrt(rng.randf()) * (R - 0.8)
		var s := rng.randf_range(0.6, 1.3)
		var tr := Transform3D(Basis().rotated(Vector3(rng.randf_range(-1, 1), 0, rng.randf_range(-1, 1)).normalized(), rng.randf_range(0.0, 0.35)).scaled(Vector3(s, s * rng.randf_range(0.8, 1.4), s)), Vector3(cos(a) * rr, 0.2 * s, sin(a) * rr))
		mm.set_instance_transform(i, tr); mm.set_instance_color(i, gcols[rng.randi() % gcols.size()])
	var mmi := MultiMeshInstance3D.new(); mmi.multimesh = mm; mmi.material_override = tm; o.add_child(mmi)
	var fl := SphereMesh.new(); fl.radius = 0.16; fl.height = 0.26; fl.radial_segments = 8; fl.rings = 4
	var fm := MultiMesh.new(); fm.transform_format = MultiMesh.TRANSFORM_3D; fm.use_colors = true; fm.mesh = fl
	var NF := 900; fm.instance_count = NF
	var fcols := [Color("#FFFFFF"), Color("#FFE066"), Color("#FF9EBB"), Color("#FFFFFF"), Color("#C9A6FF")]
	for i in NF:
		var ca := rng.randf() * TAU; var cr := sqrt(rng.randf()) * (R - 3.0)
		var a := ca + rng.randf_range(-0.05, 0.05); var rr := cr
		fm.set_instance_transform(i, Transform3D(Basis(), Vector3(cos(a) * rr, 0.22, sin(a) * rr)))
		fm.set_instance_color(i, fcols[i % fcols.size()])
	var fmi := MultiMeshInstance3D.new(); fmi.multimesh = fm; fmi.material_override = tm; o.add_child(fmi)
	# frame: the island centre (0,0,0) sits at screen (600,470); the image centre is screen (600,510)
	cam.rotation_degrees = Vector3(-ISL_PITCH, 0, 0)
	await process_frame
	var U := cam.global_transform.basis.y; var F := -cam.global_transform.basis.z
	var SS := 4.0
	vp.size = Vector2i(int(1140 * SS), int(640 * SS)); cam.size = 64.0
	cam.global_position = U * (-4.0) - F * 200.0
	for i in 5: await process_frame
	await RenderingServer.frame_post_draw
	vp.get_texture().get_image().save_png(OUT + "island.png")
	var c0 := cam.unproject_position(Vector3.ZERO)
	meta["island"] = {"w": vp.size.x, "h": vp.size.y, "ox": c0.x, "oy": c0.y, "ss": SS}
	print("rendered island ", vp.size, " centre ", c0)

# ---------------------------------------------------------------- Hay Day-style look test (isometric 45°)
func tree(p: Node3D, pos: Vector3, s := 1.0, fruit := true, seed := 1) -> void:
	var n := node(p, pos, Vector3(0, seed * 37, 0), Vector3(s, s, s))
	cyl(n, 0.35, 0.55, 3.2, M(Color("#8A5A34"), "wood", 0.8), Vector3(0, 1.6, 0), Vector3.ZERO, 14)
	var rng := RandomNumberGenerator.new(); rng.seed = seed
	var greens := [Color("#4FA83A"), Color("#62B944"), Color("#76C84E"), Color("#3F9533")]
	for i in 6:
		var a := i * 1.05 + rng.randf(); var rr := 0.0 if i == 0 else 1.5
		lumpy(n, 1.9 - (0.0 if i == 0 else 0.4), M(greens[i % 4], "fine", 0.7), Vector3(cos(a) * rr, 4.6 + (0.9 if i == 0 else rng.randf_range(-0.3, 0.5)), sin(a) * rr), Vector3(1, 0.9, 1), 0.22, seed * 10 + i, 18)
	if fruit:
		for i in 12:
			var a := rng.randf() * TAU; var h := rng.randf_range(3.6, 6.2)
			sph(n, 0.22, M(Color("#E8322E"), "", 1, 0.4), Vector3(cos(a) * 2.2, h, sin(a) * 2.2), Vector3.ONE, 10)

func pine(p: Node3D, pos: Vector3, s := 1.0) -> void:
	var n := node(p, pos, Vector3.ZERO, Vector3(s, s, s))
	cyl(n, 0.25, 0.35, 1.6, M(Color("#7A4E2C")), Vector3(0, 0.8, 0), Vector3.ZERO, 10)
	for i in 4: cyl(n, 0.1, 2.3 - i * 0.45, 2.2, M(Color("#1F8A3A").lightened(i * 0.06), "fine", 0.8), Vector3(0, 2.2 + i * 1.25, 0), Vector3.ZERO, 14)

func picket(p: Node3D, a: Vector3, b: Vector3) -> void:
	var d := b - a; var L := d.length(); var yaw := rad_to_deg(atan2(d.x, d.z))
	var n := node(p, a, Vector3(0, yaw, 0)); var wh := M(Color("#FBFAF5"), "fine", 0.8)
	var k := int(L / 0.55)
	for i in k + 1:
		box(n, Vector3(0.28, 1.3, 0.1), wh, Vector3(0, 0.65, i * L / k), Vector3(0, 90, 0), 0.05)
		prism(n, Vector3(0.28, 0.25, 0.1), wh, Vector3(0, 1.42, i * L / k), Vector3(0, 90, 0))
	for yy in [0.45, 1.0]: box(n, Vector3(0.08, 0.14, L), wh, Vector3(0.08, yy, L / 2), Vector3.ZERO, 0.03)

func stones(p: Node3D, a: Vector3, b: Vector3, w := 1.6, seed := 3) -> void:
	var rng := RandomNumberGenerator.new(); rng.seed = seed
	var d := b - a; var L := d.length(); var side := Vector3(-d.z, 0, d.x).normalized()
	var n := int(L * 2.2)
	for i in n:
		var t := (i + rng.randf()) / n; var off := rng.randf_range(-w / 2, w / 2)
		var col: Color = [Color("#D8D2C4"), Color("#C7BFAE"), Color("#E6E0D2")][i % 3]
		box(p, Vector3(rng.randf_range(0.6, 0.95), 0.22, rng.randf_range(0.5, 0.75)), M(col, "fine", 1.0), a + d * t + side * off + Vector3(0, 0.1, 0), Vector3(0, rng.randf() * 90, 0), 0.06)

func crops(p: Node3D, pos: Vector3, col: Color, seed: int) -> void:
	var kind := seed % 3
	var rng := RandomNumberGenerator.new(); rng.seed = seed
	for ix in 4:
		for iz in 5:
			var q := pos + Vector3(-3.3 + ix * 2.2, 0.6, -1.5 - iz * 2.1)
			if kind == 0:     # wheat: a golden bunch of chunky ears
				for k in 5:
					var a := k * 1.26; var o2 := Vector3(cos(a) * 0.32, 0, sin(a) * 0.32)
					cyl(p, 0.05, 0.08, 1.6, M(Color("#C9A034")), q + o2 + Vector3(0, 0.8, 0), Vector3(cos(a) * 8, 0, sin(a) * 8), 6)
					sph(p, 0.22, M(Color("#F4C542"), "fine", 1.5), q + o2 * 1.3 + Vector3(0, 1.75, 0), Vector3(0.8, 1.9, 0.8), 10)
			elif kind == 1:   # cabbage heads
				lumpy(p, 0.75, M(Color("#7CC444"), "fine", 1.2), q + Vector3(0, 0.45, 0), Vector3(1, 0.8, 1), 0.3, seed * 50 + ix * 5 + iz, 16)
				for k in 4: sph(p, 0.5, M(Color("#5FAE36")), q + Vector3(cos(k * 1.57) * 0.55, 0.25, sin(k * 1.57) * 0.55), Vector3(1.1, 0.35, 0.8), 10)
			else:             # tomato plants
				lumpy(p, 0.7, M(Color("#4E9E34"), "fine", 1.2), q + Vector3(0, 0.9, 0), Vector3(1, 1.2, 1), 0.35, seed * 70 + ix * 5 + iz, 14)
				for k in 4: sph(p, 0.22, M(Color("#E8322E"), "", 1, 0.35), q + Vector3(rng.randf_range(-0.5, 0.5), rng.randf_range(0.6, 1.4), 0.45 + rng.randf() * 0.2), Vector3.ONE, 10)

func render_scene() -> void:
	for c in holder.get_children(): c.free()
	var o := Node3D.new(); holder.add_child(o)
	var gtex := ctex(12, 0.02, [Color("#4E9E2E"), Color("#62B33A"), Color("#74C243"), Color("#86CE4C")], [0.0, 0.4, 0.7, 1.0])
	await gtex.changed
	var gm := StandardMaterial3D.new(); gm.albedo_texture = gtex; gm.uv1_triplanar = true; gm.uv1_scale = Vector3(0.03, 0.03, 0.03); gm.roughness = 1.0
	gm.detail_enabled = true; gm.detail_albedo = T.fine; gm.detail_blend_mode = BaseMaterial3D.BLEND_MODE_MUL
	var g := BoxMesh.new(); g.size = Vector3(90, 0.2, 90); put(o, g, gm, Vector3(0, -0.1, 0))
	# fields
	for ix in 3:
		for iz in 2:
			var bp := Vector3(-14 + ix * 11.2, 0, 6 + iz * 12.8)
			var b := node(o, bp); m_bed(b)
			if (ix + iz) % 3 != 2: crops(o, bp, [Color("#F2C23C"), Color("#8CC63F"), Color("#E5483A")][(ix + iz) % 3], ix * 7 + iz)
	# farmhouse, coop, well
	var h := node(o, Vector3(-6, 0, -12)); m_barn(h)
	var cp := node(o, Vector3(12, 0, -8)); m_coop(cp)
	for k in 4: chick(node(o, Vector3(9 + k * 1.6, 0, -2.5 + (k % 2) * 1.5), Vector3(0, k * 70, 0), Vector3(0.6, 0.6, 0.6)))
	var w := node(o, Vector3(18, 0, 6)); m_well(w)
	# fences, paths, hedges
	picket(o, Vector3(6, 0, -12), Vector3(20, 0, -12)); picket(o, Vector3(20, 0, -12), Vector3(20, 0, 0)); picket(o, Vector3(6, 0, 0), Vector3(20, 0, 0))
	picket(o, Vector3(-20, 0, 21), Vector3(14, 0, 21))
	stones(o, Vector3(-3, 0, -5), Vector3(-3, 0, 22), 2.0, 3); stones(o, Vector3(-3, 0, 1.5), Vector3(24, 0, 1.5), 1.8, 4)
	for i in 6: box(o, Vector3(3.6, 1.3, 1.3), M(Color("#4E9E38"), "fine", 0.8), Vector3(-26 + i * 3.7, 0.65, -4), Vector3.ZERO, 0.55)
	# trees, palms, bushes, flowers, rocks
	var rng := RandomNumberGenerator.new(); rng.seed = 5
	for i in 9: tree(o, Vector3(-30 + i * 3.5 + rng.randf() * 2, 0, -24 - rng.randf() * 6), rng.randf_range(0.9, 1.3), i % 3 == 0, i + 1)
	for i in 6: pine(o, Vector3(26 + rng.randf() * 6, 0, -22 + i * 5), rng.randf_range(0.9, 1.3))
	tree(o, Vector3(-22, 0, -8), 1.2, true, 22); tree(o, Vector3(24, 0, 14), 1.1, true, 23)
	var pl := node(o, Vector3(-24, 0, 12), Vector3(0, 30, 0), Vector3(0.75, 0.75, 0.75)); m_palm(pl)
	var pl2 := node(o, Vector3(4, 0, -20), Vector3(0, 100, 0), Vector3(0.7, 0.7, 0.7)); m_palm(pl2)
	for i in 10: flowers(o, Vector3(-28 + i * 5.5, 0.4, 24 + rng.randf() * 3), 0.7, [Color("#F2667C"), Color("#FFD34E"), Color("#FFFFFF")][i % 3], 7, 50 + i)
	for i in 5: lumpy(o, 0.8, M(Color("#D9D4CA"), "stone", 0.6), Vector3(-26 + i * 12, 0.3, 28 - (i % 2) * 2), Vector3(1.2, 0.7, 1), 0.25, 70 + i, 9, true)
	var pt := node(o, Vector3(-9, 0, -4)); m_pot(pt)
	# fill the ground the way Hay Day does: no empty grass
	for i in 26:
		var q := Vector3(rng.randf_range(-34, 34), 0, rng.randf_range(-30, 32))
		if abs(q.x + 3) < 20 and q.z > -2 and q.z < 22: continue
		if q.x > 4 and q.x < 22 and q.z < 2 and q.z > -14: continue
		match i % 5:
			0: tree(o, q, rng.randf_range(0.8, 1.2), i % 2 == 0, 100 + i)
			1: pine(o, q, rng.randf_range(0.8, 1.2))
			2: lumpy(o, 1.2, M(Color("#4C9A35"), "fine", 0.8), q + Vector3(0, 0.8, 0), Vector3(1.3, 0.8, 1), 0.28, 200 + i)
			3: flowers(o, q + Vector3(0, 0.4, 0), 0.9, [Color("#F2667C"), Color("#FFD34E"), Color("#C9A6FF")][i % 3], 9, 300 + i)
			4: lumpy(o, 0.9, M(Color("#D9D4CA"), "stone", 0.6), q + Vector3(0, 0.3, 0), Vector3(1.2, 0.7, 1), 0.25, 400 + i, 9, true)
	for k in 3: cyl(o, 0.9, 0.9, 1.8, M(GOLD.darkened(0.05), "fine", 1.2), Vector3(2 + k * 2.0, 0.9, -3.0), Vector3(90, 0, 0))
	box(o, Vector3(3.2, 0.25, 1.0), M(WOOD, "wood", 0.6), Vector3(-12, 1.0, 1.0), Vector3.ZERO, 0.08)
	for px in [-13.2, -10.8]: box(o, Vector3(0.25, 1.0, 0.8), M(WOOD2), Vector3(px, 0.5, 1.0), Vector3.ZERO, 0.05)
	# camera: Hay Day angle (45° turn, ~38° down), ortho
	cam.rotation_degrees = Vector3(-38, 45, 0)
	await process_frame
	var F := -cam.global_transform.basis.z
	vp.size = Vector2i(1800, 1100); cam.size = 40.0
	cam.global_position = Vector3(1, 0, 0) - F * 120.0
	for i in 5: await process_frame
	await RenderingServer.frame_post_draw
	vp.get_texture().get_image().save_png(OUT + "scene.png")
	var doc := GLTFDocument.new(); var gs := GLTFState.new()
	var e := doc.append_from_scene(o, gs)
	print("gltf append ", e, " write ", doc.write_to_filesystem(gs, OUT + "scene.glb"))
	var cf := FileAccess.open(OUT + "scene_cam.json", FileAccess.WRITE); cf.store_string(JSON.stringify({"pos": [cam.global_position.x, cam.global_position.y, cam.global_position.z], "rot": [cam.rotation_degrees.x, cam.rotation_degrees.y, cam.rotation_degrees.z], "size": cam.size, "w": vp.size.x, "h": vp.size.y})); cf.close()
	print("rendered scene")

# ---------------------------------------------------------------- iso (wide land) props + glb export for Blender
func m_tree_a(o: Node3D) -> void: tree(o, Vector3.ZERO, 1.0, true, 3)
func m_tree_b(o: Node3D) -> void: tree(o, Vector3.ZERO, 1.0, false, 8)
func m_pine(o: Node3D) -> void: pine(o, Vector3.ZERO, 1.0)
func m_picket(o: Node3D) -> void: picket(o, Vector3(-2, 0, 0), Vector3(2, 0, 0))
func m_hedge(o: Node3D) -> void:
	box(o, Vector3(4.0, 1.5, 1.4), M(Color("#4E9E38"), "fine", 0.8), Vector3(0, 0.75, 0), Vector3.ZERO, 0.6)
	for i in 5: lumpy(o, 0.55, M(Color("#5BAA40"), "fine", 0.8), Vector3(-1.6 + i * 0.8, 1.4, 0.1), Vector3(1, 0.7, 1), 0.3, 500 + i, 12)
func m_bed9(o: Node3D) -> void:
	var W := 9.0
	box(o, Vector3(W - 0.4, 0.5, W - 0.4), M(SOIL, "soft", 0.7), Vector3(0, 0.3, 0), Vector3.ZERO, 0.2)
	for i in 4: box(o, Vector3(W - 1.6, 0.32, 1.2), M(SOIL.lightened(0.06), "fine", 0.9), Vector3(0, 0.6, -3.0 + i * 2.0), Vector3.ZERO, 0.16)
	for sx in [-1, 1]: box(o, Vector3(0.6, 1.0, W + 0.6), M(WOOD, "wood", 0.5), Vector3(sx * W / 2, 0.5, 0), Vector3.ZERO, 0.15)
	for sz in [-1, 1]: box(o, Vector3(W + 0.6, 1.0, 0.6), M(WOOD3.lerp(WOOD, 0.4), "wood", 0.5), Vector3(0, 0.5, sz * W / 2), Vector3.ZERO, 0.15)
	for sx in [-1, 1]:
		for sz in [-1, 1]: cyl(o, 0.42, 0.42, 1.3, M(WOOD2, "wood", 0.5), Vector3(sx * W / 2, 0.65, sz * W / 2), Vector3.ZERO, 14)
func wheat_at(o: Node3D, stage: int) -> void:
	var gold := stage == 2
	var stem := M(Color("#C9A034") if gold else Color("#5FA83A"))
	var head := M(Color("#F4C542") if gold else Color("#8FCB4E"), "fine", 1.5)
	var hgt: float = [0.7, 1.3, 1.9][stage]
	for k in 7:
		var a := k * 0.9; var rr: float = 0.0 if k == 0 else 0.42
		var o2 := Vector3(cos(a) * rr, 0, sin(a) * rr)
		cyl(o, 0.05, 0.09, hgt, stem, o2 + Vector3(0, hgt / 2, 0), Vector3(cos(a) * 10, 0, sin(a) * 10), 6)
		if stage == 0: sph(o, 0.22, head, o2 + Vector3(0, hgt, 0), Vector3(1.4, 0.5, 0.7), 8)
		else: sph(o, 0.2 if stage == 1 else 0.24, head, o2 * 1.25 + Vector3(0, hgt + 0.1, 0), Vector3(0.8, 2.0, 0.8), 10)
	if stage == 2:
		for k in 4: box(o, Vector3(0.12, 0.05, 0.9), M(Color("#E2B23A")), Vector3(cos(k * 1.6) * 0.5, 0.5, sin(k * 1.6) * 0.5), Vector3(0, k * 45, 30), 0.02)
func m_wheat_0(o: Node3D) -> void: wheat_at(o, 0)
func m_wheat_1(o: Node3D) -> void: wheat_at(o, 1)
func m_wheat_2(o: Node3D) -> void: wheat_at(o, 2)
func m_flowerbed(o: Node3D) -> void:
	box(o, Vector3(4.0, 0.5, 1.6), M(SOIL, "soft", 0.7), Vector3(0, 0.25, 0), Vector3.ZERO, 0.2)
	for i in 4: flowers(o, Vector3(-1.5 + i * 1.0, 0.6, 0), 0.6, [Color("#F2667C"), Color("#FFD34E"), Color("#C9A6FF"), Color("#FF9A4E")][i], 6, 600 + i)
func m_hay(o: Node3D) -> void:
	for k in 3: cyl(o, 0.9, 0.9, 1.8, M(GOLD.darkened(0.05), "fine", 1.2), Vector3(-1.0 + k * 2.0, 0.9, 0), Vector3(90, 0, 0))
	cyl(o, 0.9, 0.9, 1.8, M(GOLD.darkened(0.08), "fine", 1.2), Vector3(0, 2.4, 0), Vector3(90, 0, 0))
func m_barrel(o: Node3D) -> void:
	cyl(o, 0.75, 0.82, 2.0, M(WOOD, "wood", 0.6), Vector3(0, 1.0, 0))
	for yy in [0.35, 1.65]: torus(o, 0.74, 0.88, M(STONE2, "", 1, 0.5, 0.5), Vector3(0, yy, 0))
func m_bench2(o: Node3D) -> void:
	box(o, Vector3(3.2, 0.25, 1.0), M(Color("#F4EFE6"), "wood", 0.6), Vector3(0, 1.0, 0), Vector3.ZERO, 0.08)
	box(o, Vector3(3.2, 0.9, 0.2), M(Color("#F4EFE6"), "wood", 0.6), Vector3(0, 1.6, -0.45), Vector3.ZERO, 0.06)
	for px in [-1.3, 1.3]: box(o, Vector3(0.2, 1.0, 0.8), M(Color("#E6DED0")), Vector3(px, 0.5, 0), Vector3.ZERO, 0.05)

var EXTRA := ["picket_y", "camel", "tree_a", "tree_b", "pine", "picket", "hedge", "bed9", "wheat_0", "wheat_1", "wheat_2", "flowerbed", "hay", "barrel", "bench2"]
func export_glbs() -> void:
	var piv := {}
	var names: Array = BUILDS.keys() + EXTRA
	DirAccess.make_dir_recursive_absolute("/home/claude/gd/iso/glb")
	for n in names:
		for c in holder.get_children(): c.free()
		var obj := Node3D.new(); holder.add_child(obj)
		if BUILDS.has(n):
			call(BUILDS[n].fn, obj)
			if BUILDS[n].has("pivot"): var p: Vector3 = BUILDS[n].pivot; piv[n] = [p.x, p.y, p.z]
		else: call("m_" + n, obj)
		await process_frame
		var doc := GLTFDocument.new(); var gs := GLTFState.new()
		doc.append_from_scene(obj, gs)
		doc.write_to_filesystem(gs, "/home/claude/gd/iso/glb/" + n + ".glb")
	var f := FileAccess.open("/home/claude/gd/iso/glb/pivots.json", FileAccess.WRITE); f.store_string(JSON.stringify(piv)); f.close()
	print("exported ", names.size())

func m_picket_y(o: Node3D) -> void: picket(o, Vector3(0, 0, -2), Vector3(0, 0, 2))
func m_camel(o: Node3D) -> void:
	var fur := M(Color("#C99A5B"), "fine", 1.2); var fur2 := M(Color("#B5854A"), "fine", 1.2)
	sph(o, 1.6, fur, Vector3(0, 3.4, 0), Vector3(1.55, 0.85, 0.8))
	sph(o, 0.95, fur2, Vector3(-0.2, 4.4, 0), Vector3(1.0, 0.9, 0.8))
	for p in [Vector3(1.6, 0, 0.5), Vector3(1.6, 0, -0.5), Vector3(-1.6, 0, 0.5), Vector3(-1.6, 0, -0.5)]:
		cyl(o, 0.18, 0.24, 2.8, fur2, p + Vector3(0, 1.4, 0), Vector3.ZERO, 12)
		sph(o, 0.26, M(Color("#7A5A3A")), p + Vector3(0, 0.1, 0), Vector3(1.2, 0.5, 1.2), 10)
	var nk := node(o, Vector3(2.1, 3.6, 0), Vector3(0, 0, -35))
	cyl(nk, 0.32, 0.45, 2.4, fur, Vector3(0, 1.1, 0), Vector3.ZERO, 14)
	var hd := node(o, Vector3(3.05, 5.15, 0))
	sph(hd, 0.5, fur, Vector3.ZERO, Vector3(1.5, 0.8, 0.8))
	for sz in [-1, 1]:
		sph(hd, 0.09, M(DARK, "", 1, 0.3), Vector3(0.25, 0.18, sz * 0.32), Vector3.ONE, 8)
		sph(hd, 0.14, fur2, Vector3(-0.35, 0.42, sz * 0.25), Vector3(0.6, 1.2, 0.6), 8)
	# a bright Sadu saddle blanket with tassels
	box(o, Vector3(1.9, 0.35, 1.9), M(Color("#C8302E"), "fine", 1.0), Vector3(-0.2, 4.9, 0), Vector3.ZERO, 0.15)
	for k in 4: box(o, Vector3(0.25, 0.37, 1.95), M([Color("#F2BE3C"), Color("#1F2A44"), Color("#FFFFFF"), Color("#2E9C9A")][k]), Vector3(-0.85 + k * 0.42, 4.92, 0), Vector3.ZERO, 0.08)
	for sz in [-1, 1]:
		box(o, Vector3(1.6, 1.3, 0.12), M(Color("#C8302E"), "fine", 1.0), Vector3(-0.2, 4.3, sz * 0.95), Vector3.ZERO, 0.05)
		for k in 4: sph(o, 0.12, M(Color("#F2BE3C")), Vector3(-0.8 + k * 0.4, 3.6, sz * 0.98), Vector3(1, 1.5, 1), 8)

# ---------------------------------------------------------------- city buildings (3 tiers each) for the wide land
const WHITE := Color("#FBF7EE"); const NAVY := Color("#1F2A44"); const RED := Color("#D23B3B"); const GREEN := Color("#3E9B47")
func najdi(o: Node3D, w: float, d: float, y: float, col := CREAM) -> void:
	box(o, Vector3(w + 0.3, 0.45, d + 0.3), M(col), Vector3(0, y, 0), Vector3.ZERO, 0.12)
	var n := int(w / 0.9)
	for i in n:
		for sz in [-1, 1]: prism(o, Vector3(0.62, 0.7, 0.22), M(col), Vector3(-w / 2 + (i + 0.5) * w / n, y + 0.55, sz * d / 2))
	var m := int(d / 0.9)
	for i in m:
		for sx in [-1, 1]: prism(o, Vector3(0.62, 0.7, 0.22), M(col), Vector3(sx * w / 2, y + 0.55, -d / 2 + (i + 0.5) * d / m), Vector3(0, 90, 0))
func gable(o: Node3D, w: float, d: float, y: float, c1: Color, c2: Color) -> void:
	var ang := 32.0; var half := d / 2 + 0.6; var rh := half * tan(deg_to_rad(ang)); var L := half / cos(deg_to_rad(ang))
	prism(o, Vector3(d, rh, w - 0.3), M(SAND, "fine"), Vector3(0, y + rh / 2, 0), Vector3(0, 90, 0))
	tiles(o, w + 1.0, L, ang, Vector3(0, y + rh, 0), true, c1, c2, 4); tiles(o, w + 1.0, L, ang, Vector3(0, y + rh, 0), false, c1, c2, 4)
	cyl(o, 0.22, 0.22, w + 1.1, M(c2), Vector3(0, y + rh + 0.12, 0), Vector3(0, 0, 90))
func awning(o: Node3D, w: float, y: float, z: float, c1: Color, c2: Color, deep := 2.0) -> void:
	var ang := 26.0; var d := Vector3(0, -sin(deg_to_rad(ang)), cos(deg_to_rad(ang))); var n := int(w / 0.9)
	for k in n: box(o, Vector3(w / n + 0.02, 0.18, deep), M(c1 if k % 2 == 0 else c2, "fine", 0.9), Vector3(-w / 2 + (k + 0.5) * w / n, y, z) + d * deep / 2, Vector3(ang, 0, 0), 0.06)
	for k in n: cyl(o, 0.36, 0.36, 0.14, M(c1 if k % 2 == 0 else c2), Vector3(-w / 2 + (k + 0.5) * w / n, y, z) + d * deep + Vector3(0, -0.2, 0.05), Vector3(90, 0, 0), 14)
func shopbody(o: Node3D, w: float, d: float, h: float, wall: Color, trim: Color, door: Color, t: int, roof: String, rc1: Color, rc2: Color) -> float:
	var z0 := -d / 2
	box(o, Vector3(w + 0.6, 0.5, d + 0.6), M(STONE, "stone", 0.3), Vector3(0, 0.25, 0), Vector3.ZERO, 0.15)
	box(o, Vector3(w, h, d), M(wall, "fine", 0.3), Vector3(0, 0.5 + h / 2, 0), Vector3.ZERO, 0.25)
	box(o, Vector3(1.8, 2.9, 0.3), M(door, "wood", 0.6), Vector3(-w * 0.18, 0.5 + 1.45, d / 2 + 0.05), Vector3.ZERO, 0.1)
	box(o, Vector3(2.3, 3.3, 0.22), M(trim), Vector3(-w * 0.18, 0.5 + 1.55, d / 2 + 0.01), Vector3.ZERO, 0.1)
	window(o, Vector3(w * 0.24, 0.5 + h * 0.55, d / 2 + 0.05), 1.5, 1.5, t >= 2)
	window(o, Vector3(w / 2 + 0.05, 0.5 + h * 0.55, 0), 1.3, 1.3, false); o.get_child(o.get_child_count() - 1)
	var top := 0.5 + h
	if roof == "najdi": najdi(o, w, d, top + 0.2, trim)
	elif roof == "gable": gable(o, w, d, top, rc1, rc2)
	elif roof == "dome":
		najdi(o, w, d, top + 0.2, trim); sph(o, min(w, d) * 0.3, M(rc1, "fine"), Vector3(0, top + 0.4, 0), Vector3(1, 0.85, 1), 28); sph(o, 0.2, M(GOLD), Vector3(0, top + 0.4 + min(w, d) * 0.27, 0))
	return top
func sign_board(o: Node3D, pos: Vector3, col: Color) -> Node3D:
	box(o, Vector3(2.6, 1.0, 0.25), M(WOOD, "wood", 0.6), pos, Vector3.ZERO, 0.1)
	box(o, Vector3(2.3, 0.75, 0.28), M(col), pos + Vector3(0, 0, 0.02), Vector3.ZERO, 0.08)
	return node(o, pos + Vector3(0, 0, 0.2))
func dallah(o: Node3D, pos: Vector3, s := 1.0) -> void:
	var n := node(o, pos, Vector3.ZERO, Vector3(s, s, s)); var br := M(BRASS, "", 1, 0.3, 0.7)
	cyl(n, 0.25, 0.42, 0.7, br, Vector3(0, 0.35, 0)); cyl(n, 0.18, 0.25, 0.3, br, Vector3(0, 0.85, 0)); cone_top(n, Vector3(0, 1.1, 0), br)
	cyl(n, 0.05, 0.1, 0.8, br, Vector3(0.45, 0.75, 0), Vector3(0, 0, -50), 8)
func cone_top(n: Node3D, p: Vector3, m: Material) -> void: cyl(n, 0.0, 0.22, 0.35, m, p)
func tier_bits(o: Node3D, w: float, d: float, top: float, t: int, ac1: Color, ac2: Color, wall: Color, trim: Color, roof: String) -> void:
	if t >= 2:
		awning(o, w * 0.55, 0.5 + 3.4, d / 2 + 0.1, ac1, ac2)
		for sx in [-1, 1]: pot_at(o, Vector3(sx * (w / 2 - 0.6), 0.5, d / 2 + 0.9), 0.7, true, 40 + sx)
		cyl(o, 0.08, 0.08, 1.2, M(DARK), Vector3(w * 0.05, 0.5 + 3.3, d / 2 + 0.5)); sph(o, 0.28, M(Color("#FFD36B"), "", 1, 0.4), Vector3(w * 0.05, 0.5 + 2.7, d / 2 + 0.5))
	if t >= 3:
		var w2 := w * 0.6; var d2 := d * 0.62
		box(o, Vector3(w2, 3.2, d2), M(wall, "fine", 0.3), Vector3(-w * 0.12, top + 1.6, -d * 0.12), Vector3.ZERO, 0.25)
		window(o, Vector3(-w * 0.12, top + 1.7, -d * 0.12 + d2 / 2 + 0.05), 1.2, 1.2, true)
		najdi(o, w2, d2, top + 3.4, trim)
		var fl := node(o, Vector3(w2 / 2 - w * 0.12 - 0.3, top + 3.6, -d * 0.12))
		cyl(fl, 0.06, 0.06, 3.0, M(STONE2), Vector3(0, 1.5, 0)); box(fl, Vector3(1.4, 0.9, 0.06), M(GREEN), Vector3(0.75, 2.5, 0), Vector3.ZERO, 0.03)

func b_shop(o: Node3D, t: int, wall: Color, trim: Color, door: Color, roof: String, rc1: Color, rc2: Color, ac1: Color, ac2: Color, w := 7.2, d := 6.0, h := 4.6) -> float:
	var top := shopbody(o, w, d, h, wall, trim, door, t, roof, rc1, rc2)
	tier_bits(o, w, d, top, t, ac1, ac2, wall, trim, roof)
	return top

func m_city(o: Node3D, key: String, t: int) -> void:
	match key:
		"bakery":
			var top := b_shop(o, t, SAND, CREAM, WOOD2, "najdi", TERRA, TERRA2, CORAL, CREAM)
			box(o, Vector3(1.1, 3.0, 1.1), M(SAND2, "stone", 0.5), Vector3(2.4, top + 1.0, -1.6), Vector3.ZERO, 0.15); box(o, Vector3(1.4, 0.3, 1.4), M(DARK), Vector3(2.4, top + 2.55, -1.6), Vector3.ZERO, 0.1)
			sph(o, 1.3, M(Color("#D9A066"), "stone", 0.6), Vector3(-4.4, 0.5, 1.6), Vector3(1, 0.85, 1), 20); box(o, Vector3(0.7, 0.6, 0.2), M(DARK), Vector3(-4.4, 0.9, 2.75), Vector3.ZERO, 0.2)
			var sb := sign_board(o, Vector3(1.8, 0.5 + 3.8, 3.15), CREAM); sph(sb, 0.3, M(Color("#D99A4E")), Vector3.ZERO, Vector3(1.8, 0.8, 0.6), 12)
			for k in t + 1: sph(o, 0.28, M(Color("#D99A4E"), "fine"), Vector3(2.0 + k * 0.6, 1.25, 3.4), Vector3(1.6, 0.8, 0.9), 12)
			box(o, Vector3(3.0, 0.8, 0.9), M(WOOD3, "wood", 0.6), Vector3(2.3, 0.9, 3.3), Vector3.ZERO, 0.1)
		"sawmill":
			box(o, Vector3(9.0, 0.4, 7.0), M(STONE, "stone", 0.3), Vector3(0, 0.2, 0), Vector3.ZERO, 0.15)
			for px in [-4.0, 4.0]:
				for pz in [-3.0, 3.0]: cyl(o, 0.22, 0.25, 5.0, M(WOOD, "wood", 0.6), Vector3(px, 2.7, pz))
			gable(o, 9.4, 7.2, 5.2, Color("#7D8C99"), Color("#5E6B77"))
			for k in 3 + t: cyl(o, 0.45, 0.45, 4.2, M(Color("#A8723F"), "wood", 0.4), Vector3(-2.5, 0.85 + (k % 3) * 0.85, -2.0 + (k / 3) * 0.95), Vector3(0, 0, 90))
			box(o, Vector3(3.2, 1.0, 1.4), M(WOOD3, "wood", 0.5), Vector3(1.8, 1.0, 0.5), Vector3.ZERO, 0.1)
			cyl(o, 0.7, 0.7, 0.08, M(Color("#C9D2D8"), "", 1, 0.3, 0.7), Vector3(1.8, 1.6, 0.5), Vector3(90, 0, 0), 24)
			for k in t * 2: box(o, Vector3(3.0, 0.15, 0.6), M(Color("#E2B57E"), "wood", 0.5), Vector3(2.5, 0.45 + k * 0.17, 2.6), Vector3.ZERO, 0.03)
			if t >= 3:
				for k in 2:
					var ch := node(o, Vector3(-3.4 + k * 1.4, 0.4, 3.6))
					box(ch, Vector3(0.9, 0.15, 0.9), M(WOOD), Vector3(0, 0.9, 0), Vector3.ZERO, 0.04); box(ch, Vector3(0.9, 1.0, 0.12), M(WOOD), Vector3(0, 1.4, -0.4), Vector3.ZERO, 0.04)
					for lx in [-0.35, 0.35]:
						for lz in [-0.35, 0.35]: box(ch, Vector3(0.1, 0.9, 0.1), M(WOOD2), Vector3(lx, 0.45, lz), Vector3.ZERO, 0.03)
		"loom":
			b_shop(o, t, Color("#EED9B8"), WHITE, TEAL, "najdi", TERRA, TERRA2, TEAL, CREAM)
			var lm := node(o, Vector3(2.0, 0.5, 4.0))
			for px in [-1.0, 1.0]: box(lm, Vector3(0.18, 2.2, 0.18), M(WOOD2), Vector3(px, 1.1, 0), Vector3.ZERO, 0.04)
			box(lm, Vector3(2.3, 0.18, 0.18), M(WOOD2), Vector3(0, 2.2, 0), Vector3.ZERO, 0.04)
			for k in 5: box(lm, Vector3(1.8, 0.3, 0.06), M([Color("#C8302E"), NAVY, Color("#F2BE3C"), WHITE, TEAL][k]), Vector3(0, 0.6 + k * 0.3, 0), Vector3.ZERO, 0.02)
			for k in t + 1: cyl(o, 0.3, 0.3, 1.6, M([Color("#C8302E"), TEAL, GOLD, NAVY][k % 4]), Vector3(-4.3, 0.85 + k * 0.62, 1.2), Vector3(90, 0, 0), 14)
		"dairy":
			b_shop(o, t, WHITE, Color("#5DA9E9"), Color("#2F6FB0"), "gable", Color("#5DA9E9"), Color("#2F6FB0"), Color("#5DA9E9"), WHITE)
			for k in 2 + t: cyl(o, 0.32, 0.38, 1.0, M(Color("#D8DEE4"), "", 1, 0.3, 0.6), Vector3(-4.2 + (k % 3) * 0.75, 1.0, 2.2 + (k / 3) * 0.8))
			for k in t: cyl(o, 0.5, 0.5, 0.35, M(Color("#F5C542"), "fine"), Vector3(2.6 + k * 0.4, 1.35 + k * 0.36, 3.4))
			box(o, Vector3(2.4, 0.8, 0.9), M(WOOD3, "wood", 0.6), Vector3(2.8, 0.9, 3.4), Vector3.ZERO, 0.1)
		"roastery":
			var top := b_shop(o, t, Color("#D9B07A"), CREAM, WOOD2, "najdi", TERRA, TERRA2, Color("#8C4A32"), CREAM)
			cyl(o, 0.4, 0.45, 3.2, M(STONE2, "", 1, 0.5, 0.5), Vector3(2.6, top + 1.4, -1.8))
			var sb := sign_board(o, Vector3(1.8, 0.5 + 3.8, 3.15), Color("#4B2E1F")); dallah(sb, Vector3(0, -0.35, 0), 0.6)
			cyl(o, 0.9, 0.9, 1.6, M(Color("#3A3A3A"), "", 1, 0.4, 0.6), Vector3(-4.3, 1.3, 1.6), Vector3(0, 0, 90))
			for k in t + 1: sph(o, 0.5, M(Color("#B88A5A"), "fine", 1.5), Vector3(-4.3 + k * 0.9, 0.9, 3.4), Vector3(1, 1.2, 0.9), 12)
		"water_tower":
			box(o, Vector3(5.0, 0.4, 5.0), M(STONE, "stone", 0.3), Vector3(0, 0.2, 0), Vector3.ZERO, 0.15)
			if t == 1:
				for px in [-1.6, 1.6]:
					for pz in [-1.6, 1.6]: box(o, Vector3(0.35, 6.0, 0.35), M(WOOD, "wood", 0.6), Vector3(px, 3.2, pz), Vector3.ZERO, 0.08)
				cyl(o, 2.0, 2.0, 2.6, M(WOOD3, "wood", 0.5), Vector3(0, 7.4, 0)); cyl(o, 0.0, 2.3, 1.0, M(TERRA), Vector3(0, 9.2, 0))
			elif t == 2:
				cyl(o, 0.9, 1.1, 8.0, M(WHITE, "fine"), Vector3(0, 4.4, 0)); cyl(o, 2.4, 2.4, 3.0, M(Color("#5DB8C9"), "", 1, 0.4, 0.3), Vector3(0, 9.6, 0))
				torus(o, 2.2, 2.6, M(WHITE), Vector3(0, 8.1, 0)); cyl(o, 0.0, 2.5, 1.0, M(TEAL2), Vector3(0, 11.6, 0))
			else:
				cyl(o, 0.7, 1.0, 10.0, M(WHITE, "fine"), Vector3(0, 5.4, 0))
				sph(o, 3.1, M(TEAL, "fine", 0.6), Vector3(0, 12.0, 0), Vector3(1, 0.62, 1), 32); sph(o, 1.0, M(WHITE), Vector3(0, 13.9, 0), Vector3(1, 0.5, 1), 16)
				for k in 12: box(o, Vector3(0.12, 0.9, 0.12), M(WHITE), Vector3(cos(k * 0.52) * 3.05, 11.3, sin(k * 0.52) * 3.05), Vector3.ZERO, 0.03)
			cyl(o, 0.12, 0.12, 2.6, M(Color("#5DA9E9"), "", 1, 0.3, 0.5), Vector3(1.6, 1.5, 2.0))
		"cafe":
			b_shop(o, t, Color("#F1D9B5"), WHITE, Color("#8C4A32"), "najdi", TERRA, TERRA2, Color("#C8302E"), CREAM)
			for k in t + 1:
				var tb := node(o, Vector3(-3.0 + k * 2.2, 0.5, 4.6))
				cyl(tb, 0.6, 0.6, 0.12, M(WHITE), Vector3(0, 1.0, 0)); cyl(tb, 0.08, 0.08, 1.0, M(DARK), Vector3(0, 0.5, 0))
				cyl(tb, 0.06, 0.06, 2.8, M(WOOD2), Vector3(0, 1.4, 0)); cyl(tb, 0.0, 1.5, 0.6, M([Color("#C8302E"), TEAL, GOLD][k % 3], "fine"), Vector3(0, 2.9, 0), Vector3.ZERO, 16)
				for sx in [-1, 1]: box(tb, Vector3(0.6, 0.5, 0.6), M(Color("#C8302E")), Vector3(sx * 0.9, 0.25, 0), Vector3.ZERO, 0.2)
			var sb := sign_board(o, Vector3(1.8, 0.5 + 3.8, 3.15), Color("#4B2E1F")); dallah(sb, Vector3(0, -0.35, 0), 0.6)
		"library":
			b_shop(o, t, Color("#E8D7BE"), WHITE, NAVY, "dome" if t >= 3 else "najdi", TEAL, TEAL2, NAVY, CREAM, 7.6, 6.2, 5.0)
			var sb := sign_board(o, Vector3(1.8, 0.5 + 4.1, 3.25), WHITE)
			for k in 3: box(sb, Vector3(0.9 - k * 0.15, 0.16, 0.5), M([Color("#C8302E"), TEAL, GOLD][k]), Vector3(0, -0.2 + k * 0.17, 0), Vector3.ZERO, 0.03)
			var bn := node(o, Vector3(-3.2, 0.5, 4.3)); box(bn, Vector3(2.2, 0.2, 0.7), M(WOOD), Vector3(0, 0.7, 0), Vector3.ZERO, 0.05)
			for k in t: box(bn, Vector3(0.5, 0.12, 0.35), M([Color("#C8302E"), TEAL, GOLD][k]), Vector3(-0.5 + k * 0.5, 0.86, 0), Vector3(0, k * 20, 0), 0.02)
		"clinic":
			b_shop(o, t, WHITE, Color("#3E9B47"), Color("#3E9B47"), "najdi", TERRA, TERRA2, Color("#3E9B47"), WHITE, 7.6, 6.2, 4.8)
			var sb := sign_board(o, Vector3(1.8, 0.5 + 4.0, 3.25), WHITE)
			torus(sb, 0.22, 0.4, M(RED), Vector3.ZERO, Vector3(90, 0, 0)); sph(sb, 0.3, M(WHITE), Vector3(0.18, 0, 0.05), Vector3(1, 1, 0.4), 12)
			box(o, Vector3(1.6, 0.7, 0.9), M(Color("#E8EEF2")), Vector3(-4.3, 0.85, 3.0), Vector3.ZERO, 0.15)
		"tailor":
			b_shop(o, t, Color("#F0DCC8"), WHITE, Color("#B5468B"), "gable", Color("#B5468B"), Color("#8E3570"), Color("#B5468B"), CREAM)
			var mq := node(o, Vector3(1.9, 0.5, 3.4)); cyl(mq, 0.05, 0.05, 1.2, M(DARK), Vector3(0, 0.6, 0)); sph(mq, 0.45, M([Color("#2E9C9A"), GOLD, CORAL][t - 1], "fine"), Vector3(0, 1.6, 0), Vector3(0.8, 1.4, 0.6), 14)
			var sb := sign_board(o, Vector3(-1.4, 0.5 + 3.8, 3.15), WHITE)
			for sx in [-1, 1]: torus(sb, 0.1, 0.18, M(DARK), Vector3(sx * 0.3, -0.12, 0), Vector3(90, 0, 0))
			for k in t + 1: cyl(o, 0.25, 0.25, 1.4, M([Color("#C8302E"), TEAL, GOLD, Color("#9B59B6")][k % 4]), Vector3(-4.3, 0.75 + k * 0.52, 1.0), Vector3(90, 0, 0), 12)
		"grocery":
			b_shop(o, t, SAND, CREAM, TEAL, "najdi", TERRA, TERRA2, Color("#3E9B47"), CREAM)
			awning(o, 6.0, 0.5 + 3.4, 3.1, Color("#3E9B47"), CREAM, 1.6)
			var fruit := [Color("#F59B2B"), Color("#E5483A"), Color("#8CC63F"), Color("#7B3F2A")]
			for k in t + 1:
				box(o, Vector3(1.3, 0.7, 1.0), M(WOOD3, "wood", 0.6), Vector3(-3.0 + k * 1.5, 0.85, 4.0), Vector3.ZERO, 0.08)
				for j in 4: sph(o, 0.28, M(fruit[(k + j) % 4], "", 1, 0.5), Vector3(-3.3 + k * 1.5 + (j % 2) * 0.55, 1.35, 3.8 + (j / 2) * 0.4), Vector3.ONE, 10)
		"bus_stop":
			box(o, Vector3(8.0, 0.4, 5.0), M(STONE, "stone", 0.3), Vector3(0, 0.2, 0), Vector3.ZERO, 0.15)
			for px in [-2.4, 2.4]: box(o, Vector3(0.2, 3.0, 0.2), M(Color("#9AA7B4"), "", 1, 0.4, 0.5), Vector3(px, 1.9, -1.2), Vector3.ZERO, 0.05)
			box(o, Vector3(5.6, 0.25, 2.2), M(TEAL, "fine"), Vector3(0, 3.4, -0.9), Vector3(8, 0, 0), 0.08)
			box(o, Vector3(4.6, 2.0, 0.1), M(Color("#BFE3EA"), "", 1, 0.2), Vector3(0, 1.6, -1.9), Vector3.ZERO, 0.03)
			box(o, Vector3(3.6, 0.25, 0.7), M(WOOD, "wood", 0.6), Vector3(0, 0.95, -1.3), Vector3.ZERO, 0.06)
			cyl(o, 0.08, 0.08, 3.6, M(STONE2, "", 1, 0.4, 0.5), Vector3(3.4, 2.2, 1.0)); cyl(o, 0.5, 0.5, 0.1, M(Color("#2F6FB0")), Vector3(3.4, 3.9, 1.05), Vector3(90, 0, 0), 20)
			if t >= 2:
				var bus := node(o, Vector3(-0.6, 0.4, 2.2))
				box(bus, Vector3(5.8, 2.2, 2.0), M(Color("#F2BE3C"), "fine"), Vector3(0, 1.5, 0), Vector3.ZERO, 0.4)
				for k in 4: box(bus, Vector3(0.9, 0.7, 0.1), M(GLASS.darkened(0.2), "", 1, 0.3), Vector3(-2.0 + k * 1.2, 1.9, 1.02), Vector3.ZERO, 0.08)
				for px in [-1.8, 1.8]:
					for pz in [-1.0, 1.0]: cyl(bus, 0.42, 0.42, 0.3, M(DARK), Vector3(px, 0.42, pz), Vector3(90, 0, 0), 16)
			if t >= 3:
				box(o, Vector3(0.5, 5.0, 0.5), M(WHITE), Vector3(-3.6, 2.9, -1.6), Vector3.ZERO, 0.1); cyl(o, 0.55, 0.55, 0.2, M(WHITE), Vector3(-3.6, 5.6, -1.3), Vector3(90, 0, 0), 20); cyl(o, 0.45, 0.45, 0.22, M(NAVY), Vector3(-3.6, 5.6, -1.25), Vector3(90, 0, 0), 20)
		"palm_grove":
			box(o, Vector3(12.0, 0.3, 12.0), M(Color("#C89B62"), "soft", 0.5), Vector3(0, 0.15, 0), Vector3.ZERO, 0.3)
			var pos := [Vector3(-3, 0, -3), Vector3(3, 0, -3), Vector3(-3, 0, 3), Vector3(3, 0, 3), Vector3(0, 0, 0), Vector3(-4.5, 0, 0), Vector3(4.5, 0, 0), Vector3(0, 0, -4.5), Vector3(0, 0, 4.5)]
			for k in [4, 6, 9][t - 1]:
				var pn := node(o, pos[k] , Vector3(0, k * 40, 0), Vector3(0.42, 0.42, 0.42)); m_palm(pn)
				torus(o, 0.7, 1.2, M(Color("#8A5A34")), pos[k] + Vector3(0, 0.3, 0))
			for k in t: box(o, Vector3(1.2, 0.7, 0.9), M(WOOD3, "wood", 0.6), Vector3(5.2, 0.65, 3.0 + k * 1.0), Vector3.ZERO, 0.08)
		"pasture":
			box(o, Vector3(12.4, 0.2, 12.4), M(Color("#8DC756"), "soft", 0.5), Vector3(0, 0.1, 0), Vector3.ZERO, 0.3)
			for sd in [[Vector3(-6, 0, -6), Vector3(6, 0, -6)], [Vector3(6, 0, -6), Vector3(6, 0, 6)], [Vector3(-6, 0, -6), Vector3(-6, 0, 6)], [Vector3(-6, 0, 6), Vector3(-1.5, 0, 6)], [Vector3(1.5, 0, 6), Vector3(6, 0, 6)]]: rail(o, sd[0], sd[1])
			var sh := node(o, Vector3(-3.2, 0, -3.2)); box(sh, Vector3(4.0, 3.0, 3.4), M(Color("#C9463A"), "wood", 0.5), Vector3(0, 1.6, 0), Vector3.ZERO, 0.15); gable(sh, 4.0, 3.4, 3.1, Color("#F4EFE6"), Color("#DDD3C2"))
			box(o, Vector3(2.4, 0.6, 0.8), M(WOOD, "wood", 0.6), Vector3(2.6, 0.5, -3.6), Vector3.ZERO, 0.1)
			if t >= 2: for k in 3: cyl(o, 0.9, 0.9, 1.8, M(GOLD.darkened(0.05), "fine", 1.2), Vector3(3.4, 0.9 + (k / 2) * 1.6, 2.0 + (k % 2) * 1.9), Vector3(0, 0, 90))
			if t >= 3: cyl(o, 1.2, 1.2, 0.5, M(Color("#5DB8C9"), "", 1, 0.2), Vector3(-2.8, 0.45, 2.6), Vector3.ZERO, 24)
		"cotton":
			box(o, Vector3(12.0, 0.4, 12.0), M(SOIL, "soft", 0.6), Vector3(0, 0.2, 0), Vector3.ZERO, 0.3)
			for r in [3, 4, 5][t - 1]:
				for c in 6:
					var p := Vector3(-4.4 + c * 1.75, 0.4, -4.4 + r * (9.0 / [3, 4, 5][t - 1]) )
					lumpy(o, 0.55, M(LEAF, "fine", 1.2), p + Vector3(0, 0.45, 0), Vector3(1, 0.9, 1), 0.3, r * 10 + c, 10)
					for j in 3: sph(o, 0.2, M(WHITE, "fine", 2.0), p + Vector3((j - 1) * 0.3, 0.95, (j % 2) * 0.2), Vector3.ONE, 8)
			if t >= 2: for k in 2: box(o, Vector3(1.4, 1.2, 1.4), M(WHITE, "fine", 1.5), Vector3(5.4, 0.8 + k * 1.2, -4.2), Vector3.ZERO, 0.3)
		"square":
			box(o, Vector3(13.0, 0.3, 13.0), M(Color("#EDE6D6"), "stone", 0.25), Vector3(0, 0.15, 0), Vector3.ZERO, 0.2)
			for sx in [-1, 1]:
				var bn := node(o, Vector3(sx * 4.5, 0.3, -4.5)); m_bench2(bn)
				var lp := node(o, Vector3(sx * 5.4, 0.3, 4.8)); cyl(lp, 0.12, 0.16, 4.2, M(DARK), Vector3(0, 2.1, 0)); sph(lp, 0.4, M(Color("#FFD36B"), "", 1, 0.4), Vector3(0, 4.4, 0))
			if t >= 2:
				cyl(o, 2.6, 2.8, 0.8, M(WHITE, "stone", 0.4), Vector3(0, 0.7, 0), Vector3.ZERO, 36); cyl(o, 2.3, 2.3, 0.05, M(Color("#4FB7D0"), "", 1, 0.1), Vector3(0, 1.08, 0), Vector3.ZERO, 36)
				cyl(o, 0.3, 0.5, 2.0, M(WHITE), Vector3(0, 1.8, 0)); cyl(o, 1.0, 0.6, 0.35, M(WHITE), Vector3(0, 2.8, 0), Vector3.ZERO, 24)
				for k in 6: sph(o, 0.12, M(Color("#BDEBF5"), "", 1, 0.1), Vector3(cos(k * 1.05) * 0.9, 2.5, sin(k * 1.05) * 0.9))
			if t >= 3:
				for p in [Vector3(-5, 0.3, 0), Vector3(5, 0.3, 0)]: var pn := node(o, p, Vector3(0, 30, 0), Vector3(0.45, 0.45, 0.45)); m_palm(pn)
				for k in 8: box(o, Vector3(0.25, 0.25, 0.25), M([Color("#C8302E"), GOLD, TEAL, WHITE][k % 4]), Vector3(-6 + k * 1.7, 4.2 - abs(k - 3.5) * 0.15, 5.5), Vector3(0, 0, 45), 0.02)
		"mill":
			m_mill(o)
			if t >= 2: for k in 3: sph(o, 0.55, M(Color("#E8D9B5"), "fine", 1.5), Vector3(-3.2 + k * 0.9, 0.6, 0.3), Vector3(1, 1.2, 0.9), 12)
			if t >= 3: var fl := node(o, Vector3(0, 17.3, -3.3)); cyl(fl, 0.06, 0.06, 2.4, M(STONE2), Vector3(0, 1.2, 0)); box(fl, Vector3(1.4, 0.9, 0.06), M(GREEN), Vector3(0.75, 2.0, 0), Vector3.ZERO, 0.03)

func rail(o: Node3D, a: Vector3, b: Vector3) -> void:
	var d := b - a; var L := d.length(); var n := node(o, a, Vector3(0, rad_to_deg(atan2(d.x, d.z)), 0))
	for i in int(L / 1.5) + 1: box(n, Vector3(0.22, 1.2, 0.22), M(WOOD, "wood", 0.6), Vector3(0, 0.6, i * L / int(L / 1.5)), Vector3.ZERO, 0.05)
	for yy in [0.5, 1.0]: box(n, Vector3(0.1, 0.14, L), M(WOOD3, "wood", 0.6), Vector3(0, yy, L / 2), Vector3.ZERO, 0.04)

# people with jobs, animals that roam, the for-sale sign
func m_npc(o: Node3D, robe: Color, hat: String) -> void:
	villager(o, robe, 9)
	var hd := Vector3(0, 5.3, -0.4)
	match hat:
		"baker":
			cyl(o, 1.05, 0.95, 1.1, M(WHITE, "fine"), hd + Vector3(0, 1.3, -0.1)); sph(o, 1.15, M(WHITE, "fine"), hd + Vector3(0, 1.95, -0.1), Vector3(1, 0.5, 1))
			box(o, Vector3(2.0, 2.4, 0.25), M(WHITE), Vector3(0, 2.2, 0.75), Vector3(-6, 0, 0), 0.15)
		"engineer":
			sph(o, 1.25, M(Color("#F2BE3C"), "", 1, 0.4), hd + Vector3(0, 0.35, -0.1), Vector3(1, 0.75, 1)); box(o, Vector3(2.6, 0.12, 2.6), M(Color("#F2BE3C")), hd + Vector3(0, 0.25, 0.2), Vector3.ZERO, 0.05)
			for k in 2: box(o, Vector3(2.4, 0.25, 0.1), M(Color("#FFE680")), Vector3(0, 2.2 + k * 0.9, 0.95), Vector3(-6, 0, 0), 0.05)
			box(o, Vector3(0.25, 1.2, 0.25), M(STONE2, "", 1, 0.4, 0.5), Vector3(1.55, 2.0, 0.5), Vector3(0, 0, -20), 0.05)
		"teacher":
			sph(o, 1.28, M(Color("#F7F2EA"), "fine"), hd + Vector3(0, 0.25, -0.2), Vector3(1.04, 0.95, 1)); torus(o, 0.95, 1.2, M(DARK.darkened(0.3)), hd + Vector3(0, 0.85, -0.1), Vector3(-12, 0, 0))
			for sx in [-1, 1]: torus(o, 0.2, 0.28, M(DARK), hd + Vector3(sx * 0.42, 0.05, 1.1), Vector3(90, 0, 0))
			box(o, Vector3(1.2, 1.5, 0.3), M(Color("#2F6FB0")), Vector3(1.0, 2.4, 0.8), Vector3(0, -15, 0), 0.08)
		"doctor":
			sph(o, 1.32, M(Color("#3E9B47"), "fine"), hd + Vector3(0, 0.12, -0.18), Vector3(1.0, 1.02, 0.95)); box(o, Vector3(2.1, 1.4, 0.4), M(Color("#3E9B47")), hd + Vector3(0, -1.05, 0.2), Vector3(10, 0, 0), 0.3)
			box(o, Vector3(2.3, 3.2, 0.25), M(WHITE), Vector3(0, 2.0, 0.85), Vector3(-6, 0, 0), 0.15)
			torus(o, 0.35, 0.45, M(DARK), Vector3(0, 3.0, 0.95), Vector3(80, 0, 0))
func m_npc_baker(o: Node3D) -> void: m_npc(o, Color("#C9A57A"), "baker")
func m_npc_engineer(o: Node3D) -> void: m_npc(o, Color("#2F6FB0"), "engineer")
func m_npc_teacher(o: Node3D) -> void: m_npc(o, Color("#5A4A8A"), "teacher")
func m_npc_doctor(o: Node3D) -> void: m_npc(o, Color("#2E8C7A"), "doctor")
func m_cat(o: Node3D) -> void:
	var f := M(Color("#F0A04B"), "fine", 1.5)
	sph(o, 0.8, f, Vector3(0, 0.9, 0), Vector3(1.4, 0.8, 0.8)); sph(o, 0.6, f, Vector3(1.1, 1.5, 0))
	for sz in [-1, 1]: prism(o, Vector3(0.35, 0.45, 0.15), f, Vector3(1.15, 2.1, sz * 0.3)); sph(o, 0.08, M(DARK), Vector3(1.6, 1.6, sz * 0.22), Vector3.ONE, 8)
	for p in [Vector3(0.7, 0.3, 0.35), Vector3(0.7, 0.3, -0.35), Vector3(-0.7, 0.3, 0.35), Vector3(-0.7, 0.3, -0.35)]: cyl(o, 0.13, 0.13, 0.6, f, p)
	cyl(o, 0.1, 0.12, 1.3, f, Vector3(-1.3, 1.5, 0), Vector3(0, 0, 40), 8)
func m_rabbit(o: Node3D) -> void:
	var f := M(Color("#EDE6DA"), "fine", 1.5)
	sph(o, 0.65, f, Vector3(0, 0.65, 0), Vector3(1.2, 0.9, 0.9)); sph(o, 0.45, f, Vector3(0.7, 1.2, 0))
	for sz in [-1, 1]: sph(o, 0.18, f, Vector3(0.6, 1.95, sz * 0.15), Vector3(0.6, 2.2, 0.5), 8); sph(o, 0.06, M(DARK), Vector3(1.05, 1.3, sz * 0.18), Vector3.ONE, 6)
	sph(o, 0.2, M(WHITE), Vector3(-0.75, 0.8, 0), Vector3.ONE, 8)
func m_goat(o: Node3D) -> void:
	var f := M(Color("#F4EFE6"), "fine", 1.2); var f2 := M(Color("#6B4A33"))
	sph(o, 1.0, f, Vector3(0, 1.7, 0), Vector3(1.4, 0.8, 0.8)); sph(o, 0.5, f2, Vector3(1.5, 2.3, 0), Vector3(1.3, 0.9, 0.8))
	for sz in [-1, 1]: cyl(o, 0.03, 0.1, 0.6, M(STONE2), Vector3(1.4, 2.8, sz * 0.2), Vector3(0, 0, 30), 6)
	for p in [Vector3(0.9, 0.6, 0.4), Vector3(0.9, 0.6, -0.4), Vector3(-0.9, 0.6, 0.4), Vector3(-0.9, 0.6, -0.4)]: cyl(o, 0.13, 0.13, 1.2, f2, p)
func m_sheep(o: Node3D) -> void:
	var f := M(Color("#FBF8F1"), "fine", 2.0)
	for k in 6: sph(o, 0.7, f, Vector3(-0.6 + (k % 3) * 0.6, 1.7 + (k / 3) * 0.3, (k % 2 - 0.5) * 0.4), Vector3.ONE, 12)
	sph(o, 0.45, M(DARK.lightened(0.15)), Vector3(1.3, 1.9, 0), Vector3(1.2, 1, 0.9))
	for p in [Vector3(0.7, 0.55, 0.35), Vector3(0.7, 0.55, -0.35), Vector3(-0.7, 0.55, 0.35), Vector3(-0.7, 0.55, -0.35)]: cyl(o, 0.12, 0.12, 1.1, M(DARK), p)
func m_sale(o: Node3D) -> void:
	cyl(o, 0.15, 0.15, 3.2, M(WOOD, "wood", 0.6), Vector3(0, 1.6, 0))
	box(o, Vector3(2.4, 1.4, 0.18), M(WOOD3, "wood", 0.6), Vector3(0, 2.8, 0.15), Vector3.ZERO, 0.1)
	box(o, Vector3(2.0, 0.35, 0.2), M(RED), Vector3(0, 2.8, 0.2), Vector3.ZERO, 0.05)
	for p in [Vector3(-4, 0, -4), Vector3(4, 0, -4), Vector3(-4, 0, 4), Vector3(4, 0, 4)]: cyl(o, 0.1, 0.1, 1.0, M(WOOD2), p + Vector3(0, 0.5, 0))

var CITY := ["bakery", "sawmill", "loom", "dairy", "roastery", "water_tower", "cafe", "library", "clinic", "tailor", "grocery", "bus_stop", "palm_grove", "pasture", "cotton", "square", "mill"]
var PEOPLE := ["npc_baker", "npc_engineer", "npc_teacher", "npc_doctor", "cat", "rabbit", "goat", "sheep", "sale"]
func export_city() -> void:
	DirAccess.make_dir_recursive_absolute("/home/claude/gd/iso/glb")
	var jobs := []
	for k in CITY:
		for t in [1, 2, 3]: jobs.append(["b_%s_%d" % [k, t], k, t])
	for k in PEOPLE: jobs.append([k, "", 0])
	for j in jobs:
		for c in holder.get_children(): c.free()
		var obj := Node3D.new(); holder.add_child(obj)
		if j[2] == 0: call("m_" + j[0], obj)
		else: m_city(obj, j[1], j[2])
		await process_frame
		var doc := GLTFDocument.new(); var gs := GLTFState.new()
		doc.append_from_scene(obj, gs); doc.write_to_filesystem(gs, "/home/claude/gd/iso/glb/" + j[0] + ".glb")
	print("city exported ", jobs.size())
