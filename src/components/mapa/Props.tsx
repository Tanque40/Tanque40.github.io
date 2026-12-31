'use client'

import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import {
	BufferGeometry,
	Color,
	DoubleSide,
	Float32BufferAttribute,
	type Group,
	type InstancedMesh,
	type Mesh,
	Object3D,
} from 'three'
import { TeapotGeometry } from 'three/addons/geometries/TeapotGeometry.js'

type V3 = [number, number, number]
type Part = { p?: V3; r?: V3; c: string; glow?: number; metal?: number }

const Paint = ({ c, glow = 0, metal = 0 }: Part) => (
	<meshStandardMaterial
		color={c}
		flatShading
		roughness={metal ? 0.35 : 0.85}
		metalness={metal}
		emissive={c}
		emissiveIntensity={glow}
	/>
)

export const Box = ({ s, ...part }: Part & { s: V3 }) => (
	<mesh position={part.p} rotation={part.r} castShadow receiveShadow>
		<boxGeometry args={s} />
		<Paint {...part} />
	</mesh>
)
/** Cilindro, cono o prisma según radios y lados. */
export const Tube = ({ a, b = a, h, n = 8, ...part }: Part & { a: number; b?: number; h: number; n?: number }) => (
	<mesh position={part.p} rotation={part.r} castShadow receiveShadow>
		<cylinderGeometry args={[a, b, h, n]} />
		<Paint {...part} />
	</mesh>
)
export const Ball = ({ a, d = 1, ...part }: Part & { a: number; d?: number }) => (
	<mesh position={part.p} rotation={part.r} castShadow receiveShadow>
		<icosahedronGeometry args={[a, d]} />
		<Paint {...part} />
	</mesh>
)

const HUESO = '#f3e9d2'
const GRANA = '#8f2428'
const OCRE = '#e9b44c'
const TURQ = '#35b8ae'
const NEGRO = '#15161c'

/** Aleatorio con semilla: el mapa sale igual en cada visita. */
export function seeded(seed: number) {
	let s = seed
	return () => {
		s = (s * 16807) % 2147483647
		return s / 2147483647
	}
}

function Candle({ p, k = 1 }: { p: V3; k?: number }) {
	const flame = useRef<Mesh>(null)
	useFrame(({ clock }) => {
		const t = clock.elapsedTime * 7 + p[0] * 9
		flame.current?.scale.set(1, 1 + Math.sin(t) * 0.12 + Math.sin(t * 2.3) * 0.08, 1)
	})
	return (
		<group position={p} scale={k}>
			<Tube a={0.16} b={0.14} h={0.5} p={[0, 0.25, 0]} c={GRANA} glow={0.35} />
			<Tube a={0.17} h={0.05} p={[0, 0.52, 0]} c={OCRE} />
			<mesh ref={flame} position={[0, 0.74, 0]}>
				<coneGeometry args={[0.1, 0.36, 6]} />
				<meshBasicMaterial color="#ffd27a" toneMapped={false} />
			</mesh>
		</group>
	)
}

function Zombie({ p, turn }: { p: V3; turn: number }) {
	const body = useRef<Group>(null)
	useFrame(({ clock }) => {
		if (body.current) body.current.rotation.z = Math.sin(clock.elapsedTime * 2.2 + p[0] * 5) * 0.12
	})
	return (
		<group position={p} rotation-y={turn}>
			<group ref={body}>
				<Box s={[0.26, 0.3, 0.18]} p={[0, 0.15, 0]} c="#3b4a63" />
				<Box s={[0.34, 0.34, 0.2]} p={[0, 0.46, 0]} c="#b5412f" />
				<Box s={[0.08, 0.08, 0.34]} p={[0.14, 0.54, 0.22]} c="#7d9a63" />
				<Box s={[0.08, 0.08, 0.34]} p={[-0.14, 0.54, 0.22]} c="#7d9a63" />
				<Box s={[0.22, 0.2, 0.2]} p={[0, 0.74, 0]} c="#7d9a63" />
				<Tube a={0.36} h={0.05} n={10} p={[0, 0.85, 0]} c="#d9b26a" />
				<Tube a={0.07} b={0.15} h={0.2} p={[0, 0.95, 0]} c="#d9b26a" />
			</group>
		</group>
	)
}

