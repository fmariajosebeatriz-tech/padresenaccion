# Manual operativo integral Padres en Accion

Fecha de corte: 2026-06-11.

Este documento centraliza procesos, herramientas, software, editores, reglas de QA e ideas del proyecto. No reemplaza los documentos especializados; funciona como mapa para saber que usamos, para que se usa y donde queda cada cosa.

## Principio de trabajo

- La fuente de verdad tecnica de cada video es `Videos/<Proyecto>/video.config.json`.
- La fuente de verdad creativa vive en `01_documentos/`, `02_prompts/` y `03_assets/`.
- Todo video infantil debe cerrar con seguridad emocional: situacion real, emocion clara, adulto o amigo que valida, herramienta repetible y cierre reparador.
- No publicar ni modificar nada remoto sin orden explicita.
- No inventar metricas. Si falta un dato, escribir `Dato faltante`.
- Antes de subir, confirmar formato, audio, miniatura, metadata, `madeForKids` y cierre.

## Mapa de carpetas

| Carpeta | Uso |
|---|---|
| `Canal/00_coordinacion/` | Manuales, plan maestro, resumen ejecutivo y proximas acciones. |
| `Canal/01_branding/` | Identidad visual/verbal, portada, perfil, assets, outro, endcards y HeyGen. |
| `Canal/02_bitacora/` | Mapa de videos, metricas, aprendizajes, monetizacion y reportes. |
| `Canal/03_skill/` | Skill local del canal y referencias operativas. |
| `Canal/04_dashboard/` | Dashboard local generado del canal. |
| `Canal/05_studio/` | Documentacion del Studio local para editar configs. |
| `Videos/` | Proyectos de videos largos, Shorts, assets, renders y metadata. |
| `Juegos/` | Juegos interactivos de Dinocho y grabaciones de gameplay. |
| `scripts/` | Pipeline local: render, QA, audio, YouTube, thumbnails, branding y compilados. |
| `tools/` | Instalacion y chequeo de software externo recomendado. |
| `presets/` | Presets de video largo, Shorts, audio y QA. |
| `.secrets/` | Credenciales locales. No versionar contenido sensible. |

## Herramientas y software activos

