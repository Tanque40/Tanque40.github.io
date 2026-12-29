import type { Section } from '@/data/projects'

/** Fondo de cada sección y de las páginas de sus proyectos. */
export const PAGE_COLOR: Record<Section, string> = {
	videojuegos: 'var(--color-obsidiana)',
	graficos: 'var(--color-jade)',
	proyectos: 'var(--color-hueso)',
}

export const SURFACE: Record<Section, string> = {
	videojuegos: 'bg-obsidiana text-hueso',
	graficos: 'bg-jade text-hueso',
	proyectos: 'bg-hueso text-obsidiana',
}

export const link =
	'underline decoration-2 underline-offset-4 hover:decoration-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current'
