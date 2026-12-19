"""Shared painted-look materials for the Blender renders."""
import bpy, colorsys, math

# ---------------------------------------------------------------- painted materials
def node_mat(name, base, rough=0.75, ground=False, kind='plain'):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; N = nt.nodes; L = nt.links; N.clear()
    outn = N.new('ShaderNodeOutputMaterial'); bsdf = N.new('ShaderNodeBsdfPrincipled')
    bsdf.inputs['Roughness'].default_value = rough
    bsdf.inputs['Specular IOR Level'].default_value = 0.25
    L.new(bsdf.outputs[0], outn.inputs[0])
    tex = N.new('ShaderNodeTexCoord')
    if ground:
        # clumpy painted grass: three greens broken up by voronoi cells and soft noise
        vor = N.new('ShaderNodeTexVoronoi'); vor.inputs['Scale'].default_value = 0.9
        L.new(tex.outputs['Object'], vor.inputs['Vector'])
        noi = N.new('ShaderNodeTexNoise'); noi.inputs['Scale'].default_value = 0.08; noi.inputs['Detail'].default_value = 4
        L.new(tex.outputs['Object'], noi.inputs['Vector'])
        fin = N.new('ShaderNodeTexNoise'); fin.inputs['Scale'].default_value = 3.0; fin.inputs['Detail'].default_value = 6
        L.new(tex.outputs['Object'], fin.inputs['Vector'])
        r1 = N.new('ShaderNodeValToRGB'); cr = r1.color_ramp
        cr.elements[0].position = 0.0; cr.elements[0].color = (0.16, 0.36, 0.035, 1)
        cr.elements[1].position = 0.55; cr.elements[1].color = (0.30, 0.55, 0.06, 1)
        e = cr.elements.new(1.0); e.color = (0.40, 0.66, 0.09, 1)
        mix = N.new('ShaderNodeMath'); mix.operation = 'MULTIPLY_ADD'
        L.new(vor.outputs['Distance'], mix.inputs[0]); mix.inputs[1].default_value = 0.8; L.new(noi.outputs['Fac'], mix.inputs[2])
        L.new(mix.outputs[0], r1.inputs['Fac'])
        mul = N.new('ShaderNodeMix'); mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'; mul.inputs['Factor'].default_value = 0.25
        L.new(r1.outputs['Color'], mul.inputs[6]); L.new(fin.outputs['Color'], mul.inputs[7])
        L.new(mul.outputs[2], bsdf.inputs['Base Color'])
        gb = N.new('ShaderNodeBump'); gb.inputs['Strength'].default_value = 0.35; L.new(fin.outputs['Fac'], gb.inputs['Height'])
        L.new(gb.outputs['Normal'], bsdf.inputs['Normal'])
        bsdf.inputs['Roughness'].default_value = 0.95
        return m
    # objects: base colour with soft painterly variation, warm-dark crevices, light edges
    noi = N.new('ShaderNodeTexNoise'); noi.inputs['Scale'].default_value = 1.2; noi.inputs['Detail'].default_value = 3
    L.new(tex.outputs['Object'], noi.inputs['Vector'])
    var = N.new('ShaderNodeMapRange'); var.inputs['To Min'].default_value = 0.88; var.inputs['To Max'].default_value = 1.08
    L.new(noi.outputs['Fac'], var.inputs['Value'])
    rgb = N.new('ShaderNodeRGB'); rgb.outputs[0].default_value = base
    c1 = N.new('ShaderNodeVectorMath'); c1.operation = 'SCALE'
    L.new(rgb.outputs[0], c1.inputs[0]); L.new(var.outputs[0], c1.inputs['Scale'])
    ao = N.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = 0.6; ao.samples = 8
    aor = N.new('ShaderNodeMapRange'); aor.inputs['To Min'].default_value = 0.6; aor.inputs['To Max'].default_value = 1.0
    L.new(ao.outputs['AO'], aor.inputs['Value'])
    dk = N.new('ShaderNodeMix'); dk.data_type = 'RGBA'; dk.blend_type = 'MULTIPLY'
    L.new(aor.outputs[0], dk.inputs['Factor'])
    dk.inputs[6].default_value = (0.35, 0.22, 0.18, 1)
    L.new(c1.outputs[0], dk.inputs[7]); L.new(c1.outputs[0], dk.inputs[6])
    # factor 1 -> plain colour, factor .55 -> pulls toward warm dark: emulate with a second mix
    warm = N.new('ShaderNodeMix'); warm.data_type = 'RGBA'
    inv = N.new('ShaderNodeMath'); inv.operation = 'SUBTRACT'; inv.inputs[0].default_value = 1.0
    L.new(aor.outputs[0], inv.inputs[1])
    L.new(inv.outputs[0], warm.inputs['Factor'])
    L.new(c1.outputs[0], warm.inputs[6])
    darkc = N.new('ShaderNodeMix'); darkc.data_type = 'RGBA'; darkc.blend_type = 'MULTIPLY'; darkc.inputs['Factor'].default_value = 1.0
    L.new(c1.outputs[0], darkc.inputs[6]); L.new(c1.outputs[0], darkc.inputs[7])
    L.new(darkc.outputs[2], warm.inputs[7])
    geo = N.new('ShaderNodeNewGeometry')
    pr = N.new('ShaderNodeMapRange'); pr.inputs['From Min'].default_value = 0.5; pr.inputs['From Max'].default_value = 0.56
    pr.inputs['To Min'].default_value = 0.0; pr.inputs['To Max'].default_value = 0.1
    L.new(geo.outputs['Pointiness'], pr.inputs['Value'])
    hi = N.new('ShaderNodeMix'); hi.data_type = 'RGBA'; hi.blend_type = 'SCREEN'
    L.new(pr.outputs[0], hi.inputs['Factor']); L.new(warm.outputs[2], hi.inputs[6]); hi.inputs[7].default_value = (1, 0.96, 0.85, 1)
    final = hi.outputs[2]
    if kind in ('leaf', 'wood'):
        if kind == 'leaf':
            t = N.new('ShaderNodeTexVoronoi'); t.inputs['Scale'].default_value = 5.5
            L.new(tex.outputs['Object'], t.inputs['Vector']); src = t.outputs['Distance']
            lo, hi2, bs = 0.72, 1.22, 0.55
        else:
            t = N.new('ShaderNodeTexWave'); t.inputs['Scale'].default_value = 1.6; t.inputs['Distortion'].default_value = 5.0
            t.inputs['Detail'].default_value = 3; L.new(tex.outputs['Object'], t.inputs['Vector']); src = t.outputs['Fac']
            lo, hi2, bs = 0.82, 1.1, 0.18
        mr = N.new('ShaderNodeMapRange'); mr.inputs['To Min'].default_value = lo; mr.inputs['To Max'].default_value = hi2
        L.new(src, mr.inputs['Value'])
        sc2 = N.new('ShaderNodeVectorMath'); sc2.operation = 'SCALE'; L.new(final, sc2.inputs[0]); L.new(mr.outputs[0], sc2.inputs['Scale'])
        final = sc2.outputs[0]
        bump = N.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = bs; L.new(src, bump.inputs['Height'])
        L.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
    L.new(final, bsdf.inputs['Base Color'])
    return m