| Herramienta | Tipo | Uso principal | Estado local / evidencia |
|---|---|---|---|
| Node.js | Runtime | Ejecutar scripts del pipeline. | `npm.cmd run tools:check` lo encontro en `C:\Program Files\nodejs\node.exe`. |
| npm | Gestor | Scripts del proyecto. En PowerShell usar `npm.cmd` si `npm.ps1` esta bloqueado. | `package.json`. |
| Git | Versionado | Control de cambios, commit y push. | `git status`, remoto del repo. |
| PowerShell | Shell | Ejecutar herramientas, scripts y chequeos Windows. | `tools/*.ps1`. |
| winget | Instalador | Instalar software recomendado. | Usado por `tools/setup-video-tools.ps1`. |
| FFmpeg | Video/audio | Render, conversion, clips, proxies, loudness y composicion. | Global encontrado y tambien via `ffmpeg-static`. |
| FFprobe | QA tecnico | Duracion, resolucion, fps, audio y metadata. | Global encontrado y tambien via `ffprobe-static`. |
| node-canvas (`canvas`) | Imagen programatica | Placas canvas, thumbnails, contact sheets, endcards, banners y sprites simples. | Dependencia en `package.json` y muchos scripts `generate-*`. |
| Google APIs | YouTube | Auth, upload, thumbnails, playlists, stats, reporting. | Dependencia `googleapis`, scripts `youtube:*`. |
| YouTube Data API | Publicacion/datos | Subir videos, leer metadata y stats basicas. | `scripts/upload-youtube.mjs`, `fetch-youtube-stats.mjs`. |
| YouTube Analytics/Reporting | Metricas | Retencion, CTR, watch time y reportes cuando este disponible. | `scripts/setup-youtube-reporting.mjs`, `Canal/02_bitacora/youtube_api/`. |
| YouTube Studio | Revision remota | Confirmar estado real, HD procesado, Shorts y metricas. | Documentado en checklists y bitacora. |
| OpenAI API | Analisis audio/letra | Transcripcion y alineacion de letras cuando hay `OPENAI_API_KEY`. | `scripts/analyze-audio-lyrics.mjs`. |
| Xenova Transformers | Analisis local | Alternativa local para analisis/transcripcion segun script. | Dependencia `@xenova/transformers`. |
| Suno | Musica IA | Generar canciones infantiles desde prompts. | `02_prompts/suno_prompt*.md`, audios finales. |
| HeyGen | Avatar/video IA | Outro de Dinocho, rostro para avatar y show TV vertical. | `Canal/01_branding/heygen/`, `outro/`, `Videos/Dinocho_Show_TV_Dia_a_Dia/`. |
| PixVerse | Video IA | Clips fuente para Shorts verticales. | Carpetas `05_shorts/pixverse_*`. |
| CapCut Desktop | Editor de acabado | Timeline, capas, transiciones, captions, efectos, audio y export. | Carpeta local encontrada y drafts existentes. |
| CapCut CLI local | Drafts CapCut | Crear/auditar drafts, agregar clips, audio, keyframes, filtros, captions y lint. | `tmp/package/dist/index.js` encontrado. |
| OBS Studio | Captura/grabacion | Grabar pantalla, navegador, CapCut, juegos, audio y pruebas. | Ejecutable encontrado en `C:\Program Files\obs-studio\bin\64bit\obs64.exe`. |
| ImageMagick (`magick`) | Imagen | Procesamiento puntual, sheets o conversiones. | Encontrado en `C:\Program Files\ImageMagick-7.1.2-Q16-HDRI\magick.exe`. |
| yt-dlp | Descarga/referencia | Descargar material permitido o referencias tecnicas cuando corresponda. | Encontrado por `tools:check`. |
| HandBrake / HandBrakeCLI | Transcodificacion | Recompresion manual, conversion o optimizacion. | `handbrakecli` y app HandBrake encontrados. |
| LosslessCut | Corte rapido | Cortes sin re-encode cuando solo hay que recortar. | Instalado via WinGet package. |
| Subtitle Edit | Subtitulos | Revisar SRT/ASS, timings y captions. | Ejecutable encontrado. |
| Kdenlive | Editor alternativo | Edicion manual alternativa si se instala. | Recomendado por setup; no confirmado instalado. |
| Inkscape | Vector | SVG, assets simples, iconos, UI, miniaturas editables. | SVGs en `Videos/Dinocho_Aprende_a_Aprender/03_assets/inkscape/`. |
| Canva | Diseno externo | Miniaturas, placas o material promocional fuera del MP4. | Previsto en brief de juego. No usar plantillas tipo Canva dentro de Shorts. |
| Photoshop | Retoque externo | Composicion por capas y retoque si el conector esta disponible. | Previsto en brief de juego. |
| Picsart | Edicion IA | Remover fondo, mejorar, cambiar fondos o vectorizar cuando convenga. | Previsto en brief de juego. |
| Phaser 3 | Juegos web | Juegos de Dinocho en navegador y gameplay grabable. | `Juegos/*/package.json` con `phaser: 3.90.0`. |
| Chrome / navegador | Prueba y captura | Probar juegos, Studio local y grabaciones. | Flujo de `Juegos/` y `Canal/05_studio/`. |

## Editores por uso

