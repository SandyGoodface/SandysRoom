# Clima y ropa

App web (PWA) en español que muestra el clima y dice qué ropa ponerse. React + Vite + TypeScript; datos de [Open-Meteo](https://open-meteo.com/), sin clave.

```
npm install
npm run dev     # desarrollo
npm test        # reglas de ropa y pronóstico
npm run build   # compila en ../clima, que es lo que se publica
```

`../clima` es código generado: no se edita a mano. Después de cambiar algo aquí, hay que compilar y subir también esa carpeta.

- `src/ropa.ts`: reglas de ropa según la sensación térmica y lista "No olvides".
- `src/clima.ts`: consulta e interpretación del pronóstico.
- `src/vista.ts`: qué muestra la pantalla según la hora o el día elegido.
- `src/Cielo.tsx`: fondo animado (canvas).
- `src/Prenda.tsx`, `src/Iconos.tsx`: ilustraciones e íconos SVG propios.
- `src/Vidrio.tsx`, `src/estilo.css`: vidrio y animaciones.
