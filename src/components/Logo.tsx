/** Dragón de la marca personal seguido del nombre; crece con el tamaño del texto. */
export function Logo() {
	return (
		<span className="flex items-center gap-[0.05em] whitespace-nowrap">
			{/* El PNG trae margen transparente: los márgenes negativos alinean la figura con el texto. */}
			{/* eslint-disable-next-line @next/next/no-img-element -- la exportación estática no optimiza imágenes */}
			<img
				src="/marca/dragon.png"
				alt=""
				width={1200}
				height={1200}
				className="-my-[0.35em] -ml-[0.2em] size-[1.9em]"
			/>
			Bruno Vitte
		</span>
	)
}