| Editor | Cuando usarlo | Regla |
|---|---|---|
| Padres Studio local | Ajustar metadata, escenas y configs sin editar JSON a mano. | Abrir con `npm.cmd run studio:open`. |
| CapCut | Acabado fino de videos largos, Shorts y drafts por escena. | Preferir pistas separadas por tipo y correr `capcut-cli lint` si hay draft. |
| OBS | Captura de pantalla, juegos, navegador, pruebas de audio o procesos. | Hacer prueba corta de audio/video antes de grabar material final. |
| Inkscape | Limpiar/vectorizar assets simples, iconos, UI y SVG editables. | Mantener assets simples, legibles y sin texto accidental. |
| Subtitle Edit | Corregir captions SRT/ASS. | Revisar canciones manualmente: auto-captions pueden fallar. |
| LosslessCut | Recortes rapidos sin recomprimir. | Usar si solo hay que cortar inicio/final o separar clips. |
| HandBrake | Transcodificar/comprimir material. | No usar para master final sin revisar resolucion, fps y audio. |
| Canva | Piezas externas, miniaturas o promo. | No usar carteles grandes tipo Canva dentro del MP4 de Shorts. |
| Photoshop/Picsart | Retoque o limpieza de imagenes cuando convenga. | Verificar que Dinocho no cambie de identidad visual. |

## Proceso base para un video largo

1. Definir idea en una frase: `Dinocho siente X y aprende Y con ayuda de Z`.
2. Crear carpeta `Videos/<Nombre_Del_Video>/`.
3. Completar `video.config.json` con titulo, descripcion, tags, idioma, `madeForKids`, privacidad, formato, audio, output, miniatura y escenas.
4. Escribir `01_documentos/brief_creativo.md`, letra, plan de produccion, storyboard/timeline y YouTube pack.
5. Crear `02_prompts/suno_prompt.md` para musica y `02_prompts/prompts_imagenes.md` para visuales.
6. Generar o reunir imagenes en `03_assets/imagenes/`.
7. Guardar audio final en `03_assets/audio/`.
8. Guardar miniatura en `03_assets/miniaturas/` y referenciarla desde `video.config.json`.
9. Si hacen falta frases memorables, generar placas en `03_assets/canvas/`.
10. Analizar audio/letra:

```powershell
npm.cmd run audio:analyze -- --project Videos/<Proyecto>
```

11. Ajustar duraciones de escenas con `letra_por_segundo`, `letra_por_intervalos`, SRT o timeline manual.
12. Validar proyecto:

```powershell
npm.cmd run validate:project -- --project Videos/<Proyecto>
```

13. Renderizar:

```powershell
node scripts/render-video.mjs --project Videos/<Proyecto>
```

14. Si corresponde, agregar outro:

```powershell
node scripts/append-channel-outro.mjs --project Videos/<Proyecto>
```

15. Correr QA tecnico y visual:

```powershell
npm.cmd run qa:render -- --project Videos/<Proyecto>
npm.cmd run review:frames -- --project Videos/<Proyecto>
```

16. Revisar completo antes de YouTube: inicio, conflicto, herramienta, resolucion, outro y audio.

## Proceso de imagenes y assets

1. Crear prompts visuales sin texto, sin logos y sin marcas de agua.
2. Mantener estilo: 3D infantil suave, luz calida, personajes redondeados, expresiones claras y entornos seguros.
3. Para cada imagen importante, guardar metadata narrativa: escena, accion, personajes, emocion, props, lugar, texto en pantalla si existe, palabras clave de audio y nota de seguridad.
4. Guardar imagenes base en `03_assets/imagenes/`.
5. Guardar miniaturas en `03_assets/miniaturas/`.
6. Guardar placas/frases en `03_assets/canvas/`.
7. Crear contact sheets para revisar continuidad y elegir masters.
8. Para banderas, letras, numeros, mapas o simbolos exactos, usar assets reales/vectoriales o composicion por capas; no pedir a IA que invente detalles legibles.

Comandos utiles:

```powershell
npm.cmd run assets:canvas:dinocho
npm.cmd run assets:canvas:perder
npm.cmd run branding:assets
npm.cmd run branding:shorts:endcard
npm.cmd run review:frames -- --project Videos/<Proyecto>
```

