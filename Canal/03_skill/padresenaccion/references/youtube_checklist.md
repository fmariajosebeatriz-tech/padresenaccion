# Checklist YouTube Padres en Accion

## Metadata

- Titulo: incluir `Dinocho` cuando corresponda, tema emocional y formato de busqueda, por ejemplo `Cancion Infantil`.
- Descripcion: abrir con la situacion emocional, explicar aprendizaje, listar puntos del video y cerrar con invitacion a suscribirse.
- Tags: combinar tema, personaje, necesidad familiar y categoria infantil. No inventar etiquetas de metricas.
- Idioma: `es`.
- `madeForKids`: debe estar en `true` salvo decision explicita distinta.
- Privacidad: usar `private` para pruebas o revision; publicar solo con orden explicita.
- Categoria: respetar el valor del proyecto existente o marcar `Pendiente de integrar` si hay duda.

## Miniatura

- Debe mostrar a Dinocho o personaje principal con emocion clara.
- Debe sugerir problema + esperanza en una sola imagen.
- Usar poco texto o texto grande si existe plantilla; evitar frases largas.
- Verificar legibilidad en tamano pequeno.
- Preferir escena 3D emocional con rostro grande antes que placa plana generica.
- Texto recomendado: 2 a 4 palabras con alto contraste.
- Guardar en `03_assets/miniaturas/` y referenciar desde `video.config.json`.
- Plantillas utiles: emocion, herramienta, resultado o situacion.

## Antes de subir

1. Revisar `video.config.json` completo.
2. Confirmar que el MP4 final existe en `04_render/`.
3. Confirmar audio correcto y volumen razonable.
4. Confirmar miniatura correcta.
5. Ejecutar dry-run si hay script disponible:

```powershell
npm run youtube:upload:dinocho:dry
```

O usar:

```powershell
node scripts/upload-youtube.mjs --project Videos/<Proyecto> --dry-run
```

6. No ejecutar subida real sin pedido explicito.

## Shorts

- Usar momentos autoexplicativos: respiracion 1-2-3, frase central, giro emocional o final feliz.
- Mantener foco visual inmediato y cierre claro.
- No usar Canva, plantillas de Canva, marcas, rótulos grandes ni carteles tipo Canva dentro del MP4 del Short.
- No usar el video final ni el outro animado de videos largos como cierre de Shorts.
- Usar la placa final estándar: `Canal/01_branding/shorts/shorts_endcard_logo_suscribete_1080x1920.png`.
- Confirmar que el archivo final sea 9:16 y que el cierre vertical muestre completo el logo del canal y `Suscríbete` sin recortes.
- Revisar configuraciones en `05_shorts/*.config.json` cuando existan.
- Hacer dry-run de subida de shorts antes de publicar.

## QA de formato final

- Largos: confirmar 16:9 con `ffprobe` y revisar captura del cierre.
- Shorts: confirmar 9:16 con `ffprobe` y revisar captura inicial, media y final.
- Si el CTA final aparece cortado, especialmente `Suscríbete` o el logo del canal, bloquear la subida y regenerar.

## QA infantil y familiar

- El contenido es seguro para ninos: sin sustos fuertes, violencia, verguenza, manipulacion ni amenazas.
- La emocion se valida antes de proponer solucion.
- La solucion es simple y repetible por una familia.
- El mensaje no promete curas ni reemplaza ayuda profesional.
- La descripcion no incluye claims medicos ni metricas inventadas.
- Comentarios, privacidad y estado made-for-kids son coherentes con la estrategia del canal.
- Made for kids puede limitar comentarios y notificaciones; no basar la estrategia en pedir comentarios.

## Metricas

No inventar resultados. Si se piden datos historicos y no estan disponibles localmente, marcar:

- `Dato faltante: vistas`
- `Dato faltante: CTR`
- `Dato faltante: retencion`
- `Dato faltante: impresiones`
- `Dato faltante: tiempo de reproduccion`
- `Dato faltante: nuevos suscriptores`

Medir como minimo:

- 24h: vistas, CTR inicial, retencion inicial.
- 7d: decidir si ajustar miniatura/titulo.
- 28d: registrar aprendizaje y decidir secuela.

Umbrales iniciales orientativos:

- CTR menor a 3%: revisar miniatura y titulo.
- Retencion primeros 30s menor a 50%: revisar gancho visual o demora del conflicto.
- Retencion promedio menor a 35% en videos cortos: ajustar duracion, ritmo visual o repeticion.
