export type Point = { x: number; y: number }

const jitter = (amount: number) => (Math.random() - 0.5) * 2 * amount

/** Grieta y esquirlas de obsidiana en el punto del golpe. Se limpia sola. */
export function burst(hit: Point, push: Point) {
	const layer = document.createElement('div')
	layer.setAttribute('aria-hidden', 'true')
	layer.style.cssText = 'position:fixed;inset:0;z-index:30;overflow:hidden;pointer-events:none'

	// Grieta: rayos quebrados que se abren y se desvanecen.
	const rays = Array.from({ length: 9 }, (_, i) => {
		const angle = (i / 9) * Math.PI * 2 + jitter(0.25)
		const reach = 45 + Math.random() * 60
		const at = (r: number, a: number) => `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`
		return `M0 0L${at(reach * 0.4, angle + jitter(0.3))}L${at(reach * 0.7, angle + jitter(0.2))}L${at(reach, angle)}`
	})
	const crack = document.createElement('div')
	crack.style.cssText = `position:absolute;left:${hit.x}px;top:${hit.y}px`
	crack.innerHTML = `<svg width="240" height="240" viewBox="-120 -120 240 240" style="position:absolute;left:-120px;top:-120px" fill="none" stroke-linejoin="bevel"><path d="${rays.join('')}" stroke="#0b0c11" stroke-width="7"/><path d="${rays.join('')}" stroke="#f3e9d2" stroke-width="2.5"/></svg>`
	layer.append(crack)
	crack.animate(
		[
			{ transform: 'scale(0.2)', opacity: 1, easing: 'cubic-bezier(0.1, 0.9, 0.3, 1)' },
			{ transform: 'scale(1)', opacity: 1, offset: 0.25 },
			{ transform: 'scale(1)', opacity: 0 },
		],
		{ duration: 800, fill: 'forwards' },
	)

	for (let i = 0; i < 26; i++) {
		const size = 6 + Math.random() * 16
		const chip = document.createElement('div')
		const tone = ['#0b0c11', '#3d4658', '#8fa3b8', 'var(--color-turquesa)'][i % 5 === 0 ? 3 : i % 3]
		chip.style.cssText = `position:absolute;left:${hit.x - size / 2}px;top:${hit.y - size / 2}px;width:${size}px;height:${size * (0.4 + Math.random() * 0.8)}px;background:${tone};clip-path:polygon(${Math.random() * 40}% 0,100% ${30 + Math.random() * 40}%,${20 + Math.random() * 50}% 100%)`
		layer.append(chip)
		const angle = Math.atan2(push.y, push.x) + jitter(1.7)
		const reach = 70 + Math.random() * 260
		const x = Math.cos(angle) * reach
		const y = Math.sin(angle) * reach
		const spin = jitter(720)
		chip.animate(
			[
				{ transform: 'none', easing: 'cubic-bezier(0.05, 0.8, 0.4, 1)' },
				{ transform: `translate(${x}px, ${y}px) rotate(${spin}deg)`, offset: 0.5, easing: 'ease-in' },
				{ transform: `translate(${x * 1.15}px, ${y + 420}px) rotate(${spin * 1.5}deg)`, opacity: 0 },
			],
			{ duration: 800, fill: 'forwards' },
		)
	}
	document.body.append(layer)
	window.setTimeout(() => layer.remove(), 850)
}

/** Sacude el contenido; nunca `body`, que descolocaría las capas fijas. */
export const shake = (element: Element | null, push: Point) =>
	element?.animate(
		[0, 9, -7, 5, -3, 0].map((x, i) => ({ translate: `${x * push.x}px ${i % 2 ? x * 0.7 : -x * 0.7}px` })),
		{ duration: 260 },
	)

/** Círculo del color de la página siguiente que crece desde el golpe y la cubre. */
export function wipe(hit: Point, color: string, delay: number) {
	const cover = document.createElement('div')
	cover.setAttribute('aria-hidden', 'true')
	const at = `${hit.x}px ${hit.y}px`
	cover.style.cssText = `position:fixed;inset:0;z-index:50;background:${color};clip-path:circle(0 at ${at})`
	document.body.append(cover)
	const radius = Math.hypot(Math.max(hit.x, window.innerWidth - hit.x), Math.max(hit.y, window.innerHeight - hit.y))
	const animation = cover.animate(
		[{ clipPath: `circle(0 at ${at})` }, { clipPath: `circle(${radius + 4}px at ${at})` }],
		{ duration: 420, delay, easing: 'cubic-bezier(0.6, 0, 0.3, 1)', fill: 'forwards' },
	)
	return { done: animation.finished, remove: () => cover.remove() }
}
