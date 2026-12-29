import './globals.css'
import type { Metadata, Viewport } from 'next'
import { Archivo } from 'next/font/google'

const archivo = Archivo({ subsets: ['latin'], variable: '--font-archivo', axes: ['wdth'] })

export const metadata: Metadata = {
	title: 'Bruno Vitte',
	description:
		'Bruno Vitte, ingeniero en computación y fullstack developer. Videojuegos, gráficos por computadora y otros proyectos.',
}

export const viewport: Viewport = {
	themeColor: '#8f2428',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
	return (
		<html lang="es" data-scroll-behavior="smooth" className={archivo.variable}>
			<body className="font-sans antialiased">{children}</body>
		</html>
	)
}
