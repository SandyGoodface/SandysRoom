import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

const FIJOS = ['./', 'manifest.webmanifest', 'icono-180.png', 'icono-192.png']

/** Genera sw.js con la lista exacta de archivos de esta compilación. */
function serviceWorker(): Plugin {
  return {
    name: 'service-worker',
    apply: 'build',
    generateBundle(_, bundle) {
      const archivos = [...FIJOS, ...Object.keys(bundle).filter((f) => f !== 'index.html')]
      const plantilla = readFileSync(new URL('./src/sw.js', import.meta.url), 'utf8')
      // Los de src ya llevan hash en el nombre; los fijos se leen para detectar sus cambios.
      const resumen = createHash('sha256').update(plantilla + archivos.join())
      for (const f of ['index.html', ...FIJOS.slice(1).map((x) => 'public/' + x)])
        resumen.update(readFileSync(new URL('./' + f, import.meta.url)))
      const version = resumen.digest('hex').slice(0, 10)
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: plantilla.replace('__VERSION__', version).replace('__ARCHIVOS__', JSON.stringify(archivos)),
      })
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [react(), serviceWorker()],
  // La versión compilada vive en /clima para que GitHub Pages la sirva tal cual.
  build: { outDir: '../clima', emptyOutDir: true, target: 'safari16' },
})
