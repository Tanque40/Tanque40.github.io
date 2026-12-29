"""Avatar low poly de Bruno con la ropa de Toji Fushiguro.

Uso: npm run models:avatar   (agrega `-- --preview` para renderizar tomas)
"""

import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lowpoly import *  # noqa: E402,F403
from mathutils.bvhtree import BVHTree  # noqa: E402

reset()

SKIN = material("Piel", "#c98d68", 0.75)
LIPS = material("Labios", "#b06f5a", 0.8)
HAIR = material("Cabello", "#1b1615", 0.6)
FADE = material("CabelloCorto", "#2c2320", 0.85)
MOUTH = material("Boca", "#5a2a24", 0.8)
WHITE = material("Esclera", "#ece7df", 0.5)
IRIS = material("Iris", "#2c1a12", 0.3)
SHIRT = material("Playera", "#1d1e24", 0.55)
PANTS = material("Pantalon", "#d9d3c4", 0.95)
BELT = material("Cinturon", "#121216", 0.6)
SHOE = material("Zapatilla", "#17171b", 0.7)
SOLE = material("Suela", "#3a3734", 0.9)
RED = material("Pulsera", "#b3202c", 0.7)
WATCH = material("Reloj", "#0d0e11", 0.35)

# Puntos del brazo izquierdo (+X); el derecho es su espejo.
S, E, W = v(0.262, 0.012, 1.478), v(0.372, 0.035, 1.205), v(0.432, -0.040, 0.965)
UP, FO = unit(E - S), unit(W - E)


def frame(axis, side=(0, -1, 0)):
    """Matriz con Z local sobre axis y -Y local hacia el frente."""
    z = unit(axis)
    y = -unit(np.asarray(side) - z * np.dot(side, z))
    return np.stack([np.cross(y, z), y, z], 1).astype(np.float32)


RU, RF = frame(UP), frame(FO)


# ------------------------------------------------------------------- cuerpo
def torso(p):
    p = mirror(p)
    d = blend(
        0.07,
        ell(p, (0, 0.012, 1.365), (0.205, 0.136, 0.20)),
        ell(p, (0, 0.02, 1.465), (0.235, 0.105, 0.095)),
        ell(p, (0, 0.000, 1.13), (0.180, 0.134, 0.21)),
        ell(p, (0, 0.005, 0.99), (0.187, 0.142, 0.11)),
        ell(p, (0.165, 0.045, 1.35), (0.076, 0.088, 0.16), rot(0, 14, 0)),
    )
    d = blend(
        0.035,
        d,
        cap(p, (0.045, 0.030, 1.620), (0.20, 0.026, 1.535), 0.046, 0.044),
        cap(p, (0, 0.028, 1.50), (0, 0.004, 1.77), 0.084, 0.064),
        ell(p, (0.078, 0.100, 1.42), (0.080, 0.042, 0.11), rot(0, 12, 0)),
    )
    # pectorales, abdomen y oblicuos marcados bajo la playera
    d = smin(d, ell(p, (0.100, -0.080, 1.412), (0.112, 0.046, 0.074), rot(-8, 16, 0)), 0.034)
    for z, r in ((1.262, 0.037), (1.192, 0.036), (1.122, 0.036)):
        d = smin(d, ell(p, (0.041, -0.1125, z), (0.040, 0.025, r)), 0.026)
    return smin(d, ell(p, (0.128, -0.040, 1.18), (0.044, 0.066, 0.115), rot(0, -8, 0)), 0.05)


def upper_arm(p):
    delt = ell(p, S + v(0.006, 0, -0.012), (0.078, 0.086, 0.104), RU)
    d = blend(
        0.03,
        cap(p, S, E, 0.066, 0.050),
        ell(p, S + UP * 0.165 + v(0, -0.026, 0), (0.054, 0.052, 0.090), RU),
        ell(p, S + UP * 0.150 + v(0.008, 0.032, 0), (0.056, 0.052, 0.105), RU),
    )
    return smin(d, delt, 0.018)


