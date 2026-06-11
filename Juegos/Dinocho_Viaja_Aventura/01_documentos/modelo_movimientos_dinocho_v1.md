# Modelo de movimientos de Dinocho v1

## Problema

Una imagen PNG completa permite mover a Dinocho por el mapa, pero no permite doblar patas, brazos o cola de forma real. Para que parezca un personaje de videojuego necesitamos separar el movimiento en estados y producir assets animables.

## Estados del personaje

- `idle`: Dinocho respira suave, mira el mundo y espera.
- `run`: patas alternadas, cuerpo con rebote, inclinación según velocidad y polvo suave.
- `jump`: cuerpo estirado, patas recogidas y mirada hacia adelante.
- `fall`: cuerpo más compacto, patas preparadas para aterrizar.
- `land`: pequeño rebote al tocar el piso.
- `boost`: impulso de respiración `1 2 3`, cuerpo inclinado y partículas.
- `collect`: mini celebración al juntar una estrellita.
- `finish`: Dinocho sube a la avioneta.

## Implementación actual

Se agregó un rig procedural 2D dentro de Phaser:

- Pies dibujados por código con colores compatibles con Dinocho.
- Ciclo de carrera basado en velocidad horizontal.
- Pies alternados con `sin/cos` para avance, retroceso y levantamiento.
- Estado de movimiento guardado como `data-motion` para QA.
- Cuerpo con squash/stretch, inclinación, salto, caída y boost.

Esto mejora el gameplay sin esperar nuevos assets, pero es una solución puente.

## Camino canónico recomendado

1. Crear una hoja de sprites transparente de Dinocho en estilo 3D.
2. Mantener proporciones, mochila, colores, ojos y expresión.
3. Dibujar o generar estos ciclos:
   - idle: 4 frames.
   - run: 8 frames.
   - jump: 3 frames.
   - fall: 2 frames.
   - land: 2 frames.
   - boost: 4 frames.
   - collect: 4 frames.
4. Importar el sprite sheet en Phaser.
5. Reemplazar la animación procedural por `this.anims.create`.

## Alternativa profesional

Hacer un rig 2D por piezas:

- Cabeza.
- Cuerpo.
- Brazo izquierdo y derecho.
- Pierna izquierda y derecha.
- Pie izquierdo y derecho.
- Cola.
- Mochila.

Ese rig puede animarse en Spine, DragonBones, Blender Grease Pencil o directamente en Phaser con contenedores y huesos simples.