## Proceso de audio y musica

1. Escribir letra en `01_documentos/`.
2. Crear prompt musical para Suno en `02_prompts/suno_prompt.md`.
3. Generar cancion y guardar el master en `03_assets/audio/`.
4. Verificar que no tenga narracion no deseada, silencios largos ni cortes bruscos.
5. Analizar letra/audio con script local o API.
6. Normalizar volumen si hace falta:

```powershell
npm.cmd run audio:loudness -- --project Videos/<Proyecto>
```

7. No pisar el master original; guardar version normalizada con nombre claro.

## Proceso CapCut

Usar CapCut cuando el video requiere acabado manual, correccion fina, efectos, captions o export editable.

Reglas:

- Separar pistas: escenas, overlays, texto/captions, stickers, efectos, filtros, musica, voz, SFX y outro.
- Preferir clips separados por escena si habra correcciones.
- Usar movimientos suaves: zoom 3-6%, paneo lento, entrada/salida limpia.
- Evitar glitch, shake, flashes, ruido visual fuerte o estetica agresiva.
- Revisar color de Dinocho: verde vivo, panza crema, espinas naranjas.
- Revisar que overlays no tapen ojos, boca, manos, emocion visible ni CTA del outro.
- Si hay draft CapCut local, correr lint antes de entregar.

Comandos CLI utiles:

```powershell
node tmp/package/dist/index.js init <NombreDraft>
node tmp/package/dist/index.js add-video <draft> <archivo> <inicio> <duracion>
node tmp/package/dist/index.js add-audio <draft> <archivo> <inicio> <duracion> --volume 0.94
node tmp/package/dist/index.js transition <draft> <segmento> dissolve --duration 0.45
node tmp/package/dist/index.js keyframe <draft> <segmento> uniform_scale 0s 1
node tmp/package/dist/index.js image-anim <draft> <segmento> --combo pulsing-zooms --combo-duration 7
node tmp/package/dist/index.js import-srt <draft> <archivo.srt>
node tmp/package/dist/index.js lint <draft>
node tmp/package/dist/index.js timeline <draft> -H
```

Drafts locales detectados:

- `Dinocho_Banderas_Mundo_3D_Ref`
- `Dinocho_Ordena_Juguetes_Escenas_CapCut`
- `Dinocho_Ordena_Juguetes_V2_CapCut`
- `Dinocho_Palabras_Magicas_Profesional`
- `Dinocho_Palabras_Magicas_short_01_hola`
- `Dinocho_Palabras_Magicas_short_02_gracias`
- `Dinocho_Palabras_Magicas_short_03_hola_gracias`

## Proceso OBS

Usar OBS para grabar pantalla, navegador, juegos, CapCut, camara, voz o pruebas.

Checklist:

1. Crear escena por objetivo: captura principal, pausa, cierre y pantalla limpia.
2. Agregar fuentes necesarias: Display Capture, Window Capture, Browser Source, Media Source, Image, Text, Video Capture Device, Audio Input/Output Capture.
3. Confirmar formato: 1920x1080 para largos, 1080x1920 para verticales.
4. Revisar que no aparezcan carpetas privadas, notificaciones, chats, claves ni datos personales.
5. Ajustar audio: evitar rojo constante, usar limiter/compresor si hace falta.
6. Hacer una prueba de 20-30 segundos y escucharla antes de producir.
7. Grabar master o material fuente.

## Proceso Shorts

1. Elegir un solo momento: conflicto claro, herramienta concreta, giro emocional o cierre repetible.
2. Mantener duracion ideal de 20 a 45 segundos salvo caso especial.
3. Exportar en 1080x1920, 9:16, 30 fps.
4. No usar Canva, plantillas de Canva, marcas ni rotulos grandes dentro del MP4.
5. No recortar el outro 16:9 de videos largos para Shorts.
6. Usar endcard vertical:

