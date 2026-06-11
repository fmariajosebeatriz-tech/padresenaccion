# Padres en Accion - entorno de videos

Este entorno arma videos a partir de imagenes, una cancion y los metadatos de YouTube.

## Flujo rapido

0. Abrir el Studio local para revisar y editar configs:

```powershell
npm run studio:open
```

Luego entrar a:

```text
http://127.0.0.1:4177
```

1. Poner la cancion final en:

```text
Videos/Dinocho_Tiene_Miedo_a_la_Oscuridad/03_assets/audio/
```

2. Renderizar el video:

```powershell
npm run render:dinocho
```

El render aplica movimiento suave de camara, fundidos entre imagenes y transiciones canvas con frases cortas de la cancion.

Para regenerar las transiciones canvas:

```powershell
npm run assets:canvas:dinocho
```

Para validar todos los proyectos antes de renderizar:

```powershell
npm run validate:all
```

Para revisar un render con capturas, resolucion, audio, silencios y frames negros:

```powershell
npm run qa:render -- --project Videos/Dinocho_Aprende_a_Perder
```

Para crear una hoja de contacto de un video final:

```powershell
npm run review:frames -- --project Videos/Dinocho_Aprende_a_Perder
```

Para generar un proxy liviano y editar mas comodo:

```powershell
npm run proxy:create -- --project Videos/Dinocho_Aprende_a_Perder
```

Para normalizar volumen para YouTube sin pisar el master:

```powershell
npm run audio:loudness -- --project Videos/Dinocho_Aprende_a_Perder
```

Para crear Shorts desde una config generica:

```powershell
npm run shorts:generic:dry -- --project Videos/Dinocho_Aprende_a_Perder
```

Para analizar la letra cantada con tiempos por segundo:

```powershell
npm run audio:analyze -- --project Videos/Dinocho_Aprende_a_Perder
```

El script guarda `letra_por_segundo`, `letra_por_intervalos` y `transcripcion.srt` en `01_documentos/audio_analysis/`. Requiere `OPENAI_API_KEY` en `.env` o como variable de entorno.

3. Autorizar YouTube una sola vez:

```powershell
npm run youtube:auth
```

4. Revisar que la subida usara los metadatos correctos:

```powershell
npm run youtube:upload:dinocho:dry
```

5. Subir el video como privado:

```powershell
npm run youtube:upload:dinocho
```

## Archivos clave

- `presets/`: presets para videos largos, Shorts, audio y QA.
- `tools/check-video-tools.ps1`: chequea herramientas externas opcionales.
- `tools/setup-video-tools.ps1`: instala herramientas de video recomendadas con winget cuando quieras hacerlo.
- `Canal/05_studio/`: guia del Studio local y flujo de edicion.
- `Videos/Dinocho_Tiene_Miedo_a_la_Oscuridad/video.config.json`: escenas, duraciones, titulo, descripcion, tags y privacidad.
- `Videos/Dinocho_Tiene_Miedo_a_la_Oscuridad/01_documentos/`: letras, timeline, pack de YouTube y plan.
- `Videos/Dinocho_Tiene_Miedo_a_la_Oscuridad/02_prompts/`: prompts usados para generar assets.
- `Videos/Dinocho_Tiene_Miedo_a_la_Oscuridad/03_assets/audio/`: carpeta para la cancion final.
- `Videos/Dinocho_Tiene_Miedo_a_la_Oscuridad/03_assets/imagenes/`: imagenes del video.
- `Videos/Dinocho_Tiene_Miedo_a_la_Oscuridad/03_assets/miniaturas/`: miniaturas.
- `Videos/Dinocho_Tiene_Miedo_a_la_Oscuridad/04_render/`: salida del video renderizado.
- `.secrets/youtube-token.json`: token local de YouTube, generado por `npm run youtube:auth`.

El archivo `client_secret...json` puede quedarse en Downloads. No hace falta guardarlo en este proyecto.
