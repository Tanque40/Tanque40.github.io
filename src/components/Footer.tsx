import { GITHUB } from '@/data/projects'
import { link } from './theme'

export function Footer() {
	return (
		<footer className="bg-grana-honda px-5 py-14 text-hueso sm:px-10">
			<div className="mx-auto flex max-w-5xl flex-wrap items-baseline justify-between gap-x-10 gap-y-5">
				<p className="text-2xl font-extrabold [font-stretch:125%]">Bruno Vitte</p>
				<p className="flex flex-wrap gap-x-8 gap-y-3">
					<a href={`${GITHUB}?tab=repositories`} className={`${link} py-2`}>
						Todos mis repositorios
					</a>
					<a href="https://x.com/VitteBruno" className={`${link} py-2`}>
						X: @VitteBruno
					</a>
				</p>
			</div>
		</footer>
	)
}
