# Plan de sincronización audio/escenas

Proyecto: `Dinocho_Va_a_la_Escuela`

Audio integrado: `03_assets/audio/dinocho_va_a_la_escuela.mp3`

Duración detectada: `140.592s` (`02:20`)

## Estado de transcripción

- Transcripción por API: pendiente. El intento falló porque no está disponible `OPENAI_API_KEY` en esta sesión.
- Transcripción local: generada con Whisper local en `01_documentos/audio_analysis_local/`.
- Calidad de la transcripción local: útil para ubicar momentos, pero no perfecta. Reconoce mal algunas palabras como `Dinocho`; para publicar subtítulos exactos conviene repetir con un modelo más fuerte o con la API.

## Mapa narrativo actualizado

Se cambió el criterio a ritmo muy dinámico: `28 escenas x 5s`.

El detalle final está en `01_documentos/storyboard_28_escenas.md`.

Hoja visual de revisión: `04_render/contact_sheet_28_escenas.png`.

## Mapa narrativo sugerido original

| Tiempo | Momento de la canción | Escena sugerida |
| --- | --- | --- |
| 00:00-00:08 | Intro musical y preparación | `01_mochila_lista` |
| 00:08-00:18 | Mochila, zapatitos, camino y escuela esperando | `02_camino_a_la_escuela` |
| 00:18-00:27 | Cosquillas en la panza, nervios suaves, mano al corazón | `03_puerta_escuela_grande` |
| 00:27-00:38 | Estribillo: voy a la escuela, voy a jugar, voy a entrar | `04_salon_luz_suave` |
| 00:38-00:47 | Si algo me cuesta puedo pedir una ayudita | `05_dinocho_pide_ayuda` |
| 00:47-00:55 | Puente instrumental / integración al grupo | `06_amigos_en_ronda` |
| 00:55-01:04 | La maestra saluda, aula, pizarrón y asombro | `07_letras_y_colores` |
| 01:04-01:18 | Nuevos amigos, pedir ayuda y aprender con canción | `08_recreo_compartido` |
| 01:18-01:32 | Intentar, confianza y luz que acompaña | `09_respira_en_el_aula` |
| 01:32-01:43 | Recreo, compartir bloques, respirar y volver a aprender | `10_mi_luz_en_la_mochila` |
| 01:43-02:05 | La escuela es grande, yo también; crecer jugando | `11_dinocho_orgulloso` |
| 02:05-02:20 | Estribillo final y cierre feliz | `12_salida_feliz` |

## Criterio de edición

Las duraciones de `video.config.json` quedaron ajustadas a 140 segundos base con 28 escenas. Como `fitScenesToAudio` está activo, el render escalará suavemente las escenas para coincidir con los `140.592s` exactos del MP3.

Cada imagen debe conservar metadata narrativa para poder cruzar descripción visual contra transcripción: escena, acción, personajes, emoción visible, objetos, lugar, texto en pantalla, palabras clave de audio, momento narrativo y notas de seguridad infantil.
