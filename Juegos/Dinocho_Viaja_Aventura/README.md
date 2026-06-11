# Dinocho Viaja - Aventura

Juego arcade en navegador hecho con Phaser 3.

## Controles

- Flechas o `A` / `D`: mover a Dinocho.
- `Espacio` o `W`: saltar.
- `1`, `2`, `3`: impulso de respiración.
- Botón `Auto` o tecla `T`: Dinocho juega solo para grabar.
- Botón `Normal 16:9` / `Shorts 9:16`: cambia el formato de grabación.
- Botón `Grabar HD` o tecla `G`: empieza/detiene una grabación.
- `R`: reiniciar.

## Objetivo

El juego tiene niveles:

- Nivel 1: Dinocho junta las banderas verificadas del video `Dinocho y las Banderas del Mundo`.
- Nivel 2: Dinocho vuela en avioneta por un mapa mundi, saluda cada país y ve sus banderas.
- Nivel 3: Dinocho saluda a los personajes del universo.
- Nivel 4: Dinocho junta estrellas viajeras.

Al completar cada nivel, Dinocho sube a la avioneta y pasa al siguiente.

## Ejecutar

```powershell
cd D:\Proyectos\Padresenaccion\Juegos\Dinocho_Viaja_Aventura
node server.mjs
```

Luego abrir la URL local que muestra la consola.

Para probar un nivel directo:

```text
http://127.0.0.1:4333/?level=2
```

## Grabaciones HD

El modo normal genera video horizontal `1920x1080`. El modo Shorts genera video vertical `1080x1920` con un recorte que sigue a Dinocho.

Los videos `.webm` o `.mp4` se guardan en:

```powershell
D:\Proyectos\Padresenaccion\Juegos\Dinocho_Viaja_Aventura\recordings
```
