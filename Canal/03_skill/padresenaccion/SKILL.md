---
name: padresenaccion
description: "Usar para trabajar videos del canal Padres en Acción: Dinocho, canciones infantiles, YouTube, miniaturas, personajes, branding, prompts visuales, sincronizar letra/audio con imágenes, timing de canciones, shorts y QA infantil seguro."
---

# Padres en Acción

Usa esta skill para mantener consistencia operativa al crear, revisar o publicar contenidos del canal. Trabaja siempre desde datos locales del proyecto y separa hechos, hipótesis y pendientes.

## Identidad base

- Marca madre: `Padres en Acción`.
- Universo infantil visible: `Dinocho`.
- Promesa recomendada: `Canciones, cuentos y aventuras para niños que aprenden jugando`.
- Magia del canal: pequeñas luces seguras para entender lo que sentimos.
- Fórmula narrativa: situación real, emoción clara, adulto que valida, herramienta repetible y cierre reparador.

## Idioma y escritura

- En todo texto público en español, usa español natural con `Ñ`, tildes y signos correctos: `niños`, `acción`, `imágenes`, `educación`, `emoción`, `también`, `jardín`.
- No entregues copys públicos sin acentos por comodidad técnica. Solo usa ASCII en nombres de archivos, rutas, comandos o cuando una herramienta lo exija.
- Para YouTube, descripciones, títulos, miniaturas y branding deben sonar infantiles y profesionales, no como texto técnico del proyecto.
- El canal es infantil amplio: canciones, cuentos, aventuras, hábitos, colores, juego, rutinas y emociones. Dinocho es el eje fuerte, pero no encierres la marca en “solo emociones”.

## Flujo rápido

1. Identifica el proyecto de video en `Videos/<Nombre_Del_Video>/` y lee `video.config.json`, `01_documentos/`, `02_prompts/` y assets disponibles.
2. Carga solo la referencia necesaria:
   - `references/branding.md` para tono, identidad visual, miniaturas, promesa del canal y misticismo infantil seguro.
   - `references/flujo_video.md` para planificar, renderizar, sincronizar letra/audio con imágenes o revisar estructura.
   - `references/personajes.md` para mantener identidad visual/emocional de Dinocho y secundarios.
   - `references/youtube_checklist.md` para metadata, miniaturas, subida, shorts y QA previo a publicar.
3. Conserva el tono del canal: canciones infantiles en español latino, ternura, alegría, educación emocional, situaciones reales de familia/preescolar y seguridad para niños.
4. Usa nombres, rutas y scripts existentes. No publiques ni modifiques nada remoto sin orden explícita.
5. Marca como `Dato faltante` cualquier métrica no disponible y como `Pendiente de integrar` cualquier decisión que dependa de branding, bitácora o matriz de personajes.

## Reglas de producción

- Mantener conflictos infantiles suaves: nombrar la emoción, mostrar acompañamiento adulto y cerrar con reparación o calma.
- Evitar sustos, vergüenza, castigos, violencia, presión comercial o promesas terapéuticas.
- En Shorts no usar Canva, plantillas de Canva, marcas, rótulos grandes ni carteles tipo Canva dentro del MP4. El contenido debe sostenerse por escena, emoción, timing y miniatura; el llamado a suscripción sólo puede ir en el cierre nativo del canal.
- Para imágenes, preferir composiciones 16:9 sin texto ni marcas de agua; para shorts, derivar de momentos fuertes ya validados.
- Para canciones, alinear escenas con hitos de letra, respiraciones, repeticiones y frases memorables.
- Para crecimiento, medir 24h, 7d y 28d; no inventar métricas históricas.
- Antes de entregar, revisar que video, audio, miniatura, metadata y checklist infantil estén coherentes.

## Cierre y QA de formato

- En videos largos, Dinocho debe aparecer al final y saludar.
- En Shorts no usar el video final ni el outro animado de videos largos. El cierre estándar de Shorts es una placa 9:16 con logo del canal y `Suscríbete`: `Canal/01_branding/shorts/shorts_endcard_logo_suscribete_1080x1920.png`.
- Para contenido marcado como creado para niños, integrar el llamado a suscripción dentro del MP4. No depender de campanita, comentarios, cards, end screens ni watermark interactivo.
- Antes de publicar cualquier video final, verificar con `ffprobe` y capturas que la medida corresponda al formato: largos en 16:9, Shorts en 9:16.
- En Shorts, el cierre debe mostrar completo el logo del canal y `Suscríbete`. No recortar una versión 16:9 ni usar el video final/outro de videos largos.
- Si el cierre o el CTA quedan cortados, no subir: regenerar y repetir QA visual.

## Comandos frecuentes

```powershell
npm run audio:analyze -- --project Videos/<Proyecto>
npm run render:dinocho
npm run youtube:upload:dinocho:dry
```

Adapta el comando a los scripts disponibles en `package.json` o usa `node scripts/<script>.mjs --project Videos/<Proyecto>` cuando no exista alias.