function Capillita() {
	const flowers = useMemo(() => {
		const next = seeded(11)
		return Array.from({ length: 22 }, (): V3 => [(next() - 0.5) * 1.1, 0.06, 1.25 + next() * 1.1])
	}, [])
	return (
		<group>
			{/* nave */}
			<Box s={[2.3, 1.7, 2.6]} p={[0, 0.85, -0.7]} c="#ead9bd" />
			<mesh position={[0, 1.7, -0.7]} castShadow receiveShadow>
				<bufferGeometry
					ref={(g) => {
						if (!g || g.attributes.position) return
						const [w, h, d] = [1.32, 0.55, 1.4]
						const a = [-w, 0, d],
							b = [w, 0, d],
							c = [0, h, d]
						const e = [-w, 0, -d],
							f = [w, 0, -d],
							i = [0, h, -d]
						g.setAttribute(
							'position',
							new Float32BufferAttribute([a, b, c, f, e, i, a, c, i, a, i, e, b, f, i, b, i, c].flat(), 3),
						)
						g.computeVertexNormals()
					}}
				/>
				<Paint c="#a8432f" />
			</mesh>
			{[-1, 1].flatMap((s) =>
				[-1.6, -0.6, 0.3].map((z) => <Box key={`${s}${z}`} s={[0.3, 1.2, 0.34]} p={[s * 1.25, 0.6, z]} c="#cdb591" />),
			)}
			{/* fachada con espadaña */}
			<Box s={[2.7, 2.15, 0.4]} p={[0, 1.07, 0.68]} c={HUESO} />
			<Box s={[1.5, 0.75, 0.4]} p={[0, 2.5, 0.68]} c={HUESO} />
			<Box s={[0.3, 0.85, 0.4]} p={[-0.45, 3.25, 0.68]} c={HUESO} />
			<Box s={[0.3, 0.85, 0.4]} p={[0.45, 3.25, 0.68]} c={HUESO} />
			<Box s={[1.4, 0.22, 0.46]} p={[0, 3.75, 0.68]} c={GRANA} />
			<Tube a={0.08} b={0.24} h={0.36} p={[0, 3.3, 0.68]} c={OCRE} metal={0.6} />
			<Box s={[0.11, 0.7, 0.11]} p={[0, 4.2, 0.68]} c={NEGRO} />
			<Box s={[0.42, 0.11, 0.11]} p={[0, 4.28, 0.68]} c={NEGRO} />
			<Box s={[2.86, 0.16, 0.5]} p={[0, 2.16, 0.68]} c={GRANA} />
			{/* puerta encendida */}
			<Box s={[1.05, 1.35, 0.1]} p={[0, 0.68, 0.88]} c={GRANA} />
			<Box s={[0.72, 1.15, 0.12]} p={[0, 0.58, 0.9]} c="#ffb74d" glow={1.1} />
			<Tube a={0.27} h={0.12} n={8} r={[Math.PI / 2, 0, 0]} p={[0, 1.78, 0.88]} c="#ffb74d" glow={0.9} />
			<Candle p={[-1.55, 0, 1.55]} k={1.25} />
			<Candle p={[1.55, 0, 1.55]} k={1.25} />
			<Candle p={[2.1, 0, 0.5]} k={1.25} />
			<Zombie p={[0.85, 0, 1.75]} turn={0.4} />
			<Zombie p={[-2, 0, -0.5]} turn={-0.7} />
			{flowers.map((p, i) => (
				<Ball key={i} a={0.09} d={0} p={p} c="#ff9a1f" />
			))}
		</group>
	)
}

const PASTEL = [
	'#d99a8f',
	'#8fc9a8',
	'#a78fd9',
	'#e5df8a',
	'#7fb5d6',
	'#d982c6',
	'#5aa35f',
	'#c3cfe8',
	'#8a4fc0',
	'#e0b27a',
	'#4f66d9',
	'#b0d96a',
]

