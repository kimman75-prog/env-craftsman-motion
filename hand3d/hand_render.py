# Blender(bpy) — procedural right hand holding a 3-valve pipette filler, toon shading + Freestyle ink lines.
# run: blender -b --factory-startup --python hand_render.py -- <outdir> [pose ...]
import bpy, math, sys, os
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index('--') + 1:]
OUT = argv[0]; POSES = argv[1:] or ['lower_idle', 'lower_S', 'lower_E', 'upper_A']
os.makedirs(OUT, exist_ok=True)

def lin(c):  # sRGB 0-1 -> linear
    return tuple(((x + .055) / 1.055) ** 2.4 if x > .04045 else x / 12.92 for x in c)
def hexc(h): return lin(tuple(int(h[i:i+2], 16) / 255 for i in (1, 3, 5)))

def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def toon(name, dark, mid, light, alpha=1.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; N = nt.nodes; L = nt.links
    for x in list(N): N.remove(x)
    out = N.new('ShaderNodeOutputMaterial'); dif = N.new('ShaderNodeBsdfDiffuse')
    s2r = N.new('ShaderNodeShaderToRGB'); bw = N.new('ShaderNodeRGBToBW'); ramp = N.new('ShaderNodeValToRGB')
    cr = ramp.color_ramp; cr.interpolation = 'CONSTANT'
    cr.elements[0].position = 0.0; cr.elements[0].color = (*hexc(dark), 1)
    cr.elements[1].position = 0.18; cr.elements[1].color = (*hexc(mid), 1)
    e = cr.elements.new(0.62); e.color = (*hexc(light), 1)
    em = N.new('ShaderNodeEmission')
    L.new(dif.outputs[0], s2r.inputs[0]); L.new(s2r.outputs['Color'], bw.inputs[0]); L.new(bw.outputs[0], ramp.inputs[0])
    L.new(ramp.outputs['Color'], em.inputs['Color'])
    if alpha < 1:
        tr = N.new('ShaderNodeBsdfTransparent'); mix = N.new('ShaderNodeMixShader'); mix.inputs[0].default_value = alpha
        L.new(tr.outputs[0], mix.inputs[1]); L.new(em.outputs[0], mix.inputs[2]); L.new(mix.outputs[0], out.inputs[0])
        try: m.surface_render_method = 'BLENDED'
        except Exception:
            try: m.blend_method = 'BLEND'
            except Exception: pass
    else:
        L.new(em.outputs[0], out.inputs[0])
    return m

def link(ob):
    bpy.context.scene.collection.objects.link(ob); return ob

def skin_chain(name, pts, radii, mat, subd=2):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(p) for p in pts], [(i, i + 1) for i in range(len(pts) - 1)], []); me.update()
    ob = link(bpy.data.objects.new(name, me))
    sk = ob.modifiers.new('skin', 'SKIN'); sk.use_smooth_shade = True
    sv = me.skin_vertices[0].data
    for i, r in enumerate(radii): sv[i].radius = (r, r)
    sv[0].use_root = True
    ss = ob.modifiers.new('sub', 'SUBSURF'); ss.levels = subd; ss.render_levels = subd
    me.materials.append(mat); return ob

def prim(kind, name, mat, **kw):
    if kind == 'uv': bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=24, **kw)
    elif kind == 'cyl': bpy.ops.mesh.primitive_cylinder_add(vertices=40, **kw)
    elif kind == 'cone': bpy.ops.mesh.primitive_cone_add(vertices=40, **kw)
    elif kind == 'cube': bpy.ops.mesh.primitive_cube_add(**kw)
    ob = bpy.context.active_object; ob.name = name
    ob.data.materials.append(mat)
    for p in ob.data.polygons: p.use_smooth = True
    return ob

def cyl_between(name, a, b, r1, r2, mat):
    a, b = Vector(a), Vector(b); d = b - a
    bpy.ops.mesh.primitive_cone_add(vertices=40, radius1=r1, radius2=r2, depth=d.length, location=(a + b) / 2)
    ob = bpy.context.active_object; ob.name = name
    ob.rotation_mode = 'QUATERNION'; ob.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized())
    ob.data.materials.append(mat)
    for p in ob.data.polygons: p.use_smooth = True
    return ob

