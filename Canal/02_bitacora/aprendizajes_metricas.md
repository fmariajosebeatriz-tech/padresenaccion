# Aprendizajes y metricas disponibles

Fecha de relevamiento: 2026-05-30.

Este documento resume aprendizajes trazables a los artefactos locales. No se consulto ni modifico ningun dato remoto.

## Que hicimos bien

| Aprendizaje | Evidencia local | Uso recomendado |
| --- | --- | --- |
| La serie ya tiene un territorio claro: educacion emocional infantil con situaciones cotidianas. | Planes de `Dinocho_Aprende_a_Compartir`, `Dinocho_Aprende_a_Perder`, `Dinocho_Tiene_Miedo_a_la_Oscuridad`, `Dinocho_Va_al_Jardin`. | Mantener cada video enfocado en una situacion reconocible: compartir, perder, dormir, despedirse. |
| Dinocho funciona como protagonista sensible que aprende una herramienta concreta. | Letras, configs de escenas y prompts: respirar 1-2-3, pedir ayuda, turnos, mano al corazon, volver a intentar. | Repetir la estructura "siento algo -> adulto valida -> herramienta simple -> reparacion/final feliz". |
| Hay consistencia visual fuerte. | Prompts base repiten 3D infantil, personajes dinosaurio, luz calida, expresiones claras, sin texto ni marcas. | Consolidar una guia visual de personajes para no depender de cada prompt aislado. |
| La produccion ya tiene pipeline local. | `README.md`, `Videos/README.md`, `scripts/render-video.mjs`, `generate-canvas-assets.mjs`, `generate-empathy-canvas-assets.mjs`, `upload-youtube.mjs`, `package.json`. | Usar el pipeline como base de tablero: config, assets, render, shorts, upload, metricas. |
| Los packs de YouTube estan bien armados para SEO inicial. | `01_documentos/youtube_pack.md` y `video.config.json` en los cuatro proyectos. | Estandarizar titulo, descripcion, tags, hashtags, momentos y miniatura por cada video antes de render final. |
| Los canvas/transiciones ayudan a reforzar frases memorables. | Canvas de miedo: "No hay monstruos", "Noche amiga"; compartir: "Tu turno, mi turno"; jardin: "Vuelves, vuelves"; perder: "Vuelvo a intentar". | Medir retencion alrededor de estas frases cuando haya analytics. Convertirlas en shorts o clips. |
| Ya existen derivados shorts donde habia mejor oportunidad inmediata. | Miedo tiene 2 shorts subidos/registrados; Compartir tiene 2 shorts renderizados/configurados. | Para cada largo, producir minimo 2 shorts: herramienta emocional y frase central. |
| Miedo a la oscuridad quedo como caso piloto completo de subida. | `checklist_subida_youtube.md` y `subidas_youtube.md` con fecha 2026-05-26, canal, estado, URLs y miniatura. | Usar esa bitacora como plantilla obligatoria para los otros proyectos. |

## Que fallo o quedo pendiente

| Tema | Evidencia local | Riesgo | Accion sugerida |
| --- | --- | --- | --- |
| No hay metricas historicas de rendimiento. | No se encontraron archivos locales con views, impresiones, CTR, retencion, likes, comentarios o suscriptores. | No se puede decidir con datos que tema, duracion, miniatura o short funciona mejor. | Crear export/ingesta desde YouTube Studio o API y guardarla en una carpeta futura de metricas. |
| Solo un proyecto tiene bitacora local de subida con URLs. | `Dinocho_Tiene_Miedo_a_la_Oscuridad/01_documentos/subidas_youtube.md`. | Los otros renders pueden estar listos pero no trazados: no queda claro si se subieron, publicaron o quedaron pendientes. | Replicar `subidas_youtube.md` por proyecto despues de cada upload. |
| Estados de privacidad no equivalen a publicacion real. | Compartir tiene `privacyStatus: public`, pero no hay URL local. Miedo tiene `privacyStatus: private` y URLs locales. | Confusion entre metadata deseada y estado real en YouTube. | Separar columnas "privacidad configurada" y "estado real confirmado". |
| Jardin no conserva audio fuente local. | `video.config.json` define `audioDir`, pero `03_assets/audio` esta vacia; el render existe. | Dificulta re-render, analisis de letra, versiones o correcciones. | Recuperar audio fuente o marcar el render como unico master con audio embebido. |
| Miedo planeaba 3 shorts pero hay 2 configs/renders. | `plan_produccion.md` y `youtube_pack.md` recomiendan 3 shorts; `05_shorts` tiene short 1 y 2. | Queda una oportunidad clara sin producir: "La sombra no era un monstruo". | Crear o descartar explicitamente el short 3. |
| Perder y Jardin no tienen shorts locales. | No existe `05_shorts` en esas carpetas. | Se desaprovechan momentos repetibles: "bien jugado", "vuelvo a intentar", "vuelves, vuelves", "mano al corazon". | Crear shorts derivados con los momentos de herramienta emocional. |
| Compartir tiene varios renders alternativos y el master no esta completamente claro. | `04_render` contiene render base, audio_fix, backup, con_clips y mas_imagenes_transiciones; config apunta al base. | Se puede subir una version vieja por error. | Definir `master_actual` en bitacora antes de subir. |
| Encoding/mojibake en texto de Jardin. | `letra_cancion_sugerida.md` muestra `seÃ±o`. | Puede contaminar prompts, captions o descripciones si se copia. | Corregir antes de exportar letras/subtitulos. |
| Categoria YouTube no esta normalizada. | Compartir usa `categoryId: 27`; otros usan `categoryId: 1`. | Comparacion desigual y posible clasificacion inconsistente. | Definir criterio de categoria por canal: educativo vs entretenimiento/musica. |