function Lore() {
	const N = 13
	const cubes = useRef<InstancedMesh>(null)
	const core = useRef<Group>(null)
	const heights = useMemo(() => {
		const next = seeded(5)
		return Array.from({ length: N * N }, (_, i) => {
			const [x, z] = [(i % N) - 6, Math.floor(i / N) - 6]
			const rim = Math.max(Math.abs(x), Math.abs(z)) / 6
			return {
				x,
				z,
				h: 0.35 + rim ** 2.6 * 1.35 * (z > 2 ? 0.28 : 1) * (0.7 + next() * 0.5),
				c: Math.floor(next() * 12),
			}
		})
	}, [])
	useLayoutEffect(() => {
		heights.forEach(({ c }, i) => cubes.current?.setColorAt(i, new Color(PASTEL[c])))
		if (cubes.current?.instanceColor) cubes.current.instanceColor.needsUpdate = true
	}, [heights])
	const dummy = useMemo(() => new Object3D(), [])
	useFrame(({ clock }) => {
		const t = clock.elapsedTime
		heights.forEach(({ x, z, h }, i) => {
			const y = Math.round((h + Math.sin(t * 1.3 + x * 0.6 + z * 0.4) * 0.12) * 8) / 8
			dummy.position.set(x * 0.32, y / 2, z * 0.3)
			dummy.scale.set(0.3, Math.max(0.1, y), 0.28)
			dummy.updateMatrix()
			cubes.current?.setMatrixAt(i, dummy.matrix)
		})
		if (cubes.current) cubes.current.instanceMatrix.needsUpdate = true
		if (core.current) {
			core.current.position.y = 1.75 + Math.sin(t * 1.6) * 0.14
			core.current.rotation.y = t * 0.5
		}
	})
	return (
		<group>
			<instancedMesh ref={cubes} args={[undefined, undefined, N * N]} castShadow receiveShadow frustumCulled={false}>
				<boxGeometry />
				<meshStandardMaterial flatShading roughness={0.8} />
			</instancedMesh>
			<group ref={core}>
				<Box s={[1.05, 1.05, 1.05]} c="#ffffff" glow={0.3} />
			</group>
		</group>
	)
}

/** Teselado real: triángulos de Robinson subdivididos, con altura por tipo. */
function Penrose() {
	const geometry = useMemo(() => {
		type T = [number, [number, number], [number, number], [number, number]]
		const G = (1 + Math.sqrt(5)) / 2
		const mix = (a: [number, number], b: [number, number], t: number): [number, number] => [
			a[0] + (b[0] - a[0]) * t,
			a[1] + (b[1] - a[1]) * t,
		]
		let all: T[] = Array.from({ length: 10 }, (_, i) => {
			const at = (n: number): [number, number] => [Math.cos((n * Math.PI) / 10), Math.sin((n * Math.PI) / 10)]
			const [b, c] = [at(2 * i - 1), at(2 * i + 1)]
			return i % 2 ? [0, [0, 0], b, c] : [0, [0, 0], c, b]
		})
		for (let n = 0; n < 3; n++)
			all = all.flatMap(([kind, a, b, c]): T[] => {
				if (kind === 0) {
					const p = mix(a, b, 1 / G)
					return [
						[0, c, p, b],
						[1, p, c, a],
					]
				}
				const q = mix(b, a, 1 / G)
				const r = mix(b, c, 1 / G)
				return [
					[1, r, c, a],
					[1, q, r, b],
					[0, r, q, a],
				]
			})
		const position: number[] = []
		const color: number[] = []
		const tones = [new Color('#a89af0'), new Color('#c5202a'), new Color('#7d6fce'), new Color('#7a0f18')]
		all.forEach(([kind, a, b, c]) => {
			const h = kind ? 0.22 : 0.42
			const cx = (a[0] + b[0] + c[0]) / 3
			const cz = (a[1] + b[1] + c[1]) / 3
			const pts = [a, b, c].map(([x, z]) => [cx + (x - cx) * 0.95, cz + (z - cz) * 0.95])
			const flip =
				(pts[1][0] - pts[0][0]) * (pts[2][1] - pts[0][1]) - (pts[1][1] - pts[0][1]) * (pts[2][0] - pts[0][0]) > 0
			const [p, q, r] = flip ? [pts[0], pts[2], pts[1]] : pts
			const push = (tone: Color, ...v: number[][]) => {
				v.forEach((e) => position.push(...e))
				v.forEach(() => color.push(tone.r, tone.g, tone.b))
			}
			push(tones[kind], [p[0], h, p[1]], [q[0], h, q[1]], [r[0], h, r[1]])
			for (const [m, n] of [
				[p, q],
				[q, r],
				[r, p],
			]) {
				push(tones[kind + 2], [m[0], h, m[1]], [m[0], 0, m[1]], [n[0], 0, n[1]])
				push(tones[kind + 2], [m[0], h, m[1]], [n[0], 0, n[1]], [n[0], h, n[1]])
			}
		})
		const g = new BufferGeometry()
		g.setAttribute('position', new Float32BufferAttribute(position, 3))
		g.setAttribute('color', new Float32BufferAttribute(color, 3))
		g.computeVertexNormals()
		return g
	}, [])
	const spin = useRef<Mesh>(null)
	useFrame((_, d) => {
		if (spin.current) spin.current.rotation.y += Math.min(d, 0.05) * 0.12
	})
	return (
		<mesh ref={spin} geometry={geometry} scale={[1.08, 1, 1.08]} position-y={0.05} castShadow receiveShadow>
			<meshStandardMaterial vertexColors roughness={0.7} side={DoubleSide} />
		</mesh>
	)
}

