# Checklist de subida a YouTube

Canal destino:
PadresenAccion-l3f

Estado recomendado:
Privado al subir, revisar en YouTube Studio y publicar despues.

## Video largo

Archivo:
`../04_render/dinocho_miedo_oscuridad_canvas_efectos.mp4`

Metadata:
`../video.config.json`

Comando de prueba:
`npm run youtube:upload:dinocho:dry`

Comando de subida:
`npm run youtube:upload:dinocho`

## Short 1

Archivo:
`../05_shorts/render/short_01_respira_uno_dos_tres.mp4`

Metadata:
`../05_shorts/short_01.config.json`

Comando de prueba:
`npm run youtube:upload:dinocho:short1:dry`

Comando de subida:
`npm run youtube:upload:dinocho:short1`

## Short 2

Archivo:
`../05_shorts/render/short_02_noche_amiga_final_feliz.mp4`

Metadata:
`../05_shorts/short_02.config.json`

Comando de prueba:
`npm run youtube:upload:dinocho:short2:dry`

Comando de subida:
`npm run youtube:upload:dinocho:short2`

## Antes de subir

- Ejecutar `npm run youtube:auth`.
- Elegir la cuenta/canal `PadresenAccion-l3f`.
- Confirmar que se cree `.secrets/youtube-token.json`.
- Ejecutar los tres dry-run.
- Subir primero el video largo y despues los Shorts.
