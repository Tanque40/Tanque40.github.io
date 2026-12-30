'use client'

import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { Color, CylinderGeometry, type Group, type InstancedMesh, Object3D, ShaderMaterial, Vector3 } from 'three'
import { ISLAND, type Layout, type P2, type Tier } from './layouts'
import { Box, seeded, Tube } from './Props'

const MAX = 16
const WATER = -0.55

/** Isla de contorno irregular: orilla de tierra y cubierta encima. */
function Island({ at, radius, tier, seed }: { at: P2; radius: number; tier: Tier | 'home'; seed: number }) {
	const [soil, top] = useMemo(() => {
		const sides = tier === 'xl' ? 13 : 9
		const make = (scale: number, foot: number, height: number) => {
			const next = seeded(seed * 97 + 13)
			const wobble = Array.from({ length: sides }, () => 0.9 + next() * 0.16)
			const g = new CylinderGeometry(radius * scale, radius * scale * foot, height, sides)
			const p = g.attributes.position
			for (let i = 0; i < p.count; i++) {
				const [x, z] = [p.getX(i), p.getZ(i)]
				if (Math.hypot(x, z) < 0.01) continue
				const side = Math.round((Math.atan2(x, z) / (Math.PI * 2)) * sides + sides) % sides
				p.setX(i, x * wobble[side])
				p.setZ(i, z * wobble[side])
			}
			g.computeVertexNormals()
			return g
		}
		return [make(1.02, 1.08, 0.8), make(0.95, 1, 0.16)]
	}, [radius, tier, seed])
	const cover = { xl: '#d8c39a', m: '#7fa05a', s: '#93ad68', home: '#d8c39a' }[tier]
	return (
		<group position={[at[0], 0, at[1]]}>
			<mesh geometry={soil} position-y={-0.5} receiveShadow castShadow>
				<meshStandardMaterial color="#7a4e35" flatShading roughness={1} />
			</mesh>
			<mesh geometry={top} position-y={-0.08} receiveShadow>
				<meshStandardMaterial color={cover} flatShading roughness={1} />
			</mesh>
		</group>
	)
}

/** Calzadas: losas de piedra entre isla e isla. */
function Roads({ layout, islands }: { layout: Layout; islands: Vector3[] }) {
	const ref = useRef<InstancedMesh>(null)
	const slabs = useMemo(() => {
		const next = seeded(3)
		// Solo sobre el agua: en tierra se camina por el pasto.
		const wet = ({ x, z }: { x: number; z: number }) => islands.every((i) => Math.hypot(i.x - x, i.y - z) > i.z * 0.86)
		return layout.links.flatMap(([a, b]) => {
			const [p, q] = [layout.points[a], layout.points[b]]
			const length = Math.hypot(q[0] - p[0], q[1] - p[1])
			const n = Math.round(length / 0.78)
			return Array.from({ length: n + 1 }, (_, i) => ({
				x: p[0] + ((q[0] - p[0]) * i) / n,
				z: p[1] + ((q[1] - p[1]) * i) / n,
				turn: Math.atan2(q[0] - p[0], q[1] - p[1]) + (next() - 0.5) * 0.08,
				wide: 1.25 + next() * 0.2,
				tone: next(),
			})).filter(wet)
		})
	}, [layout, islands])
	useLayoutEffect(() => {
		const d = new Object3D()
		slabs.forEach(({ x, z, turn, wide, tone }, i) => {
			d.position.set(x, -0.03 + tone * 0.02, z)
			d.rotation.y = turn
			d.scale.set(wide, 0.16, 0.68)
			d.updateMatrix()
			ref.current?.setMatrixAt(i, d.matrix)
			ref.current?.setColorAt(i, new Color('#cdb48a').lerp(new Color('#f3e4c4'), tone))
		})
		if (ref.current) {
			ref.current.instanceMatrix.needsUpdate = true
			if (ref.current.instanceColor) ref.current.instanceColor.needsUpdate = true
		}
	}, [slabs])
	return (
		<>
			<instancedMesh
				key={slabs.length}
				ref={ref}
				args={[undefined, undefined, slabs.length]}
				castShadow
				receiveShadow
				frustumCulled={false}
			>
				<boxGeometry />
				<meshStandardMaterial flatShading roughness={1} />
			</instancedMesh>
			{/* pilotes */}
			{slabs
				.filter((_, i) => i % 3 === 1)
				.map(({ x, z }, i) => (
					<Tube key={i} a={0.12} h={0.7} n={6} p={[x, -0.42, z]} c="#5b3a28" />
				))}
		</>
	)
}

