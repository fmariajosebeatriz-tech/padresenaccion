# Padres Studio

Studio local para revisar proyectos de video sin abrir cada JSON a mano.

## Abrir

```powershell
npm run studio:open
```

URL local:

```text
http://127.0.0.1:4177
```

## Que permite hacer

- Ver todos los proyectos dentro de `Videos/`.
- Editar metadata publica: titulo, descripcion, tags, privacidad, miniatura y output.
- Revisar escenas con miniatura, duracion y notas.
- Guardar `video.config.json` con backup automatico en `tmp/studio_backups/`.
- Copiar comandos de validacion, render, QA, proxies, volumen y subida dry-run.

## Flujo recomendado

1. Abrir `npm run studio:open`.
2. Elegir el proyecto y ajustar escenas/metadata.
3. Guardar config.
4. Ejecutar:

```powershell
npm run validate:project -- --project Videos/Dinocho_Aprende_a_Perder
```

5. Renderizar preview o final.
6. Revisar el render:

```powershell
npm run qa:render -- --project Videos/Dinocho_Aprende_a_Perder
```

7. Crear capturas/contact sheet cuando haya que mirar rapido:

```powershell
npm run review:frames -- --project Videos/Dinocho_Aprende_a_Perder
```

## Herramientas opcionales externas

El proyecto ya trae FFmpeg/FFprobe embebidos para los scripts Node.

Para ver que hay instalado globalmente:

```powershell
npm run tools:check
```

Para instalar el paquete recomendado de edicion cuando lo decidas:

```powershell
npm run tools:setup
```

Ese instalador usa `winget` e incluye FFmpeg, yt-dlp, LosslessCut, Subtitle Edit,
HandBrake, OBS, ImageMagick y Kdenlive.
