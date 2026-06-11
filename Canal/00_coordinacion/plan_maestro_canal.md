# Plan maestro del canal Padres en Accion

## Objetivo

Construir un sistema operativo del canal para dejar de trabajar video por video y pasar a gestionar marca, produccion, personajes, metricas y aprendizaje acumulado.

## Frentes activos

### Frente 1 - Branding e identidad

Responsable paralelo: agente Lorentz.

Carpeta de trabajo: `Canal/01_branding/`

Entregables:
- `branding_estrategia.md`
- `plan_crecimiento.md`

Debe resolver:
- Identidad actual del canal.
- Propuesta de posicionamiento.
- Tono y lenguaje.
- Misticismo infantil seguro.
- Lineamientos para portada, perfil y miniaturas.
- Plan de crecimiento 30/60/90 dias y 6/12 meses.
- Metricas y objetivos para contrastar accion operativa.

### Frente 2 - Bitacora, videos y personajes

Responsable paralelo: agente Erdos.

Carpeta de trabajo: `Canal/02_bitacora/`

Entregables:
- `mapa_videos.md`
- `aprendizajes_metricas.md`
- `matriz_personajes.md`

Debe resolver:
- Inventario de videos existentes.
- Estado de cada proyecto.
- Temas emocionales trabajados.
- Links, shorts y metadata disponibles localmente.
- Que hicimos bien y que debe mejorar.
- Matriz de identidad de personajes.
- Datos faltantes para metricas historicas.

### Frente 3 - Skill Padres en Accion

Responsable paralelo: agente Schrodinger.

Carpeta de trabajo: `Canal/03_skill/`

Entregables:
- `Canal/03_skill/padresenaccion/SKILL.md`
- `Canal/03_skill/padresenaccion/references/flujo_video.md`
- `Canal/03_skill/padresenaccion/references/personajes.md`
- `Canal/03_skill/padresenaccion/references/youtube_checklist.md`
- `Canal/03_skill/instalacion.md`

Debe resolver:
- Convertir la forma de trabajar del canal en una skill reusable.
- Dejar pendiente de integrar los aprendizajes de branding y personajes.
- Preparar instalacion local en `C:\Users\user\.codex\skills\padresenaccion`.

## Reglas de trabajo

- No publicar ni modificar nada remoto sin una orden explicita.
- Guardar primero todo dentro del proyecto.
- Separar datos reales, hipotesis y datos faltantes.
- No inventar metricas historicas: si no estan disponibles, marcar como `Dato faltante`.
- Mantener consistencia infantil: alegria, ternura, aprendizaje emocional y seguridad.
- Evitar cambios cruzados: cada frente escribe solo en su carpeta.

## Fuentes locales iniciales

- `README.md`
- `Videos/README.md`
- `Videos/*/video.config.json`
- `Videos/*/01_documentos/`
- `Videos/*/02_prompts/`
- `Videos/*/03_assets/miniaturas/`
- `scripts/`
- `package.json`

## Metricas a recopilar

### Disponibles desde YouTube Data API

- Titulo
- Descripcion
- Tags
- Estado publico/privado
- Fecha de publicacion
- Miniatura
- Duracion
- Vistas
- Likes
- Comentarios disponibles o desactivados
- Made for kids

### Requieren YouTube Analytics o export manual

- Retencion de audiencia
- CTR de miniaturas
- Impresiones
- Fuentes de trafico
- Nuevos suscriptores por video
- Tiempo de reproduccion
- Comparativa de shorts contra videos largos

## Tablero operativo sugerido

Columnas:
- Fecha
- Video
- Tema emocional
- Personajes
- Estado
- Duracion
- Tipo: largo/short
- Objetivo del video
- Hipotesis de crecimiento
- Vistas 24h
- Vistas 7d
- Vistas 28d
- Retencion promedio
- CTR
- Nuevos suscriptores
- Aprendizaje
- Proxima accion

## Secuencia de integracion

1. Recibir salidas de los tres agentes.
2. Unificar branding y matriz de personajes.
3. Convertir decisiones estables en referencias de la skill.
4. Instalar skill localmente.
5. Validar que la skill pueda orientar un nuevo video sin perder identidad.
6. Crear tablero de metricas del canal.
7. Ejecutar auditoria periodica por cada nuevo video publicado.

## Definicion de terminado

- Existe estrategia de branding accionable.
- Existe bitacora de videos y matriz de personajes.
- Existe skill local preparada e instalada.
- Existe checklist operativo para nuevos videos.
- Existen metricas objetivo para 30/60/90 dias.
- Queda lista una lista concreta de datos faltantes para completar con YouTube Analytics.