function Water({ islands }: { islands: Vector3[] }) {
	const material = useMemo(
		() =>
			new ShaderMaterial({
				uniforms: {
					time: { value: 0 },
					isles: { value: Array.from({ length: MAX }, (_, i) => islands[i] ?? new Vector3(999, 999, 0)) },
				},
				vertexShader: `varying vec2 w; void main(){ vec4 p = modelMatrix * vec4(position,1.); w = p.xz; gl_Position = projectionMatrix * viewMatrix * p; }`,
				fragmentShader: `
					uniform float time; uniform vec3 isles[${MAX}]; varying vec2 w;
					vec2 h(vec2 p){ return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5); }
					void main(){
						// Celdas de agua: el brillo corre por sus orillas.
						vec2 p = w * vec2(.62,.9), g = floor(p), f = fract(p); float a = 8., b = 8.;
						for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 o = vec2(x,y), q = h(g+o); q = .5+.42*sin(time*.55+6.283*q); float d = length(o+q-f); if(d<a){b=a;a=d;} else if(d<b) b=d; }
						float line = 1.-smoothstep(.02,.06,b-a);
						float shore = 99.; for(int i=0;i<${MAX};i++) shore = min(shore, length(w-isles[i].xy)-isles[i].z);
						vec3 c = mix(vec3(.016,.15,.16), vec3(.006,.055,.072), smoothstep(0.,5.,shore));
						c = mix(c, vec3(.05,.30,.30), line*.4);
						float foam = step(shore, .2 + .07*sin(time*1.4 + w.x*2.6 + w.y*1.7));
						float ring = step(abs(shore - .62 - .1*sin(time*.9+w.x)), .035);
						c = mix(c, vec3(.55,.78,.70), max(foam*.8, ring*.35));
						gl_FragColor = vec4(c,1.);
						#include <colorspace_fragment>
					}`,
			}),
		[islands],
	)
	const mesh = useRef<{ material: ShaderMaterial }>(null)
	useFrame(({ clock }) => {
		if (mesh.current) mesh.current.material.uniforms.time.value = clock.elapsedTime
	})
	return (
		<>
			<mesh ref={mesh as never} rotation-x={-Math.PI / 2} position-y={WATER} material={material}>
				<planeGeometry args={[160, 160]} />
			</mesh>
			<mesh rotation-x={-Math.PI / 2} position-y={WATER + 0.02} receiveShadow>
				<planeGeometry args={[160, 160]} />
				<shadowMaterial color="#02181c" opacity={0.45} />
			</mesh>
		</>
	)
}

function Canoe({ at, turn }: { at: P2; turn: number }) {
	const ref = useRef<Group>(null)
	useFrame(({ clock }) => {
		if (!ref.current) return
		const t = clock.elapsedTime * 0.25 + at[0]
		ref.current.position.set(at[0] + Math.sin(t) * 0.7, WATER + 0.14 + Math.sin(t * 5) * 0.03, at[1])
		ref.current.rotation.z = Math.sin(t * 6) * 0.04
	})
	return (
		<group ref={ref} rotation-y={turn}>
			<Box s={[1.7, 0.22, 0.5]} c="#8a5630" />
			<Box s={[1.4, 0.06, 0.34]} p={[0, 0.1, 0]} c="#3d2415" />
			<Box s={[0.34, 0.2, 0.4]} p={[0.98, 0.07, 0]} r={[0, 0, 0.4]} c="#8a5630" />
			<Box s={[0.34, 0.2, 0.4]} p={[-0.98, 0.07, 0]} r={[0, 0, -0.4]} c="#8a5630" />
			{[-0.35, 0, 0.35].map((x, i) => (
				<Box key={x} s={[0.24, 0.18, 0.26]} p={[x, 0.2, 0]} c={['#ff9a1f', '#8f2428', '#e9b44c'][i]} />
			))}
		</group>
	)
}

