import type { Point } from './stage'

type Vec = [number, number]

const jitter = (amount: number) => (Math.random() - 0.5) * 2 * amount

/** Rompe un elemento en fragmentos que salen disparados desde el punto de impacto. */
export function shatter(element: HTMLElement, hit: Point, push: Point): () => void {
	const rect = element.getBoundingClientRect()
	const { width: w, height: h } = rect
	const center: Vec = [
		Math.min(Math.max(hit.x - rect.left, w * 0.2), w * 0.8),
		Math.min(Math.max(hit.y - rect.top, h * 0.2), h * 0.8),
	]

	// Vértices del borde: esquinas y dos cortes por lado, en orden.
	const cut = (t: number) => t + jitter(0.12)
	const border: Vec[] = [
		[0, 0],
		[w * cut(0.33), 0],
		[w * cut(0.67), 0],
		[w, 0],
		[w, h * cut(0.33)],
		[w, h * cut(0.67)],
		[w, h],
		[w * cut(0.67), h],
		[w * cut(0.33), h],
		[0, h],
		[0, h * cut(0.67)],
		[0, h * cut(0.33)],
	]
	// Dos anillos de grietas: astillas chicas en el impacto, trozos grandes afuera.
	const ring = (at: number, amount: number) =>
		border.map(([x, y]): Vec => {
			const t = at + jitter(amount)
			return [center[0] + (x - center[0]) * t, center[1] + (y - center[1]) * t]
		})
	const inner = ring(0.24, 0.07)
	const outer = ring(0.6, 0.12)
	const pieces: Vec[][] = border.flatMap((point, i) => {
		const j = (i + 1) % border.length
		return [
			[center, inner[i], inner[j]],
			[inner[i], outer[i], outer[j], inner[j]],
			[outer[i], point, border[j], outer[j]],
		]
	})

	const layer = document.createElement('div')
	layer.setAttribute('aria-hidden', 'true')
	layer.inert = true
	layer.style.cssText = 'position:fixed;inset:0;z-index:30;overflow:hidden;pointer-events:none'

	for (const piece of pieces) {
		const cx = piece.reduce((sum, p) => sum + p[0], 0) / piece.length
		const cy = piece.reduce((sum, p) => sum + p[1], 0) / piece.length
		const shard = element.cloneNode(true) as HTMLElement
		shard.style.cssText = `position:absolute;margin:0;visibility:visible;transition:none;left:${rect.left}px;top:${rect.top}px;width:${w}px;height:${h}px;transform-origin:${cx}px ${cy}px;clip-path:polygon(${piece.map(([x, y]) => `${x}px ${y}px`).join(',')})`
		layer.append(shard)

		// Cerca del impacto salen más rápido, y todo sigue la dirección del arma.
		const near = 1 - Math.min(1, Math.hypot((cx - center[0]) / w, (cy - center[1]) / h) * 1.6)
		const force = 120 + near * 260 + Math.random() * 160
		const dx = (cx - center[0]) * (1.6 + Math.random()) + push.x * force
		const dy = (cy - center[1]) * (1.6 + Math.random()) + push.y * force * 0.5
		const turn = jitter(110 + near * 260)
		shard.animate(
			[
				{ transform: 'none', easing: 'cubic-bezier(0.1, 0.7, 0.4, 1)' },
				{
					transform: `translate(${dx * 0.7}px, ${dy * 0.7 - 40}px) rotate(${turn * 0.55}deg)`,
					offset: 0.45,
					easing: 'ease-in',
				},
				{ transform: `translate(${dx * 1.15}px, ${dy + window.innerHeight * 0.7}px) rotate(${turn}deg)` },
			],
			{ duration: 900, fill: 'forwards' },
		)
	}

	// Esquirlas de obsidiana que se desprenden del filo.
	for (let i = 0; i < 34; i++) {
		const size = 7 + Math.random() * 20
		const chip = document.createElement('div')
		const tone = ['#0b0c11', '#3d4658', '#8fa3b8', 'var(--color-turquesa)'][i % 8 === 0 ? 3 : i % 3]
		chip.style.cssText = `position:absolute;left:${hit.x - size / 2}px;top:${hit.y - size / 2}px;width:${size}px;height:${size * (0.4 + Math.random() * 0.8)}px;background:${tone};clip-path:polygon(${Math.random() * 40}% 0,100% ${30 + Math.random() * 40}%,${20 + Math.random() * 50}% 100%)`
		layer.append(chip)
		const angle = Math.atan2(push.y, push.x) + jitter(1.5)
		const reach = 140 + Math.random() * 480
		const x = Math.cos(angle) * reach
		const y = Math.sin(angle) * reach
		const spin = jitter(720)
		chip.animate(
			[
				{ transform: 'none', easing: 'cubic-bezier(0.05, 0.8, 0.4, 1)' },
				{ transform: `translate(${x}px, ${y}px) rotate(${spin}deg)`, offset: 0.55, easing: 'ease-in' },
				{ transform: `translate(${x * 1.15}px, ${y + 420}px) rotate(${spin * 1.5}deg)` },
			],
			{ duration: 850, fill: 'forwards' },
		)
	}

	document.body.append(layer)
	element.style.visibility = 'hidden'
	return () => {
		layer.remove()
		element.style.visibility = ''
	}
}

/** Círculo del color de la página siguiente que crece desde el impacto y la cubre. */
export function wipe(hit: Point, color: string, delay: number) {
	const cover = document.createElement('div')
	cover.setAttribute('aria-hidden', 'true')
	const at = `${hit.x}px ${hit.y}px`
	cover.style.cssText = `position:fixed;inset:0;z-index:50;background:${color};clip-path:circle(0 at ${at})`
	document.body.append(cover)
	const radius = Math.hypot(Math.max(hit.x, window.innerWidth - hit.x), Math.max(hit.y, window.innerHeight - hit.y))
	const animation = cover.animate(
		[{ clipPath: `circle(0 at ${at})` }, { clipPath: `circle(${radius + 4}px at ${at})` }],
		{
			duration: 420,
			delay,
			easing: 'cubic-bezier(0.6, 0, 0.3, 1)',
			fill: 'forwards',
		},
	)
	return { done: animation.finished, remove: () => cover.remove() }
}
