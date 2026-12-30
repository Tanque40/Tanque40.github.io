import { type Bone, MathUtils, Matrix4, type Object3D, Quaternion, Vector3 } from 'three'

/**
 * Esqueleto del avatar. Las posturas se describen por lo que hacen las manos y
 * el arma (dónde está el puño, hacia dónde apunta la hoja) y los brazos se
 * resuelven con cinemática inversa. Espacio del avatar: +Y arriba, mira a +Z,
 * su derecha es -X, metros.
 */
type V3 = [number, number, number]

export type Pose = {
	/** Desplazamiento y giro (x, y, z en radianes) de la cadera. */
	hips: V3
	hipsTurn: V3
	/** Giros acumulados sobre la cadera. */
	spine: V3
	chest: V3
	/** Puño derecho, dirección de la hoja, hacia dónde mira el filo y codo. */
	grip: V3
	blade: V3
	edge: V3
	elbow: V3
	leftHand: V3
	leftElbow: V3
	/** Tobillos y su inclinación. */
	footR: V3
	footL: V3
	pitchR: number
	pitchL: number
}

const REST: Pose = {
	hips: [0.02, -0.015, 0],
	hipsTurn: [0, 0, 0],
	spine: [0.02, -0.04, 0],
	chest: [0.05, -0.06, 0.02],
	grip: [-0.37, 0.95, 0.2],
	blade: [0.27, -0.925, 0.25],
	edge: [-0.88, -0.33, -0.27],
	elbow: [-0.8, 0, -0.6],
	leftHand: [0.46, 0.93, 0.03],
	leftElbow: [0.5, 0, -0.85],
	footR: [-0.2, 0.095, 0],
	footL: [0.19, 0.095, -0.02],
	pitchR: 0,
	pitchL: 0,
}

const FEET_READY = {
	footR: [-0.23, 0.095, -0.1] as V3,
	footL: [0.2, 0.095, 0.12] as V3,
}

/** Recorrido completo: 0 reposo, 1 arma al hombro, 2 en el aire, 3 impacto, 4 remate. */
export const REST_AT = 0
export const READY_AT = 1
export const WINDUP_AT = 2
export const IMPACT_AT = 3
export const END_AT = 4

const KEYS: { at: number; pose: Pose; hold?: boolean }[] = [
	{ at: 0, pose: REST, hold: true },
	{
		at: 0.5,
		pose: {
			...REST,
			hips: [0.01, -0.04, 0],
			chest: [0.04, -0.2, 0],
			grip: [-0.52, 1.14, 0.3],
			blade: [-0.7, 0.2, 0.65],
			edge: [-0.3, 0.8, -0.5],
			elbow: [-0.7, -0.5, -0.5],
			footR: [-0.23, 0.13, -0.05],
			footL: [0.2, 0.095, 0.05],
		},
	},
	{
		at: 1,
		hold: true,
		pose: {
			...REST,
			hips: [-0.02, -0.06, -0.02],
			hipsTurn: [0, -0.12, 0],
			spine: [0.03, -0.15, 0],
			chest: [0.04, -0.2, -0.03],
			grip: [-0.29, 1.41, 0.23],
			blade: [-0.1, 0.53, -0.84],
			edge: [-0.45, 0.85, 0.1],
			elbow: [-0.55, -0.8, 0.15],
			leftHand: [0.36, 1.08, 0.3],
			leftElbow: [0.8, -0.3, -0.5],
			...FEET_READY,
		},
	},
	// Diagonal: baja desde el hombro derecho y cruza el cuerpo hacia su izquierda.
	{
		at: 2,
		pose: {
			hips: [-0.02, 0, 0],
			hipsTurn: [-0.06, -0.35, 0],
			spine: [-0.08, -0.2, -0.04],
			chest: [-0.1, -0.25, -0.06],
			grip: [-0.44, 1.72, 0.02],
			blade: [-0.45, 0.7, -0.55],
			edge: [0.1, 0.6, 0.8],
			elbow: [-0.8, -0.2, -0.3],
			leftHand: [0.3, 1.35, 0.42],
			leftElbow: [0.8, -0.4, 0],
			footR: [-0.2, 0.2, -0.34],
			footL: [0.17, 0.42, 0.2],
			pitchR: 0.9,
			pitchL: 0.25,
		},
	},
	{
		at: 2.5,
		pose: {
			hips: [0, 0, 0.02],
			hipsTurn: [0.02, -0.05, 0],
			spine: [0.04, 0, 0],
			chest: [0.05, 0.05, 0],
			grip: [-0.28, 1.62, 0.42],
			blade: [-0.25, 0.75, 0.6],
			edge: [0.4, -0.4, 0.8],
			elbow: [-0.85, -0.4, -0.1],
			leftHand: [0.42, 1.2, 0.2],
			leftElbow: [0.8, -0.2, -0.4],
			footR: [-0.2, 0.18, -0.34],
			footL: [0.18, 0.28, 0.24],
			pitchR: 0.8,
			pitchL: 0.1,
		},
	},
	{
		at: 3,
		pose: {
			hips: [0, -0.03, 0.03],
			hipsTurn: [0.1, 0.2, 0],
			spine: [0.14, 0.2, 0],
			chest: [0.18, 0.3, 0],
			grip: [0, 1.36, 0.5],
			blade: [0.68, -0.52, 0.52],
			edge: [0.35, -0.75, -0.55],
			elbow: [-0.8, -0.5, 0],
			leftHand: [0.5, 1.1, -0.15],
			leftElbow: [0.6, 0, -0.8],
			footR: [-0.2, 0.14, -0.34],
			footL: [0.18, 0.12, 0.26],
			pitchR: 0.7,
			pitchL: 0,
		},
	},
	{
		at: 4,
		pose: {
			hips: [0, -0.16, 0.05],
			hipsTurn: [0.18, 0.35, 0],
			spine: [0.22, 0.25, 0],
			chest: [0.25, 0.35, 0],
			grip: [0.24, 0.92, 0.42],
			blade: [0.5, -0.86, -0.05],
			edge: [-0.05, -0.6, -0.7],
			elbow: [-0.7, -0.3, 0.3],
			leftHand: [0.5, 1.05, -0.35],
			leftElbow: [0.6, 0.2, -0.8],
			footR: [-0.22, 0.11, -0.36],
			footL: [0.2, 0.095, 0.28],
			pitchR: 0.5,
			pitchL: 0,
		},
	},
]

