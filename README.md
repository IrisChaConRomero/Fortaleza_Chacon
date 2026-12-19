# Ember Knights · Dragones vs Caballeros (PWA)

Juego táctico de defensa en 3 carriles desarrollado en **TypeScript**, **HTML5 Canvas** y **Vite**, preparado como **Progressive Web App (PWA)** para funcionar de forma fluida en **Apple (iOS Safari / macOS)**, **Android (Chrome)** y escritorio.

## Características

- **Multiplataforma real (iOS + Android + Desktop):** eventos táctiles `pointerdown`, soporte `viewport-fit=cover`, prevención de zoom táctil, `manifest.webmanifest` y Service Worker offline (`/sw.js`).
- **Motor desacoplado en TypeScript (`strict`):** regeneración de maná, 3 tipos de unidad (`Caballero`, `Arquero`, `Dragón`), oleadas progresivas y récord persistido en `localStorage`.
- **Tests y CI:** suite de tests unitarios con **Vitest** y GitHub Actions.

## Instalación y pruebas

```bash
npm install
npm test
npm run build
npm run dev
```
