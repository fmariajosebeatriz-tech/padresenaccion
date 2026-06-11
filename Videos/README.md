# Estructura de videos

Cada video vive en su propia carpeta dentro de `Videos/`.

```text
Nombre_Del_Video/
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

- `01_documentos`: letra, timeline, shotlist, pack de YouTube y plan.
- `02_prompts`: prompts usados para crear imagenes o piezas creativas.
- `03_assets`: archivos fuente del video.
- `04_render`: MP4 final generado.
- `tmp`: archivos temporales que puede regenerar el pipeline.
