import { projects } from '@/data/projects'

/** Tamaño de un proyecto en el mapa: los principales mandan. */
export type Tier = 'xl' | 'm' | 's'
export type P2 = [x: number, z: number]

export type Spot = {
	slug: string
	label: string
	tier: Tier
	/** Centro del objeto, dónde se para el avatar y dónde va el letrero. */
	at: P2
	stand: P2
	sign: P2
	href: string
}

export type Layout = {
	/** Metros visibles: ancho y fondo. */
	width: number
	depth: number
	/** Coordenada z de la orilla superior. */
	top: number
	/** El mapa es más alto que la pantalla y se recorre con scroll. */
	scroll: boolean
	/** Pixeles reservados arriba para el texto. */
	header: number
	home: P2
	spots: Spot[]
	/** Puntos por los que se camina y cuáles se conectan. */
	points: P2[]
	links: [number, number][]
}

const NAMES: Record<string, [string, Tier]> = {
	'la-capillita': ['La Capillita', 'xl'],
	'lore-engine': ['Lore Engine', 'xl'],
	'dodge-the-creeps': ['Dodge the Creeps', 'm'],
	snake: ['Snake', 'm'],
	'terminal-snake': ['Terminal Snake', 'm'],
	penrose: ['Penrose', 'm'],
	'cuadro-abstracto': ['Cuadro abstracto', 'm'],
	'plantilla-opengl-avanzada': ['OpenGL avanzado', 'm'],
	'plantilla-opengl-basica': ['OpenGL básico', 'm'],
	cerbero: ['Cerbero', 's'],
	'ai-project-starter': ['AI Starter', 's'],
	neovim: ['Neovim', 's'],
	turbomessage: ['TurboMessage', 's'],
	'coffee-shop-itam': ['Coffee Shop', 's'],
}

const spot = (slug: string, at: P2, stand: P2, sign: P2): Spot => {
	const [label, tier] = NAMES[slug]
	if (!projects.some((p) => p.slug === slug)) throw new Error(`Proyecto desconocido: ${slug}`)
	return { slug, label, tier, at, stand, sign, href: `/proyectos/${slug}/` }
}

// -------------------------------------------------------------------- lago
/** Radio de la isla de cada tamaño. */
export const ISLAND: Record<Tier, number> = { xl: 3.5, m: 2, s: 1.45 }

/** El avatar se para a la izquierda del objeto, así el golpe se ve de lado. */
function isle(slug: string, x: number, z: number): Spot {
	const tier = NAMES[slug][1]
	const [px, pz, sx, sz] = { xl: [0.35, -0.7, -2.1, 1.75], m: [0.62, -0.25, -1.05, 0.45], s: [0.52, -0.1, -0.78, 0.3] }[
		tier
	]
	return spot(slug, [x + px, z + pz], [x + sx, z + sz], [x, z + ISLAND[tier] * (tier === 'xl' ? 0.86 : 0.98)])
}

function lake(base: Omit<Layout, 'points' | 'links' | 'spots'>, spots: Spot[], roads: string[]): Layout {
	const index = (name: string) => (name === 'home' ? 0 : spots.findIndex((s) => s.slug === name) + 1)
	return {
		...base,
		spots,
		points: [base.home, ...spots.map((s) => s.stand)],
		links: roads.map((road) => road.split(' > ').map(index) as [number, number]),
	}
}

const lagoWide = lake(
	{ width: 27.5, depth: 21.5, top: -10.6, scroll: false, header: 0, home: [-2.6, 1.7] },
	[
		isle('la-capillita', 1.2, -5),
		isle('lore-engine', 9.3, -4.6),
		isle('dodge-the-creeps', -6.2, -1.3),
		isle('snake', -10.7, 0.3),
		isle('terminal-snake', 0.95, 5.6),
		isle('penrose', 4, 2),
		isle('cuadro-abstracto', 10, 2.6),
		isle('plantilla-opengl-avanzada', 5.4, 7),
		isle('plantilla-opengl-basica', 10.7, 7.3),
		isle('neovim', -5, 4.5),
		isle('ai-project-starter', -9, 4.6),
		isle('cerbero', -11.6, 8),
		isle('turbomessage', -7.3, 8.2),
		isle('coffee-shop-itam', -2.2, 7.7),
	],
	[
		'home > la-capillita',
		'home > dodge-the-creeps',
		'dodge-the-creeps > snake',
		'home > terminal-snake',
		'home > penrose',
		'penrose > lore-engine',
		'penrose > cuadro-abstracto',
		'penrose > plantilla-opengl-avanzada',
		'plantilla-opengl-avanzada > plantilla-opengl-basica',
		'home > neovim',
		'neovim > ai-project-starter',
		'ai-project-starter > cerbero',
		'neovim > turbomessage',
		'neovim > coffee-shop-itam',
	],
)