# ---------- chain helpers ----------
def bez(p0, c, p1, t): return p0 * (1 - t) ** 2 + c * 2 * (1 - t) * t + p1 * t * t
def chain_to(P0, T, lens, bow):
    """joints from P0 to T whose segment lengths ~ lens, bowing along `bow`."""
    P0, T, bow = Vector(P0), Vector(T), Vector(bow).normalized()
    tot = sum(lens); mid = (P0 + T) / 2
    def length(h):
        c = mid + bow * h; pts = [bez(P0, c, T, i / 60) for i in range(61)]
        return sum((pts[i + 1] - pts[i]).length for i in range(60)), pts
    lo, hi = 0.0, tot
    for _ in range(40):
        h = (lo + hi) / 2; L, _p = length(h)
        if L < tot: lo = h
        else: hi = h
    L, pts = length(lo)
    cum = [0]
    for i in range(60): cum.append(cum[-1] + (pts[i + 1] - pts[i]).length)
    J = [P0]; acc = 0
    for l in lens[:-1]:
        acc += l * L / tot
        k = next(i for i in range(61) if cum[i] >= acc); J.append(pts[k])
    J.append(T); return J

def fk(base, U, W, angs, lens):
    """planar finger: start at base, initial dir U, flex toward -W by cumulative angles (deg)."""
    J = [Vector(base)]; a = 0
    for ang, l in zip(angs, lens):
        a += math.radians(ang)
        d = U * math.cos(a) - W * math.sin(a); J.append(J[-1] + d * l)
    return J

