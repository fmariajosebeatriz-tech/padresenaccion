# Plan de producción - Dinocho Va a la Escuela

## Estado inicial

- Estado actualizado: storyboard pasado a 28 escenas de 5 segundos para ritmo muy dinámico.
- Imágenes generadas en `03_assets/imagenes/`.
- Hoja visual de revisión generada en `04_render/contact_sheet_28_escenas.png`.
- Video base renderizado en `04_render/dinocho_va_a_la_escuela.mp4`.
- Video final con outro generado en `04_render/dinocho_va_a_la_escuela_final_con_outro.mp4`.

- Proyecto creado en `Videos/Dinocho_Va_a_la_Escuela`.
- Letra sugerida creada.
- Prompt para Suno creado.
- Prompts visuales con metadata creados.
- Configuración base creada.

## Próximos pasos

1. Revisar letra y ajustar si se quiere más escuela primaria o más preescolar.
2. Crear canción en Suno usando `02_prompts/suno_prompt.md`.
3. Guardar el MP3 en `03_assets/audio/`.
   - Audio recibido: `03_assets/audio/dinocho_va_a_la_escuela.mp3`
   - Duración detectada: `140.592s` (`02:20`)
4. Transcribir/analizar el MP3 para timing:

```powershell
npm.cmd run audio:analyze:escuela
npm.cmd run audio:analyze:escuela:local
```

   - Transcripción local completada en `01_documentos/audio_analysis_local/`.
   - Cruce imagen/transcripción generado en `01_documentos/sync_match/`.
   - Pendiente: repetir con API o modelo más fuerte para letra exacta; Whisper local confundió algunas palabras y el cierre de la canción.

5. Generar imágenes 16:9 sin texto usando `02_prompts/prompts_imagenes.md`.
6. Completar metadata de imágenes si se agregan nuevas escenas.
7. Cruzar transcripción con escenas para ajustar duración.
8. Renderizar video largo 16:9 y agregar outro de Dinocho saludando.
9. Crear miniatura llamativa para niños.
10. Crear Shorts sin Canva y con cierre de placa del canal, no con el video final.

## Criterios de calidad

- La escuela debe sentirse segura, colorida y alegre.
- Los nervios deben ser suaves, no dramáticos.
- La herramienta debe ser clara: respiro, pido ayuda, vuelvo a intentar.
- Dinocho debe mantener identidad visual: tierno, verde, textura mate, panza amarilla y expresiones amables.