```text
Canal/01_branding/shorts/shorts_endcard_logo_suscribete_1080x1920.png
```

7. Confirmar con `ffprobe` que el archivo final es 9:16.
8. Revisar captura inicial, media y final.
9. Si `Suscribete`, logo o Dinocho quedan cortados, bloquear subida y regenerar.
10. Hacer dry-run de YouTube antes de publicar.

## Proceso branding

Identidad base:

- Marca madre: `Padres en Accion`.
- Universo visible: `Dinocho`.
- Promesa operativa: canciones, cuentos y aventuras para ninos que aprenden jugando.
- Magia del canal: pequenas luces seguras para entender emociones.

Assets:

- Perfil, banner, watermark y previews: `Canal/01_branding/assets_recomendados/`.
- Outro largo recomendado: `Canal/01_branding/outro/outro_dinocho_heygen_aprobado_16x9_suscribete_estrellas_megusta.mp4`.
- Endcard Shorts: `Canal/01_branding/shorts/shorts_endcard_logo_suscribete_1080x1920.png`.
- Referencias HeyGen: `Canal/01_branding/heygen/`.

Comandos:

```powershell
npm.cmd run branding:assets
npm.cmd run branding:heygen-face
npm.cmd run branding:outro
npm.cmd run branding:outro:cta
npm.cmd run branding:shorts:endcard
```

Reglas:

- No tapar cara, ojos, boca ni saludo de Dinocho.
- En contenido made for kids, integrar CTA dentro del MP4; no depender de campanita, comentarios, cards ni end screens.
- Mantener version limpia del outro sin pisarla.

## Proceso de juegos y gameplay

Juegos activos:

- `Juegos/Dinocho_Viaja_Aventura/`: juego Phaser 3 con niveles, banderas, avioneta, modo Auto y grabacion HD.
- `Juegos/Dinocho_Respira_123/`: juego simple de respiracion 1-2-3, en HTML/CSS/JS vanilla segun diseno.

Dinocho Viaja:

```powershell
cd Juegos/Dinocho_Viaja_Aventura
npm.cmd run serve
```

Grabacion HD:

```powershell
cd Juegos/Dinocho_Viaja_Aventura
npm.cmd run record:hd
```

Reglas:

- Gameplay sin castigo fuerte.
- Modo Auto sirve para grabar sin tocar controles.
- Normal 16:9 para videos largos; Shorts 9:16 para recorte vertical.
- Assets IA deben ser infantiles, claros, sin texto, sin logos y sin marcas de agua.
- Para sprites, UI e iconos, limpiar o vectorizar si hace falta con Inkscape/Picsart/Photoshop.

## Proceso YouTube

1. Revisar `video.config.json`.
2. Confirmar metadata: titulo, descripcion, tags, idioma, categoria, privacidad y `madeForKids`.
3. Confirmar miniatura referenciada y archivo existente.
4. Confirmar MP4 final y outro correcto.
5. Ejecutar dry-run:

```powershell
node scripts/upload-youtube.mjs --project Videos/<Proyecto> --dry-run
```

6. Subir solo con orden explicita:

```powershell
node scripts/upload-youtube.mjs --project Videos/<Proyecto>
```

7. Guardar URL en `01_documentos/subidas_youtube.md` o `youtube_upload.md`.
8. Confirmar en YouTube Studio: HD procesado, miniatura, estado real, made for kids y Shorts clasificado.
9. Registrar metricas 24h, 7d y 28d.

Comandos relacionados:

```powershell
npm.cmd run youtube:auth
npm.cmd run youtube:stats
npm.cmd run youtube:stats:analytics
npm.cmd run youtube:thumbnail
npm.cmd run youtube:reporting:setup
```

## QA obligatorio

Tecnico:

