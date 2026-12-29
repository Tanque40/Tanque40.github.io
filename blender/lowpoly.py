"""Utilidades para esculpir con campos de distancia (SDF) y exportar low poly.

Cada pieza se describe como unión suave de elipsoides y cápsulas, se convierte
en malla con OpenVDB y se decima para obtener las facetas.
Convención: Z arriba, el personaje mira hacia -Y, unidades en metros.
"""

import math
import os

import bmesh
import bpy
import numpy as np
import openvdb
from mathutils import Vector

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


# ---------------------------------------------------------------- campos SDF
def v(*a):
    return np.array(a, dtype=np.float32)


def unit(a):
    a = np.asarray(a, dtype=np.float32)
    return a / np.linalg.norm(a)


def rot(rx=0, ry=0, rz=0):
    rx, ry, rz = (math.radians(a) for a in (rx, ry, rz))
    cx, sx, cy, sy, cz, sz = (f(a) for a in (rx, ry, rz) for f in (math.cos, math.sin))
    X = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    Y = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Z = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return (Z @ Y @ X).astype(np.float32)


def ell(p, c, r, R=None):
    """Elipsoide; R es la matriz de rotación local -> mundo."""
    q = p - v(*c)
    if R is not None:
        q = q @ R
    r = v(*r)
    k0 = np.linalg.norm(q / r, axis=1)
    k1 = np.linalg.norm(q / (r * r), axis=1)
    return k0 * (k0 - 1.0) / np.maximum(k1, 1e-6)


def cap(p, a, b, ra, rb):
    """Cápsula con radio variable entre a y b."""
    a, b = v(*a), v(*b)
    ab = b - a
    t = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1)
    return np.linalg.norm(p - a - t[:, None] * ab, axis=1) - (ra + (rb - ra) * t)


def box(p, c, h, R=None, r=0.0):
    q = p - v(*c)
    if R is not None:
        q = q @ R
    q = np.abs(q) - (v(*h) - r)
    return np.linalg.norm(np.maximum(q, 0), axis=1) + np.minimum(q.max(axis=1), 0) - r


def smin(a, b, k):
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k * 0.25


def smax(a, b, k):
    return -smin(-a, -b, k)


def blend(k, *ds):
    out = ds[0]
    for d in ds[1:]:
        out = smin(out, d, k)
    return out


def mirror(p):
    q = p.copy()
    q[:, 0] = np.abs(q[:, 0])
    return q