def forearm(p):
    return blend(
        0.03,
        cap(p, E, W, 0.049, 0.032),
        ell(p, E + FO * 0.075 + v(0.012, -0.012, 0), (0.054, 0.052, 0.088), RF),
        ell(p, E + FO * 0.10 + v(-0.012, 0.008, 0), (0.043, 0.048, 0.090), RF),
    )


SLEEVE = 0.150


def shirt(p):
    q = mirror(p)
    arm = smax(upper_arm(q), (q - S) @ UP - SLEEVE, 0.006)
    d = smin(torso(p), arm, 0.03) - 0.007
    d = np.maximum(d, 0.985 - p[:, 2])
    return smax(d, -cap(p, (0, -0.004, 1.592), (0, 0.012, 1.80), 0.092, 0.098), 0.006)


def neck(p):
    return np.maximum(torso(p), np.maximum(1.47 - p[:, 2], np.maximum(ell(p, (0, 0, 1.62), (0.135, 0.16, 0.18)), p[:, 2] - 1.755)))


def arm(p):
    d = smin(upper_arm(p), forearm(p), 0.03)
    return np.maximum(d, SLEEVE - 0.03 - (p - S) @ UP)


def hand(p):
    R = frame(unit(v(0.10, -0.14, -1.0)))
    q = ((p - W) @ R) * v(-1, 1, 1)  # x: dorso(+)/palma(-) , -y: pulgar, z: hacia los dedos
    d = blend(
        0.016,
        cap(q, (0, 0, -0.02), (0, 0, 0.03), 0.032, 0.030),
        ell(q, (0.002, 0.0, 0.060), (0.024, 0.047, 0.050)),
    )
    for i, (y, ln) in enumerate(((-0.034, 0.95), (-0.012, 1.08), (0.011, 1.0), (0.032, 0.82))):
        a = v(0.004, y, 0.092)
        b = a + v(-0.008, 0, 0.040) * ln
        c = b + v(-0.027, 0, 0.022) * ln
        e = c + v(-0.022, 0, -0.012) * ln
        f = np.minimum(np.minimum(cap(q, a, b, 0.0135, 0.0125), cap(q, b, c, 0.0125, 0.0115)), cap(q, c, e, 0.0115, 0.0095))
        d = smin(d, f, 0.006)
    th = np.minimum(
        cap(q, (-0.006, -0.030, 0.030), (-0.022, -0.054, 0.068), 0.018, 0.0145),
        cap(q, (-0.022, -0.054, 0.068), (-0.032, -0.050, 0.102), 0.0145, 0.0105),
    )
    return smin(d, th, 0.012)


# Puño cerrado sobre el mango del macuahuitl (eje y local, hoja hacia el pulgar).
GRIP = v(-0.042, 0, 0.066)


def hand_frame():
    return frame(unit(v(0.10, -0.14, -1.0)))


def fist(p):
    q = ((p - W) @ hand_frame()) * v(-1, 1, 1)
    d = blend(
        0.016,
        cap(q, (0, 0, -0.02), (0, 0, 0.03), 0.032, 0.030),
        ell(q, (0.002, 0.0, 0.056), (0.020, 0.046, 0.046)),
    )

    def around(deg, y, r):
        a = math.radians(deg)
        return (GRIP[0] + r * math.cos(a), y, GRIP[2] + r * math.sin(a))

    for y, r in ((-0.034, 0.0375), (-0.011, 0.039), (0.012, 0.038), (0.034, 0.036)):
        pts = [around(a, y, r) for a in (35, 85, 140, 195, 240)]
        f = np.min([cap(q, a, b, 0.0130 - i * 0.0006, 0.0124 - i * 0.0006) for i, (a, b) in enumerate(zip(pts, pts[1:]))], axis=0)
        d = smin(d, f, 0.005)
    th = np.minimum(
        cap(q, (-0.006, -0.032, 0.026), (-0.040, -0.052, 0.022), 0.018, 0.0145),
        cap(q, (-0.040, -0.052, 0.022), (-0.088, -0.044, 0.058), 0.0145, 0.0115),
    )
    return smin(d, th, 0.010)