- `ffprobe`: duracion, resolucion, fps, audio y formato.
- `qa:render`: silencios, frames negros, datos del archivo.
- `review:frames`: capturas/contact sheet.
- `validate:project`: rutas, config, metadata y assets esperados.
- `capcut-cli lint`: si hay draft CapCut.

Creativo:

- Dinocho conserva identidad: verde, panza crema, espinas naranjas, ojos tiernos.
- La emocion se entiende sin leer.
- El adulto valida antes de corregir.
- La herramienta se ve en accion.
- El ritmo acompana la cancion.
- La miniatura muestra emocion + esperanza.

Seguridad infantil:

- Sin sustos fuertes.
- Sin violencia, castigos, amenazas ni verguenza.
- Sin promesas terapeuticas.
- Sin clickbait emocional.
- Sin llamadas agresivas a suscribirse.
- Sin datos privados en grabaciones.

## Metricas y rutina

Datos minimos por pieza:

- Fecha de publicacion.
- URL y video ID.
- Tipo: largo, short, compilado, gameplay.
- Tema emocional.
- Herramienta repetible.
- Personajes.
- Duracion.
- Miniatura.
- Titulo.
- Hipotesis.
- Vistas 24h, 7d y 28d.
- CTR.
- Retencion promedio y primeros 30 segundos.
- Watch time.
- Subs ganados.
- Fuente de trafico.
- Aprendizaje.
- Proxima accion.

Rutina:

- 24h: revisar vistas, CTR inicial y retencion inicial.
- 7d: decidir si ajustar miniatura/titulo.
- 28d: registrar aprendizaje y decidir secuela, Short o compilado.

Umbrales iniciales:

- CTR menor a 3%: revisar miniatura/titulo.
- Retencion primeros 30s menor a 50%: revisar gancho inicial.
- Retencion promedio menor a 35% en videos cortos: ajustar duracion, ritmo o repeticion.

## Ideas y backlog

### Series principales

| Serie | Enfoque | Ideas |
|---|---|---|
| Buenas noches Dinocho | Dormir, calma y miedo seguro. | Miedo a la oscuridad, ruidos, sombras, rutina de sueno. |
| Dinocho juega y aprende | Convivencia y tolerancia a la frustracion. | Compartir, perder, esperar turno, pedir perdon, ordenar juguetes. |
| Jardin y escuela | Separacion, amigos, maestra y rutinas. | Ir al jardin, primer dia de escuela, compartir en clase. |
| Me cuido y cuido | Habitos familiares. | Cepillarse dientes, dejar pantalla, mascotas, abuelos. |
| Aprender jugando | Curiosidad y aprendizaje. | Aprender a aprender, preguntar por que, equivocarse y volver a intentar. |
| Aventuras del mundo | Cultura, banderas, musica y diversidad. | Banderas, comidas, musica, maravillas naturales, familias del mundo. |
| El tiempo de Dinocho | Tiempo y calendario. | Segundos, minutos, horas, dias, meses, estaciones. |

### Backlog priorizado

