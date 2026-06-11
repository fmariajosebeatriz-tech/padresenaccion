# Timeline sincronizado

Fuente: `03_assets/audio/dinocho_aprende_a_perder.mp3`.

Transcripción usada: `01_documentos/audio_analysis_local/`, generada con el fallback local `npm.cmd run audio:analyze:perder:local`. La lectura local no entiende todas las palabras de la canción, pero sí detecta los hitos principales de tiempo.

## Hitos detectados

| Tiempo | Hito de canción | Decisión visual |
|---|---|---|
| 00:00-00:24 | Intro musical y juego de bloques | Mostrar juego, llegada de Numa y torres creciendo. |
| 00:24-00:32 | Numa termina, torre de Dinocho en el piso | Adelantar victoria de Numa, tambaleo y bloques caídos. |
| 00:32-00:45 | “Me arde la panza”, frustración y no quiero jugar | Mostrar enojo, placa “Perdí...” y pancita roja. |
| 00:45-01:00 | “Uno, dos, tres”, respirar y aprender | Mostrar respiración, baja el calor y “vuelvo a intentar”. |
| 01:05-01:25 | Pausa con Papá Dino | Usar escenas de Papá Dino validando y nombrando la pancita. |
| 01:25-01:40 | Dinocho respira y felicita a Numa | Mostrar respiro, manos bajan y “bien jugado”. |
| 01:40-02:18 | No termina el juego, ayuda, empezar de nuevo, coro | Reforzar volver a intentar, respirar y juego compartido. |
| 02:18-02:45 | A veces gano/no, mi amigo brilla, si la torre cae | Mostrar amistad, torre que vuelve a armarse y calma. |
| 02:45-03:22 | Final musical/coro extendido | Mantener imágenes alegres y placa “Jugar es aprender”. |

## Regla para el render final

El video base debe durar lo mismo que la canción: aproximadamente `03:22`. Después se agrega el cierre del canal como archivo aparte:

`Canal/01_branding/outro/outro_dinocho_heygen_aprobado_16x9_suscribete_estrellas_megusta.mp4`

Salida final configurada:

`04_render/dinocho_aprende_a_perder_final_con_outro.mp4`

## Comandos

```powershell
npm.cmd run audio:analyze:perder:local
npm.cmd run render:perder
npm.cmd run outro:append -- --project Videos/Dinocho_Aprende_a_Perder
```
