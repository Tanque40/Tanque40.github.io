'use client'

import { Environment, Lightformer } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Suspense, useEffect, useMemo, useRef } from 'react'
import { type Group, MathUtils, NeutralToneMapping, type PerspectiveCamera, Vector3 } from 'three'
import { END_AT, IMPACT_AT, mixPose, READY_AT, REST_AT, Rig, samplePose, WINDUP_AT } from '@/lib/rig'
import { readStriker, setStriker } from '@/lib/striker'
import { HOLD, useAvatar, useMacuahuitl, WEAPON_SCALE } from '@/lib/useModel'

const FOV = 20
/** Distancia del puño al punto de la hoja con el que golpea. */
const BITE = 0.62
const HOME_YAW = 0.3
const STRIKE_YAW = 0.6
/** Segundos que se queda en el remate, y que tarda en volver. */
const STAY = 0.16
const RETURN = 0.42

const smooth = (t: number) => t * t * (3 - 2 * t)

/** Punto de la hoja que toca el blanco, visto desde los pies del avatar. */
const bite = (() => {
	const { grip, blade } = samplePose(IMPACT_AT)
	return new Vector3(...blade)
		.normalize()
		.multiplyScalar(BITE)
		.add(new Vector3(...grip))
		.applyAxisAngle(new Vector3(0, 1, 0), STRIKE_YAW)
})()

