'use client'

import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Logo } from '@/components/Logo'
import { link, PAGE_COLOR } from '@/components/theme'
import { projects, SOCIAL } from '@/data/projects'
import { wipe } from '@/lib/effects'
import { hasWebGL, prefersStill } from '@/lib/webgl'
import { fit, type P2, pickLayout, project, type Spot, type Tier } from './layouts'
import type { Blow } from './MapScene'

const MapScene = dynamic(() => import('./MapScene'), { ssr: false })

/** Al volver de un proyecto el avatar sigue parado en su isla. */
let lastVisit: string | null = null
const remember = (slug: string) => {
	lastVisit = slug
}

const subscribe = (cb: () => void) => {
	window.addEventListener('resize', cb)
	return () => window.removeEventListener('resize', cb)
}
const useSize = () => {
	const key = useSyncExternalStore(
		subscribe,
		() => `${document.documentElement.clientWidth}x${window.innerHeight}`,
		() => '',
	)
	if (!key) return null
	const [width, height] = key.split('x').map(Number)
	return { width, height }
}

/** Zona de toque alrededor del objeto, en metros. */
const REACH: Record<Tier, [w: number, up: number]> = { xl: [6.4, 7.6], m: [3.6, 3.7], s: [2.7, 2.8] }
const SIGN: Record<Tier, string> = {
	xl: 'px-3.5 py-1.5 text-lg lg:text-xl font-extrabold [font-stretch:118%] bg-grana text-hueso',
	m: 'px-2 py-1 text-xs lg:text-sm font-bold bg-hueso text-obsidiana',
	s: 'px-1.5 py-0.5 text-[0.6875rem] lg:text-xs font-semibold bg-obsidiana text-hueso',
}

export default function GameMap() {
	const router = useRouter()
	const size = useSize()
	const [hover, setHover] = useState<string | null>(null)
	const [trip, setTrip] = useState<Spot | null>(null)
	const [blow, setBlow] = useState<Blow>(null)
	const [origin] = useState(lastVisit)
	const ready = useRef(false)
	const cleanup = useRef<(() => void)[]>([])

	const layout = size && pickLayout(size.width, size.height)
	const view = size && layout && fit(layout, size.width, size.height)
	const start = layout?.spots.find((s) => s.slug === origin)?.stand ?? layout?.home

	useEffect(() => {
		const pending = cleanup.current
		return () => pending.forEach((fn) => fn())
	}, [])

	// De regreso, la vista empieza donde está parado el avatar.
	const startTop = view && layout?.scroll && origin && start ? project(view, start).top - size.height * 0.55 : null
	const placed = useRef(false)
	useEffect(() => {
		if (startTop === null || placed.current) return
		const frame = requestAnimationFrame(() => {
			placed.current = true
			window.scrollTo({ top: startTop, behavior: 'instant' })
		})
		return () => cancelAnimationFrame(frame)
	}, [startTop])

	const onReady = useCallback(() => {
		ready.current = true
	}, [])

	const onHit = (spot: Spot) => {
		if (!view) return
		setBlow({ spot, at: performance.now() })
		const { left, top } = project(view, spot.at, 1)
		const { section } = projects.find((p) => p.slug === spot.slug)!
		const cover = wipe({ x: left, y: top - window.scrollY }, PAGE_COLOR[section], 280)
		cleanup.current.push(cover.remove)
		const open = () => router.push(spot.href)
		cover.done.then(open, open)
	}

	// Si el mapa es más alto que la pantalla, la vista acompaña al avatar.
	const onMove = (at: P2) => {
		if (!layout?.scroll || !view || !size) return
		const goal = project(view, at).top - size.height * 0.55
		window.scrollTo({ top: window.scrollY + (goal - window.scrollY) * 0.12, behavior: 'instant' })
	}

	const go = (event: React.MouseEvent, spot: Spot) => {
		if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
		if (trip) return event.preventDefault()
		remember(spot.slug)
		if (!ready.current || prefersStill()) return
		event.preventDefault()
		setHover(null)
		setTrip(spot)
		// Si la escena se congela (pestaña oculta, GPU perdida), la página abre igual.
		const rescue = window.setTimeout(() => router.push(spot.href), 5000)
		cleanup.current.push(() => window.clearTimeout(rescue))
	}

	return (
		<main className="relative overflow-x-clip bg-lago" style={{ height: view ? view.height : '100svh' }}>
			{/* Cubre todo el mapa y no solo la pantalla: así el navegador lo desplaza junto con los letreros. */}
			<div className="absolute inset-0">
				{view && layout && start && hasWebGL() && (
					<MapScene {...{ layout, view, start, hover, trip, blow, onReady, onHit, onMove }} still={prefersStill()} />
				)}
			</div>

			<header className="pointer-events-none absolute top-0 left-0 z-20 max-w-md p-5 lg:landscape:p-10">
				<h1 className="mt-2 text-[min(2.25rem,9vw)] leading-[0.92] font-extrabold tracking-tight [font-stretch:125%] lg:landscape:text-6xl">
					<Logo />
				</h1>
				<p className="mt-5 max-w-[38ch] text-[0.9375rem] leading-snug lg:landscape:mt-7 lg:landscape:text-lg">
					Soy ingeniero en computación y he trabajado como fullstack developer. Mi pasión son los videojuegos.
				</p>
				<p className="mt-1 flex gap-5 text-[0.9375rem] font-semibold *:pointer-events-auto lg:landscape:mt-2">
					{SOCIAL.map(({ label, href }) => (
						<a key={href} href={href} className={`${link} py-2`}>
							{label}
						</a>
					))}
				</p>
			</header>

			<nav aria-label="Proyectos">
				{view && layout ? (
					layout.spots.map((spot) => {
						const [w, up] = REACH[spot.tier]
						const { left, top } = project(view, spot.sign)
						return (
							<Link
								key={spot.slug}
								href={spot.href}
								onClick={(event) => go(event, spot)}
								onPointerEnter={(event) => event.pointerType === 'mouse' && setHover(spot.slug)}
								onPointerLeave={() => setHover(null)}
								onFocus={() => setHover(spot.slug)}
								onBlur={() => setHover(null)}
								className="group absolute z-10 flex -translate-x-1/2 -translate-y-full items-end justify-center outline-none"
								style={{ left, top: top + 12, width: w * view.k, height: up * view.k * 0.766 }}
							>
								<span
									className={`rounded-sm whitespace-nowrap transition-transform duration-150 group-hover:-translate-y-1 group-focus-visible:outline-3 group-focus-visible:outline-offset-2 group-focus-visible:outline-ocre ${SIGN[spot.tier]}`}
								>
									{spot.label}
								</span>
							</Link>
						)
					})
				) : (
					// En el HTML publicado, antes de conocer la pantalla: buscadores y lectores.
					<ul className="sr-only">
						{projects.map(({ slug, name, summary }) => (
							<li key={slug}>
								<a href={`/proyectos/${slug}/`}>{name}</a>. {summary}
							</li>
						))}
					</ul>
				)}
			</nav>
		</main>
	)
}
