# Spec — iOS: icono, arranque y guía del iPhone

## Identificación
- **ID:** spec-ios-assets
- **Estado:** en curso (cubierto por la aprobación del usuario del 2026-12-29 para continuar la fase 3/4a; spec padre: `docs/branches/feat/ios-capacitor/spec.md`)
- **Carril:** `fast` + Simulador

## Objetivo
La app instalada se ve como Forma: icono de la marca, pantalla de lanzamiento azul y sin fogonazo blanco en el arranque en frío; y hay una guía para instalarla en el iPhone.

## Requisitos
- RF-1: icono 1024×1024 sin transparencia con el símbolo «A · Cuesta» (`public/favicon.svg`, sin esquinas redondeadas: iOS las aplica).
- RF-2: imágenes de lanzamiento (`Splash.imageset`) azul `#2457ff` con el símbolo centrado.
- RF-3: `backgroundColor: '#2457ff'` en `capacitor.config.ts`.
- RF-4: `docs/ios-iphone.md` con los pasos de la fase 3.

## Criterios
- `npm run verify` en verde; la web no cambia.
- Simulador: arranque azul, sin blanco, y luego la app.

## Fuera de alcance
Icono oscuro/tintado de iOS, plugin de splash con ocultación manual, HealthKit.
