let known: boolean | null = null

/** Sin WebGL las páginas funcionan igual, solo que sin escena 3D. */
export function hasWebGL() {
	if (known === null) {
		const gl = document.createElement('canvas').getContext('webgl2')
		known = gl !== null
		gl?.getExtension('WEBGL_lose_context')?.loseContext()
	}
	return known
}

export const prefersStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
