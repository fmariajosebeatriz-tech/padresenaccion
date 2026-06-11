# Flujo de video Padres en Accion

## Estructura base

Cada video vive en `Videos/<Nombre_Del_Video>/`:

```text
video.config.json
01_documentos/
02_prompts/
03_assets/
  audio/
  imagenes/
  miniaturas/
04_render/
tmp/
```

Usar `video.config.json` como contrato principal: titulo, descripcion, tags, privacidad, madeForKids, miniatura, audio, salida, formato, movimiento, efectos y escenas.

## Proceso recomendado

1. Definir tema emocional concreto: compartir, miedo a la oscuridad, adaptacion al jardin, frustracion, perder, turnos u otro momento real.
2. Escribir objetivo del video en una frase: "Dinocho siente X, aprende Y con ayuda de Z".
3. Crear o revisar letra en `01_documentos/`, con lenguaje simple, repeticion cantable y cierre reparador.
4. Crear prompt musical en `02_prompts/`: cancion infantil en espanol latino, voz clara, clima emocional y restriccion de no narracion si aplica.
5. Generar prompts visuales con estilo consistente: `3D children's book illustration`, personajes tiernos tipo clay-like, luz calida, caras expresivas, entorno seguro, `16:9`, sin texto, sin watermark.
6. Guardar imagenes en `03_assets/imagenes/`, placas de frases en `03_assets/canvas/`, miniatura en `03_assets/miniaturas/` y audio final en `03_assets/audio/`.
7. Sincronizar escenas con letra/audio. Si existe audio final, correr analisis:

```powershell
npm run audio:analyze -- --project Videos/<Proyecto>
```

8. Ajustar duraciones de `scenes` segun hitos de letra, frases repetidas y cambios emocionales. Usar `fitScenesToAudio` cuando convenga que el render adapte duraciones al audio.
9. Renderizar preview o final con script existente de `package.json`; si no hay alias, usar:

```powershell
node scripts/render-video.mjs --project Videos/<Proyecto>
```

10. Revisar video final completo antes de YouTube.

## Timing de canciones

- Abrir con una imagen clara del conflicto en los primeros segundos.
- Ubicar placas canvas en frases memorables, no como relleno.
- Dar mas duracion a escenas de contencion, respiracion o aprendizaje.
- Evitar cambios visuales demasiado rapidos para preescolar.
- Repetir visualmente rutinas utiles: mano al corazon, respirar 1-2-3, turnos, pedir ayuda, volver a intentar.
- Si la transcripcion genera `01_documentos/audio_analysis/`, usar `transcripcion.srt`, `letra_por_segundo` o `letra_por_intervalos` para ajustar escenas.
- Si una escena debe coincidir con una frase exacta, preferir `fitScenesToAudio: false` y duraciones manuales.
- Verificar con previews en segundos clave antes de considerar final el render.

## Momentos fuertes para shorts

- Conflicto claro: `me da miedo`, `es mio`, `perdi`, `te voy a extranar`.
- Herramienta concreta: respirar 1-2-3, mano al corazon, tu turno/mi turno, bien jugado, vuelvo a intentar.
- Giro emocional: de preocupacion a calma, de enojo a reparacion, de despedida a reencuentro.
- Cierre repetible: frase firma con accion visual.

## QA visual y tecnico

- Verificar que todas las rutas de `video.config.json` existan.
- Confirmar que no haya texto accidental en imagenes base.
- Confirmar que las placas canvas tengan frases cortas, legibles y amables.
- Confirmar que la miniatura exista y represente emocion + solucion.
- Confirmar que el audio no tenga silencios inesperados ni narracion no deseada.
- Confirmar que el render final este en `04_render/` y tenga formato 1920x1080 salvo pedido distinto.

## Pendiente de integrar

- Plantillas definitivas de miniaturas, portada y perfil.
- Metricas reales de YouTube Analytics: CTR, retencion, impresiones, subs y fuentes de trafico.
