# Mapa de videos del canal

Fecha de relevamiento: 2026-05-30.

Alcance local revisado: `Videos/*`, `video.config.json`, `01_documentos/*`, `02_prompts/*`, assets/render/shorts locales, `README.md`, `Videos/README.md`, `package.json` y scripts relacionados con render/subida.

## Resumen operativo

| Proyecto / carpeta | Titulo | Tema emocional | Personajes | Audio | Duracion | Estado de produccion | Links YouTube locales | Shorts | Observaciones |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `Videos/Dinocho_Aprende_a_Compartir` | Aprender a Compartir con Dinocho \| Cancion Infantil de Turnos para Ninos | Compartir juguetes, esperar turnos, manejar enojo/frustracion, descubrir que compartir no es perder. | Dinocho, Numa, Papa Dino. | `03_assets/audio/es_mio_camion.mp3` existe. Duracion tecnica: 00:02:42.50. | Render configurado: `04_render/dinocho_aprende_a_compartir.mp4`, 00:02:42.47. Suma de escenas en config: 125 s; `fitScenesToAudio: true`. | Render largo existe. Config indica `privacyStatus: public`. Hay miniatura, 6 imagenes base, 9 imagenes extra, 6 canvas, 4 clips de video, varios renders alternativos. | Dato faltante. No se encontro bitacora local de subida ni URL. | Existen 2 shorts renderizados y configurados: `short_01_compartir_cuesta.mp4` 00:00:15.00 y `short_02_tu_turno_mi_turno.mp4` 00:00:15.00. Ambos config `public`. | Buen paquete SEO con momentos/tags. Hay evolucion posterior del video con mas imagenes, clips y transiciones; el config principal apunta al render base, no al render alternativo `dinocho_aprende_a_compartir_mas_imagenes_transiciones.mp4`. Revisar cual es master final antes de subir/publicar. |
| `Videos/Dinocho_Aprende_a_Perder` | Dinocho Aprende a Perder \| Cancion Infantil sobre Frustracion y Volver a Intentar | Tolerar perder, nombrar enojo corporal, respirar, felicitar al amigo, volver a intentar. | Dinocho, Numa, Papa Dino. | `03_assets/audio/dinocho_aprende_a_perder.mp3` existe. Duracion tecnica: 00:03:22.39. | Render configurado: `04_render/dinocho_aprende_a_perder.mp4`, 00:03:22.36. Suma de escenas en config: 202.36 s; `fitScenesToAudio: false`. | Render largo existe. Config indica `privacyStatus: private`. Hay miniatura, 18 imagenes, 6 canvas, previews de render. `package.json` tiene scripts de upload/dry-run para este proyecto. | Dato faltante. No se encontro bitacora local de subida ni URL. | Dato faltante. No hay carpeta `05_shorts` local ni configs de shorts. | Es el proyecto con mayor desarrollo de progresion emocional visual: pancita roja, calma, felicitacion y reintento. Pendiente claro: shorts derivados y registro de subida/metrica. |
| `Videos/Dinocho_Tiene_Miedo_a_la_Oscuridad` | Dinocho Tiene Miedo a la Oscuridad \| Cancion Infantil para Dormir | Miedo a la oscuridad, sombras, pedir ayuda, respirar, noche segura/amiga. | Dinocho, Papa Dino, luna/noche, objetos del cuarto, estrella de peluche. | Config apunta a `03_assets/audio/Dinocho Luz Sombra.mp3`, existe. Duracion tecnica: 00:04:44.04. Tambien existe version `Dinocho Luz Sombra sin narracion.mp3` 00:04:33.07. | Render configurado: `04_render/dinocho_miedo_oscuridad_canvas_efectos.mp4`, 00:04:44.00. Suma de escenas en config: 305 s; `fitScenesToAudio: true`. | Render largo existe y hay varios renders/versiones: base, dinamico, show, canvas, canvas sin narracion, canvas efectos. Config indica `privacyStatus: private`. Hay checklist y bitacora de subida local. | Video largo: https://www.youtube.com/watch?v=YYj871e9e70. Short 1: https://www.youtube.com/watch?v=jhNBbthpf9U. Short 2: https://www.youtube.com/watch?v=EdHKT1_PqVo. Subida local registrada el 2026-05-26 como privado en canal `PadresenAccion-l3f`. | Existen 2 shorts renderizados/configurados: `short_01_respira_uno_dos_tres.mp4` 00:00:44.00 y `short_02_noche_amiga_final_feliz.mp4` 00:00:53.50. Configs `private`. | Es el proyecto mas completo a nivel bitacora: plan, timeline, shotlist, packs, checklist, URLs. El plan recomendaba 3 shorts; localmente hay 2. Revisar si falta el short "La sombra no era un monstruo". |
| `Videos/Dinocho_Va_al_Jardin` | Dinocho Va al Jardin \| Cancion Infantil para la Adaptacion Escolar | Adaptacion al jardin, ansiedad de separacion, despedida, rutina de calma, reencuentro. | Dinocho, Mama Dino, maestra/seño, amigo dinosaurio amarillo. | `audioDir` configurado como `03_assets/audio`, pero la carpeta local esta vacia. El render largo existe y tiene duracion tecnica 00:02:07.00. | Render configurado: `04_render/dinocho_va_al_jardin.mp4`, 00:02:07.00. Suma de escenas en config: 127 s; `fitScenesToAudio: true`. | Render largo existe. Config indica `privacyStatus: private`. Hay miniatura, 6 imagenes, 6 canvas, contact sheets. | Dato faltante. No se encontro bitacora local de subida ni URL. | Dato faltante. No hay carpeta `05_shorts` local ni configs de shorts. | Muy buen enfoque emocional para familias/docentes. Pendiente: conservar o documentar audio fuente local; crear shorts; corregir mojibake en letra (`seÃ±o`) si se va a reutilizar el texto. |