const flat = (pose: Pose) => Object.values({ ...REST, ...pose }).flat() as number[]
const NAMES = Object.keys(REST) as (keyof Pose)[]
const TRACKS = KEYS.map(({ at, pose, hold }) => ({ at, hold, values: flat(pose) }))

/** Tangente en la llave k; las llaves con `hold` se detienen por completo. */
function slope(k: number, i: number) {
	const key = TRACKS[k]
	if (key.hold) return 0
	const a = TRACKS[Math.max(0, k - 1)]
	const b = TRACKS[Math.min(TRACKS.length - 1, k + 1)]
	return (b.values[i] - a.values[i]) / (b.at - a.at)
}

/** Postura interpolada (Hermite cúbico) en cualquier punto del recorrido. */
export function samplePose(at: number): Pose {
	const u = MathUtils.clamp(at, 0, END_AT)
	let k = 0
	while (k < TRACKS.length - 2 && u > TRACKS[k + 1].at) k++
	const a = TRACKS[k]
	const b = TRACKS[k + 1]
	const span = b.at - a.at
	const t = (u - a.at) / span
	const t2 = t * t
	const t3 = t2 * t
	const values = a.values.map(
		(v, i) =>
			(2 * t3 - 3 * t2 + 1) * v +
			(t3 - 2 * t2 + t) * span * slope(k, i) +
			(-2 * t3 + 3 * t2) * b.values[i] +
			(t3 - t2) * span * slope(k + 1, i),
	)
	let cursor = 0
	const pose: Record<string, number | number[]> = {}
	for (const name of NAMES) {
		const size = Array.isArray(REST[name]) ? 3 : 1
		pose[name] = size === 3 ? values.slice(cursor, cursor + 3) : values[cursor]
		cursor += size
	}
	return pose as unknown as Pose
}

/** Mezcla directa entre dos posturas, sin pasar por el recorrido del golpe. */
export function mixPose(a: Pose, b: Pose, t: number): Pose {
	const mix = (x: number, y: number) => x + (y - x) * t
	return Object.fromEntries(
		NAMES.map((name) => {
			const [x, y] = [a[name], b[name]]
			return [name, Array.isArray(x) ? x.map((v, i) => mix(v, (y as V3)[i])) : mix(x, y as number)]
		}),
	) as unknown as Pose
}

// ------------------------------------------------------------------ esqueleto
const vec = (a: V3) => new Vector3(...a)

/** Orientación con Y sobre `main` y X lo más cerca posible de `side`. */
function basis(main: Vector3, side: Vector3) {
	const y = main.clone().normalize()
	const x = side.clone().addScaledVector(y, -side.dot(y)).normalize()
	return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, new Vector3().crossVectors(x, y)))
}

const turn = ([x, y, z]: V3) =>
	new Quaternion()
		.setFromAxisAngle(new Vector3(0, 1, 0), y)
		.multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), x))
		.multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), z))

export class Rig {
	private bones = new Map<string, Bone>()
	private restP = new Map<string, Vector3>()
	private restQ = new Map<string, Quaternion>()
	private nowP = new Map<string, Vector3>()
	private nowQ = new Map<string, Quaternion>()
	private gripRest: Quaternion
	private gripPoint: Vector3
	/** Lugar del arma, ya resuelto, en el espacio del avatar. */
	readonly weapon = { position: new Vector3(), quaternion: new Quaternion() }

