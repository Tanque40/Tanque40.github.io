import { Footer } from '@/components/Footer'
import { Greca } from '@/components/Greca'
import ProjectCard from '@/components/ProjectCard'
import { Overlay, Portrait } from '@/components/Stage'
import { SURFACE } from '@/components/theme'
import { bySection, type Project, SECTIONS } from '@/data/projects'

const title =
	'text-4xl leading-none font-extrabold tracking-tight text-balance [font-stretch:125%] sm:text-5xl xl:text-6xl'

/** Color de la sección anterior, para que la greca muerda sobre ella. */
const GRECA = { videojuegos: 'text-grana-honda', graficos: 'text-obsidiana', proyectos: 'text-jade' }

/** El último card ocupa la fila entera si se quedaría sin pareja. */
const isAlone = (all: Project[], i: number) =>
	i === all.length - 1 && all.filter((project) => !project.featured).length % 2 === 1

export default function Home() {
	return (
		<>
			{/* Panel donde vive el avatar en escritorio (36vw, ver PANEL en Stage). */}
			<div aria-hidden className="escenario fixed inset-y-0 left-0 hidden w-[36vw] lg:block" />
			<Overlay />

			<main className="lg:ml-[36vw]">
				<section
					aria-label="Presentación"
					className="bg-grana-honda max-lg:bg-transparent lg:flex lg:min-h-[74svh] lg:flex-col lg:justify-between"
				>
					<nav aria-label="Secciones" className="flex flex-wrap gap-x-7 px-5 pt-5 sm:px-10 lg:pt-8">
						{SECTIONS.map(({ id, nav }) => (
							<a
								key={id}
								href={`#${id}`}
								className="py-2 font-semibold underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-turquesa"
							>
								{nav}
							</a>
						))}
					</nav>
					<div className="px-5 pt-8 sm:px-10 lg:pb-20">
						<h1 className="text-[clamp(2.75rem,7.2vw,7.5rem)] leading-[0.92] font-extrabold tracking-tight [font-stretch:125%]">
							Bruno Vitte
						</h1>
						<p className="mt-6 max-w-[34ch] text-xl leading-snug sm:text-2xl lg:mt-8">
							Soy ingeniero en computación y he trabajado como fullstack developer. Mi pasión son los videojuegos.
						</p>
					</div>
					<Portrait />
				</section>

				{SECTIONS.map(({ id, title: name }) => (
					<section key={id} id={id} className={`relative pb-24 ${SURFACE[id]}`}>
						<Greca id={`greca-${id}`} className={GRECA[id]} />
						<div className="mx-auto max-w-5xl px-5 pt-14 sm:px-10">
							<h2 className={title}>{name}</h2>
							<ul className="mt-10 grid gap-6 sm:grid-cols-2">
								{bySection(id).map((project, i, all) => (
									<li key={project.slug} className={project.featured || isAlone(all, i) ? 'sm:col-span-2' : ''}>
										<ProjectCard project={project} />
									</li>
								))}
							</ul>
						</div>
					</section>
				))}
				<Footer />
			</main>
		</>
	)
}
