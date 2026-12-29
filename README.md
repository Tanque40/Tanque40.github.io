# Bruno Vitte

Sitio personal y portafolio hecho con Next.js, React Three Fiber y Tailwind CSS.

Cada proyecto es un card. En escritorio, mi avatar espera con un macuahuitl apoyado en el piso; al pasar el cursor se lo lleva al hombro y al hacer clic rompe el card y se abre la página del proyecto. En móvil el golpe lo da el macuahuitl solo. Con «reducir movimiento» activado, los cards abren su página sin animación.

- `src/data/projects.ts`: contenido de los cards y de las páginas de proyecto.
- `src/lib/rig.ts`: esqueleto y posturas del avatar (reposo, hombro, salto, impacto y remate).
- `src/components/Scene.tsx`: escena 3D y tiempos del golpe.
- `src/lib/shatter.ts`: fragmentos del card y transición de color.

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
