# Simulación Coreográfica de Teatro — Escaleras C y AO · Pozo Central

Visualización interactiva en HTML5 Canvas de una coreografía de 29 alumnos (4 filas) y un docente (`PROFE`) sobre una cuadrícula de sala (`B–AO × 1–64`).

## Configuración espacial y coreográfica (v2)

- **Escenario completo:** `C2:AO5` (con puesto central del docente en `U6`).
- **Escaleras laterales:** Ubicadas en las columnas extremas **`C` (`C5:C10`)** y **`AO` (`AO5:AO10`)**.
- **Pozo de orquesta central:** Todo el espacio central entre ambas escaleras (**`D7:AN9`**) está configurado como pozo infranqueable.
- **Uso exclusivo de escalera derecha (`AO`):** Tanto la subida al escenario (`AO10→AO5`) como la bajada (`AO5→AO10`) se realizan únicamente por la escalera de la columna `AO`.
- **Sincronización sin solapamientos:**
  - En entrada (`Etapa 1`), subida (`Etapa 3`), bajada del escenario (`Etapa 4`) y salida del teatro (`Etapa 5`), **cada fila espera a que la fila anterior complete su recorrido** antes de iniciar su desplazamiento.
  - Dentro de cada fila se aplica un escalonamiento de distancia de seguridad para evitar que dos fichas ocupen la misma celda en escaleras o pasillos.