## Shorts detectados

| Proyecto | Short | Titulo | Archivo | Duracion tecnica | Estado local | URL local |
| --- | --- | --- | --- | --- | --- | --- |
| `Dinocho_Tiene_Miedo_a_la_Oscuridad` | 1 | Respira con Dinocho: uno, dos, tres #Shorts | `05_shorts/render/short_01_respira_uno_dos_tres.mp4` | 00:00:44.00 | Config `private`, render y preview existen. | https://www.youtube.com/watch?v=jhNBbthpf9U |
| `Dinocho_Tiene_Miedo_a_la_Oscuridad` | 2 | La noche tambien puede ser amiga #Shorts | `05_shorts/render/short_02_noche_amiga_final_feliz.mp4` | 00:00:53.50 | Config `private`, render y preview existen. | https://www.youtube.com/watch?v=EdHKT1_PqVo |
| `Dinocho_Aprende_a_Compartir` | 1 | Cuando compartir cuesta \| Dinocho Aprende a Compartir #Shorts | `05_shorts/render/short_01_compartir_cuesta.mp4` | 00:00:15.00 | Config `public`, render y preview existen. | Dato faltante |
| `Dinocho_Aprende_a_Compartir` | 2 | Tu turno, mi turno \| Cancion Infantil para Compartir #Shorts | `05_shorts/render/short_02_tu_turno_mi_turno.mp4` | 00:00:15.00 | Config `public`, render y preview existen. | Dato faltante |

## Evidencia por proyecto

### `Dinocho_Aprende_a_Compartir`

- Config y metadata: `Videos/Dinocho_Aprende_a_Compartir/video.config.json`.
- Plan: `Videos/Dinocho_Aprende_a_Compartir/01_documentos/plan_produccion.md`.
- YouTube pack: `Videos/Dinocho_Aprende_a_Compartir/01_documentos/youtube_pack.md`.
- Letra: `Videos/Dinocho_Aprende_a_Compartir/01_documentos/letra_cancion_sugerida.md`.
- Prompts visuales: `Videos/Dinocho_Aprende_a_Compartir/02_prompts/prompts_imagenes.md`.
- Shorts: `Videos/Dinocho_Aprende_a_Compartir/05_shorts/shorts_pack.md`, `short_01.config.json`, `short_02.config.json`.
- Assets relevantes: audio fuente, imagenes base, imagenes extra, clips de video, canvas, miniatura, renders y previews.

### `Dinocho_Aprende_a_Perder`

- Config y metadata: `Videos/Dinocho_Aprende_a_Perder/video.config.json`.
- Plan: `Videos/Dinocho_Aprende_a_Perder/01_documentos/plan_produccion.md`.
- YouTube pack: `Videos/Dinocho_Aprende_a_Perder/01_documentos/youtube_pack.md`.
- Letra: `Videos/Dinocho_Aprende_a_Perder/01_documentos/letra_cancion_sugerida.md`.
- Prompts visuales: `Videos/Dinocho_Aprende_a_Perder/02_prompts/prompts_imagenes.md`.
- Assets relevantes: audio fuente, 18 imagenes, canvas, miniatura, render final y previews.

### `Dinocho_Tiene_Miedo_a_la_Oscuridad`

- Config y metadata: `Videos/Dinocho_Tiene_Miedo_a_la_Oscuridad/video.config.json`.
- Plan: `Videos/Dinocho_Tiene_Miedo_a_la_Oscuridad/01_documentos/plan_produccion.md`.
- Timeline: `Videos/Dinocho_Tiene_Miedo_a_la_Oscuridad/01_documentos/timeline_edicion.md`.
- Shotlist: `Videos/Dinocho_Tiene_Miedo_a_la_Oscuridad/01_documentos/shotlist.csv`.
- YouTube pack: `Videos/Dinocho_Tiene_Miedo_a_la_Oscuridad/01_documentos/youtube_pack.md`.
- Checklist de subida: `Videos/Dinocho_Tiene_Miedo_a_la_Oscuridad/01_documentos/checklist_subida_youtube.md`.
- Registro de subida: `Videos/Dinocho_Tiene_Miedo_a_la_Oscuridad/01_documentos/subidas_youtube.md`.
- Prompts visuales: `02_prompts/prompts_imagenes.md`, `prompts_imagenes_show.md`, `canvas_transiciones.md`.
- Shorts: `05_shorts/shorts_pack.md`, `short_01.config.json`, `short_02.config.json`.
- Assets relevantes: dos audios principales, 20 imagenes, 9 canvas, miniatura, 6 renders largos, 2 shorts y previews.

### `Dinocho_Va_al_Jardin`

- Config y metadata: `Videos/Dinocho_Va_al_Jardin/video.config.json`.
- Plan: `Videos/Dinocho_Va_al_Jardin/01_documentos/plan_produccion.md`.
- YouTube pack: `Videos/Dinocho_Va_al_Jardin/01_documentos/youtube_pack.md`.
- Letra: `Videos/Dinocho_Va_al_Jardin/01_documentos/letra_cancion_sugerida.md`.
- Prompts visuales: `Videos/Dinocho_Va_al_Jardin/02_prompts/prompts_imagenes.md`.
- Assets relevantes: 6 imagenes, 6 canvas, miniatura, render final, contact sheets. Audio fuente local: Dato faltante.