# ------------------------------------------------------------------- mallas
def srgb(hexa):
    c = [int(hexa[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]


def material(name, hexa, rough=0.8, metal=0.0):
    m = bpy.data.materials.get(name)
    if m:
        return m
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = (*srgb(hexa), 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    m.diffuse_color = (*srgb(hexa), 1)
    return m


def mesh_object(name, verts, faces, mat):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(map(float, q)) for q in verts], [], [tuple(map(int, f)) for f in faces])
    me.materials.append(mat)
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    return ob


def clean(me):
    """Quita caras degeneradas o repetidas que deja la decimación."""
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.dissolve_degenerate(bm, dist=1e-5, edges=bm.edges)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    seen, dup = set(), []
    for f in bm.faces:
        key = frozenset(q.index for q in f.verts)
        (dup.append(f) if key in seen else seen.add(key))
    bmesh.ops.delete(bm, geom=dup, context="FACES")
    bm.to_mesh(me)
    bm.free()
    me.validate()


def sculpt(name, field, lo, hi, voxel, tris, mat, symmetric=False):
    """Convierte un campo en malla y la decima a ~tris triángulos."""
    lo, hi = np.array(lo, float), np.array(hi, float)
    n = np.ceil((hi - lo) / voxel).astype(int) + 1
    ax = [(lo[i] + np.arange(n[i]) * voxel).astype(np.float32) for i in range(3)]
    P = np.stack(np.meshgrid(*ax, indexing="ij"), -1).reshape(-1, 3)
    d = np.concatenate([field(c) for c in np.array_split(P, max(1, len(P) // 400_000))])
    d = np.clip(d, -4 * voxel, 4 * voxel).reshape(n).astype(np.float32)
    g = openvdb.FloatGrid(4 * voxel)
    g.copyFromArray(d)
    pts, quads = g.convertToQuads(isovalue=0.0)
    ob = mesh_object(name, pts * voxel + lo, quads, mat)
    count = len(quads) * 2
    m = ob.modifiers.new("low", "DECIMATE")
    m.ratio = min(1.0, tris / count)
    m.use_collapse_triangulate = True
    if symmetric:
        m.use_symmetry = True
        m.symmetry_axis = "X"
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.modifier_apply(modifier=m.name)
    ob.select_set(False)
    clean(ob.data)
    return ob


def mirrored_copy(ob, name):
    me = ob.data.copy()
    for vert in me.vertices:
        vert.co.x *= -1
    me.flip_normals()
    out = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(out)
    return out


def ring(name, center, axis, radius, tube, mat, seg=14, sides=5, squash=1.0, flat=1.0):
    """Toro low poly orientado según axis (correas, pulseras, amarres)."""
    z = Vector(axis).normalized()
    x = z.orthogonal().normalized()
    y = z.cross(x)
    vs, fs = [], []
    for i in range(seg):
        a = 2 * math.pi * i / seg
        out = x * math.cos(a) + y * math.sin(a) * squash
        for j in range(sides):
            b = 2 * math.pi * j / sides
            vs.append(Vector(center) + out * (radius + tube * math.cos(b)) + z * tube * flat * math.sin(b))
    for i in range(seg):
        for j in range(sides):
            a, b = i * sides, ((i + 1) % seg) * sides
            k = (j + 1) % sides
            fs.append((a + j, b + j, b + k, a + k))
    return mesh_object(name, vs, fs, mat)


# ----------------------------------------------------- escena, vista y salida
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def parent_all(name, obs):
    root = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(root)
    for o in obs:
        for poly in o.data.polygons:
            poly.use_smooth = False
        o.parent = root
    return root


def tri_count():
    return sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == "MESH" for p in o.data.polygons)


def export(stem, normals=True):
    """Guarda blender/<stem>.blend y public/models/<stem>.glb.

    Sin normales el archivo pesa mucho menos; la web las recalcula por cara.
    """
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(ROOT, "public", "models", stem + ".glb"),
        export_format="GLB",
        export_yup=True,
        export_apply=True,
        export_animations=False,
        export_normals=normals,
        export_texcoords=False,
        export_cameras=False,
        export_lights=False,
    )
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT, "blender", stem + ".blend"))
    print("EXPORT", stem, "tris", tri_count())


def preview(stem, shots, size=(560, 900), bg="#8a8f98"):
    """Renderiza varias tomas [(ojo, objetivo, escala_orto)] en una tira PNG."""
    s = bpy.context.scene
    w = bpy.data.worlds.new("w")
    s.world = w
    w.use_nodes = True
    b = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND")
    b.inputs[0].default_value = (*srgb(bg), 1)
    b.inputs[1].default_value = 0.7
    for e, power in (((-2, -3, 4), 3.2), ((3, -1.5, 2), 1.0), ((1, 4, 3), 2.0)):
        L = bpy.data.lights.new("sun", "SUN")
        L.energy = power
        o = bpy.data.objects.new("sun", L)
        s.collection.objects.link(o)
        o.rotation_euler = (-Vector(e)).to_track_quat("-Z", "Y").to_euler()
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    s.collection.objects.link(cam)
    cam.data.type = "ORTHO"
    s.camera = cam
    s.render.resolution_x, s.render.resolution_y = size
    s.view_settings.view_transform = "Standard"
    out = os.path.join(ROOT, "blender", "previews")
    os.makedirs(out, exist_ok=True)
    tiles = []
    for i, (eye, target, scale) in enumerate(shots):
        cam.location = eye
        cam.rotation_euler = (Vector(target) - Vector(eye)).to_track_quat("-Z", "Y").to_euler()
        cam.data.ortho_scale = scale
        s.render.filepath = os.path.join(out, f"_{stem}{i}.png")
        bpy.ops.render.render(write_still=True)
        im = bpy.data.images.load(s.render.filepath)
        tiles.append(np.array(im.pixels[:], np.float32).reshape(size[1], size[0], 4))
        os.remove(s.render.filepath)
    strip = np.concatenate(tiles, 1)
    im = bpy.data.images.new("strip", strip.shape[1], strip.shape[0])
    im.pixels.foreach_set(strip.ravel())
    im.filepath_raw = os.path.join(out, stem + ".png")
    im.file_format = "PNG"
    im.save()