function Snake() {
	const cells: [number, number][] = [
		[-3, 2],
		[-3, 1],
		[-3, 0],
		[-2, 0],
		[-1, 0],
		[0, 0],
		[0, -1],
		[0, -2],
		[1, -2],
		[2, -2],
	]
	return (
		<group>
			<Box s={[1.95, 0.14, 1.6]} p={[0, 0.07, 0]} c={NEGRO} />
			{cells.map(([x, z], i) => (
				<Box key={i} s={[0.25, 0.28, 0.25]} p={[x * 0.25, 0.28, z * 0.25]} c={i > 8 ? '#b6f0cf' : '#7fbf9f'} />
			))}
			<Box s={[0.22, 0.24, 0.22]} p={[0.55, 0.26, 0.32]} c="#e0442c" glow={0.3} />
		</group>
	)
}

/** Terminal antigua: la serpiente recorre la pantalla como en el juego. */
function TerminalSnake() {
	const snake = useRef<Group>(null)
	const lap = useMemo(() => {
		const side = (n: number, at: (i: number) => [number, number]) => Array.from({ length: n }, (_, i) => at(i))
		return [
			...side(6, (i) => [i, 0]),
			...side(3, (i) => [6, i]),
			...side(6, (i) => [6 - i, 3]),
			...side(3, (i) => [0, 3 - i]),
		]
	}, [])
	useFrame(({ clock }) => {
		const step = Math.floor(clock.elapsedTime * 5)
		snake.current?.children.forEach((part, i) => {
			const [x, y] = lap[(step + i) % lap.length]
			part.position.set((x - 3) * 0.19, (1.5 - y) * 0.19, 0)
		})
	})
	return (
		<group>
			<Box s={[1.5, 0.16, 0.9]} p={[0, 0.08, -0.2]} c="#a8977a" />
			<group position={[0, 0.86, -0.2]} rotation-x={-0.3}>
				<Box s={[1.9, 1.35, 0.7]} c="#d8c7a3" />
				<Box s={[1.62, 1.06, 0.06]} p={[0, 0.03, 0.35]} c={NEGRO} />
				<group ref={snake} position={[0, 0.03, 0.41]}>
					{Array.from({ length: 8 }, (_, i) => (
						<Box key={i} s={[0.17, 0.17, 0.06]} c={i === 7 ? '#b6f0cf' : '#4fae62'} glow={0.5} />
					))}
				</group>
				<Box s={[0.16, 0.16, 0.06]} r={[0, 0, Math.PI / 4]} p={[0.1, 0.03, 0.41]} c="#ff5a4a" glow={0.5} />
			</group>
			<Box s={[1.6, 0.12, 0.5]} p={[0, 0.08, 0.62]} r={[0.1, 0, 0]} c="#d8c7a3" />
			<Box s={[1.4, 0.06, 0.34]} p={[0, 0.15, 0.61]} r={[0.1, 0, 0]} c="#6b5f4c" />
		</group>
	)
}

