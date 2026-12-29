'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef } from 'react'
import type { Project } from '@/data/projects'
import { shatter, wipe } from '@/lib/shatter'
import { aim, endStrike, relax, requestStrike } from '@/lib/stage'
import { Badge } from './Badge'
import { PAGE_COLOR } from './theme'

export default function ProjectCard({ project }: { project: Project }) {
	const router = useRouter()
	const card = useRef<HTMLDivElement>(null)
	const busy = useRef(false)
	const cleanup = useRef<(() => void)[]>([])
	const href = `/proyectos/${project.slug}`
	const image = project.images?.[0]
	const dark = project.section === 'proyectos'

	// Los restos del card y el telón se quitan cuando ya está la página nueva.
	useEffect(() => {
		const pending = cleanup.current
		return () => pending.forEach((fn) => fn())
	}, [])

	const strike = (event: React.MouseEvent) => {
		const newTab = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0
		if (newTab) return
		if (busy.current) return event.preventDefault()
		const element = card.current
		if (!element || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

		const target = () => {
			const rect = element.getBoundingClientRect()
			// Solo la parte visible, para que el golpe nunca caiga fuera de la pantalla.
			const top = Math.max(rect.top, 0)
			const bottom = Math.min(rect.bottom, window.innerHeight)
			return { x: rect.left + rect.width / 2, y: (top + bottom) / 2 }
		}
		const go = () => router.push(href)
		let landed = false
		const accepted = requestStrike({
			target,
			onImpact: (push) => {
				landed = true
				const hit = target()
				cleanup.current.push(shatter(element, hit, push))
				// Se sacude solo <main>: moverlo todo descolocaría las capas fijas.
				element.closest('main')?.animate(
					[0, 20, -15, 11, -7, 3, 0].map((x, i) => ({ translate: `${x * push.x}px ${i % 2 ? x * 0.7 : -x * 0.7}px` })),
					{ duration: 380 },
				)
				const cover = wipe(hit, PAGE_COLOR[project.section], 460)
				cleanup.current.push(cover.remove)
				cover.done.then(go, go)
			},
		})
		if (!accepted) return
		event.preventDefault()
		busy.current = true
		// Si la escena se congela (pestaña oculta, GPU perdida), la página abre igual.
		window.setTimeout(() => {
			if (landed) return
			endStrike()
			go()
		}, 2500)
	}

	return (
		<div ref={card} className="h-full">
			<Link
				href={href}
				onClick={strike}
				onPointerEnter={(event) => event.pointerType === 'mouse' && aim(event.currentTarget)}
				onPointerLeave={(event) => relax(event.currentTarget)}
				onFocus={(event) => event.currentTarget.matches(':focus-visible') && aim(event.currentTarget)}
				onBlur={(event) => relax(event.currentTarget)}
				className={`group flex h-full flex-col overflow-hidden rounded-md transition-transform duration-300 ease-out focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-turquesa motion-safe:hover:translate-x-1.5 motion-safe:hover:rotate-[0.6deg] ${
					dark ? 'bg-obsidiana text-hueso' : 'bg-hueso text-obsidiana'
				}`}
			>
				{image && (
					<Image
						{...image}
						alt={image.alt}
						sizes="(min-width: 1024px) 60vw, 100vw"
						loading={project.slug === 'la-capillita' ? 'eager' : 'lazy'}
						draggable={false}
						style={{ objectPosition: `50% ${project.crop ?? 35}%` }}
						className={`w-full object-cover ${project.featured ? 'aspect-video' : 'aspect-3/2'}`}
					/>
				)}
				<div className={`flex grow flex-col ${project.featured ? 'p-6 sm:p-8' : 'p-6'}`}>
					<div className="flex flex-wrap items-center gap-x-3 gap-y-2">
						<h3
							className={`leading-tight font-extrabold ${project.featured ? 'text-3xl [font-stretch:115%] sm:text-4xl' : 'text-2xl'}`}
						>
							{project.name}
						</h3>
						<Badge status={project.status} />
					</div>
					<p className={`mt-3 max-w-prose ${project.featured ? 'text-lg' : ''}`}>{project.summary}</p>
					<p className="mt-auto pt-5 text-sm opacity-80">
						{project.tech.join(', ')}. {project.year}
					</p>
				</div>
			</Link>
		</div>
	)
}