const lagoTall = lake(
	{ width: 10.6, depth: 46.4, top: -13.6, scroll: true, header: 206, home: [-2.6, -11.4] },
	[
		isle('la-capillita', 0.9, -7),
		isle('dodge-the-creeps', -2.8, -0.9),
		isle('snake', 2.8, -0.3),
		isle('terminal-snake', -0.2, 3.6),
		isle('lore-engine', 0.8, 11.3),
		isle('penrose', -2.8, 17),
		isle('cuadro-abstracto', 2.8, 17.3),
		isle('plantilla-opengl-avanzada', -2.8, 21.9),
		isle('plantilla-opengl-basica', 2.8, 22.2),
		isle('neovim', -2.5, 26.4),
		isle('ai-project-starter', 2.5, 26.4),
		isle('cerbero', -3.5, 30.1),
		isle('turbomessage', 0, 30.7),
		isle('coffee-shop-itam', 3.5, 30.1),
	],
	[
		'home > la-capillita',
		'la-capillita > dodge-the-creeps',
		'dodge-the-creeps > snake',
		'dodge-the-creeps > terminal-snake',
		'terminal-snake > lore-engine',
		'lore-engine > penrose',
		'penrose > cuadro-abstracto',
		'penrose > plantilla-opengl-avanzada',
		'plantilla-opengl-avanzada > plantilla-opengl-basica',
		'plantilla-opengl-avanzada > neovim',
		'neovim > ai-project-starter',
		'neovim > cerbero',
		'neovim > turbomessage',
		'ai-project-starter > coffee-shop-itam',
	],
)

/** Mapa ancho en pantallas apaisadas; alto, con scroll, en las demás. */
export const pickLayout = (vw: number, vh: number) => (vw < 900 || vw < vh ? lagoTall : lagoWide)

/** Camino más corto entre dos puntos del mapa. */
export function route(layout: Layout, from: number, to: number): number[] {
	const { points, links } = layout
	const cost = points.map(() => Infinity)
	const prev = points.map(() => -1)
	const open = new Set(points.keys())
	cost[from] = 0
	while (open.size) {
		const here = [...open].reduce((a, b) => (cost[b] < cost[a] ? b : a))
		if (here === to || cost[here] === Infinity) break
		open.delete(here)
		for (const [a, b] of links) {
			const next = a === here ? b : b === here ? a : -1
			if (next < 0) continue
			const total = cost[here] + Math.hypot(points[a][0] - points[b][0], points[a][1] - points[b][1])
			if (total < cost[next]) {
				cost[next] = total
				prev[next] = here
			}
		}
	}
	const path = [to]
	while (path[0] !== from && prev[path[0]] >= 0) path.unshift(prev[path[0]])
	return path
}

export const closest = (layout: Layout, [x, z]: P2) =>
	layout.points.reduce(
		(best, p, i) =>
			Math.hypot(p[0] - x, p[1] - z) < Math.hypot(layout.points[best][0] - x, layout.points[best][1] - z) ? i : best,
		0,
	)

// ------------------------------------------------------------------ cámara
/** Cámara ortográfica inclinada: el suelo se comprime S y la altura mide C. */
const ELEVATION = (50 * Math.PI) / 180
export const S = Math.sin(ELEVATION)
export const C = Math.cos(ELEVATION)

export type View = { k: number; ox: number; oy: number; height: number }

/** Pixeles por metro y origen del mapa dentro de la página. */
export function fit(layout: Layout, vw: number, vh: number): View {
	const ground = layout.depth * S
	// En pantallas grandes el mapa alto no crece sin límite: el agua llena los lados.
	const k = layout.scroll ? Math.min(vw, 760) / layout.width : Math.min(vw / layout.width, vh / ground)
	// El espacio que sobra va arriba, junto al texto.
	const spare = layout.scroll ? 0 : vh - ground * k
	// En tabletas el avatar crece con el mapa: más aire para que no tape el texto.
	const header = layout.header + (layout.scroll ? 16 + Math.max(0, k - 38) * 1.6 : 0)
	return {
		k,
		ox: vw / 2,
		oy: header + spare - layout.top * S * k,
		height: layout.scroll ? header + ground * k : vh,
	}
}

/** Lugar en la página de un punto del mapa. */
export const project = (view: View, [x, z]: P2, y = 0) => ({
	left: view.ox + x * view.k,
	top: view.oy + (z * S - y * C) * view.k,
})
