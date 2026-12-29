"""Macuahuitl mexica low poly: encino, obsidiana, cuero y greca escalonada.

Uso: npm run models:macuahuitl   (agrega `-- --preview` para renderizar tomas)
Z recorre el arma: pomo en z=0, punta en z~0.98. Las navajas salen en ±X.
"""

import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lowpoly import *  # noqa: E402,F403

reset()
rnd = random.Random(1521)

WOOD = material("Encino", "#8b5a33", 0.85)
WOOD_DARK = material("EncinoOscuro", "#6f4526", 0.9)
RESIN = material("Resina", "#2a1a12", 0.6)
OBSIDIAN = material("Obsidiana", "#14161d", 0.22)
LEATHER = material("Cuero", "#4b2c1b", 0.9)
RED = material("RojoGrana", "#a8272b", 0.8)
TEAL = material("Turquesa", "#1f9c94", 0.6)
BONE = material("Hueso", "#e4d7b5", 0.85)

obs = []


def add(*a):
    obs.append(mesh_object(*a))
    return obs[-1]


# --------------------------------------------------------- cuerpo de madera
# (z, medio ancho, medio grosor, bisel)
PROFILE = [
    (0.000, 0.014, 0.012, 0.006), (0.010, 0.024, 0.020, 0.010), (0.030, 0.025, 0.021, 0.010),
    (0.042, 0.016, 0.015, 0.007), (0.150, 0.0165, 0.0155, 0.007), (0.265, 0.017, 0.015, 0.007),
    (0.300, 0.024, 0.014, 0.007), (0.335, 0.037, 0.0135, 0.006), (0.440, 0.039, 0.0135, 0.006),
    (0.560, 0.041, 0.0135, 0.006), (0.690, 0.043, 0.0135, 0.006), (0.820, 0.045, 0.0135, 0.006),
    (0.930, 0.046, 0.0130, 0.006), (0.962, 0.041, 0.0120, 0.006), (0.978, 0.029, 0.0095, 0.005),
]


def section(z, w, t, b):
    b2 = b * 1.3
    pts = [(-w + b2, -t), (w - b2, -t), (w, -t + b), (w, t - b), (w - b2, t), (-w + b2, t), (-w, t - b), (-w, -t + b)]
    return [(x + rnd.uniform(-0.0007, 0.0007), y, z) for x, y in pts]


vs = [q for row in PROFILE for q in section(*row)]
fs = [(r * 8 + i, r * 8 + (i + 1) % 8, r * 8 + 8 + (i + 1) % 8, r * 8 + 8 + i) for r in range(len(PROFILE) - 1) for i in range(8)]
fs += [tuple(range(8)), tuple(range(len(vs) - 8, len(vs)))]
body = add("Madera", vs, fs, WOOD)
body.data.materials.append(WOOD_DARK)
for poly in body.data.polygons:
    n = poly.normal
    if abs(n.y) < 0.9 or rnd.random() < 0.2:
        poly.material_index = 1


def half_width(z):
    return float(np.interp(z, [r[0] for r in PROFILE], [r[1] for r in PROFILE]))