/** `share`: parte del ancho donde espera parado. Con 0 solo aparece para golpear. */
function Avatar({ share }: { share: number }) {
	const body = useAvatar()
	const weaponModel = useMacuahuitl()
	const rig = useMemo(() => new Rig(body), [body])
	const holder = useRef<Group>(null)
	const turner = useRef<Group>(null)
	const weapon = useRef<Group>(null)
	const floor = useRef<Group>(null)
	const pointer = useRef({ x: 0, y: 0, seen: false })
	const invalidate = useThree((s) => s.invalidate)
	const state = useRef({
		strike: null as ReturnType<typeof readStriker>['next'],
		at: REST_AT,
		/** Segundos desde que terminó el golpe. */
		rest: 9,
		hit: false,
		from: new Vector3(),
		to: new Vector3(),
		flip: 1,
		yaw: 0,
		pitch: 0,
		time: 0,
	})

	useEffect(() => {
		setStriker(true, () => invalidate())
		return () => setStriker(false)
	}, [invalidate])

	useEffect(() => {
		const track = (event: PointerEvent) => {
			pointer.current = { x: event.clientX, y: event.clientY, seen: event.pointerType === 'mouse' }
		}
		window.addEventListener('pointermove', track, { passive: true })
		return () => window.removeEventListener('pointermove', track)
	}, [])

	useFrame(({ size, camera }, raw) => {
		if (!holder.current || !turner.current || !weapon.current || !floor.current) return
		const delta = Math.min(raw, 0.05)
		const s = state.current
		const idle = share > 0

		// El plano z = 0 coincide con la pantalla: un pixel siempre mide lo mismo.
		const unit = idle ? Math.max(2.42 / size.height, 1.34 / (size.width * share)) : 1 / 165
		const view = camera as PerspectiveCamera
		view.position.set(0, 0, (size.height * unit) / 2 / Math.tan(MathUtils.degToRad(FOV / 2)))
		view.rotation.set(0, 0, 0)
		const homeX = ((share - 1) * size.width * unit) / 2
		const floorY = (-size.height * unit) / 2 + 0.16

		s.time += delta
		const { next } = readStriker()
		if (next) {
			readStriker().next = null
			const x = (next.hit.x - size.width / 2) * unit
			const y = (size.height / 2 - next.hit.y) * unit
			// Sin panel llega por el lado con más espacio, reflejado si hace falta.
			const flip = !idle && next.hit.x < size.width / 2 ? -1 : 1
			const resting = s.rest >= RETURN + STAY
			s.to.set(x - bite.x * flip, y - bite.y, -bite.z)
			if (!idle && resting) s.from.set(s.to.x - 1.1 * flip, s.to.y + 0.5, s.to.z)
			else s.from.copy(holder.current.position)
			Object.assign(s, { strike: next, hit: false, flip, rest: 0, at: resting ? READY_AT - 0.35 : READY_AT + 0.2 })
		}

		let pose
		let go = 0
		if (s.strike) {
			const speed = s.at < WINDUP_AT ? 7.5 : s.at < IMPACT_AT ? 8.5 : 6
			s.at = Math.min(END_AT, s.at + delta * speed)
			pose = samplePose(s.at)
			go = smooth(MathUtils.clamp((s.at - READY_AT + 0.35) / (IMPACT_AT - READY_AT + 0.35), 0, 1))
			const fall = MathUtils.clamp(s.at - IMPACT_AT, 0, 1)
			holder.current.position.lerpVectors(s.from, s.to, go)
			holder.current.position.y += Math.sin(Math.PI * go) * 0.2 - fall * fall * 0.15
			if (!s.hit && s.at >= IMPACT_AT) {
				s.hit = true
				s.strike.onImpact({ x: s.flip, y: 0.7 })
			}
			if (s.at >= END_AT) {
				s.strike = null
				s.rest = 0
				s.from.copy(holder.current.position)
			}
		} else {
			// Remate, salto de regreso y otra vez a esperar.
			s.rest += delta
			const back = smooth(MathUtils.clamp((s.rest - STAY) / RETURN, 0, 1))
			go = 1 - back
			if (back >= 1) s.at = REST_AT
			pose = back >= 1 ? samplePose(REST_AT) : mixPose(samplePose(END_AT), samplePose(REST_AT), back)
			const lift = Math.sin(Math.PI * back)
			if (idle) s.to.set(homeX, floorY, 0)
			else s.to.set(s.from.x - (size.width * unit + 1) * s.flip, s.from.y, s.from.z)
			holder.current.position.lerpVectors(s.from, s.to, back)
			holder.current.position.y += lift * 0.25
			pose.footR = [pose.footR[0], pose.footR[1] + lift * 0.18, pose.footR[2]]
			pose.footL = [pose.footL[0], pose.footL[1] + lift * 0.28, pose.footL[2]]
			const breath = Math.sin(s.time * 1.9) * back
			pose.chest = [pose.chest[0] - breath * 0.012, pose.chest[1], pose.chest[2]]
			pose.hips = [pose.hips[0], pose.hips[1] + breath * 0.0025, pose.hips[2]]
		}

		const active = s.strike !== null || s.rest < STAY + RETURN
		holder.current.visible = idle || active
		holder.current.scale.x = s.flip
		if (!idle && active) invalidate()
		const bodyYaw = MathUtils.lerp(HOME_YAW, STRIKE_YAW, go)
		turner.current.rotation.y = bodyYaw

		// Mirada hacia el cursor, o al frente si no hay.
		let yaw = 0
		let pitch = 0
		if (pointer.current.seen && idle) {
			const { x, y } = holder.current.position
			yaw = Math.atan2((pointer.current.x - size.width / 2) * unit - x, 1.5) - bodyYaw
			pitch = Math.atan2(y + 1.75 - (size.height / 2 - pointer.current.y) * unit, 2.2)
		}
		s.yaw = MathUtils.damp(s.yaw, MathUtils.clamp(yaw, -0.75, 0.75), 7, delta)
		s.pitch = MathUtils.damp(s.pitch, MathUtils.clamp(pitch, -0.3, 0.4), 7, delta)
		rig.apply(pose, s)
		weapon.current.position.copy(rig.weapon.position)
		weapon.current.quaternion.copy(rig.weapon.quaternion)

		// La sombra se queda en el panel: no debe caer sobre el texto.
		floor.current.position.set(homeX, floorY, 0)
		floor.current.visible = idle && go < 0.05
		floor.current.scale.x = Math.max(0.01, size.width * share * unit)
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

export default function StrikerScene({ share }: { share: number }) {
	return (
		<Canvas
			shadows="percentage"
			dpr={[1, 2]}
			frameloop={share > 0 ? 'always' : 'demand'}
			camera={{ fov: FOV, position: [0, 0, 7], near: 0.05 }}
			gl={{ toneMapping: NeutralToneMapping, alpha: true }}
			style={{ pointerEvents: 'none' }}
			aria-hidden
		>
			<Suspense fallback={null}>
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
				<Avatar share={share} />
			</Suspense>
		</Canvas>
	)
}
