# Outro Padres en Acción

Asset reutilizable para el cierre de videos del canal.

## Versión aprobada

- `outro_dinocho_heygen_aprobado_16x9.mp4`: cierre ganador con Dinocho saludando, voz cálida y piel verde mate.
- `outro_dinocho_heygen_aprobado_16x9_preview.jpg`: fotograma de revisión.
- `outro_dinocho_heygen_aprobado_16x9_thumbnail.jpg`: miniatura entregada por HeyGen.
- `outro_dinocho_heygen_aprobado_16x9_suscribete_megusta.mp4`: versión para usar al final de cada video, con animación de "Suscríbete" y burbuja de "Me gusta".
- `outro_dinocho_heygen_aprobado_16x9_suscribete_megusta_preview.jpg`: fotograma de revisión de la versión con llamada a acción.
- `outro_dinocho_heygen_aprobado_16x9_suscribete_estrellas_megusta.mp4`: versión más llamativa para niños, con aparición de estrella, aro de destellos, "Me gusta" y salida con polvo de estrellas.
- `outro_dinocho_heygen_aprobado_16x9_suscribete_estrellas_megusta_preview.jpg`: fotograma de revisión de la versión con estrellas.

Esta versión se eligió porque se acerca mejor al estilo infantil del canal: Dinocho se ve más tierno, menos plástico, sin efecto de peluche y con una textura de piel más suave.

## Versiones locales generadas

- `outro_dinocho_suscribete_16x9.mp4`: cierre 1920x1080 para videos largos.
- `outro_dinocho_suscribete_9x16.mp4`: cierre 1080x1920 para Shorts o piezas verticales.
- `*_preview.jpg`: vista previa de cada versión.

## Texto recomendado

- "Más canciones y cuentos"
- "para crecer jugando"
- "Suscríbete"
- "Padres en Acción"
- "Canciones, cuentos y aventuras para niños"

## Uso recomendado

Agregar al final del render largo como últimos 5 a 6 segundos. Para contenido marcado como creado para niños, evitar pedir campanita o comentarios; el cierre debe invitar a seguir el canal sin presión. Como YouTube limita funciones interactivas en videos creados para niños, este cierre queda integrado visualmente en el MP4.

Para los videos principales del canal, la versión recomendada actualmente es `outro_dinocho_heygen_aprobado_16x9_suscribete_estrellas_megusta.mp4`: es más visible, conserva la ternura del cierre y evita tapar la cara de Dinocho.

Comandos para regenerar:

```powershell
npm.cmd run branding:outro
npm.cmd run branding:outro:cta
```