# ---------------------------------------------------- resina y 8 navajas x lado
COUNT, Z0, Z1 = 8, 0.348, 0.934
PITCH = (Z1 - Z0) / COUNT
for sx, tag in ((1, "L"), (-1, "R")):
    rows = [Z0 - 0.006 + i * (Z1 - Z0 + 0.012) / 6 for i in range(7)]
    vs, fs = [], []
    for z in rows:
        w = half_width(z)
        vs += [(sx * (w - 0.004), -0.0062, z), (sx * (w + 0.0035), -0.0045, z), (sx * (w + 0.0035), 0.0045, z), (sx * (w - 0.004), 0.0062, z)]
    for r in range(6):
        fs += [(r * 4 + i, r * 4 + i + 1, r * 4 + i + 5, r * 4 + i + 4) for i in range(3)]
    fs += [(0, 1, 2, 3), tuple(range(24, 28))]
    add("Resina_" + tag, vs, fs, RESIN)
    for k in range(COUNT):
        a = Z0 + k * PITCH + 0.0022
        b = Z0 + (k + 1) * PITCH - 0.0022
        w = half_width((a + b) / 2)
        out = 0.0300 + rnd.uniform(-0.002, 0.003)
        c1, c2, c3 = rnd.uniform(0.004, 0.010), rnd.uniform(0.004, 0.010), rnd.uniform(-0.007, 0.007)
        mid = (a + b) / 2 + c3
        # base ancha, cresta central lascada y filo a cero
        base = [(w - 0.002, a), (w - 0.002, b)]
        ridge = [(w + out * 0.50, a + c1 * 0.8), (w + out * 0.58, mid), (w + out * 0.50, b - c2 * 0.8)]
        edge = [(w + out * 0.86, a + c1 * 0.4), (w + out, mid), (w + out * 0.88, b - c2 * 0.4)]
        ends = [(w + out * 0.45, a), (w + out * 0.45, b)]
        t = 0.0044
        vs = [(sx * x, -t, z) for x, z in base] + [(sx * x, -t * 0.92, z) for x, z in ridge]
        vs += [(sx * x, t, z) for x, z in base] + [(sx * x, t * 0.92, z) for x, z in ridge]
        vs += [(sx * x, 0, z) for x, z in edge] + [(sx * x, 0, z) for x, z in ends]
        fs = []
        for o in (0, 5):
            fs += [(o, o + 2, o + 3), (o, o + 3, o + 1), (o + 1, o + 3, o + 4)]
            fs += [(o + 2, 10, 11, o + 3), (o + 3, 11, 12, o + 4)]
            fs += [(o, 13, o + 2), (o + 2, 13, 10), (o + 1, o + 4, 14), (o + 4, 12, 14)]
        fs += [(0, 5, 13), (1, 14, 6), (0, 1, 6, 5)]
        add(f"Navaja_{tag}{k + 1}", vs, fs, OBSIDIAN)


# --------------------------------------------------- relieve pintado, dos caras
FACE = 0.0133
RELIEF = 0.0028


