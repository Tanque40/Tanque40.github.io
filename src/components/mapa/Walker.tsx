'use client'

import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { type Group, MathUtils } from 'three'
import { END_AT, IMPACT_AT, READY_AT, REST_AT, Rig, samplePose, WINDUP_AT } from '@/lib/rig'
import { HOLD, useAvatar, useMacuahuitl, WEAPON_SCALE } from '@/lib/useModel'
import { closest, type Layout, type P2, route, type Spot } from './layouts'

/** Más grande que a escala, para que se lea desde arriba. */
const BODY = 1.55
/** Hacia dónde queda la hoja, respecto al frente del avatar, cuando pega. */
const BITE_YAW = 0.4
/** Giro en reposo, casi de frente. */
const FRONT = 0.25
const HIT_AT = IMPACT_AT + 0.3

const angle = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from))

export function Walker({
	layout,
	start,
	trip,
	onReady,
	onHit,
	onMove,
}: {
	layout: Layout
	start: P2
	trip: Spot | null
	onReady: () => void
	onHit: (spot: Spot) => void
	onMove: (at: P2) => void
}) {
	const body = useAvatar()
	const weaponModel = useMacuahuitl()
	const rig = useMemo(() => new Rig(body), [body])
	const holder = useRef<Group>(null)
	const weapon = useRef<Group>(null)
	const state = useRef({
		layout: null as Layout | null,
		trip: null as Spot | null,
		at: REST_AT,
		x: 0,
		z: 0,
		yaw: FRONT,
		path: [] as P2[],
		speed: 0,
		step: 0,
		time: 0,
		hit: true,
	})

	useEffect(onReady, [onReady])

	useFrame((_, raw) => {
		if (!holder.current || !weapon.current) return
		const delta = Math.min(raw, 0.05)
		const s = state.current
		s.time += delta

		if (s.layout !== layout) {
			Object.assign(s, { layout, trip: null, x: start[0], z: start[1], path: [], at: REST_AT, yaw: FRONT })
		}
		if (s.trip !== trip) {
			s.trip = trip
			if (trip) {
				const from = closest(layout, [s.x, s.z])
				const steps = route(layout, from, closest(layout, trip.stand)).map((i) => layout.points[i])
				s.path = steps.slice(Math.hypot(steps[0][0] - s.x, steps[0][1] - s.z) < 0.2 ? 1 : 0)
				s.hit = false
				let total = 0
				let [x, z] = [s.x, s.z]
				for (const [px, pz] of s.path) {
					total += Math.hypot(px - x, pz - z)
					;[x, z] = [px, pz]
				}
				// Lejos corre más: ningún viaje pasa de un segundo y medio.
				s.speed = Math.max(7.5, total / 1.35)
			}
		}

		const moving = s.path.length > 0
		if (moving) {
			s.at += MathUtils.clamp(READY_AT - s.at, -delta * 4, delta * 4)
			let left = s.speed * delta
			while (left > 0 && s.path.length) {
				const [px, pz] = s.path[0]
				const gap = Math.hypot(px - s.x, pz - s.z)
				const move = Math.min(gap, left)
				if (gap > 0.001) {
					s.yaw += angle(s.yaw, Math.atan2(px - s.x, pz - s.z)) * Math.min(1, delta * 14)
					s.x += ((px - s.x) / gap) * move
					s.z += ((pz - s.z) / gap) * move
				}
				s.step += move
				left -= move
				if (move >= gap - 0.001) s.path.shift()
			}
			onMove([s.x, s.z])
		} else if (trip) {
			// Llegó: encara el objeto y golpea.
			const want = Math.atan2(trip.at[0] - s.x, trip.at[1] - s.z) - BITE_YAW
			s.yaw += angle(s.yaw, want) * Math.min(1, delta * 14)
			const speed = s.at < READY_AT ? 5 : s.at < WINDUP_AT ? 3.4 : s.at < IMPACT_AT ? 6 : 4
			s.at = Math.min(END_AT, s.at + delta * speed)
			if (!s.hit && s.at >= HIT_AT) {
				s.hit = true
				onHit(trip)
			}
		}

		const pose = samplePose(s.at)
		const breath = Math.sin(s.time * 1.9) * (moving ? 0 : 1 - MathUtils.clamp(s.at - READY_AT, 0, 1))
		pose.chest = [pose.chest[0] - breath * 0.014, pose.chest[1], pose.chest[2]]
		if (moving) {
			// Carrera: los pies en contrafase y el cuerpo inclinado.
			const phase = (s.step / 1.45) * Math.PI
			const foot = (p: number, x: number): [number, number, number] => [
				x,
				0.1 + Math.max(0, Math.cos(p)) * 0.26,
				Math.sin(p) * 0.4,
			]
			pose.footR = foot(phase, -0.14)
			pose.footL = foot(phase + Math.PI, 0.14)
			pose.pitchR = Math.max(0, Math.cos(phase)) * 0.7
			pose.pitchL = Math.max(0, -Math.cos(phase)) * 0.7
			pose.hips = [0, -0.07 + Math.abs(Math.sin(phase)) * 0.05, 0]
			pose.hipsTurn = [0.14, Math.sin(phase) * 0.18, 0]
			pose.leftHand = [0.4, 1.08, 0.15 + Math.sin(phase) * 0.3]
		}
		rig.apply(pose, { yaw: 0, pitch: moving ? 0 : 0.05 })
		weapon.current.position.copy(rig.weapon.position)
		weapon.current.quaternion.copy(rig.weapon.quaternion)
		holder.current.position.set(s.x, 0, s.z)
		holder.current.rotation.y = s.yaw
	})

	return (
		<group ref={holder} scale={BODY}>
			<primitive object={body} />
			<group ref={weapon}>
				<primitive object={weaponModel} position-y={-HOLD} scale={WEAPON_SCALE} />
			</group>
		</group>
	)
}
