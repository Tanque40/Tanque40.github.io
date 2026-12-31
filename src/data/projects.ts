/** `undefined` = terminado para lo que se propuso. */
export type Status = 'En desarrollo'

export type Shot = { src: string; width: number; height: number; alt: string }

export type Section = 'videojuegos' | 'graficos' | 'proyectos'

export type Project = {
	/** Dirección de su página: /proyectos/<slug> */
	slug: string
	section: Section
	name: string
	year: string
	tech: string[]
	/** Una frase para abrir su página. */
	summary: string
	/** Párrafos de la página del proyecto. */
	body: string[]
	/** Lista breve: qué tiene o qué hace. */
	features: string[]
	links: { label: string; href: string }[]
	status?: Status
	/** La primera imagen es la portada de su página. */
	images?: Shot[]
}

export const GITHUB = 'https://github.com/Tanque40'

export const SOCIAL = [
	{ label: 'GitHub', href: GITHUB },
	{ label: 'LinkedIn', href: 'https://www.linkedin.com/in/bruno-vitte-61277b157/' },
	{ label: 'Instagram', href: 'https://www.instagram.com/brunovitte2' },
	{ label: 'X', href: 'https://x.com/VitteBruno' },
]

const code = (repo: string) => ({ label: 'Ver el código en GitHub', href: `${GITHUB}/${repo}` })

