# Bruno Vitte

Sitio personal y portafolio hecho con Next.js, React Three Fiber y Tailwind CSS.

La portada es un mapa cenital: un lago con islas unidas por calzadas, una por proyecto. Al elegir una, mi avatar corre hasta su casilla, la golpea con el macuahuitl y se abre la página del proyecto. Ahí espera a un lado y golpea donde hagas clic; en móvil solo aparece para dar el golpe. Con «reducir movimiento» activado, los enlaces abren sin animación.

- `src/data/projects.ts`: contenido de las páginas de proyecto.
- `src/components/mapa/layouts.ts`: lugar y tamaño de cada isla, calzadas y cámara. Un proyecto nuevo necesita aquí su isla en los dos mapas (ancho y alto).
- `src/components/mapa/Props.tsx`: el objeto 3D de cada proyecto.
- `src/components/Striker.tsx` y `StrikerScene.tsx`: el avatar que golpea los clics.
- `src/lib/rig.ts`: esqueleto y posturas del avatar.

## Desarrollo

```bash
npm install
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000).

`npm run build` genera el sitio estático en `out/`.

## Publicación

Cada push a `main` revisa tipos y estilo, compila y publica en GitHub Pages (`.github/workflows/publicar.yml`). Si algo falla, el sitio publicado no cambia. En los pull requests solo se comprueba que compile.

## Modelos

Los modelos se generan con scripts de Blender (`blender/build_avatar.py` y `blender/build_macuahuitl.py`), que escriben el `.blend` editable en `blender/` y el `.glb` que carga la página en `public/models/`.

```bash
npm run models
```

Los scripts sobrescriben los `.blend`: si editas uno a mano, guárdalo con otro nombre.