	constructor(root: Object3D) {
		root.updateMatrixWorld(true)
		const mark: Record<string, Vector3> = {}
		root.traverse((node) => {
			if (node.name.startsWith('H_')) {
				const name = node.name.slice(2)
				this.bones.set(name, node as Bone)
				this.restP.set(name, node.getWorldPosition(new Vector3()))
				this.restQ.set(name, node.getWorldQuaternion(new Quaternion()))
			} else if (node.name.startsWith('Agarre')) {
				mark[node.name] = node.getWorldPosition(new Vector3())
			}
		})
		this.gripPoint = mark.Agarre
		this.gripRest = basis(mark.AgarreHoja.clone().sub(mark.Agarre), mark.AgarreNudillos.clone().sub(mark.Agarre))
	}

	/** Coloca un hueso: `delta` es su giro respecto a la postura original. */
	private place(name: string, parent: string | null, delta: Quaternion, offset?: Vector3) {
		const bone = this.bones.get(name)!
		const restP = this.restP.get(name)!
		const q = delta.clone().multiply(this.restQ.get(name)!)
		const p = restP.clone()
		if (parent) {
			const parentQ = this.nowQ.get(parent)!
			const parentDelta = parentQ.clone().multiply(this.restQ.get(parent)!.clone().invert())
			p.sub(this.restP.get(parent)!).applyQuaternion(parentDelta).add(this.nowP.get(parent)!)
			bone.quaternion.copy(parentQ.clone().invert().multiply(q))
		} else {
			if (offset) p.add(offset)
			bone.position.copy(p)
			bone.quaternion.copy(q)
		}
		this.nowP.set(name, p)
		this.nowQ.set(name, q)
		return p
	}

	/** Dos huesos hacia un objetivo; devuelve el giro del segundo. */
	private limb(upper: string, lower: string, end: string, parent: string, target: Vector3, pole: Vector3) {
		const [a0, b0, c0] = [upper, lower, end].map((n) => this.restP.get(n)!)
		const u0 = b0.clone().sub(a0)
		const f0 = c0.clone().sub(b0)
		const l1 = u0.length()
		const l2 = f0.length()
		const n0 = new Vector3().crossVectors(u0, f0).normalize()

		const parentDelta = this.nowQ.get(parent)!.clone().multiply(this.restQ.get(parent)!.clone().invert())
		const a = a0.clone().sub(this.restP.get(parent)!).applyQuaternion(parentDelta).add(this.nowP.get(parent)!)

		const reach = target.clone().sub(a)
		const dist = MathUtils.clamp(reach.length(), Math.abs(l1 - l2) + 0.02, (l1 + l2) * 0.998)
		const dir = reach.normalize()
		const side = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize()
		const cos = (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist)
		const u = dir
			.clone()
			.multiplyScalar(cos)
			.addScaledVector(side, Math.sqrt(Math.max(0, 1 - cos * cos)))
		const f = dir.clone().multiplyScalar(dist).addScaledVector(u, -l1).normalize()
		const n = new Vector3().crossVectors(u, f).normalize()

		this.place(upper, parent, basis(u, n).multiply(basis(u0, n0).invert()))
		const lowerDelta = basis(f, n).multiply(basis(f0, n0).invert())
		this.place(lower, upper, lowerDelta)
		return lowerDelta
	}

	apply(pose: Pose, look: { yaw: number; pitch: number }) {
		const hips = turn(pose.hipsTurn)
		const spine = hips.clone().multiply(turn(pose.spine))
		const chest = spine.clone().multiply(turn(pose.chest))
		this.place('Pelvis', null, hips, vec(pose.hips))
		this.place('Torso', 'Pelvis', spine)
		this.place('Pecho', 'Torso', chest)
		this.place('Cabeza', 'Pecho', turn([look.pitch, look.yaw, 0]).slerp(chest, 0.25))

		// Brazo derecho: la muñeca se deduce del puño, que sostiene el arma.
		const grip = vec(pose.grip)
		const blade = vec(pose.blade).normalize()
		const wrist0 = this.restP.get('Mano_R')!
		const hand = basis(blade, vec(pose.edge)).multiply(this.gripRest.clone().invert())
		const target = wrist0.clone().sub(this.gripPoint).applyQuaternion(hand).add(grip)
		this.limb('Brazo_R', 'Antebrazo_R', 'Mano_R', 'Pecho', target, vec(pose.elbow))
		const wrist = this.place('Mano_R', 'Antebrazo_R', hand)
		this.weapon.position.copy(this.gripPoint).sub(wrist0).applyQuaternion(hand).add(wrist)
		this.weapon.quaternion.copy(hand).multiply(this.gripRest)

		const left = this.limb('Brazo_L', 'Antebrazo_L', 'Mano_L', 'Pecho', vec(pose.leftHand), vec(pose.leftElbow))
		this.place('Mano_L', 'Antebrazo_L', left)

		for (const [tag, foot, pitch] of [
			['R', pose.footR, pose.pitchR],
			['L', pose.footL, pose.pitchL],
		] as const) {
			const out = tag === 'R' ? -0.15 : 0.15
			this.limb(`Muslo_${tag}`, `Pierna_${tag}`, `Pie_${tag}`, 'Pelvis', vec(foot), new Vector3(out, 0, 1))
			this.place(`Pie_${tag}`, `Pierna_${tag}`, turn([pitch, 0, 0]))
		}
	}
}
