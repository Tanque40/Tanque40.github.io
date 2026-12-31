'use client'

import { Environment, Lightformer } from '@react-three/drei'
import { Canvas, useFrame } from '@react-three/fiber'
import { Suspense, useMemo, useRef } from 'react'
import {
	type DirectionalLight,
	type Group,
	type InstancedMesh,
	MathUtils,
	NeutralToneMapping,
	Object3D,
	type OrthographicCamera,
} from 'three'
import { Lago } from './Lago'
import { C, type Layout, type P2, S, type Spot, type View } from './layouts'
import { PROPS, seeded } from './Props'
import { Walker } from './Walker'

export type Blow = { spot: Spot; at: number } | null

/** La cámara abarca el mapa completo; el desplazamiento es del navegador. */
function Rail({ view, blow }: { view: View; blow: Blow }) {
	useFrame(({ camera, size, clock }) => {
		const cam = camera as OrthographicCamera
		const age = blow ? (performance.now() - blow.at) / 1000 : 9
		const shake = Math.max(0, 1 - age / 0.4) ** 2 * 0.32
		const t = clock.elapsedTime * 75
		const x = (size.width / 2 - view.ox) / view.k + Math.sin(t) * shake
		const z = (size.height / 2 - view.oy) / view.k / S + Math.cos(t * 1.3) * shake
		cam.position.set(x, S * 60, z + C * 60)
		cam.rotation.set(-Math.asin(S), 0, 0)
		if (cam.zoom !== view.k) {
			cam.zoom = view.k
			cam.updateProjectionMatrix()
		}
	})
	return null
}

function Sun({ layout }: { layout: Layout }) {
	const light = useRef<DirectionalLight>(null)
	const mid = layout.top + layout.depth / 2
	const half = Math.max(layout.width, layout.depth) / 2 + 4
	return (
		<directionalLight
			key={half}
			ref={light}
			position={[-14, 26, mid + 12]}
			intensity={2.7}
			color="#ffeccf"
			castShadow
			shadow-mapSize={[3072, 3072]}
			shadow-bias={-0.0005}
			shadow-normalBias={0.03}
			shadow-camera-left={-half}
			shadow-camera-right={half}
			shadow-camera-top={half}
			shadow-camera-bottom={-half}
			shadow-camera-far={80}
		>
			<object3D attach="target" position={[14, -26, -12]} />
		</directionalLight>
	)
}

/** Objeto del proyecto: se asoma con el cursor y se aplasta con el golpe. */
function Piece({ spot, lit, blow }: { spot: Spot; lit: boolean; blow: Blow }) {
	const ref = useRef<Group>(null)
	const Prop = PROPS[spot.slug]
	const base = { xl: 1.12, m: 1, s: 0.95 }[spot.tier]
	useFrame((_, delta) => {
		const g = ref.current
		if (!g) return
		const age = blow?.spot === spot ? (performance.now() - blow.at) / 1000 : 9
		const ring = Math.exp(-age * 5) * Math.cos(age * 26)
		const grow = MathUtils.damp(g.userData.grow ?? 1, lit ? 1.12 : 1, 12, Math.min(delta, 0.05))
		g.userData.grow = grow
		g.scale.set(base * grow * (1 + ring * 0.28), base * grow * (1 - ring * 0.5), base * grow * (1 + ring * 0.28))
		g.rotation.z = -Math.exp(-age * 4) * Math.sin(age * 20) * 0.22
	})
	return (
		<group ref={ref} position={[spot.at[0], 0, spot.at[1]]}>
			<Prop />
		</group>
	)
}

const CHIPS = 46
/** Esquirlas de obsidiana y turquesa que saltan del golpe. */
function Chips({ blow }: { blow: Blow }) {
	const black = useRef<InstancedMesh>(null)
	const chips = useMemo(() => {
		const next = seeded(77)
		return Array.from({ length: CHIPS }, () => ({
			a: next() * Math.PI * 2,
			out: 2 + next() * 5,
			up: 4 + next() * 6,
			size: 0.1 + next() * 0.2,
			spin: next() * 14,
		}))
	}, [])
	const dummy = useMemo(() => new Object3D(), [])
	useFrame(() => {
		if (!black.current) return
		const age = blow ? (performance.now() - blow.at) / 1000 : 9
		black.current.visible = age < 1.2
		if (!blow || age > 1.2) return
		chips.forEach((c, i) => {
			const y = Math.max(0.1, 1 + c.up * age - 13 * age * age)
			dummy.position.set(
				blow.spot.at[0] + Math.cos(c.a) * c.out * age,
				y,
				blow.spot.at[1] + Math.sin(c.a) * c.out * age,
			)
			dummy.rotation.set(c.spin * age, c.a, c.spin * age * 0.7)
			dummy.scale.setScalar(c.size * Math.max(0, 1 - age / 1.2))
			dummy.updateMatrix()
			black.current!.setMatrixAt(i, dummy.matrix)
		})
		black.current.instanceMatrix.needsUpdate = true
	})
	return (
		<instancedMesh ref={black} args={[undefined, undefined, CHIPS]} frustumCulled={false} castShadow visible={false}>
			<tetrahedronGeometry args={[1.3]} />
			<meshStandardMaterial color="#1b1d28" emissive="#35b8ae" emissiveIntensity={0.25} flatShading roughness={0.2} />
		</instancedMesh>
	)
}

/** En tabletas el mapa alto suma demasiados pixeles: se limita a unos seis millones. */
const sharpness = (layout: Layout, view: View) =>
	layout.scroll ? MathUtils.clamp(Math.sqrt(6e6 / (view.ox * 2 * view.height)), 1, 2) : 2

export default function MapScene({
	layout,
	view,
	hover,
	trip,
	start,
	still,
	onReady,
	blow,
	onHit,
	onMove,
}: {
	layout: Layout
	view: View
	hover: string | null
	trip: Spot | null
	start: P2
	/** Con «reducir movimiento» solo se dibuja cuando algo cambia. */
	still: boolean
	onReady: () => void
	blow: Blow
	onHit: (spot: Spot) => void
	onMove: (at: P2) => void
}) {
	return (
		<Canvas
			orthographic
			frameloop={still ? 'demand' : 'always'}
			shadows="percentage"
			dpr={[1, sharpness(layout, view)]}
			resize={{ scroll: false }}
			camera={{ position: [0, 40, 40], near: 1, far: 160, zoom: view.k }}
			gl={{ toneMapping: NeutralToneMapping }}
			style={{ pointerEvents: 'none' }}
			aria-hidden
		>
			<Suspense fallback={null}>
				<hemisphereLight args={['#fff4e0', '#1d5a58', 1.25]} />
				<Sun layout={layout} />
				<Environment resolution={64} frames={1} environmentIntensity={0.45}>
					<color attach="background" args={['#6d5a50']} />
					<Lightformer form="rect" intensity={4} position={[-4, 4, 3]} scale={[4, 4, 1]} color="#fff3e2" />
				</Environment>
				<Lago layout={layout} />
				{layout.spots.map((spot) => (
					<Piece key={spot.slug} spot={spot} lit={hover === spot.slug} blow={blow} />
				))}
				<Walker {...{ layout, start, trip, onReady, onHit, onMove }} />
				<Chips blow={blow} />
			</Suspense>
			<Rail view={view} blow={blow} />
		</Canvas>
	)
}
