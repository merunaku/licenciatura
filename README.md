# Simulación Coreográfica de Teatro — Sala Real y Foso Central

Visualización interactiva en HTML5 Canvas de una coreografía de 29 alumnos (distribuidos en 4 filas) y un docente (`PROFE`) sobre una cuadrícula de sala (`B–AO × 1–64`) con escenario elevado (`C2:AO5`), pozo central de orquesta (`D7:AN9`) y escaleras laterales en las columnas `C` y `AO` (utilizando exclusivamente la escalera derecha en `AO` para todos los movimientos).

## Estructura del proyecto

```text
├── index.html          # Estructura semántica, controles UI y carga ordenada de módulos
├── css/
│   ├── theme.css       # Tokens de color (claro/oscuro), tipografía y estilos base de controles
│   └── styles.css      # Layout de la sala, viewport del canvas, HUD y leyenda
├── js/
│   ├── data.js         # Nómina de alumnos, coordenadas de escenario/butacas y mapa de celdas
│   ├── choreography.js # Rutas Manhattan, cálculo de tiempos e interpolación de las 5 etapas
│   ├── renderer.js     # Dibujo en Canvas 2D (escenario, pozo central D7:AN9, escaleras C/AO y fichas)
│   └── main.js         # Controlador principal, cámara (pan/zoom táctil y ratón), eventos y bucle de animación
└── README.md
```

## Publicación en GitHub Pages

1. Sube todos los archivos de esta carpeta a la raíz de tu repositorio en GitHub.
2. Ve a **Settings → Pages** en tu repositorio.
3. En **Branch**, selecciona `main` (y carpeta `/root`) y haz clic en **Save**.
4. Tu aplicación quedará publicada sin dependencias externas ni pasos de compilación (*build*).