## Hipotesis de mejora

1. Videos con herramienta verbal simple y repetible deberian generar mejores shorts. Priorizar "respiro uno, dos, tres", "tu turno, mi turno", "vuelves, vuelves", "bien jugado" y "vuelvo a intentar".
2. La duracion local de 2 a 3:30 minutos puede ser mas facil de completar para niños chicos que un largo de casi 5 minutos. Validar con retencion promedio y porcentaje visto.
3. Los temas con dolor familiar concreto pueden tener mejor busqueda organica: miedo a la oscuridad, adaptacion al jardin, aprender a perder, aprender a compartir.
4. Las miniaturas deben mostrar emocion + solucion en una sola imagen. Ejemplo: miedo/sombra + Papa Dino/luz; jardin/despedida + mano al corazon; compartir/camion + turnos.
5. Crear shorts desde cada render antes de publicar el largo ayuda a probar ganchos y frases centrales.
6. Mantener un adulto que valida sin retar es diferencial de marca. Evitar historias donde el adulto corrige con culpa o donde otro niño queda como villano.

## Metricas historicas

### Datos disponibles localmente

| Dato | Disponible | Fuente |
| --- | --- | --- |
| Titulos, descripciones, tags, categoria, privacidad configurada, madeForKids, idioma | Si | `video.config.json` y `01_documentos/youtube_pack.md`. |
| Duracion de render largo | Si, por archivo local cuando existe | `04_render/*.mp4` medido con ffmpeg local. |
| Duracion de audio fuente | Si para Compartir, Perder y Miedo; Dato faltante para Jardin | `03_assets/audio/*.mp3` medido con ffmpeg local. |
| Duracion de shorts renderizados | Si para Miedo y Compartir | `05_shorts/render/*.mp4` medido con ffmpeg local. |
| Fecha/canal/URLs de subida | Solo Miedo | `Dinocho_Tiene_Miedo_a_la_Oscuridad/01_documentos/subidas_youtube.md`. |
| Estado recomendado de subida | Solo Miedo | `checklist_subida_youtube.md`. |
| Assets por proyecto | Si | Carpetas `03_assets`, `04_render`, `05_shorts`, contact sheets/previews. |
| Scripts de upload | Parcial | `package.json` tiene upload para Miedo y Perder; no se encontraron scripts de upload para Compartir/Jardin. |

### Datos faltantes para pedir o extraer luego

| Dato faltante | Para que sirve | Fuente futura sugerida |
| --- | --- | --- |
| Views por video y short | Medir traccion inicial y evergreen. | YouTube Studio export/API. |
| Impresiones | Separar problema de distribucion vs problema de click. | YouTube Analytics. |
| CTR de miniatura/titulo | Decidir si cambiar miniatura o titulo. | YouTube Analytics. |
| Retencion promedio y curva de retencion | Ver si intro, escenas o duracion fallan. | YouTube Analytics. |
| Tiempo de reproduccion total | Comparar largos vs shorts. | YouTube Analytics. |
| Likes, comentarios, shares, guardados | Medir resonancia familiar/docente. | YouTube Analytics/Studio. |
| Subs ganados por video | Medir aporte al canal. | YouTube Analytics. |
| Fecha/hora real de publicacion | Relacionar rendimiento con calendario. | YouTube Studio o bitacora manual. |
| Estado real actual: publico/privado/no listado | Evitar confundir config local con realidad remota. | YouTube Studio/API. |
| Fuente de trafico y busquedas | Elegir temas y keywords. | YouTube Analytics. |
| Porcentaje visto por edad/dispositivo cuando este disponible | Ajustar duracion, ritmo y formato. | YouTube Analytics. |

