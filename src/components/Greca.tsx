/** Escalera de la greca del macuahuitl, repetida como borde entre secciones. */
export function Greca({ id, className }: { id: string; className: string }) {
	return (
		<svg aria-hidden className={`block h-10 w-full ${className}`}>
			<defs>
				<pattern id={id} width="64" height="40" patternUnits="userSpaceOnUse">
					<path d="M0 40V32H8V24H16V16H24V8H32V0H64V8H40V32H56V24H48V16H64V40Z" fill="currentColor" />
				</pattern>
			</defs>
			<rect width="100%" height="100%" fill={`url(#${id})`} />
		</svg>
	)
}