/** Ahuejotes y chinampas sueltas donde quede agua libre. */
function Wild({ layout, islands }: { layout: Layout; islands: Vector3[] }) {
	const { groves, canoes } = useMemo(() => {
		const next = seeded(23)
		const free = (x: number, z: number, gap: number) =>
			islands.every((i) => Math.hypot(i.x - x, i.y - z) > i.z + gap) &&
			layout.links.every(([a, b]) => {
				const [p, q] = [layout.points[a], layout.points[b]]
				const [dx, dz] = [q[0] - p[0], q[1] - p[1]]
				const t = Math.min(1, Math.max(0, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz)))
				return Math.hypot(p[0] + dx * t - x, p[1] + dz * t - z) > gap + 0.8
			})
		const pick = (n: number, gap: number, taken: P2[]) => {
			for (let i = 0; i < 900 && n > 0; i++) {
				const x = (next() - 0.5) * (layout.width + 3)
				const z = layout.top + 3 + next() * (layout.depth - 3)
				// Deja libre la esquina del texto.
				if (!layout.scroll && x < -3.4 && z < -3.6) continue
				if (free(x, z, gap) && taken.every((t) => Math.hypot(t[0] - x, t[1] - z) > 2.4)) {
					taken.push([x, z])
					n--
				}
			}
			return taken
		}
		const canoes = pick(layout.scroll ? 3 : 4, 1.35, [])
		const groves = pick(layout.scroll ? 9 : 11, 0.8, [...canoes]).slice(canoes.length)
		return { groves, canoes }
	}, [layout, islands])
	return (
		<>
			{canoes.map((at, i) => (
				<Canoe key={i} at={at} turn={i * 1.3 + 0.3} />
			))}
			{groves.map(([x, z], i) => (
				<group key={i} position={[x, -0.32, z]} rotation-y={i}>
					<Box s={[1, 0.36, 0.75]} c="#6d8f4e" />
					<Tube a={0.02} b={0.24} h={1.7} n={6} p={[-0.18, 1.1, 0]} c="#3f7a4a" />
					{i % 2 === 0 && <Tube a={0.02} b={0.2} h={1.2} n={6} p={[0.26, 0.85, 0.12]} c="#56915a" />}
				</group>
			))}
		</>
	)
}

export function Lago({ layout }: { layout: Layout }) {
	const list = useMemo(
		() => [
			{ at: layout.home, radius: 1.5, tier: 'home' as const },
			...layout.spots.map((s) => {
				const [dx, dz] = { xl: [0.35, -0.7], m: [0.62, -0.25], s: [0.52, -0.1] }[s.tier]
				return { at: [s.at[0] - dx, s.at[1] - dz] as P2, radius: ISLAND[s.tier], tier: s.tier }
			}),
		],
		[layout],
	)
	const islands = useMemo(() => list.map(({ at, radius }) => new Vector3(at[0], at[1], radius)), [list])
	return (
		<>
			<Water islands={islands} />
			{list.map((island, i) => (
				<Island key={i} {...island} seed={i + 1} />
			))}
			<Roads layout={layout} islands={islands} />
			{/* casillas: donde se para el avatar */}
			{layout.points.map(([x, z], i) => (
				<group key={i} position={[x, 0.03, z]}>
					<Box s={[1.3, 0.1, 1.15]} c={i ? '#f3e4c4' : '#35b8ae'} />
					<Box s={[0.42, 0.04, 0.42]} p={[0, 0.05, 0]} r={[0, Math.PI / 4, 0]} c={i ? '#8f2428' : '#f3e9d2'} />
				</group>
			))}
			<Wild layout={layout} islands={islands} />
		</>
	)
}
