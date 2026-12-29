import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
	// Sitio estático para GitHub Pages: `next build` genera ./out
	output: 'export',
	// Cada página en su carpeta (/proyectos/x/index.html): se puede recargar en cualquier servidor
	trailingSlash: true,
	images: { unoptimized: true },
}

export default nextConfig
