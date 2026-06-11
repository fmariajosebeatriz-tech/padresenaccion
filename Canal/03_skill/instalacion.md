# Instalacion local de la skill Padres en Accion

## Origen y destino

- Origen preparado: `C:\Users\user\Documents\Proyectos\Padresenaccion\Canal\03_skill\padresenaccion`
- Destino local: `C:\Users\user\.codex\skills\padresenaccion`

## Copiar

Desde PowerShell:

```powershell
$src = 'C:\Users\user\Documents\Proyectos\Padresenaccion\Canal\03_skill\padresenaccion'
$dst = 'C:\Users\user\.codex\skills\padresenaccion'
New-Item -ItemType Directory -Force (Split-Path $dst) | Out-Null
$backup = "$dst.backup-$(Get-Date -Format yyyyMMdd-HHmmss)"
if (Test-Path $dst) { Move-Item -LiteralPath $dst -Destination $backup }
Copy-Item -Recurse -Force $src $dst
```

## Validar estructura

```powershell
Test-Path 'C:\Users\user\.codex\skills\padresenaccion\SKILL.md'
Test-Path 'C:\Users\user\.codex\skills\padresenaccion\references\branding.md'
Test-Path 'C:\Users\user\.codex\skills\padresenaccion\references\flujo_video.md'
Test-Path 'C:\Users\user\.codex\skills\padresenaccion\references\personajes.md'
Test-Path 'C:\Users\user\.codex\skills\padresenaccion\references\youtube_checklist.md'
Test-Path 'C:\Users\user\.codex\skills\padresenaccion\agents\openai.yaml'
```

Todos los comandos deben devolver `True`.

## Validar frontmatter

Revisar que `SKILL.md` empiece exactamente con:

```yaml
---
name: padresenaccion
description: "Usar para trabajar videos del canal Padres en Accion: Dinocho, canciones infantiles, YouTube, miniaturas, personajes, branding, prompts visuales, sincronizar letra/audio con imagenes, timing de canciones, shorts y QA infantil seguro."
---
```

Si Python esta disponible, correr tambien:

```powershell
python C:\Users\user\.codex\skills\.system\skill-creator\scripts\quick_validate.py C:\Users\user\.codex\skills\padresenaccion
```

## Validar activacion en una sesion nueva

Pedir una tarea que dispare la skill, por ejemplo:

```text
Usa la skill padresenaccion para revisar el YouTube pack y la miniatura de un nuevo video de Dinocho.
```

La sesion deberia cargar `padresenaccion` y, segun la tarea, leer solo las referencias necesarias.

## Pendiente de integrar

- Instalar globalmente solo cuando el coordinador lo ordene.
- Actualizar referencias luego de recibir branding, matriz de personajes y aprendizajes de metricas.
