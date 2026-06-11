# Sincronia v3 por timestamps

Fecha: 2026-06-07

## Motivo

La version anterior tenia escenas puente correctas, pero los tiempos no caian con la letra. El ejemplo principal era que la cancion ya entraba a cataratas cerca de `00:27.4`, mientras el render todavia seguia en escenas de preparacion/viaje.

## Metodo

- Se genero una transcripcion local con `scripts/analyze-audio-lyrics-local.mjs`.
- Whisper tiny fallo varias palabras por ser audio cantado, pero marco anclajes utiles.
- Se cruzaron esos anclajes con la letra final embebida en el MP3 de Suno.
- Se desactivo el auto-ajuste proporcional con `fitScenesToAudio: false`.
- Se redujo la transicion a `0.45s` para cambios mas precisos.

## Anclajes usados

| Tiempo | Imagen |
| --- | --- |
| 00:00 | Mapa magico |
| 00:07 | Dinocho armando maleta |
| 00:14 | Dinocho sale de casa |
| 00:20 | Dinocho en autobus |
| 00:27.4 | Cataratas |
| 00:33.2 | Canon |
| 00:40 | Aurora |
| 00:49.84 | Miro, pregunto y saludo |
| 01:18.68 | Gran muralla |
| 01:23.96 | Chichen Itza |
| 01:29 | Machu Picchu |
| 01:52 | Cuidar agua y flor |
| 02:08.2 | Taj Mahal |
| 02:10 | Petra |
| 02:12.6 | Arrecife |
| 02:27 | Vuelta al hogar |

## Salidas

- Video final: `04_render/dinocho_viaja_por_el_mundo_final_con_outro.mp4`
- QA automatico: `04_render/qa_render/qa_render.md`
- Contact sheet de sincronia: `04_render/qa_render/contact_sheet_sync_v3.jpg`
