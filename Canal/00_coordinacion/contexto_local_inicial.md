# Contexto local inicial

Este archivo registra lo que ya se ve en el proyecto antes de integrar los informes de los agentes.

## Videos detectados

| Carpeta | Titulo local | Tema | Estado local | Made for kids | Notas |
|---|---|---|---|---|---|
| `Videos/Dinocho_Tiene_Miedo_a_la_Oscuridad` | Dinocho Tiene Miedo a la Oscuridad | Miedo nocturno, calma, pedir ayuda | private | true | Tiene mas escenas y enfoque de noche magica segura. |
| `Videos/Dinocho_Aprende_a_Compartir` | Aprender a Compartir con Dinocho | Turnos, compartir, esperar, amistad | public | true | Fue optimizado y subido con video largo y shorts. |
| `Videos/Dinocho_Va_al_Jardin` | Dinocho Va al Jardin | Adaptacion escolar, despedida, reencuentro | private | true | Enfoque en rutina emocional: abrazo, beso, mano al corazon. |
| `Videos/Dinocho_Aprende_a_Perder` | Dinocho Aprende a Perder | Frustracion, perder, respirar, volver a intentar | private | true | Se corrigio timing manual para alinear imagenes con letra. |

## Videos publicados en esta sesion

Estos datos vienen del trabajo reciente de subida y deben verificarse luego contra YouTube:

| Tipo | Video | URL |
|---|---|---|
| Largo | Dinocho Aprende a Compartir | `https://www.youtube.com/watch?v=WQ3hkF_LjiU` |
| Short | Compartir - Short 1 | `https://www.youtube.com/watch?v=fITqVZc4xLs` |
| Short | Compartir - Short 2 | `https://www.youtube.com/watch?v=490gJ8nRMxs` |

## Patron editorial que ya emerge

- Canciones infantiles en espanol latino.
- Personaje central: Dinocho.
- Problema emocional real y cotidiano.
- Adulto contenedor: Papa Dino, mama/papa o maestra segun contexto.
- Herramienta repetible: respirar, nombrar emocion, pedir ayuda, volver a intentar.
- Cierre feliz y reparador.
- Contenido marcado como made for kids, por lo que comentarios y notificaciones pueden quedar limitados.

## Personajes detectados

| Personaje | Rol observado | Aparece en |
|---|---|---|
| Dinocho | Protagonista infantil, aprende una habilidad emocional. | Todos los proyectos. |
| Numa | Amiga/pares de juego, activa conflicto sin ser villana. | Compartir, Perder. |
| Papa Dino | Adulto contenedor y traductor emocional. | Miedo, Compartir, Perder. |
| Mama/Papa | Figura de apego para despedida escolar. | Jardin. |
| Maestra | Figura de seguridad en el jardin. | Jardin. |

## Herramientas operativas ya creadas

- Render de videos desde `video.config.json`.
- Subida a YouTube con `scripts/upload-youtube.mjs`.
- Autorizacion YouTube con `scripts/youtube-auth.mjs`.
- Generacion de canvas emocionales.
- Hoja de contacto de imagenes.
- Analisis de audio/letra por segundo con `scripts/analyze-audio-lyrics.mjs`.

## Riesgos actuales

- La identidad de personajes puede variar entre prompts si no se fija una matriz visual y emocional.
- Los tiempos de imagen pueden quedar desfasados si `fitScenesToAudio` estira escenas sin revisar letra.
- Las metricas historicas todavia no estan centralizadas.
- YouTube made for kids limita comentarios y notificaciones; esto debe contemplarse en estrategia de crecimiento.
- La marca todavia no tiene lineamientos formales de portada, perfil, miniaturas y promesa del canal.

## Prioridades inmediatas

1. Consolidar identidad del canal.
2. Consolidar matriz de personajes.
3. Instalar skill `padresenaccion`.
4. Crear tablero de metricas.
5. Usar analisis de audio antes de renderizar nuevos videos.
