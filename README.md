# Simulación Coreográfica de Teatro — Sala Real y Foso Central

Visualización interactiva en HTML5 Canvas de una coreografía de 29 alumnos (distribuidos en 4 filas) y un docente (`PROFE`) sobre una cuadrícula de sala (`B–AO × 1–64`) con escenario elevado, pozo de orquesta central infranqueable y escaleras laterales (`K5:K10` y `AE5:AE10`).

## Estructura del proyecto

```text
├── index.html          # Estructura semántica, controles UI y carga ordenada de módulos
├── css/
│   ├── theme.css       # Tokens de color (claro/oscuro), tipografía y estilos base de controles
│   └── styles.css      # Layout de la sala, viewport del canvas, HUD y leyenda
├── js/
│   ├── data.js         # Nómina de alumnos, coordenadas de escenario/butacas y mapa de celdas
│   ├── choreography.js # Rutas Manhattan, cálculo de tiempos e interpolación de las 5 etapas
│   ├── renderer.js     # Dibujo en Canvas 2D (escenario, pozo, escaleras, rejilla y fichas)
│   └── main.js         # Controlador principal, cámara (pan/zoom), eventos y bucle de animación
└── README.md
```

## Publicación en GitHub Pages

1. Sube todos los archivos de esta carpeta a la raíz de tu repositorio en GitHub.
2. Ve a **Settings → Pages** en tu repositorio.
3. En **Branch**, selecciona `main` (y carpeta `/root`) y haz clic en **Save**.
4. Tu aplicación quedará publicada sin dependencias externas ni pasos de compilación (*build*).
