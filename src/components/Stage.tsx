'use client'

import dynamic from 'next/dynamic'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'

// WebGL solo existe en el navegador: la escena no se renderiza en el build.
const Scene = dynamic(() => import('./Scene'), { ssr: false })

/** Debe coincidir con el ancho `lg:` del panel izquierdo (36vw). */
export const PANEL = 0.36

const WIDE = '(min-width: 1024px)'
const subscribe = (cb: () => void) => {
	const query = window.matchMedia(WIDE)
	query.addEventListener('change', cb)
	return () => query.removeEventListener('change', cb)
}

const useWide = () =>
	useSyncExternalStore(
		subscribe,
		() => window.matchMedia(WIDE).matches,
		() => null,
	)

/** Capa fija sobre la página: el avatar en escritorio, solo el macuahuitl en móvil. */
export function Overlay() {
	const wide = useWide()
	if (wide === null) return null
	return (
		<div aria-hidden className="pointer-events-none fixed inset-0 z-40">
			{wide ? <Scene key="companion" mode="companion" share={PANEL} /> : <Scene key="weapon" mode="weapon" />}
		</div>
	)
}

/** Retrato del avatar en la portada; solo en móvil. */
export function Portrait() {
	const wide = useWide()
	const box = useRef<HTMLDivElement>(null)
	const [visible, setVisible] = useState(true)

	useEffect(() => {
		if (!box.current) return
		const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting))
		observer.observe(box.current)
		return () => observer.disconnect()
	}, [])

	return (
		<div
			ref={box}
			role="img"
			aria-label="Avatar de Bruno en 3D, con un macuahuitl apoyado en el piso"
			className="h-[62svh] min-h-96 w-full lg:hidden"
		>
			{wide === false && <Scene mode="portrait" paused={!visible} />}
		</div>
	)
}
