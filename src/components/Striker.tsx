'use client'

import dynamic from 'next/dynamic'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useSyncExternalStore } from 'react'
import { projects } from '@/data/projects'
import { burst, shake, wipe } from '@/lib/effects'
import { strikeAt } from '@/lib/striker'
import { hasWebGL, prefersStill } from '@/lib/webgl'
import { PAGE_COLOR, WATER } from './theme'

// WebGL solo existe en el navegador: la escena no se renderiza en el build.
const StrikerScene = dynamic(() => import('./StrikerScene'), { ssr: false })

/** Debe coincidir con el ancho `lg:` del panel (26vw). */
const PANEL = 0.26
const WIDE = '(min-width: 1024px)'
const subscribe = (cb: () => void) => {
	const query = window.matchMedia(WIDE)
	query.addEventListener('change', cb)
	return () => query.removeEventListener('change', cb)
}

const colorOf = (path: string) => {
	const project = projects.find(({ slug }) => path.includes(`/proyectos/${slug}`))
	return project ? PAGE_COLOR[project.section] : WATER
}

/**
 * El avatar de las páginas de proyecto. En escritorio espera en el panel; en
 * móvil solo aparece para golpear. Los enlaces abren cuando cae el golpe.
 */
export default function Striker() {
	const router = useRouter()
	const path = usePathname()
	const leaving = useRef<{ remove?: () => void; timer?: number } | null>(null)
	const wide = useSyncExternalStore(
		subscribe,
		() => window.matchMedia(WIDE).matches,
		() => null,
	)

	// Ya se ve la página nueva: fuera el telón.
	useEffect(
		() => () => {
			window.clearTimeout(leaving.current?.timer)
			leaving.current?.remove?.()
			leaving.current = null
		},
		[path],
	)

	useEffect(() => {
		// En `window` y en captura: va antes que los enlaces de Next.
		const onClick = (event: MouseEvent) => {
			const newTab = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0
			// `detail` 0: activado con el teclado, no hay un punto que golpear.
			if (newTab || event.detail === 0 || prefersStill()) return
			const anchor = (event.target as Element).closest?.('a')
			if (leaving.current) {
				if (anchor) event.preventDefault()
				return
			}
			// Quien selecciona texto para copiarlo no quiere un golpe encima.
			if (!anchor && window.getSelection()?.isCollapsed === false) return

			const hit = { x: event.clientX, y: event.clientY }
			const inside = anchor?.origin === window.location.origin
			const open = () => {
				if (!anchor) return
				window.clearTimeout(leaving.current?.timer)
				if (inside) return router.push(anchor.pathname)
				leaving.current = null
				window.location.assign(anchor.href)
			}
			const accepted = strikeAt(hit, (push) => {
				burst(hit, push)
				shake(document.querySelector('main'), push)
				if (!anchor) return
				if (!inside) return void window.setTimeout(open, 260)
				const cover = wipe(hit, colorOf(anchor.pathname), 200)
				if (leaving.current) leaving.current.remove = cover.remove
				cover.done.then(open, open)
			})
			if (!accepted || !anchor) return
			event.preventDefault()
			// Si la escena se congela, el enlace abre igual.
			leaving.current = { timer: window.setTimeout(open, 2500) }
		}
		window.addEventListener('click', onClick, true)
		return () => window.removeEventListener('click', onClick, true)
	}, [router])

	return (
		<>
			<div aria-hidden className="escenario fixed inset-y-0 left-0 hidden w-[26vw] lg:block" />
			<div aria-hidden className="pointer-events-none fixed inset-0 z-40">
				{wide !== null && hasWebGL() && <StrikerScene key={String(wide)} share={wide ? PANEL : 0} />}
			</div>
		</>
	)
}