# --------------------------------------------------------------- ropa y pies
def pants(p):
    q = mirror(p)
    leg = blend(
        0.05,
        cap(q, (0.092, 0.005, 0.93), (0.140, -0.018, 0.53), 0.122, 0.118),
        cap(q, (0.140, -0.018, 0.53), (0.160, 0.012, 0.235), 0.116, 0.124),
        ell(q, (0.085, 0.075, 0.90), (0.105, 0.085, 0.11)),
    )
    leg = smin(leg, cap(q, (0.158, 0.014, 0.20), (0.158, 0.018, 0.095), 0.100, 0.050), 0.02)
    # caída de tela: pliegues largos en diagonal y tela arremangada en el tobillo
    ang = np.arctan2(q[:, 1], q[:, 0] - 0.15)
    z = q[:, 2]
    drape = np.clip((0.90 - z) * 3, 0, 1) * np.clip((z - 0.12) * 8, 0, 1)
    leg = leg + 0.0075 * drape * np.sin(ang * 4 + z * 11)
    leg = leg + 0.0060 * np.exp(-(((z - 0.19) / 0.06) ** 2)) * np.sin(z * 95 + 1.3 * np.sin(ang * 2))
    leg = leg + 0.0045 * np.exp(-(((z - 0.52) / 0.09) ** 2)) * np.sin(z * 48 + ang * 4.0)
    d = blend(0.045, leg, ell(p, (0, 0.004, 0.985), (0.196, 0.152, 0.12)))
    return np.maximum(np.maximum(d, z - 1.035), 0.085 - z)


def belt(p):
    d = np.maximum(ell(p, (0, 0.002, 1.02), (0.206, 0.162, 0.17)), np.abs(p[:, 2] - 1.022) - 0.024)
    knot = box(p, (0, -0.166, 1.022), (0.030, 0.012, 0.026), None, 0.006)
    tails = np.minimum(
        box(p, (0.024, -0.168, 0.945), (0.015, 0.006, 0.070), rot(4, -9, 0)),
        box(p, (-0.020, -0.166, 0.955), (0.015, 0.006, 0.060), rot(4, 11, 0)),
    )
    return np.minimum(np.minimum(d, knot), tails)


FOOT = rot(0, 0, 9)


def foot_local(p):
    return (p - v(0.158, 0.02, 0)) @ FOOT


def ankle(p):
    q = foot_local(p)
    return np.maximum(cap(q, (0, 0.01, 0.14), (0, 0.005, 0.05), 0.037, 0.040), 0.03 - q[:, 2])


def shoe(p):
    q = foot_local(p)
    d = blend(
        0.04,
        ell(q, (0, 0.030, 0.040), (0.044, 0.055, 0.046)),
        ell(q, (0.002, -0.060, 0.036), (0.049, 0.10, 0.042)),
        ell(q, (0.000, -0.135, 0.028), (0.053, 0.070, 0.032)),
    )
    d = smax(d, -ell(q, (0, 0.0, 0.098), (0.034, 0.062, 0.030)), 0.006)
    return np.maximum(d, 0.014 - q[:, 2])


def sole(p):
    q = foot_local(p)
    flat = q * v(1, 1, 0)
    d = blend(
        0.04,
        ell(flat, (0, 0.030, 0), (0.049, 0.060, 0.05)),
        ell(flat, (0.002, -0.060, 0), (0.052, 0.10, 0.05)),
        ell(flat, (0.000, -0.135, 0), (0.057, 0.076, 0.05)),
    )
    return np.maximum(d, np.abs(q[:, 2] - 0.009) - 0.009)


# ------------------------------------------------------------------- cabeza
def cranium(p):
    return ell(p, (0, 0.012, 1.790), (0.088, 0.102, 0.092))


