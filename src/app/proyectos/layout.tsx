import Striker from '@/components/Striker'

/** El avatar vive aquí para no recargarse al pasar de un proyecto a otro. */
export default function ProjectsLayout({ children }: { children: React.ReactNode }) {
	return (
		<>
			<Striker />
			<div className="lg:ml-[26vw]">{children}</div>
		</>
	)
}