| Prioridad | Idea | Herramienta / aprendizaje | Notas |
|---|---|---|---|
| Alta | Dinocho aprende a aprender | Miro, pregunto, pruebo, vuelvo a intentar | Video base para toda la linea educativa. |
| Alta | Dinocho se cepilla los dientes | Rutina simple y juego | Tema buscable y familiar. |
| Alta | Dinocho aprende a esperar | Contar y respirar | Buen Short de herramienta. |
| Alta | Dinocho pide perdon | Reparar sin culpa | Cuidar tono para no avergonzar. |
| Alta | Dinocho deja la pantalla | Transicion amable | Ya hay proyecto avanzado. |
| Alta | Dinocho ordena sus juguetes | Separar por colores | Ya hay draft CapCut y render. |
| Alta | Dinocho escucha un ruido | Mirar, preguntar, respirar | Conectar con miedo seguro. |
| Alta | Dinocho y las banderas del mundo | Colores, formas, respeto | Proyecto avanzado. |
| Media | Dinocho y el reloj magico | Segundos, minutos, horas | Iniciar serie del tiempo. |
| Media | Dinocho y los dias de la semana | Rutina familiar | Va despues del reloj. |
| Media | Dinocho y las cuatro estaciones | Cambios del ano | Va despues de meses. |
| Media | Dinocho cuida a su mascota | Cuidar suave y pedir ayuda | Evitar tratar mascota como juguete. |
| Media | Dinocho visita a sus abuelos | Amor familiar y paciencia | Ya hay proyecto. |
| Media | Dinocho y la musica que nos une | Escuchar ritmos | Muchos Shorts posibles. |
| Media | Dinocho y los sabores del mundo | Curiosidad cultural | Evitar estereotipos. |
| Especial | Dinocho y la ronda de todos | Diversidad y no dejar afuera | Tema delicado; producir con contexto previo. |
| Especial | Dinocho cuida el planeta | Cuidado y asombro | Conviene despues de maravillas naturales. |

### Paquetes de Shorts sugeridos

| Tema | Shorts |
|---|---|
| Aprender a aprender | `Miro y pruebo`, `Pregunto sin miedo`, `Vuelvo a intentar`. |
| Cepillarse dientes | `Arriba y abajo`, `Dos minutos con Dinocho`, `Sonrisa brillante`. |
| Banderas | `Colores de banderas`, `Mi bandera saluda`, `Un mundo de colores`. |
| Tiempo | `Un segundo`, `Un minuto`, `La hora de jugar`. |
| Musica | `Pum pam tambor`, `Escucho tu ritmo`, `Todos hacemos cancion`. |
| Perder | `Bien jugado`, `Vuelvo a intentar`, `Respiro 1 2 3`. |
| Jardin | `Mano al corazon`, `Vuelves vuelves`, `Hola maestra`. |

## Comandos frecuentes

```powershell
npm.cmd run studio:open
npm.cmd run tools:check
npm.cmd run validate:all
npm.cmd run validate:project -- --project Videos/<Proyecto>
npm.cmd run audio:analyze -- --project Videos/<Proyecto>
npm.cmd run audio:analyze:local -- --project Videos/<Proyecto>
npm.cmd run sync:match -- --project Videos/<Proyecto>
npm.cmd run render:dinocho
node scripts/render-video.mjs --project Videos/<Proyecto>
npm.cmd run qa:render -- --project Videos/<Proyecto>
npm.cmd run review:frames -- --project Videos/<Proyecto>
npm.cmd run proxy:create -- --project Videos/<Proyecto>
npm.cmd run audio:loudness -- --project Videos/<Proyecto>
npm.cmd run shorts:generic:dry -- --project Videos/<Proyecto>
npm.cmd run youtube:auth
node scripts/upload-youtube.mjs --project Videos/<Proyecto> --dry-run
```

## Reglas de Git

- No versionar `.secrets/`, tokens, claves ni credenciales.
- Revisar `git status -sb` antes de stage.
- Staging explicito cuando el worktree tenga cambios mezclados.
- Commit corto y descriptivo.
- Push solo despues de revisar diff.
- Si se trabaja desde `main`/`master`, crear rama `codex/<descripcion>` antes de cambios grandes.

## Fuentes locales usadas para este manual

- `README.md`
- `Videos/README.md`
- `package.json`
- `tools/check-video-tools.ps1`
- `tools/setup-video-tools.ps1`
- `Canal/00_coordinacion/*.md`
- `Canal/01_branding/*.md`
- `Canal/02_bitacora/*.md`
- `Canal/03_skill/padresenaccion/`
- `Canal/05_studio/README.md`
- `Juegos/*/README.md`
- `Juegos/*/01_documentos/*.md`
- `Videos/*/video.config.json`
- `Videos/*/01_documentos/`
- `Videos/*/02_prompts/`