def head(p):
    q = mirror(p)
    d = blend(
        0.028,
        cranium(q),
        ell(q, (0, -0.030, 1.725), (0.072, 0.073, 0.095)),
        box(q, (0, -0.032, 1.668), (0.058, 0.054, 0.034), None, 0.020),
        ell(q, (0.047, -0.004, 1.672), (0.020, 0.034, 0.028)),
    )
    d = blend(
        0.026,
        d,
        box(q, (0, -0.080, 1.638), (0.031, 0.019, 0.016), None, 0.010),
        ell(q, (0.044, -0.064, 1.722), (0.026, 0.024, 0.018)),
        ell(q, (0, -0.084, 1.672), (0.034, 0.024, 0.022)),
        cap(q, (0.014, -0.092, 1.768), (0.054, -0.078, 1.768), 0.014, 0.012),
    )
    d = smax(d, -ell(q, (0.036, -0.114, 1.744), (0.024, 0.017, 0.012)), 0.012)
    d = smin(d, cap(q, (0, -0.096, 1.757), (0, -0.117, 1.711), 0.0095, 0.0150), 0.012)
    d = smin(d, ell(q, (0.0175, -0.106, 1.7055), (0.0120, 0.013, 0.0095)), 0.006)
    ear = ell(q, (0.0855, 0.012, 1.738), (0.010, 0.022, 0.034), rot(10, 10, 16))
    ear = smax(ear, -ell(q, (0.0975, 0.004, 1.742), (0.010, 0.012, 0.020), rot(10, 10, 16)), 0.004)
    # base que rellena el hueco entre la oreja y el cráneo
    d = smin(d, ell(q, (0.074, 0.016, 1.738), (0.014, 0.017, 0.029)), 0.012)
    return smin(d, ear, 0.012)


HAIRLINE_Y = [-0.12, -0.078, -0.060, -0.046, -0.036, -0.018, -0.006, 0.03, 0.055, 0.075, 0.13]
HAIRLINE_Z = [1.822, 1.820, 1.806, 1.782, 1.738, 1.736, 1.776, 1.776, 1.725, 1.708, 1.700]
rnd = random.Random(11)
TUFTS = []
for row, (y, n, width, ln, r0) in enumerate(
    (
        (-0.076, 5, 0.104, 0.050, 0.020),
        (-0.050, 6, 0.136, 0.046, 0.021),
        (-0.018, 6, 0.146, 0.040, 0.022),
        (0.018, 6, 0.144, 0.034, 0.022),
        (0.052, 5, 0.120, 0.030, 0.022),
        (0.080, 4, 0.080, 0.024, 0.020),
    )
):
    for i in range(n):
        x = (i / (n - 1) - 0.5) * width + rnd.uniform(-0.006, 0.006)
        z = 1.860 - 6.5 * x * x - 4.5 * max(0, y) ** 2 - 3.0 * min(0, y) ** 2
        lean = 0.55 + x * 4.0 + rnd.uniform(-0.2, 0.2)  # peinado hacia arriba y a su izquierda
        d = unit((lean, (-0.45, -0.15, 0.05, 0.25, 0.5, 0.9)[row] + rnd.uniform(-0.15, 0.15), 1.0))
        a = v(x, y, z)
        TUFTS.append((a, a + d * ln * rnd.uniform(0.85, 1.2), r0))


def hairline(p):
    return np.interp(p[:, 1], HAIRLINE_Y, HAIRLINE_Z) - p[:, 2]


def hair_sides(p):
    return np.maximum(cranium(p) - 0.0055, hairline(p) * 0.8)


def hair_top(p):
    d = smin(cranium(p) - 0.0095, ell(p, (0.002, -0.004, 1.842), (0.088, 0.096, 0.044)), 0.02)
    for a, b, r in TUFTS:
        d = smin(d, cap(p, a, b, r, 0.003), 0.007)
        # contorno: sube en la frente y deja ver el degradado sobre las orejas
    edge = np.interp(p[:, 1], (-0.12, -0.08, -0.055, -0.02, 0.05, 0.12), (1.826, 1.822, 1.800, 1.788, 1.778, 1.760))
    zig = 0.005 * np.sin(np.arctan2(p[:, 0], -p[:, 1]) * 17)
    return np.maximum(d, (edge + zig - p[:, 2]) * 0.8)


# ----------------------------------------------------------------- construir
obs = []


def add(*a, **k):
    o = sculpt(*a, **k)
    obs.append(o)
    return o