def slab(name, outline, mat, lift=RELIEF):
    """Polígono (x, z) extruido sobre ambas caras de la tabla."""
    for sy, tag in ((-1, "F"), (1, "B")):
        n = len(outline)
        vs = [(x, sy * (FACE + lift), z) for x, z in outline] + [(x, sy * (FACE - 0.002), z) for x, z in outline]
        fs = [tuple(range(n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
        add(name + tag, vs, fs, mat)


def rect(x0, x1, z0, z1):
    return [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]


GRECA = [
    "#.......",
    "##......",
    "###.....",
    "####....",
    "#####...",
    "######..",
    "########",
    "#......#",
    "#.####.#",
    "#.#..#.#",
    "#.#.##.#",
    "#.#....#",
    "#.######",
]
CELL = 0.0082


def greca(name, z0, mat, flip):
    """Greca escalonada (xicalcoliuhqui): escalera + gancho en espiral."""
    rows = GRECA[::-1] if flip else GRECA
    for r, row in enumerate(rows):
        row = row[::-1] if flip else row
        c = 0
        while c < 8:
            if row[c] == "#":
                e = c
                while e < 8 and row[e] == "#":
                    e += 1
                slab(f"{name}{r}_{c}", rect((c - 4) * CELL, (e - 4) * CELL, z0 + r * CELL, z0 + (r + 1) * CELL), mat)
                c = e
            c += 1


def circle(r, n, zc, phase=0.0):
    return [(r * math.cos(phase + 2 * math.pi * i / n), zc + r * math.sin(phase + 2 * math.pi * i / n)) for i in range(n)]


def band(name, z, h, mat):
    w = half_width(z) - 0.0085
    slab(name, rect(-w, w, z, z + h), mat)


band("BandaA", 0.350, 0.010, TEAL)
band("BandaB", 0.364, 0.005, BONE)
greca("GrecaA", 0.377, RED, False)
band("BandaC", 0.492, 0.005, BONE)

SUN = 0.640
for i in range(8):
    a = 2 * math.pi * i / 8 + math.pi / 8 * 0
    r0, r1 = 0.0290, 0.0440 if i % 2 == 0 else 0.0390
    if i in (0, 4):  # los rayos laterales no caben junto a las navajas
        r1 = 0.0355
    p = [(r0 * math.cos(a - 0.26), SUN + r0 * math.sin(a - 0.26)), (r1 * math.cos(a), SUN + r1 * math.sin(a)), (r0 * math.cos(a + 0.26), SUN + r0 * math.sin(a + 0.26))]
    slab(f"Rayo{i}", p, TEAL if i % 2 else BONE)
slab("SolA", circle(0.0285, 16, SUN), RED, 0.0030)
slab("SolB", circle(0.0205, 16, SUN), BONE, 0.0042)
slab("SolC", circle(0.0140, 8, SUN, math.pi / 8), TEAL, 0.0054)
slab("SolD", circle(0.0062, 8, SUN, math.pi / 8), OBSIDIAN, 0.0066)
for z in (0.530, 0.545, 0.735, 0.750):
    slab(f"Punto{z}", circle(0.0052, 8, z), BONE)
    for sx in (-1, 1):
        slab(f"Punto{z}{sx}", circle(0.0040, 6, z).copy() if False else [(x + sx * 0.019, q) for x, q in circle(0.0044, 8, z)], TEAL)

band("BandaD", 0.783, 0.005, BONE)
greca("GrecaB", 0.795, RED, True)
band("BandaE", 0.908, 0.005, BONE)
band("BandaF", 0.918, 0.010, TEAL)

# ------------------------------------------------------- mango de cuero y correa
TURNS = 15
for i in range(TURNS):
    z = 0.052 + i * (0.262 - 0.052) / (TURNS - 1)
    tilt = 0.22 if i % 2 else 0.16
    obs.append(ring(f"Cuero{i}", (0, 0, z), (tilt, 0.05, 1), 0.0182, 0.0050, LEATHER, 10, 4, 0.95, 1.75))
for z in (0.044, 0.272):
    obs.append(ring(f"Amarre{z}", (0, 0, z), (0, 0, 1), 0.0205, 0.0046, RED, 10, 4, 0.95, 1.2))

# correa: lazo que cuelga del pomo
path = [(0.000, 0.020, 0.036), (0.012, 0.034, 0.012), (0.026, 0.036, -0.040), (0.030, 0.032, -0.095), (0.016, 0.028, -0.140),
        (-0.008, 0.026, -0.150), (-0.028, 0.026, -0.112), (-0.028, 0.030, -0.050), (-0.014, 0.032, 0.008), (0.000, 0.020, 0.036)]
vs, fs = [], []
for i, q in enumerate(path):
    a, b = Vector(path[max(0, i - 1)]), Vector(path[min(len(path) - 1, i + 1)])
    t = (b - a).normalized()
    n = Vector((0, 1, 0)).cross(t).normalized()
    m = t.cross(n)
    for u, w in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
        vs.append(Vector(q) + n * 0.0026 * u + m * 0.0058 * w)
for i in range(len(path) - 1):
    fs += [(i * 4 + j, i * 4 + (j + 1) % 4, i * 4 + 4 + (j + 1) % 4, i * 4 + 4 + j) for j in range(4)]
add("Correa", vs, fs, LEATHER)

parent_all("Macuahuitl", obs)
# Una malla por material: menos draw calls en el navegador.
bpy.ops.object.select_all(action="DESELECT")
meshes = [o for o in obs]
for o in meshes:
    o.select_set(True)
bpy.context.view_layer.objects.active = body
bpy.ops.object.join()
body.name = body.data.name = "MacuahuitlMalla"

export("macuahuitl")

if "--preview" in sys.argv:
    c = (0, 0, 0.42)
    preview("macuahuitl", [((0, -4, 0.42), c, 1.22), ((-2.4, -3, 1.0), c, 1.22), ((4, 0, 0.42), c, 1.22), ((-0.8, -3, 0.9), (0, 0, 0.66), 0.55)], (460, 900))
