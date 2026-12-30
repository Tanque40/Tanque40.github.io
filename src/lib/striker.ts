import type { Point } from './effects'

/** Puente entre los clics (DOM) y el avatar (canvas); no pasa por el estado de React. */
type Strike = { hit: Point; onImpact: (push: Point) => void }

const striker = { ready: false, next: null as Strike | null, wake: () => {} }

export const readStriker = () => striker

export function setStriker(ready: boolean, wake = () => {}) {
	Object.assign(striker, { ready, wake, next: null })
}

/** Devuelve false si el avatar aún no puede golpear. Un clic nuevo reemplaza al pendiente. */
export function strikeAt(hit: Point, onImpact: Strike['onImpact']) {
	if (!striker.ready) return false
	striker.next = { hit, onImpact }
	striker.wake()
	return true
}