function Dodge() {
	const body = useRef<Group>(null)
	useFrame(({ clock }) => {
		if (body.current) body.current.position.y = 0.72 + Math.sin(clock.elapsedTime * 3) * 0.08
	})
	return (
		<group>
			<group ref={body}>
				<Ball a={0.6} c="#6d5a63" />
				<Ball a={0.32} p={[0, 0.16, 0.4]} c="#ffffff" />
				<Ball a={0.15} p={[0, 0.22, 0.66]} c={NEGRO} />
				{[-1, 1].map((s) => (
					<Box key={s} s={[0.6, 0.12, 0.34]} r={[0, 0, s * 0.45]} p={[s * 0.72, 0.18, -0.05]} c="#4a3b44" />
				))}
				<Tube a={0.07} h={0.3} p={[-0.2, -0.62, 0]} c="#4a3b44" />
				<Tube a={0.07} h={0.3} p={[0.2, -0.62, 0]} c="#4a3b44" />
			</group>
		</group>
	)
}

function Cuadro() {
	return (
		<group rotation-x={-0.14}>
			<Box s={[0.1, 1.7, 0.1]} p={[-0.55, 0.85, -0.12]} r={[0, 0, -0.12]} c="#6b4426" />
			<Box s={[0.1, 1.7, 0.1]} p={[0.55, 0.85, -0.12]} r={[0, 0, 0.12]} c="#6b4426" />
			<Box s={[1.6, 0.1, 0.2]} p={[0, 0.42, 0]} c="#6b4426" />
			<Box s={[1.6, 1.25, 0.1]} p={[0, 1.1, 0]} c={HUESO} />
			<Tube a={0.36} h={0.05} n={20} r={[Math.PI / 2, 0, 0]} p={[-0.28, 1.25, 0.07]} c={GRANA} />
			<Box s={[0.6, 0.42, 0.05]} p={[0.32, 0.86, 0.08]} r={[0, 0, 0.3]} c={TURQ} />
			<Tube a={0.27} h={0.05} n={3} r={[Math.PI / 2, 0, 0]} p={[0.42, 1.4, 0.09]} c={OCRE} />
			<Box s={[1.1, 0.07, 0.05]} p={[-0.05, 0.98, 0.1]} r={[0, 0, -0.6]} c={NEGRO} />
		</group>
	)
}

function Teapot() {
	const geometry = useMemo(() => new TeapotGeometry(0.52, 5), [])
	const spin = useRef<Mesh>(null)
	useFrame((_, d) => {
		if (spin.current) spin.current.rotation.y += Math.min(d, 0.05) * 0.5
	})
	return (
		<group>
			<Tube a={0.78} b={0.86} h={0.24} n={8} p={[0, 0.12, 0]} c={GRANA} />
			<mesh ref={spin} geometry={geometry} position-y={0.78} castShadow receiveShadow>
				<meshStandardMaterial color="#e8e2d6" metalness={0.35} roughness={0.35} flatShading side={DoubleSide} />
			</mesh>
		</group>
	)
}

/** El primer triángulo de toda clase de gráficos: un vértice de cada color. */
function Triangle() {
	const geometry = useMemo(() => {
		const g = new BufferGeometry()
		const [a, b, c] = [
			[-0.85, 0, 0],
			[0.85, 0, 0],
			[0, 1.45, 0],
		]
		g.setAttribute('position', new Float32BufferAttribute([...a, ...b, ...c], 3))
		g.setAttribute('color', new Float32BufferAttribute([1, 0.03, 0.03, 0.03, 0.9, 0.1, 0.05, 0.1, 1], 3))
		return g
	}, [])
	return (
		<group>
			<Box s={[1.9, 0.18, 0.7]} p={[0, 0.09, 0]} c={NEGRO} />
			<mesh geometry={geometry} position-y={0.2} rotation-x={-0.25} castShadow>
				<meshBasicMaterial vertexColors side={DoubleSide} toneMapped={false} />
			</mesh>
		</group>
	)
}

function Cerbero() {
	return (
		<group>
			<Box s={[0.85, 0.5, 0.55]} p={[0, 0.3, -0.12]} c="#2b2d38" />
			<Tube a={0.13} h={0.06} n={12} r={[Math.PI / 2, 0, 0]} p={[0, 0.32, 0.18]} c={OCRE} metal={0.6} />
			{[-1, 0, 1].map((s) => (
				<group key={s} position={[s * 0.34, 0.72 + (s ? 0 : 0.16), 0.1]} rotation-y={s * 0.45}>
					<Box s={[0.28, 0.28, 0.28]} c="#3a3d4c" />
					<Box s={[0.16, 0.13, 0.2]} p={[0, -0.05, 0.22]} c="#2b2d38" />
					<Box s={[0.08, 0.18, 0.06]} p={[-0.1, 0.2, -0.04]} c="#2b2d38" />
					<Box s={[0.08, 0.18, 0.06]} p={[0.1, 0.2, -0.04]} c="#2b2d38" />
					<Box s={[0.2, 0.05, 0.02]} p={[0, 0.05, 0.145]} c="#ff5a3c" glow={1} />
				</group>
			))}
		</group>
	)
}

