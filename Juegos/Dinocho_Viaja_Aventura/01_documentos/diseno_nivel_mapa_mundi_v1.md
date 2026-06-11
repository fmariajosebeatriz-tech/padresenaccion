# Nivel 2 - Vuelta al Mundo

## Idea

Dinocho sube a una avioneta y recorre un mapa mundi infantil. El mapa se mueve lentamente como si la Tierra girara. Al pasar por cada país del video de banderas, aparece la bandera verificada y Dinocho saluda.

## Objetivo pedagógico

Reforzar la herramienta del video: `miro, pregunto y saludo`. El nivel no busca memorizar ni competir, sino ubicar banderas dentro de una aventura amable por el mundo.

## Países del recorrido

- Argentina
- México
- Brasil
- Canadá
- España
- Japón
- India
- Sudáfrica
- Australia

## Mecánica

- Flechas o `A/D`: mover la avioneta hacia adelante o reducir velocidad.
- Flecha arriba / `W` / `Espacio`: subir.
- Flecha abajo: bajar.
- `1 2 3`: turbo tranquilo de respiración.
- Modo `Auto`: sigue la ruta de países para grabación.

Al acercarse a un país, la bandera se junta con un margen generoso para que sea jugable por niños.

## Visual

La primera versión combina:

- Assets reales de `Dinocho_Viaja_por_el_Mundo_HD_Prueba`.
- Fondos de maravillas de `Dinocho_Maravillas_del_Mundo`.
- Banderas verificadas de `Dinocho_y_las_Banderas_del_Mundo`.
- Mapa panorámico procedural temporal dentro de Phaser.
- Avioneta procedural con Dinocho visible adentro y hélice separada animada.

## Producción IA pendiente

Reemplazar el mapa procedural por un asset IA final sin texto ni banderas, para que las banderas reales sigan como overlays verificados. La avioneta también puede tener versión IA final, pero debe entregarse en capas: cuerpo, hélice y Dinocho/cabina separables o fáciles de superponer.

## Efectos

- Hélice rotando rápido.
- Estela blanca de avioneta.
- Mapa girando por `tilePositionX`.
- Países con aro/pin brillante.
- Pop de bandera al pasar.
- Sonidos de campanitas, viento, turbo y fanfarria.

## Grabación

- Normal 16:9: muestra mapa amplio, ruta y banderas.
- Shorts 9:16: la cámara vertical sigue a Dinocho en avioneta.
