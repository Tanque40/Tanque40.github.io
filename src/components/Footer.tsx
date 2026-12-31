import { SOCIAL } from '@/data/projects'
import { Logo } from './Logo'
import { link } from './theme'

export function Footer() {
	return (
		<footer className="bg-grana-honda px-5 py-14 text-hueso sm:px-10">
			<div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-10 gap-y-5">
				<p className="text-2xl font-extrabold [font-stretch:125%]">
					<Logo />
				</p>
				<p className="flex flex-wrap gap-x-8 gap-y-3">
					{SOCIAL.map(({ label, href }) => (
						<a key={href} href={href} className={`${link} py-2`}>
							{label}
						</a>
					))}
				</p>
			</div>
		</footer>
	)
}