# ---------- scene ----------
def build(pose):
    clear()
    sc = bpy.context.scene
    for eng in ('BLENDER_EEVEE', 'BLENDER_EEVEE_NEXT'):
        try: sc.render.engine = eng; break
        except Exception: pass
    sc.render.resolution_x = 1000; sc.render.resolution_y = 1000
    sc.render.film_transparent = True
    sc.view_settings.view_transform = 'Standard'
    sc.render.use_freestyle = True
    sc.render.line_thickness_mode = 'ABSOLUTE'; sc.render.line_thickness = 1.7
    fs = bpy.context.view_layer.freestyle_settings; fs.crease_angle = math.radians(128)
    ls = fs.linesets[0] if fs.linesets else fs.linesets.new('ink')
    ls.select_by_visibility = True; ls.select_silhouette = True; ls.select_border = True; ls.select_crease = True
    if ls.linestyle is None: ls.linestyle = bpy.data.linestyles.new('ink')
    ls.linestyle.color = hexc('#2e2a28'); ls.linestyle.thickness = 1.7
    world = bpy.data.worlds.new('w'); sc.world = world; world.color = (0.05, 0.05, 0.05)

    SKIN = toon('skin', '#e3aa8b', '#f8d2ba', '#fde8da')
    NAIL = toon('nail', '#e9bfb4', '#f9dcd5', '#fff1ed')
    RUB = toon('rubber', '#7a2218', '#bf3b2b', '#e06a55')
    COAT = toon('coat', '#c9cbcf', '#eef0f2', '#ffffff')
    GLASS = toon('glass', '#8fb3c2', '#cfe3ea', '#f3fbfd', alpha=0.45)

    # ---- filler (E side tube to the LEFT) & pipette, rod axis = z, camera at -Y ----
    bulbS = (1, 1, 0.82) if pose == 'upper_A' else (1, 1, 1)
    b = prim('uv', 'bulb', RUB, radius=2.6, location=(0, 0, 8)); b.scale = bulbS
    prim('uv', 'valveA', RUB, radius=.62, location=(0, -0.1, 8 + 2.6 * bulbS[2] + .25))
    cyl_between('stem', (0, 0, 5.6), (0, 0, 1.6), .5, .5, RUB)
    prim('uv', 'valveS', RUB, radius=.62, location=(0, -0.32, 4.6))
    cyl_between('side', (0, 0, 3.0), (-2.2, 0, 3.0), .32, .32, RUB)
    prim('uv', 'valveE', RUB, radius=.52, location=(-1.05, -0.18, 3.0))
    sb = prim('uv', 'smallbulb', RUB, radius=.6, location=(-2.55, 0, 3.0)); sb.scale = (1.1, 1, 1)
    cyl_between('pip', (0, 0, 2.2), (0, 0, -9.5), .3, .3, GLASS)
    cyl_between('tip', (0, 0, -9.5), (0, 0, -11), .3, .09, GLASS)

    # ---- hand frame ----
    # hand-local: U = finger direction, V = toward thumb (radial), W = dorsal
    U = Vector((-1, 0, 0)); V = Vector((0, 0, 1)); Wd = Vector((0, 1, 0))
    if pose == 'upper_A':
        origin = Vector((2.7, 3.6, 7.1)); flex = [(28, 48, 30), (26, 52, 32), (26, 54, 34), (26, 58, 36)]
    else:
        origin = Vector((0.0, 2.8, 0.9)); flex = [(34, 40, 22), (62, 96, 58), (64, 98, 60), (66, 100, 62)]
    def H(u, v, w): return origin + U * u + V * v + Wd * w
    MCP = [H(0, 2.7, 0), H(.35, .85, 0), H(.05, -1.0, 0), H(-.75, -2.7, 0)]
    LENS = [(4.3, 2.5, 2.0), (4.8, 2.9, 2.3), (4.5, 2.7, 2.2), (3.6, 2.1, 1.9)]
    RAD = [(.95, .86, .74, .64), (1.0, .9, .78, .66), (.95, .85, .74, .63), (.84, .76, .66, .57)]
    tips = []
    for f in range(4):
        base = MCP[f] - U * 0.9  # start a bit inside the palm
        if f == 0 and pose in ('lower_E', 'lower_idle', 'lower_S'):
            press = 0.0 if pose == 'lower_E' else 0.45
            tgt = Vector((-1.05, -0.62 - press, 3.35 + press * .3))
            J = chain_to(base, tgt, [0.9, *LENS[0]], Vector((0, -0.6, 0.35)))
        else:
            J = [base] + fk(MCP[f], U, Wd, flex[f], LENS[f])[0:4]
            J = [base] + J[1:]
        skin_chain(f'finger{f}', J, (RAD[f][0] * 1.05,) + RAD[f], SKIN)
        # nail on the outward (dorsal) face of the distal phalanx — dorsal = away from the gripped object
        a, t = J[-2], J[-1]; d = (t - a).normalized()
        ctr = Vector((0, 0, 8)) if pose == 'upper_A' else Vector((0, 0, t.z))
        out = (t - ctr); out = (out - d * out.dot(d)); out = out.normalized() if out.length > 1e-4 else -Vector((0, 1, 0))
        rt = RAD[f][3]
        c = t - d * rt * .7 + out * rt * .78
        n = prim('uv', f'nail{f}', NAIL, radius=rt * .7, location=c)
        n.rotation_mode = 'QUATERNION'
        q1 = Vector((0, 0, 1)).rotation_difference(out); n.rotation_quaternion = q1
        n.scale = (.95, .95, .22)
        # knuckle bump on the proximal joint (back of the finger)
        k = J[2] if len(J) > 2 else J[1]
        kout = (k - (Vector((0, 0, 8)) if pose == 'upper_A' else Vector((0, 0, k.z))))
        if kout.length > 1e-4:
            prim('uv', f'knuck{f}', SKIN, radius=RAD[f][1] * .55, location=k + kout.normalized() * RAD[f][1] * .55)
        tips.append(t)

    # palm + forearm: rounded boxes in the hand frame
    def hbox(name, u0, u1, vs0, vs1, ws0, ws1, mat):
        bpy.ops.mesh.primitive_cube_add(location=(0, 0, 0)); ob = bpy.context.active_object; ob.name = name
        for vtx in ob.data.vertices:
            x, y, z = vtx.co
            near = x > 0
            u = u1 if near else u0
            vv = (vs1 if near else vs0); ww = (ws1 if near else ws0)
            v = vv[0] if y > 0 else vv[1]; w = ww[0] if z > 0 else ww[1]
            vtx.co = H(u, v, w)
        ob.modifiers.new('sub', 'SUBSURF').levels = 3; ob.modifiers['sub'].render_levels = 3
        ob.data.materials.append(mat)
        for p in ob.data.polygons: p.use_smooth = True
        return ob
    # one lofted body: knuckles -> palm -> wrist -> forearm (no gap at the wrist)
    secs = [(0.5, 3.55, -3.35, 1.0, -0.9), (-4.0, 3.45, -3.3, 1.1, -1.0), (-8.4, 2.55, -2.45, 1.15, -1.05), (-12.5, 2.65, -2.6, 1.45, -1.35), (-18, 2.95, -2.9, 1.75, -1.65)]
    vs, fc = [], []
    for (u, vp, vn, wp, wn) in secs:
        vs += [H(u, vp, wp), H(u, vp, wn), H(u, vn, wn), H(u, vn, wp)]
    for s in range(len(secs) - 1):
        a, b = s * 4, s * 4 + 4
        for k in range(4): fc.append((a + k, a + (k + 1) % 4, b + (k + 1) % 4, b + k))
    fc.append((3, 2, 1, 0)); n0 = (len(secs) - 1) * 4; fc.append((n0, n0 + 1, n0 + 2, n0 + 3))
    me = bpy.data.meshes.new('body'); me.from_pydata([tuple(v) for v in vs], [], fc); me.update()
    body = link(bpy.data.objects.new('body', me))
    body.modifiers.new('sub', 'SUBSURF').levels = 3; body.modifiers['sub'].render_levels = 3
    me.materials.append(SKIN)
    for p in me.polygons: p.use_smooth = True

    # thumb (from CMC on the palm side near the wrist, radial edge)
    cmc = H(-6.6, 2.5, -1.3)
    if pose == 'upper_A':
        tgt = Vector((0.15, -0.45, 8 + 2.6 * bulbS[2] + .95)); bow = Vector((0.3, -0.9, 0.35))
    elif pose == 'lower_S':
        tgt = Vector((0.25, -0.95, 4.75)); bow = Vector((0.25, -1.0, 0.12))
    else:
        tgt = Vector((0.45, -1.5, 5.2)); bow = Vector((0.25, -1.0, 0.12))
    TJ = chain_to(cmc, tgt, [3.4, 3.0, 2.6], bow)
    skin_chain('thumb', TJ, (1.5, 1.12, .95, .8), SKIN)
    a, t = TJ[-2], TJ[-1]; d = (t - a).normalized()
    side = Vector((0.15, -0.25, 1)).normalized(); side = (side - d * side.dot(d)).normalized()
    n = prim('uv', 'nailT', NAIL, radius=.52, location=t - d * .42 + side * .5)
    n.rotation_mode = 'QUATERNION'; n.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(side); n.scale = (1, 1.25, .28)

    # lab-coat sleeve
    cyl_between('sleeve', H(-13.0, 0.0, 0.2), H(-26, 0.2, 0.5), 3.3, 3.7, COAT)
    cyl_between('cuff', H(-12.8, 0.0, 0.2), H(-13.7, 0.0, 0.2), 3.42, 3.42, COAT)

    # light & camera (3/4 view so finger curl reads)
    bpy.ops.object.light_add(type='SUN', rotation=(math.radians(50), math.radians(-25), math.radians(-30)))
    bpy.context.active_object.data.energy = 3.0
    cam_d = bpy.data.cameras.new('cam'); cam_d.type = 'ORTHO'; cam_d.ortho_scale = 24
    cam = link(bpy.data.objects.new('cam', cam_d)); sc.camera = cam
    tgt_e = link(bpy.data.objects.new('aim', None)); tgt_e.location = (2.5, 0, 1.5)
    az, el = math.radians(AZ), math.radians(10)
    cam.location = (2.5 + 40 * math.sin(az) * math.cos(el), -40 * math.cos(az) * math.cos(el), 1.5 + 40 * math.sin(el))
    con = cam.constraints.new('TRACK_TO'); con.target = tgt_e; con.track_axis = 'TRACK_NEGATIVE_Z'; con.up_axis = 'UP_Y'
    sc.render.filepath = os.path.join(OUT, f'{pose}_az{AZ}.png')
    bpy.ops.render.render(write_still=True)

AZ = -35
for p in POSES:
    build(p)
print('done', POSES)