def pair(name, *a, **k):
    o = add(name + "_L", *a, **k)
    obs.append(mirrored_copy(o, name + "_R"))
    return o


add("Playera", shirt, (-0.43, -0.22, 0.96), (0.43, 0.22, 1.68), 0.007, 1500, SHIRT, symmetric=True)
add("Cuello", neck, (-0.17, -0.16, 1.45), (0.17, 0.18, 1.80), 0.007, 260, SKIN, symmetric=True)
add("Pantalon", pants, (-0.32, -0.21, 0.06), (0.32, 0.24, 1.06), 0.008, 1500, PANTS, symmetric=True)
add("Cinturon", belt, (-0.23, -0.20, 0.85), (0.23, 0.19, 1.07), 0.004, 420, BELT)
pair("Brazo", arm, (0.20, -0.14, 0.93), (0.54, 0.16, 1.42), 0.006, 420, SKIN)
add("Mano_L", hand, (0.35, -0.15, 0.78), (0.53, 0.06, 1.00), 0.003, 480, SKIN)
hilt = add("PunoBase", fist, (0.30, -0.17, 0.78), (0.55, 0.08, 1.00), 0.003, 560, SKIN)
obs.append(mirrored_copy(hilt, "Mano_R"))
obs.remove(hilt)
bpy.data.objects.remove(hilt)
pair("Tobillo", ankle, (0.09, -0.06, 0.02), (0.23, 0.10, 0.20), 0.006, 60, SKIN)
pair("Zapatilla", shoe, (0.08, -0.22, 0.0), (0.28, 0.12, 0.11), 0.005, 240, SHOE)
pair("Suela", sole, (0.08, -0.23, -0.01), (0.28, 0.13, 0.03), 0.004, 110, SOLE)
face = add("Cabeza", head, (-0.13, -0.16, 1.59), (0.13, 0.15, 1.90), 0.0035, 1500, SKIN, symmetric=True)
add("CabelloLados", hair_sides, (-0.12, -0.13, 1.66), (0.12, 0.14, 1.90), 0.004, 420, FADE, symmetric=True)
add("Cabello", hair_top, (-0.14, -0.17, 1.74), (0.17, 0.17, 1.98), 0.004, 950, HAIR)

# Ojos y cejas: polígonos proyectados sobre la cara ya facetada.
tree = BVHTree.FromPolygons([q.co for q in face.data.vertices], [tuple(q.vertices) for q in face.data.polygons])


def surface(x, z):
    hit = tree.ray_cast(Vector((x, -0.4, z)), Vector((0, 1, 0)))[0]
    return hit.y if hit else -0.08


M0, M1, M2 = surface(0, 1.671), surface(0.014, 1.671), surface(0.027, 1.670)


def lips_upper(p):
    q = mirror(p)
    return np.minimum(
        cap(q, (0.000, M0 + 0.0014, 1.6738), (0.016, M1 + 0.0018, 1.6738), 0.0052, 0.0046),
        cap(q, (0.016, M1 + 0.0018, 1.6738), (0.029, M2 + 0.0008, 1.6702), 0.0046, 0.0018),
    )


def lips_lower(p):
    q = mirror(p)
    return np.minimum(
        cap(q, (0, M0 + 0.0016, 1.6642), (0.013, M1 + 0.0018, 1.6650), 0.0064, 0.0054),
        cap(q, (0.013, M1 + 0.0018, 1.6650), (0.027, M2 + 0.0008, 1.6695), 0.0054, 0.0016),
    )


add("LabioSup", lips_upper, (-0.04, -0.14, 1.655), (0.04, -0.06, 1.69), 0.0015, 110, LIPS, symmetric=True)
add("LabioInf", lips_lower, (-0.04, -0.14, 1.645), (0.04, -0.06, 1.68), 0.0015, 110, LIPS, symmetric=True)

EYE = v(0.0365, 0, 1.7440)
# (x hacia afuera, z) del contorno del ojo entrecerrado
TOP = [(-0.0165, -0.0025), (-0.0085, 0.0034), (0.0020, 0.0048), (0.0110, 0.0034), (0.0175, -0.0002)]
BOT = [(0.0105, -0.0050), (0.0010, -0.0066), (-0.0090, -0.0056)]
EYE_Y = min(surface(EYE[0] + x, EYE[2] + z) for x, z in TOP + BOT + [(0, 0)])


