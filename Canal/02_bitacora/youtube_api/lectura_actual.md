# Lectura actual del canal por YouTube API

Fecha de lectura: 2026-05-30.

## Canal

| Dato | Valor |
|---|---:|
| Canal | Padres en accion |
| ID | `UCUTmP0mMT7-rsk_khv_iHyQ` |
| Handle | `@padresenaccion-l3f` |
| Pais | AR |
| Estado | public |
| Made for kids | true |
| Videos leidos | 296 |
| Vistas totales | 219130 |
| Suscriptores | 631 |

## Videos clave recientes

| Video | Estado | Vistas | Likes | Comentarios | URL |
|---|---|---:|---:|---:|---|
| Aprender a Compartir con Dinocho | public | 249 | 5 | 0 | https://www.youtube.com/watch?v=WQ3hkF_LjiU |
| Cuando compartir cuesta #Shorts | public | 2 | 0 | 0 | https://www.youtube.com/watch?v=fITqVZc4xLs |
| Tu turno, mi turno #Shorts | public | 5 | 2 | 0 | https://www.youtube.com/watch?v=490gJ8nRMxs |
| Dinocho Tiene Miedo a la Oscuridad | public | 7 | 0 | 0 | https://www.youtube.com/watch?v=YYj871e9e70 |
| Respira con Dinocho #Shorts | public | 10 | 2 | 0 | https://www.youtube.com/watch?v=jhNBbthpf9U |
| La noche tambien puede ser amiga #Shorts | public | 5 | 0 | 0 | https://www.youtube.com/watch?v=EdHKT1_PqVo |

## Top 10 por vistas del canal

| # | Vistas | Likes | Titulo | URL |
|---:|---:|---:|---|---|
| 1 | 34605 | 55 | Rugidos de Carnivoros | https://www.youtube.com/watch?v=M19uGlcL3cU |
| 2 | 18062 | 18 | El Plesiosaurus Jugueton | https://www.youtube.com/watch?v=-t3jTknjl5g |
| 3 | 10840 | 20 | LOS DINOSAURIOS | https://www.youtube.com/watch?v=lMYHfNHzMZs |
| 4 | 8890 | 26 | Ritual para Dormir | https://www.youtube.com/watch?v=Cx2BFISxwn0 |
| 5 | 8292 | 18 | Colores | https://www.youtube.com/watch?v=MQad607_EC8 |
| 6 | 7548 | 23 | Los Animales de la Granja | https://www.youtube.com/watch?v=6xGchop1XYQ |
| 7 | 5353 | 13 | Hormiguitas Trabajadoras | https://www.youtube.com/watch?v=MJAqM4mTISs |
| 8 | 5120 | 8 | Los numeros | https://www.youtube.com/watch?v=ofFCarannfo |
| 9 | 5001 | 13 | Mis Partes del Cuerpo | https://www.youtube.com/watch?v=vTHPVFYFj_M |
| 10 | 4603 | 8 | Planeta | https://www.youtube.com/watch?v=uJAOkoJogBc |

## Lectura rapida

- El canal ya tiene traccion historica: 219130 vistas y 631 suscriptores.
- Dinosaurios aparece como territorio fuerte: 3 de los 3 videos top son de dinosaurios.
- Dinocho ya tiene historial: 48 videos con `Dinocho` detectados por titulo.
- El mejor Dinocho detectado es `Dinocho y la Hora de Dormir`, con 4590 vistas.
- El nuevo largo de Compartir ya supera a muchos videos Dinocho anteriores: 249 vistas.
- Los shorts nuevos tienen pocas vistas por ahora; hay que medirlos a 24h, 7d y 28d antes de concluir.

## Limite actual

YouTube Data API permitio leer canal y estadisticas basicas por video.

YouTube Analytics API fallo con:

```text
Request had insufficient authentication scopes.
```

Para leer CTR, impresiones, retencion, watch time por dia/video y fuentes de trafico, hay que relanzar OAuth con scope:

```text
https://www.googleapis.com/auth/yt-analytics.readonly
```