function Robot() {
	return (
		<group>
			<Box s={[0.7, 0.4, 0.45]} p={[0, 0.24, 0]} c={TURQ} />
			<Box s={[0.85, 0.62, 0.55]} p={[0, 0.8, 0]} c={HUESO} />
			<Box s={[0.66, 0.36, 0.04]} p={[0, 0.8, 0.28]} c={NEGRO} />
			<Box s={[0.12, 0.05, 0.03]} p={[-0.11, 0.76, 0.31]} r={[0, 0, -0.8]} c="#7dffb0" glow={1} />
			<Box s={[0.3, 0.05, 0.03]} p={[0.06, 0.81, 0.31]} r={[0, 0, 0.85]} c="#7dffb0" glow={1} />
			<Tube a={0.03} h={0.24} p={[0, 1.2, 0]} c={NEGRO} />
			<Ball a={0.08} p={[0, 1.36, 0]} c="#ff5a3c" glow={0.6} />
		</group>
	)
}

function Neovim() {
	return (
		<group rotation-x={-0.2}>
			<Box s={[0.26, 1.15, 0.26]} p={[-0.4, 0.6, 0]} c="#2a78c9" />
			<Box s={[0.26, 1.15, 0.26]} p={[0.4, 0.6, 0]} c="#57a143" />
			<Box s={[0.26, 1.28, 0.28]} p={[0, 0.6, 0.01]} r={[0, 0, 0.62]} c="#73c25c" />
		</group>
	)
}

function Envelope() {
	const body = useRef<Group>(null)
	useFrame(({ clock }) => {
		if (body.current) body.current.position.y = 0.6 + Math.sin(clock.elapsedTime * 2.4) * 0.07
	})
	return (
		<group ref={body} rotation-x={-0.4}>
			<Box s={[1.15, 0.76, 0.12]} c={HUESO} />
			<Box s={[0.66, 0.05, 0.04]} p={[-0.27, 0.14, 0.07]} r={[0, 0, -0.62]} c={GRANA} />
			<Box s={[0.66, 0.05, 0.04]} p={[0.27, 0.14, 0.07]} r={[0, 0, 0.62]} c={GRANA} />
			<Tube a={0.12} h={0.06} n={10} r={[Math.PI / 2, 0, 0]} p={[0, -0.05, 0.08]} c={GRANA} />
		</group>
	)
}

function Coffee() {
	return (
		<group>
			<Tube a={0.62} b={0.5} h={0.08} n={14} p={[0, 0.05, 0]} c={HUESO} />
			<Tube a={0.42} b={0.3} h={0.55} n={12} p={[0, 0.36, 0]} c={GRANA} />
			<Tube a={0.36} h={0.02} n={12} p={[0, 0.64, 0]} c="#4a2a18" />
			<mesh position={[0.46, 0.4, 0]} castShadow>
				<torusGeometry args={[0.16, 0.05, 6, 10]} />
				<Paint c={GRANA} />
			</mesh>
			{[-0.12, 0.1].map((x, i) => (
				<Box key={x} s={[0.06, 0.34, 0.06]} p={[x, 0.95 + i * 0.12, 0]} r={[0, 0, 0.25 - i * 0.5]} c="#ffffff" />
			))}
		</group>
	)
}

/** Un objeto por proyecto. Todos miran a +Z, con la base en y = 0. */
export const PROPS: Record<string, () => React.ReactNode> = {
	'la-capillita': Capillita,
	'lore-engine': Lore,
	'dodge-the-creeps': Dodge,
	snake: Snake,
	'terminal-snake': TerminalSnake,
	penrose: Penrose,
	'cuadro-abstracto': Cuadro,
	'plantilla-opengl-avanzada': Teapot,
	'plantilla-opengl-basica': Triangle,
	cerbero: Cerbero,
	'ai-project-starter': Robot,
	neovim: Neovim,
	turbomessage: Envelope,
	'coffee-shop-itam': Coffee,
}
