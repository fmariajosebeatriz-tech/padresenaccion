# Estándar de Metadata de Imágenes

Cada imagen del video debe tener metadata narrativa antes de sincronizar con la canción. La idea es que una herramienta pueda cruzar lo que dice el audio con lo que muestra cada imagen.

## Campos obligatorios

- `id`: nombre corto y estable para usar en reportes.
- `path`: ruta del archivo dentro del proyecto.
- `type`: `illustration`, `text_card`, `thumbnail` u otro tipo necesario.
- `sceneDescription`: descripción clara de lo que se ve en la escena.
- `characters`: personajes visibles.
- `action`: acción principal que ocurre en la imagen.
- `visibleEmotion`: emoción o estado corporal visible.
- `location`: lugar donde ocurre la escena.
- `props`: objetos importantes.
- `onScreenText`: texto visible en la imagen, si existe.
- `audioKeywords`: palabras/frases que deberían activar esta imagen al leer la transcripción.
- `narrativeMoment`: función de la imagen dentro de la historia.
- `safetyNotes`: cuidado infantil, emocional o visual que debe respetarse.

## Flujo de sincronización

1. Transcribir el MP3 por segundos o intervalos.
2. Completar o revisar `03_assets/image_scene_metadata.json`.
3. Ejecutar `npm.cmd run sync:match:perder`.
4. Revisar `01_documentos/sync_match/image_transcript_matches.md`.
5. Ajustar `video.config.json` usando las imágenes mejor rankeadas para cada tramo.

## Regla práctica

Si la canción dice una acción concreta, la imagen debe reflejar esa acción. Si dice una emoción, la imagen debe mostrar cuerpo, rostro o contexto emocional. Si dice una herramienta, como respirar o volver a intentar, la imagen debe reforzar esa conducta.
