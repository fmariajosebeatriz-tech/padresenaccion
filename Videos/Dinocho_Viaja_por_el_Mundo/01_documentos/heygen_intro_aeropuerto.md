# HeyGen intro - Dinocho en el aeropuerto

## Objetivo

Crear un clip breve con el mismo avatar aprobado de Dinocho para abrir `Dinocho viaja por el mundo`.

## Estado local

- Avatar aprobado: Dinocho del outro del canal.
- Fuente local: `D:\Proyectos\Padresenaccion\Canal\01_branding\outro\outro_dinocho_heygen_aprobado_16x9.mp4`
- HeyGen video ID aprobado: `db081f77daa04770b84d046969c908a3`
- HeyGen avatar look ID aprobado: `67f73155b3464fc9834130ad3f0094b0`
- Resolución recomendada: `720p` o `1080p`
- Formato: `16:9`

## Guion principal

```text
¡Síganme a esta gran aventura viajera!
```

## Variante un poco más cálida

```text
¡Hola, amigos! Síganme a esta gran aventura viajera.
```

## Variante con conexión al video

```text
¡Hola, amigos! Soy Dinocho. Síganme a esta gran aventura viajera.
```

## Dirección visual

Dinocho en un aeropuerto infantil, luminoso y seguro. Ventanales grandes, aviones suaves al fondo, valijas coloridas, señales sin texto legible, tono de viaje alegre. Dinocho saluda a cámara y señala hacia adelante como invitando a empezar la aventura.

## Payload sugerido para HeyGen

```json
{
  "avatarId": "67f73155b3464fc9834130ad3f0094b0",
  "title": "Dinocho intro aeropuerto - gran aventura viajera",
  "script": "¡Hola, amigos! Soy Dinocho. Síganme a esta gran aventura viajera.",
  "aspectRatio": "16:9",
  "resolution": "720p",
  "outputFormat": "mp4",
  "expressiveness": "high",
  "motionPrompt": "Dinocho smiles warmly, waves to the camera, then gestures forward inviting children to follow him on a travel adventure. Bright child-friendly airport terminal mood.",
  "removeBackground": true
}
```

## Flujo recomendado

1. Confirmar créditos en HeyGen.
2. Generar clip con fondo removido o fondo neutro.
3. Componer localmente sobre un aeropuerto infantil 16:9.
4. Guardar master en `Videos/Dinocho_Viaja_por_el_Mundo/03_assets/heygen/`.
5. Usarlo como apertura antes del mapa mágico.

## Intento HeyGen 2026-06-07

Se intentó crear el clip corto en 720p con el avatar aprobado.

```text
video_id: 8ab4608bcb75498fafbf7f7a3570e283
status: failed
failure_code: AVATAR_IV_VIDEO_GENERATION_DURATION_LIMIT_REACHED
failure_message: You've reached your Avatar IV monthly limit
```

Conclusión: el avatar está disponible, pero la cuenta free alcanzó el límite mensual de generación Avatar IV. No conviene insistir hasta que el límite se resetee o se cambie de plan.

Plan alternativo: crear apertura local con Dinocho canónico, fondo de aeropuerto infantil y voz/TTS separada.

## Nota de seguridad infantil

Evitar apuros, multitudes densas, controles de seguridad realistas, miedo a perderse o aviones demasiado grandes/intimidantes. La escena debe sentirse como aventura guiada, no como aeropuerto adulto.
