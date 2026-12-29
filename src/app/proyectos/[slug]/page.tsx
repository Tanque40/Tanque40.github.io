import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Badge } from '@/components/Badge'
import { Footer } from '@/components/Footer'
import { link, SURFACE } from '@/components/theme'
import { bySection, projects, SECTIONS } from '@/data/projects'

type Props = { params: Promise<{ slug: string }> }

export const dynamicParams = false

export const generateStaticParams = () => projects.map(({ slug }) => ({ slug }))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
	const { slug } = await params
	const project = projects.find((p) => p.slug === slug)
	return project ? { title: `${project.name} | Bruno Vitte`, description: project.summary } : {}
}

export default async function ProjectPage({ params }: Props) {
	const { slug } = await params
	const project = projects.find((p) => p.slug === slug)
	if (!project) notFound()

	const [cover, ...more] = project.images ?? []
	const siblings = bySection(project.section)
	const next = siblings[(siblings.indexOf(project) + 1) % siblings.length]
	const section = SECTIONS.find(({ id }) => id === project.section)!
	// Las capturas verticales no deben ocupar todo el ancho.
	const portrait = cover && cover.height > cover.width

	return (
		<>
			<main className={`min-h-svh px-5 pb-24 sm:px-10 ${SURFACE[project.section]}`}>
				<div className="mx-auto max-w-5xl">
					<nav aria-label="Regreso" className="pt-5 lg:pt-8">
						<Link href={`/#${project.section}`} className={`${link} inline-block py-2 font-semibold`}>
							Volver a {section.title.toLowerCase()}
						</Link>
					</nav>

					<header className="pt-12 sm:pt-16">
						<h1 className="text-[clamp(2.5rem,8vw,6.5rem)] leading-[0.95] font-extrabold tracking-tight text-balance [font-stretch:120%]">
							{project.name}
						</h1>
						<p className="mt-6 max-w-[42ch] text-xl leading-snug sm:text-2xl">{project.summary}</p>
						<div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2">
							<Badge status={project.status} />
							<p>
								{project.tech.join(', ')}. {project.year}
							</p>
						</div>
					</header>

					{cover && !portrait && (
						<Image
							{...cover}
							alt={cover.alt}
							priority
							sizes="(min-width: 1024px) 1024px, 100vw"
							className="mt-12 h-auto w-full rounded-md"
						/>
					)}

					<div
						className={`mt-12 grid gap-x-16 gap-y-12 ${portrait ? 'md:grid-cols-[2fr_3fr]' : 'md:grid-cols-[3fr_2fr]'}`}
					>
						{cover && portrait && (
							<Image
								{...cover}
								alt={cover.alt}
								priority
								sizes="(min-width: 768px) 400px, 100vw"
								className="h-auto w-full max-w-sm rounded-md"
							/>
						)}
						<div className="max-w-prose space-y-5 text-lg leading-relaxed">
							{project.body.map((paragraph) => (
								<p key={paragraph}>{paragraph}</p>
							))}
							{portrait && <Details project={project} />}
						</div>
						{!portrait && <Details project={project} />}
					</div>

					{more.length > 0 && (
						<div className="mt-16 grid gap-6 sm:grid-cols-2">
							{more.map((image) => (
								<Image
									key={image.src}
									{...image}
									alt={image.alt}
									sizes="(min-width: 640px) 50vw, 100vw"
									className="h-auto w-full rounded-md"
								/>
							))}
						</div>
					)}

					<p className="mt-20 border-t-2 border-current/30 pt-8 text-2xl font-extrabold sm:text-3xl">
						<Link href={`/proyectos/${next.slug}`} className={link}>
							Siguiente: {next.name}
						</Link>
					</p>
				</div>
			</main>
			<Footer />
		</>
	)
}

function Details({ project }: { project: (typeof projects)[number] }) {
	return (
		<div>
			<h2 className="text-xl font-extrabold">Qué incluye</h2>
			<ul className="mt-4 list-[square] space-y-2 pl-5 text-base">
				{project.features.map((feature) => (
					<li key={feature}>{feature}</li>
				))}
			</ul>
			<p className="mt-8 flex flex-col items-start gap-3">
				{project.links.map(({ label, href }) => (
					<a
						key={href}
						href={href}
						className="inline-flex min-h-12 items-center rounded-md bg-turquesa px-5 text-base font-bold text-obsidiana hover:bg-ocre focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current"
					>
						{label}
					</a>
				))}
			</p>
		</div>
	)
}
