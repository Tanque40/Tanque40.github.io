/**
 * Puente entre los cards (DOM) y la escena 3D (canvas). La escena lo lee en
 * cada cuadro, así que no pasa por el estado de React.
 */
export type Point = { x: number; y: number }

type Strike = {
	target: () => Point
	/** `push`: hacia dónde empuja el arma, en pantalla. */
	onImpact: (push: Point) => void
}

const stage = {
	ready: false,
	hover: null as Element | null,
	strike: null as Strike | null,
	wake: null as (() => void) | null,
}

export const readStage = () => stage

/** `wake` despierta a una escena que solo dibuja cuando hay golpe. */
export const setReady = (ready: boolean, wake: (() => void) | null = null) => {
	stage.ready = ready
	stage.wake = wake
	if (!ready) stage.strike = null
}

export const aim = (card: Element) => {
	stage.hover = card
}

export const relax = (card: Element) => {
	if (stage.hover === card) stage.hover = null
}

/** Pide el golpe. Devuelve false si la escena no puede darlo (sin WebGL o aún cargando). */
export const requestStrike = (strike: Strike) => {
	if (!stage.ready || stage.strike) return false
	stage.strike = strike
	stage.wake?.()
	return true
}

export const endStrike = () => {
	stage.strike = null
	stage.hover = null
}