## Propuesta de tablero

### Vista 1: Inventario de produccion

Columnas:

| Columna | Tipo | Formula / regla basica |
| --- | --- | --- |
| Proyecto | Texto | Carpeta bajo `Videos/*`. |
| Slug | Texto | `video.config.json.slug`. |
| Titulo | Texto | `video.config.json.title`. |
| Tema emocional | Texto | Resumen del plan de produccion. |
| Personajes | Multi-select | Extraido de plan/prompts/config. |
| Audio fuente | Estado | `Existe` si hay archivo en `03_assets/audio`; si no, `Dato faltante`. |
| Duracion audio | Duracion | ffmpeg sobre audio fuente. |
| Render largo | Estado | `Existe` si existe `output`; si no, `Dato faltante`. |
| Duracion render | Duracion | ffmpeg sobre `output`. |
| Miniatura | Estado | `Existe` si existe path de `thumbnail`. |
| Shorts renderizados | Numero | Conteo de `05_shorts/render/*.mp4`. |
| URL YouTube | URL | Desde bitacora local o `Dato faltante`. |
| Estado real confirmado | Select | `Dato faltante`, `Privado`, `Publico`, `No listado`. No usar solo config. |
| Proximo paso | Select | `Subir`, `Publicar`, `Crear shorts`, `Medir`, `Rehacer master`, `Completo`. |

### Vista 2: Rendimiento historico

Columnas:

| Columna | Tipo | Formula / regla basica |
| --- | --- | --- |
| Video ID | Texto | Extraido de URL `watch?v=`. |
| Fecha publicacion | Fecha | YouTube Studio/API o bitacora manual. |
| Dias publicado | Numero | `HOY() - Fecha publicacion`. |
| Views | Numero | YouTube Analytics. |
| Views por dia | Formula | `Views / max(1, Dias publicado)`. |
| Impresiones | Numero | YouTube Analytics. |
| CTR | Porcentaje | `Views desde impresiones / Impresiones` o valor directo de Analytics. |
| Duracion | Segundos | Render local o API. |
| Retencion promedio % | Porcentaje | `Duracion media vista / Duracion`. |
| Watch time horas | Numero | YouTube Analytics. |
| Subs ganados | Numero | YouTube Analytics. |
| Likes por 1000 views | Formula | `Likes / max(1, Views) * 1000`. |
| Comentarios por 1000 views | Formula | `Comentarios / max(1, Views) * 1000`. |
| Score simple | Formula | `(Views_por_dia normalizado * 0.35) + (CTR * 0.25) + (Retencion_promedio * 0.25) + (Subs_por_1000_views * 0.15)`. |

### Vista 3: Aprendizajes creativos

Columnas:

| Columna | Tipo | Formula / regla basica |
| --- | --- | --- |
| Gancho inicial | Texto | Primera situacion visible en 0:00-0:10. |
| Frase repetible | Texto | Ej. "respiro uno, dos, tres". |
| Herramienta emocional | Select | Respirar, pedir turno, mano al corazon, felicitar, pedir ayuda. |
| Conflicto | Texto | Miedo, enojo, separacion, frustracion. |
| Resolucion | Texto | Como termina el aprendizaje. |
| Momentos para shorts | Multi-select | Timestamps o escenas. |
| Evidencia de performance | Texto | Datos de retencion/CTR cuando existan. |

### Vista 4: Publicacion y control

Columnas:

| Columna | Tipo | Formula / regla basica |
| --- | --- | --- |
| Checklist subida | Checkbox | Existe checklist o se completo manualmente. |
| Dry-run hecho | Checkbox | Registrar antes de subir. |
| Subido | Checkbox | Solo si hay URL/ID. |
| Miniatura subida | Checkbox | Confirmar en bitacora. |
| HD procesado | Checkbox | Confirmacion manual. |
| Shorts clasificados | Checkbox | Confirmar si YouTube los reconoce como Shorts. |
| Notas de riesgo | Texto | Master dudoso, audio faltante, encoding, categoria, etc. |