export const projects: Project[] = [
	// ------------------------------------------------------------ videojuegos
	{
		slug: 'la-capillita',
		section: 'videojuegos',
		name: 'La Capillita',
		year: '2026',
		tech: ['Godot', 'GDScript', 'Blender'],
		status: 'En desarrollo',
		summary: 'Enciende tres veladoras, sobrevive a las oleadas de zombis y sal con vida de una capilla mexicana.',
		body: [
			'Suenan las campanas, se abren las puertas y los zombis no dejan de llegar. La Capillita es un shooter de supervivencia en primera persona: una escopeta, pocos cartuchos por oleada y tres veladoras por encender antes de poder escapar.',
			'Es mi primer juego fuera de los tutoriales. Busco partidas de unos cinco minutos y una versión gratuita en español e inglés para Windows, macOS y Linux. Todavía no hay descarga pública; los avances están en itch.io.',
			'Me apoyo en IA generativa para escribir y probar código, crear modelos 3D, explorar la dirección artística y preparar textos.',
		],
		features: [
			'Oleadas que escalan y munición limitada en cada una',
			'Tres veladoras que se encienden en cualquier orden; una está fuera de tu alcance',
			'Bancas para cubrirte y un coro al que puedes subir',
			'Estética low poly de terror mexicano',
		],
		links: [{ label: 'Seguir en itch.io', href: 'https://alastarmagna.itch.io/la-capillita' }],
		images: [
			{
				src: '/proyectos/capillita.jpg',
				width: 1280,
				height: 720,
				alt: 'Zombis con sombrero avanzan por el pasillo de la capilla, entre las bancas',
			},
			{
				src: '/proyectos/capillita-coro.jpg',
				width: 1280,
				height: 720,
				alt: 'Veladora colgada con cadenas doradas frente al altar',
			},
			{
				src: '/proyectos/capillita-veladora.jpg',
				width: 1280,
				height: 720,
				alt: 'Veladora encendida entre flores de cempasúchil',
			},
		],
	},
	{
		slug: 'dodge-the-creeps',
		section: 'videojuegos',
		name: 'Dodge the Creeps',
		year: '2026',
		tech: ['Godot', 'GDScript'],
		summary: 'Esquiva enemigos y aguanta lo más posible, con tres vidas y un dash.',
		body: [
			'Los enemigos entran por todos los bordes de la pantalla, con dirección y velocidad al azar. Cada segundo que aguantas es un punto.',
			'Parte del tutorial oficial de Godot. Le agregué un sistema de tres vidas y un dash que triplica la velocidad para salir de un aprieto.',
		],
		features: ['Tres vidas en lugar de una', 'Dash para escapar', 'Marcador por tiempo, música y sonido de derrota'],
		links: [code('dodge-the-creeps-')],
		images: [
			{
				src: '/proyectos/dodge.png',
				width: 480,
				height: 720,
				alt: 'Partida de Dodge the Creeps con tres vidas y enemigos entrando a la pantalla',
			},
		],
	},
	{
		slug: 'snake',
		section: 'videojuegos',
		name: 'Snake',
		year: '2022',
		tech: ['Ruby', 'Ruby2D'],
		summary: 'El clásico, escrito en Ruby y desarrollado con pruebas primero.',
		body: [
			'El Snake de siempre: te mueves con las flechas, comes fruta y la serpiente avanza cada vez más rápido.',
			'Lo hice durante el curso básico de Ruby de Platzi para practicar dos cosas: separar el juego en modelo, vista y acciones, y escribir las pruebas antes que el código.',
		],
		features: [
			'Arquitectura modelo-vista-acciones',
			'Pruebas de las acciones escritas con TDD',
			'La velocidad aumenta con cada fruta',
		],
		links: [code('Snake-game')],
		images: [
			{
				src: '/proyectos/snake.jpg',
				width: 890,
				height: 610,
				alt: 'Partida avanzada de Snake con la serpiente rodeando la comida',
			},
		],
	},
	{
		slug: 'terminal-snake',
		section: 'videojuegos',
		name: 'Terminal Snake',
		year: '2026',
		tech: ['C++23', 'CMake'],
		summary: 'Snake para la terminal, sin una sola dependencia externa.',
		body: [
			'Un Snake completo que vive en la terminal, dibujado con caracteres Unicode y los colores de tu propio tema. Elige dificultad y tablero en el menú; con cada bocado la serpiente avanza un poco más rápido.',
			'La lógica no sabe nada de la terminal, del reloj ni del azar, así que se prueba sin pantalla. Escribí primero las pruebas: 67 en total. Corre en macOS y Linux.',
		],
		features: [
			'Tres dificultades, con obstáculos en las dos más altas',
			'Tres tamaños de tablero, de 20×15 a 40×25 casillas',
			'Récord guardado por cada dificultad y tablero',
			'Pausa, reinicio y modo sin colores',
		],
		links: [code('terminal-snake')],
		images: [
			{
				src: '/proyectos/terminal-snake.png',
				width: 1600,
				height: 1209,
				alt: 'Partida de Terminal Snake: la serpiente verde avanza hacia la comida entre obstáculos',
			},
		],
	},

	// --------------------------------------------------------------- gráficos
	{
		slug: 'lore-engine',
		section: 'graficos',
		name: 'Lore Engine',
		year: '2025 a hoy',
		tech: ['C++23', 'Metal', 'OpenGL 4.6'],
		status: 'En desarrollo',
		summary: 'Mi motor de juegos basado en vóxeles, con trazado de rayos en compute shaders.',
		body: [
			'Lore Engine guarda el mundo en un octree disperso de vóxeles y traza los rayos directamente en compute shaders, sin pasar por la rasterización tradicional.',
			'Corre en macOS con Metal y en Windows con OpenGL 4.6: el motor elige la API al compilar y el resto del código no se entera de la diferencia.',
		],
		features: [
			'Octree disperso construido desde una rejilla de 256³ vóxeles',
			'Generación de laberintos en 2D y 3D con Binary Tree, Wilson y Sidewinder',
			'Cámara en primera persona',
			'Editor con paneles acoplables hecho con ImGui',
		],
		links: [code('Lore')],
		images: [
			{
				src: '/proyectos/lore.jpg',
				width: 1600,
				height: 1170,
				alt: 'Interior de una esfera de vóxeles de colores trazada con Lore Engine',
			},
		],
	},
	{
		slug: 'penrose',
		section: 'graficos',
		name: 'Teselado de Penrose',
		year: '2022',
		tech: ['C++', 'OpenGL'],
		summary: 'Un patrón que nunca se repite, generado con triángulos y llevado a 3D.',
		body: [
			'Un teselado de Penrose cubre el plano sin repetirse nunca de forma periódica. Este programa lo genera dividiendo triángulos una y otra vez.',
			'Además del patrón plano hice una versión en 3D, con texturas y luces, y una cámara para recorrerla.',
		],
		features: [
			'Subdivisión recursiva de triángulos',
			'Versión en 3D con texturas y luces',
			'Cámara libre con el teclado',
		],
		links: [code('PenroseTilling')],
		images: [
			{
				src: '/proyectos/penrose.jpg',
				width: 1400,
				height: 1234,
				alt: 'Teselado de Penrose en 3D con texturas rojas y moradas',
			},
		],
	},
	{
		slug: 'cuadro-abstracto',
		section: 'graficos',
		name: 'Cuadro abstracto',
		year: '2023',
		tech: ['C++', 'OpenGL'],
		summary: 'Una pintura geométrica reconstruida con figuras, texturas y transparencias.',
		body: [
			'Un ejercicio de gráficos por computadora: reproducir una pintura abstracta solo con primitivas de OpenGL.',
			'Escribí una clase para describir triángulos y cuadriláteros con su color, textura y transparencia, y con ella armé toda la composición.',
		],
		features: ['Figuras propias sobre buffers de OpenGL', 'Texturas y transparencias combinadas'],
		links: [code('CuadroAbstracto')],
	},
	{
		slug: 'plantilla-opengl-avanzada',
		section: 'graficos',
		name: 'Plantilla avanzada de OpenGL',
		year: '2024',
		tech: ['C++', 'GLFW', 'GLAD', 'glm'],
		summary: 'Una base orientada a objetos para empezar a dibujar sin pelear con la configuración.',
		body: [
			'Empezar un proyecto de OpenGL suele costar más que dibujar el primer triángulo. Esta plantilla ya trae resuelta esa parte.',
			'Encapsula shaders, texturas y buffers en clases, y usa Premake para generar el proyecto de Visual Studio.',
		],
		features: [
			'Clases para shaders, texturas, buffers y vertex arrays',
			'GLFW, GLAD y glm incluidos',
			'Proyecto generado con Premake',
		],
		links: [code('AdvancedProjectComputerGraphics')],
	},
	{
		slug: 'plantilla-opengl-basica',
		section: 'graficos',
		name: 'Plantilla básica de OpenGL',
		year: '2025',
		tech: ['C++', 'Premake'],
		summary: 'El punto de partida para una clase de gráficos por computadora.',
		body: [
			'La versión mínima de mi plantilla: GLFW, GLAD y glm listos para compilar, sin abstracciones de por medio.',
			'Está pensada para una clase de gráficos por computadora, donde conviene ver cada llamada a OpenGL.',
		],
		features: ['GLFW, GLAD y glm configurados', 'Genera proyectos de Visual Studio o Make'],
		links: [code('BasicProjectComputerGraphics')],
	},

	// ---------------------------------------------------------- más proyectos
	{
		slug: 'cerbero',
		section: 'proyectos',
		name: 'Cerbero',
		year: '2026',
		tech: ['Rust'],
		status: 'En desarrollo',
		summary: 'Una bóveda de contraseñas y secretos para administradores de infraestructura.',
		body: [
			'Cerbero empieza como una herramienta personal de línea de comandos para contraseñas, llaves SSH y credenciales de servidores. La meta es que crezca a una bóveda de equipo cifrada de extremo a extremo, en la que el servidor nunca vea los datos en claro.',
			'Está en etapa temprana: ya están la arquitectura, el modelo de amenazas y el borrador del formato cifrado. Todavía no debe guardar secretos reales.',
		],
		features: [
			'Rust, con código unsafe prohibido',
			'Diseño con Argon2id y XChaCha20-Poly1305',
			'Decisiones técnicas documentadas desde el inicio',
		],
		links: [code('cerbero')],
	},
	{
		slug: 'ai-project-starter',
		section: 'proyectos',
		name: 'AI Project Starter',
		year: '2026',
		tech: ['Shell', 'Make'],
		summary: 'Una plantilla para comprobar que un asistente de código hizo lo que dice.',
		body: [
			'Los asistentes de código a veces aseguran haber terminado algo que no funciona. Esta plantilla da a cada proyecto un solo lugar para sus reglas y un solo comando para verificar un cambio.',
			'Incluye un ejemplo que se puede romper a propósito para ver cómo la verificación lo detecta, y evaluaciones para comparar lo que un asistente afirma con lo que ocurrió.',
		],
		features: ['Generador de proyectos nuevos', 'Verificaciones locales sin conexión', 'Guía rápida en español'],
		links: [code('AI-projects-template')],
	},
	{
		slug: 'neovim',
		section: 'proyectos',
		name: 'Configuración de Neovim',
		year: '2026',
		tech: ['Lua'],
		summary: 'Mi entorno de todos los días, con una hoja de atajos integrada.',
		body: [
			'Es el editor que uso a diario. Empezó siguiendo el video «0 to LSP» de ThePrimeagen y lo he ido adaptando a mi forma de trabajar.',
			'Como los atajos se olvidan, la hoja de referencia se abre dentro del propio Neovim, en una ventana al lado del código.',
		],
		features: [
			'Autocompletado, diagnósticos y navegación con LSP',
			'Búsqueda con Telescope y saltos rápidos con Harpoon',
			'Hoja de atajos en español a dos teclas',
		],
		links: [code('nvim')],
	},
	{
		slug: 'turbomessage',
		section: 'proyectos',
		name: 'TurboMessage',
		year: '2024',
		tech: ['Python', 'gRPC'],
		summary: 'Mensajería tipo correo con cliente de escritorio, para Sistemas Distribuidos.',
		body: [
			'Un proyecto de la clase de Sistemas Distribuidos: usuarios que se mandan mensajes al estilo del correo, con un servidor y un cliente que se comunican por gRPC.',
			'El contrato del servicio está en Protocol Buffers, los datos viven en una base propia y el cliente es una aplicación de escritorio.',
		],
		features: ['Contrato del servicio en Protocol Buffers', 'Cliente de escritorio con Dear PyGui'],
		links: [code('proyecto_omega_sistemas_distribuidos')],
	},
	{
		slug: 'coffee-shop-itam',
		section: 'proyectos',
		name: 'Coffee Shop ITAM',
		year: '2022',
		tech: ['Ruby on Rails', 'React Native'],
		summary: 'El menú de una cafetería universitaria, administrado desde la web.',
		body: [
			'Un proyecto de clase para la cafetería del ITAM: una aplicación web donde se administran los alimentos y sus categorías.',
			'También tiene una API para consultar el menú y crear pedidos, y una app móvil en React Native.',
		],
		features: [
			'Alta, edición y baja de alimentos y categorías',
			'Inicio de sesión',
			'API versionada para la app móvil',
		],
		links: [code('coffe-shop-itam')],
	},
]

export const bySection = (section: Section) => projects.filter((project) => project.section === section)