def eye_y(x, off):
    """Superficie curva del ojo: envuelve ligeramente hacia la sien."""
    return EYE_Y + 6.0 * (x + 0.004) ** 2 - off + 0.10 * max(0, x)


def patch(name, pts, off, mat, sx):
    vs = [(sx * (EYE[0] + x), eye_y(x, off), EYE[2] + z) for x, z in pts]
    cx = sum(q[0] for q in pts) / len(pts)
    cz = sum(q[1] for q in pts) / len(pts)
    vs.append((sx * (EYE[0] + cx), eye_y(cx, off), EYE[2] + cz))
    back = [(x, y + 0.010, z) for x, y, z in vs[:-1]]
    n = len(pts)
    fs = [(i, (i + 1) % n, n) for i in range(n)]
    fs += [(i, (i + 1) % n, n + 1 + (i + 1) % n, n + 1 + i) for i in range(n)]
    fs.append(tuple(range(n + 1, 2 * n + 1)))
    obs.append(mesh_object(name, vs + back, fs, mat))


def strip(name, top, bottom, depth, mat, sx, y_of):
    n = len(top)
    vs = [(sx * x, y_of(x, z) - depth, z) for x, z in top + bottom]
    vs += [(x, y + depth + 0.006, z) for x, y, z in vs]
    fs = []
    for i in range(n - 1):
        fs.append((i, i + 1, n + i + 1, n + i))
        fs.append((2 * n + i, 3 * n + i, 3 * n + i + 1, 2 * n + i + 1))
        fs.append((i, 2 * n + i, 2 * n + i + 1, i + 1))
        fs.append((n + i, n + i + 1, 3 * n + i + 1, 3 * n + i))
    for i in (0, n - 1):
        fs.append((i, n + i, 3 * n + i, 2 * n + i))
    obs.append(mesh_object(name, vs, fs, mat))


for sx, tag in ((1, "L"), (-1, "R")):
    patch("Ojo_" + tag, TOP + BOT, 0.0006, WHITE, sx)
    iris = [(0.0072 * math.cos(a), 0.0072 * math.sin(a)) for a in (i * math.pi / 5 for i in range(10))]
    iris = [(x - 0.0002, max(-0.0060, min(0.0042, z - 0.0006))) for x, z in iris]
    patch("Iris_" + tag, iris, 0.0016, IRIS, sx)
    patch("Brillo_" + tag, [(sx * 0.0022 + a, 0.0020 + b) for a, b in ((-0.0012, 0), (0, 0.0012), (0.0012, 0), (0, -0.0012))], 0.0023, WHITE, sx)
    lid = lambda x, z: eye_y(x - EYE[0], 0.0010)
    strip(
        "Parpado_" + tag,
        [(EYE[0] + x * 1.06, EYE[2] + z + t) for (x, z), t in zip(TOP, (0.0008, 0.0024, 0.0028, 0.0028, 0.0016))],
        [(EYE[0] + x * 1.02, EYE[2] + z - 0.0004) for x, z in TOP],
        0.0012, HAIR, sx, lid,
    )
    brow_top = [(0.0145, 1.7660), (0.0260, 1.7715), (0.0400, 1.7755), (0.0530, 1.7735), (0.0640, 1.7640)]
    brow_bot = [(0.0150, 1.7575), (0.0265, 1.7612), (0.0400, 1.7660), (0.0520, 1.7665), (0.0630, 1.7615)]
    strip("Ceja_" + tag, brow_top, brow_bot, 0.0035, HAIR, sx, surface)

for sx, tag in ((1, "L"), (-1, "R")):
    xs = (0.0, 0.010, 0.020, 0.030)
    strip(
        "Boca_" + tag,
        [(x, z + 0.0011) for x, z in zip(xs, (1.6697, 1.6703, 1.6698, 1.6692))],
        [(x, z - 0.0009) for x, z in zip(xs, (1.6697, 1.6703, 1.6698, 1.6692))],
        0.0036, MOUTH, sx, lambda x, z: float(np.interp(x, (0, 0.014, 0.027), (M0, M1, M2))) + 0.12 * max(0, x - 0.012),
    )