def base_of(mat):
    if not mat or not mat.use_nodes: return (0.7, 0.7, 0.7, 1)
    for n in mat.node_tree.nodes:
        if n.type == 'MIX':
            cs = [i.default_value for i in n.inputs if not i.is_linked and hasattr(i.default_value, '__len__') and len(i.default_value) == 4]
            cs = [c for c in cs if max(c[:3]) > 0.002]
            if cs: c = max(cs, key=lambda c: c[0] + c[1] + c[2]); return (c[0], c[1], c[2], 1)
    for n in mat.node_tree.nodes:
        if n.type == 'BSDF_PRINCIPLED' and n.inputs['Base Color'].is_linked: return (0.85, 0.85, 0.85, 1)
    for n in mat.node_tree.nodes:
        if n.type == 'BSDF_PRINCIPLED':
            c = n.inputs['Base Color'].default_value; return (c[0], c[1], c[2], 1)
    return (0.7, 0.7, 0.7, 1)

def lin(x): return x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4

def regrade(c):
    """Push colours toward the reference: greens toward yellow-green, everything a little richer."""
    h, s, v = colorsys.rgb_to_hsv(*c[:3])
    if 0.18 < h < 0.42 and s > 0.2: h = h - (h - 0.24) * 0.45; s = min(1, s * 1.15)
    else: s = min(1, s * 1.08)
    return (*colorsys.hsv_to_rgb(h, s, v), 1)


def restyle(objs, cache, ground_size=60):
  for ob in objs:
      if ob.type != 'MESH': continue
      me = ob.data
      if len(me.vertices) == 3 * len(me.polygons):      # flat-shaded rocks: rebuild their normals
          try: me.normals_split_custom_set(None)
          except Exception: pass
          try:
              bpy.context.view_layer.objects.active = ob; ob.select_set(True)
              bpy.ops.mesh.customdata_custom_splitnormals_clear(); ob.select_set(False)
          except Exception: pass
          for pg in me.polygons: pg.use_smooth = False
      big = max(ob.dimensions) > ground_size
      for slot in ob.material_slots:
          old = slot.material
          key = ('ground',) if big else str(tuple(round(x, 3) for x in base_of(old)))
          if key not in cache:
              bc = regrade(base_of(old)) if not big else None
              kind = 'plain'
              if bc:
                  hh, ss, vv = colorsys.rgb_to_hsv(*bc[:3])
                  if 0.17 < hh < 0.45 and ss > 0.35: kind = 'leaf'
                  elif 0.02 < hh < 0.11 and 0.45 < ss and vv < 0.55: kind = 'wood'
              cache[key] = node_mat('g' if big else 'p_' + str(len(cache)), bc, ground=big, kind=kind)
          slot.material = cache[key]

