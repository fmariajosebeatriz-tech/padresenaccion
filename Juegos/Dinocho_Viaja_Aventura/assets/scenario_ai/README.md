# Dinocho Viaja - Escenarios IA v1

Paquete de 10 imagenes generadas con IA para enriquecer el escenario del juego.

## Uso en el juego

El juego carga las versiones suavizadas desde:

- `soft/01_airport_runway_soft.png`
- `soft/02_cloud_sky_soft.png`
- `soft/03_waterfall_valley_soft.png`
- `soft/04_desert_canyon_soft.png`
- `soft/05_mountain_meadow_soft.png`
- `soft/06_great_wall_hills_soft.png`
- `soft/07_jungle_temple_soft.png`
- `soft/08_andes_terraces_soft.png`
- `soft/09_sandstone_doorway_soft.png`
- `soft/10_coral_lagoon_soft.png`

Las versiones sin suavizado quedan en `slices/` y el sheet original queda como `scenario_sheet_ai_v1.png`.

## Prompt base

Asset sheet HD con exactamente 10 paneles 16:9 para un juego infantil 2D de Dinocho Viaja, estilo animacion 3D amigable, colores vivos pero suaves, sin texto, sin logos, sin marcas de agua y sin personajes. Escenas: aeropuerto, cielo con avioneta, cascada tropical, canon desierto, montanas, muralla en colinas, templo en jungla, terrazas andinas, puerta de arenisca y arrecife.

## Notas de integracion

- Cada imagen final se recorto a `1280x720`.
- Las versiones `soft` tienen bordes transparentes para mezclarse con el fondo del nivel.
- `game.js` las distribuye durante el recorrido como capas ambientales detras del gameplay.