# Cabeza un poco más grande que lo natural: lee mejor en low poly.
PIVOT, HEAD_SCALE = Vector((0, 0.01, 1.62)), 1.07
for o in obs:
    if o.name.startswith(("Cabe", "Labio", "Ojo", "Iris", "Brillo", "Parpado", "Ceja", "Boca")):
        for q in o.data.vertices:
            q.co = PIVOT + (q.co - PIVOT) * HEAD_SCALE

# Accesorios de la foto: reloj en la muñeca izquierda, pulseras rojas en la derecha.
wr = W - FO * 0.022
obs.append(ring("RelojCorrea", wr, FO, 0.0370, 0.0050, WATCH, 14, 4, 1.0, 1.9))
side = unit(v(1, -0.25, 0) - FO * np.dot(v(1, -0.25, 0), FO))
bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.023, depth=0.013, location=Vector(wr + side * 0.041))
dial = bpy.context.object
dial.name = "RelojCaratula"
dial.rotation_euler = Vector(side).to_track_quat("Z", "Y").to_euler()
dial.data.materials.append(WATCH)
obs.append(dial)
mx = v(-1, 1, 1)
for i, t in enumerate((0.020, 0.034)):
    obs.append(ring(f"Pulsera{i}", (W - FO * t) * mx, FO * mx, 0.0365 + i * 0.0012, 0.0036, RED, 14, 4))


