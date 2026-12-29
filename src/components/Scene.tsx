'use client'

import { Environment, Lightformer, useGLTF } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Suspense, useEffect, useMemo, useRef } from 'react'
import {
	type Group,
	type Material,
	MathUtils,
	type Mesh,
	type MeshStandardMaterial,
	NeutralToneMapping,
	type PerspectiveCamera,
	type SkinnedMesh,
	Vector3,
} from 'three'
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js'
import { END_AT, IMPACT_AT, READY_AT, REST_AT, Rig, samplePose, WINDUP_AT } from '@/lib/rig'
import { endStrike, readStage, setReady } from '@/lib/stage'

const AVATAR = '/models/avatar.glb'
const MACUAHUITL = '/models/macuahuitl.glb'

/**
 * - `companion`: el avatar acompaña la página desde el panel izquierdo (escritorio).
 * - `portrait`: el avatar en la portada (móvil).
 * - `weapon`: solo el macuahuitl, que aparece para golpear (móvil).
 */
export type Mode = 'companion' | 'portrait' | 'weapon'

const FOV = 20
const WEAPON_SCALE = 1.15
/** Distancia del pomo al puño, y del puño al punto con el que golpea. */
const HOLD = 0.11 * WEAPON_SCALE
const BITE = 0.62

/** Metros que deben caber a lo alto y a lo ancho del espacio del avatar. */
const FIT = { height: 2.42, width: 1.34 }
const HOME_YAW = 0.3
const READY_YAW = 0.72
const STRIKE_YAW = 0.6

function useModel(url: string, flatShading = false) {
	const { scene } = useGLTF(url, false, false)
	return useMemo(() => {
		const copy = SkeletonUtils.clone(scene)
		copy.traverse((node) => {
			const mesh = node as Mesh
			if (!mesh.isMesh) return
			mesh.castShadow = true
			mesh.receiveShadow = true
			// Los huesos sacan la malla de su caja original: siempre se dibuja.
			if ((mesh as unknown as SkinnedMesh).isSkinnedMesh) mesh.frustumCulled = false
			if (flatShading) {
				const material = (mesh.material as Material).clone() as MeshStandardMaterial
				material.flatShading = true
				mesh.material = material
			}
		})
		return copy
	}, [scene, flatShading])
}

/** Encuadre: el plano z = 0 coincide con la pantalla, así un pixel siempre mide lo mismo. */
function frame(width: number, height: number, share: number, fit: { width: number; height: number }) {
	const unit = Math.max(fit.height / height, fit.width / (width * share))
	return {
		unit,
		distance: (height * unit) / 2 / Math.tan(MathUtils.degToRad(FOV / 2)),
		homeX: (width * share * unit) / 2 - (width * unit) / 2,
		floorY: (-height * unit) / 2 + 0.16,
	}
}

function Lights() {
	return (
		<>
			<hemisphereLight args={['#fff1dc', '#6b2a28', 0.9]} />
			<directionalLight position={[3, 2.5, -3]} intensity={2.2} color="#7fe0d8" />
			{/* Reflejos generados en escena (sin HDR externo) para la obsidiana. */}
			<Environment resolution={128} frames={1}>
				<color attach="background" args={['#5c3a36']} />
				<Lightformer form="rect" intensity={4} position={[-4, 2.5, 3]} scale={[2.5, 5, 1]} color="#fff3e2" />
				<Lightformer form="rect" intensity={5} position={[4, 1.5, 2]} scale={[1.2, 6, 1]} color="#c9f7f1" />
				<Lightformer form="rect" intensity={3} position={[1.2, 1, 5]} scale={[0.8, 5, 1]} color="#fff3e2" />
				<Lightformer form="rect" intensity={3} position={[-3, 1, -4]} scale={[1.5, 5, 1]} color="#c9f7f1" />
				<Lightformer form="rect" intensity={2} position={[0, 5, 0]} scale={[6, 3, 1]} color="#ffe3cc" />
			</Environment>
		</>
	)
}

/** Avisa a los cards que ya hay quien golpee. */
function useStrikerReady(active: boolean) {
	const invalidate = useThree((s) => s.invalidate)
	useEffect(() => {
		if (!active) return
		setReady(true, () => invalidate())
		return () => setReady(false)
	}, [active, invalidate])
}

const smooth = (t: number) => t * t * (3 - 2 * t)

function Avatar({ mode, share }: { mode: Mode; share: number }) {
	const body = useModel(AVATAR, true)
	const weaponModel = useModel(MACUAHUITL)
	const rig = useMemo(() => new Rig(body), [body])
	const holder = useRef<Group>(null)
	const turner = useRef<Group>(null)
	const weapon = useRef<Group>(null)
	const floor = useRef<Group>(null)
	const pointer = useRef({ x: 0, y: 0, seen: false })
	const state = useRef({ at: REST_AT, yaw: 0, pitch: 0, time: 0, hit: false })

	useStrikerReady(mode === 'companion')

	useEffect(() => {
		const track = (event: PointerEvent) => {
			pointer.current = { x: event.clientX, y: event.clientY, seen: event.pointerType === 'mouse' }
		}
		window.addEventListener('pointermove', track, { passive: true })
		return () => window.removeEventListener('pointermove', track)
	}, [])

	useFrame(({ size, camera }, rawDelta) => {
		if (!holder.current || !turner.current || !weapon.current || !floor.current) return
		const delta = Math.min(rawDelta, 0.05)
		const s = state.current
		const { hover, strike } = mode === 'companion' ? readStage() : { hover: null, strike: null }
		const { unit, distance, homeX, floorY } = frame(size.width, size.height, share, FIT)

		const view = camera as PerspectiveCamera
		view.position.set(0, 0, distance)
		view.rotation.set(0, 0, 0)

		// Avance por el recorrido: reposo <-> hombro según el cursor; el golpe es de ida.
		s.time += delta
		if (strike) {
			const speed = s.at < READY_AT ? 5.5 : s.at < WINDUP_AT ? 3.6 : s.at < IMPACT_AT ? 6.5 : 4.2
			s.at = Math.min(END_AT, s.at + delta * speed)
		} else {
			if (s.at > READY_AT) s.at = REST_AT
			s.hit = false
			const goal = hover ? READY_AT : REST_AT
			s.at += MathUtils.clamp(goal - s.at, -delta * 1.9, delta * 2.4)
		}

		// Postura, con respiración mientras está quieto.
		const pose = samplePose(s.at)
		const calm = 1 - MathUtils.clamp(s.at - READY_AT, 0, 1)
		const breath = Math.sin(s.time * 1.9) * calm
		pose.chest = [pose.chest[0] - breath * 0.012, pose.chest[1], pose.chest[2]]
		pose.hips = [pose.hips[0], pose.hips[1] + breath * 0.0025, pose.hips[2]]
		const lift = MathUtils.clamp(s.at, 0, 1) * calm
		pose.grip = [pose.grip[0], pose.grip[1] + breath * 0.006 * lift, pose.grip[2]]

		// Traslado hasta el card: el filo toca su centro justo en el impacto.
		const go = smooth(MathUtils.clamp((s.at - READY_AT) / (IMPACT_AT - READY_AT), 0, 1))
		const homeYaw = MathUtils.lerp(HOME_YAW, READY_YAW, smooth(MathUtils.clamp(s.at, 0, 1)))
		const bodyYaw = MathUtils.lerp(homeYaw, STRIKE_YAW, go)
		let x = homeX
		let y = floorY
		let z = 0
		if (strike && go > 0) {
			const point = strike.target()
			const edge = samplePose(IMPACT_AT)
			const bite = new Vector3(...edge.blade)
				.normalize()
				.multiplyScalar(BITE)
				.add(new Vector3(...edge.grip))
				.applyAxisAngle(new Vector3(0, 1, 0), STRIKE_YAW)
			const goalX = (point.x - size.width / 2) * unit - bite.x
			const goalY = (size.height / 2 - point.y) * unit - bite.y
			const jump = Math.sin(Math.PI * Math.min(go, 1)) * 0.22
			const fall = MathUtils.clamp(s.at - IMPACT_AT, 0, 1)
			x = MathUtils.lerp(homeX, goalX, go) + fall * 0.08
			y = MathUtils.lerp(floorY, goalY, go) + jump - fall * fall * 0.25
			z = -bite.z * go
		}
		holder.current.position.set(x, y, z)
		turner.current.rotation.y = bodyYaw

		// Mirada hacia el cursor, o al frente si no hay.
		let yaw = 0
		let pitch = 0
		if (pointer.current.seen && mode === 'companion') {
			yaw = Math.atan2((pointer.current.x - size.width / 2) * unit - x, 1.5) - bodyYaw
			pitch = Math.atan2(y + 1.75 - (size.height / 2 - pointer.current.y) * unit, 2.2)
		}
		s.yaw = MathUtils.damp(s.yaw, MathUtils.clamp(yaw, -0.75, 0.75), 7, delta)
		s.pitch = MathUtils.damp(s.pitch, MathUtils.clamp(pitch, -0.3, 0.4), 7, delta)
		rig.apply(pose, s)
		weapon.current.position.copy(rig.weapon.position)
		weapon.current.quaternion.copy(rig.weapon.quaternion)

		// El piso se queda en casa cuando salta.
		floor.current.position.set(homeX, floorY, 0)
		floor.current.visible = go < 0.05
		// Solo dentro del panel: la sombra no debe caer sobre el texto.
		floor.current.scale.x = size.width * share * unit * 0.9

		if (strike && !s.hit && s.at >= IMPACT_AT) {
			s.hit = true
			strike.onImpact({ x: 1, y: 0.7 })
		}
	})

	return (
		<>
			<group ref={holder}>
				<directionalLight
					position={[-2.5, 4, 3.5]}
					intensity={2.6}
					color="#fff0dc"
					castShadow
					shadow-mapSize={[1024, 1024]}
					shadow-bias={-0.0004}
					shadow-normalBias={0.012}
					shadow-camera-left={-1.6}
					shadow-camera-right={1.6}
					shadow-camera-top={2.2}
					shadow-camera-bottom={-1.4}
				>
					<object3D attach="target" />
				</directionalLight>
				<group ref={turner}>
					<primitive object={body} />
					<group ref={weapon}>
						<primitive object={weaponModel} position-y={-HOLD} scale={WEAPON_SCALE} />
					</group>
				</group>
			</group>
			<group ref={floor}>
				<mesh rotation-x={-Math.PI / 2} receiveShadow>
					<planeGeometry args={[1, 3]} />
					<shadowMaterial color="#2a0508" opacity={0.5} />
				</mesh>
			</group>
		</>
	)
}