# ---------------------------------------------------------------- esqueleto
def ramp(x, lo, hi):
    t = np.clip((np.asarray(x) - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


HIP, KNEE, ANKLE = v(0.100, 0.010, 0.920), v(0.142, -0.022, 0.530), v(0.160, 0.030, 0.095)
BONES = [
    ("Pelvis", (0, 0.01, 0.98), (0, 0.01, 1.08), None),
    ("Torso", (0, 0.01, 1.08), (0, 0.01, 1.28), "Pelvis"),
    ("Pecho", (0, 0.01, 1.28), (0, 0.01, 1.56), "Torso"),
    ("Cabeza", (0, 0.02, 1.60), (0, 0.02, 1.85), "Pecho"),
]
for sx, tag in ((1, "L"), (-1, "R")):
    m = v(sx, 1, 1)
    BONES += [
        ("Brazo_" + tag, S * m, E * m, "Pecho"),
        ("Antebrazo_" + tag, E * m, W * m, "Brazo_" + tag),
        ("Mano_" + tag, W * m, (W + unit(v(0.10, -0.14, -1.0)) * 0.08) * m, "Antebrazo_" + tag),
        ("Muslo_" + tag, HIP * m, KNEE * m, "Pelvis"),
        ("Pierna_" + tag, KNEE * m, ANKLE * m, "Muslo_" + tag),
        ("Pie_" + tag, ANKLE * m, (ANKLE + v(0.02, -0.14, -0.05)) * m, "Pierna_" + tag),
    ]

rig = bpy.data.objects.new("Avatar", bpy.data.armatures.new("Esqueleto"))
bpy.context.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode="EDIT")
for name, a, b, up in BONES:
    bone = rig.data.edit_bones.new("H_" + name)
    bone.head, bone.tail = Vector(map(float, a)), Vector(map(float, b))
    if up:
        bone.parent = rig.data.edit_bones["H_" + up]
bpy.ops.object.mode_set(mode="OBJECT")


def weights(name, p):
    """Peso de cada hueso por vértice, según la pieza y su posición."""
    n, tag, q = len(p), "L" if name.endswith("_L") else "R", mirror(p)
    one = np.ones(n)
    z = p[:, 2]
    if name.startswith(("Cabe", "Labio", "Ojo", "Iris", "Brillo", "Parpado", "Ceja", "Boca")):
        return {"Cabeza": one}
    if name == "Cuello":
        h = ramp(z, 1.56, 1.68)
        return {"Cabeza": h, "Pecho": 1 - h}
    if name == "Playera":
        side = ramp((torso(p) - upper_arm(q)) / 0.09 + 0.45, 0, 1) * ramp(z, 1.20, 1.34) * ramp(q[:, 0], 0.13, 0.24)
        chest, low = ramp(z, 1.17, 1.36), 1 - ramp(z, 1.00, 1.16)
        rest = 1 - side
        return {
            "Brazo_L": side * (p[:, 0] > 0),
            "Brazo_R": side * (p[:, 0] <= 0),
            "Pecho": rest * chest,
            "Torso": rest * (1 - chest) * (1 - low),
            "Pelvis": rest * (1 - chest) * low,
        }
    if name.startswith("Brazo"):
        f = ramp((q - E) @ unit(UP + FO), -0.045, 0.045)
        return {"Brazo_" + tag: 1 - f, "Antebrazo_" + tag: f}
    if name.startswith("Mano"):
        return {"Mano_" + tag: one}
    if name.startswith("Reloj"):
        return {"Antebrazo_L": one}
    if name.startswith("Pulsera"):
        return {"Antebrazo_R": one}
    if name.startswith(("Zapatilla", "Suela", "Tobillo")):
        return {"Pie_" + tag: one}
    if name == "Pantalon":
        thigh = 1 - ramp(z, 0.78, 0.98)
        shin = 1 - ramp(z, 0.44, 0.62)
        # donde las piernas están unidas, la tela se reparte; abajo cada una va por su lado
        w = 0.002 + 0.085 * ramp(z, 0.50, 0.70)
        left = ramp(p[:, 0] / w, -1, 1)
        out = {"Pelvis": 1 - thigh}
        for t, s_ in (("L", left), ("R", 1 - left)):
            out["Muslo_" + t] = thigh * (1 - shin) * s_
            out["Pierna_" + t] = thigh * shin * s_
        return out
    return {"Pelvis": one}  # cinturón


for o in obs:
    bpy.context.view_layer.update()
    co = np.array([o.matrix_world @ q.co for q in o.data.vertices], np.float32)
    for bone, w in weights(o.name, co).items():
        g = o.vertex_groups.new(name="H_" + bone)
        for i, value in enumerate(w):
            if value > 1e-3:
                g.add([i], float(value), "REPLACE")

bpy.ops.object.select_all(action="DESELECT")
for o in obs:
    for poly in o.data.polygons:
        poly.use_smooth = False
    o.select_set(True)
body = obs[0]
bpy.context.view_layer.objects.active = body
bpy.ops.object.join()
body.name = body.data.name = "Cuerpo"
body.parent = rig
body.modifiers.new("Esqueleto", "ARMATURE").object = rig

# Marcas del puño derecho: centro del mango, hacia la hoja y hacia los nudillos.
HF = hand_frame() * v(-1, 1, 1)
center = W + HF @ GRIP
for name, at in (("Agarre", center), ("AgarreHoja", center - HF[:, 1] * 0.1), ("AgarreNudillos", center + HF[:, 2] * 0.1)):
    mark = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(mark)
    mark.location = Vector(map(float, at * mx))
    mark.parent = rig

export("avatar", normals=False)

if "--preview" in sys.argv:
    mid = (0, 0, 0.98)
    preview("avatar", [((0, -5, 1.1), mid, 2.1), ((-3, -4, 1.4), mid, 2.1), ((5, 0, 1.1), mid, 2.1), ((1.5, 5, 1.3), mid, 2.1)])
    f = (0, -0.02, 1.76)
    h = tuple(map(float, center * mx))
    preview("avatar_puno", [((h[0], -3, h[2]), h, 0.4), ((-3, h[1], h[2]), h, 0.4), ((3, h[1] - 1, h[2]), h, 0.4)], (500, 500))
    preview("avatar_cara", [((0, -3, 1.76), f, 0.42), ((-2, -2.4, 1.85), f, 0.42), ((3, 0, 1.76), f, 0.42), ((1.6, 2.6, 1.8), f, 0.42)], (620, 640))