/** En móvil: el macuahuitl entra desde la orilla derecha y parte el card. */
function LoneWeapon() {
	const model = useModel(MACUAHUITL)
	const group = useRef<Group>(null)
	const state = useRef({ time: 0, hit: false })
	useStrikerReady(true)

	useFrame(({ size, camera, gl, invalidate }, rawDelta) => {
		const s = state.current
		const { strike } = readStage()
		gl.domElement.style.visibility = strike ? 'visible' : 'hidden'
		if (!group.current) return
		group.current.visible = strike !== null
		if (!strike) {
			s.time = 0
			s.hit = false
			return
		}
		s.time += Math.min(rawDelta, 0.05)
		invalidate()

		// El arma mide un poco más que el ancho de la pantalla.
		const length = MathUtils.clamp(size.width * 1.15, 380, 720)
		const unit = 1 / length
		const distance = (size.height * unit) / 2 / Math.tan(MathUtils.degToRad(FOV / 2))
		const view = camera as PerspectiveCamera
		view.position.set(0, 0, distance)
		view.rotation.set(0, 0, 0)

		const enter = smooth(MathUtils.clamp(s.time / 0.3, 0, 1))
		const swing = MathUtils.clamp((s.time - 0.36) / 0.15, 0, 1)
		const follow = 1 - (1 - MathUtils.clamp((s.time - 0.51) / 0.3, 0, 1)) ** 2
		const HIT = MathUtils.degToRad(58)
		const angle =
			MathUtils.degToRad(-38) - enter * 0.18 + swing * swing * (HIT + MathUtils.degToRad(38) + 0.18) + follow * 0.5

		const point = strike.target()
		const reach = 0.68
		const px = (point.x - size.width / 2) * unit + Math.sin(HIT) * reach
		const py = (size.height / 2 - point.y) * unit - Math.cos(HIT) * reach
		group.current.position.set(px + (1 - enter) * 0.5, py - (1 - enter) * 0.9, 0)
		group.current.rotation.set(0, 0, angle)

		if (!s.hit && swing >= 1) {
			s.hit = true
			strike.onImpact({ x: -1, y: 0.7 })
		}
	})

	return (
		<group ref={group} visible={false}>
			<directionalLight position={[-2.5, 4, 3.5]} intensity={2.6} color="#fff0dc" />
			<primitive object={model} />
		</group>
	)
}

/** Al desmontar deja el puente limpio para la siguiente visita. */
function Reset() {
	const invalidate = useThree((s) => s.invalidate)
	useEffect(() => {
		invalidate()
		return endStrike
	}, [invalidate])
	return null
}

export default function Scene({ mode, share = 1, paused = false }: { mode: Mode; share?: number; paused?: boolean }) {
	return (
		<Canvas
			shadows="percentage"
			dpr={[1, 2]}
			frameloop={mode === 'weapon' ? 'demand' : paused ? 'never' : 'always'}
			camera={{ fov: FOV, position: [0, 0, 7], near: 0.05 }}
			gl={{ toneMapping: NeutralToneMapping, alpha: true }}
			style={{ pointerEvents: 'none' }}
			aria-hidden
		>
			<Suspense fallback={null}>
				<Lights />
				{mode === 'weapon' ? <LoneWeapon /> : <Avatar mode={mode} share={share} />}
			</Suspense>
			<Reset />
		</Canvas>
	)
}

useGLTF.preload(AVATAR, false, false)
useGLTF.preload(MACUAHUITL, false, false)
