import { useEffect, useRef, useState } from 'react'
import type { Momento, Tipo } from './clima'

export interface Escena { tipo: Tipo; momento: Momento; avance: number }

type Paleta = [arriba: string, medio: string, abajo: string]
type Familia = 'claro' | 'gris' | 'oscuro' | 'nieve'

// Tonos medios u oscuros a propósito: el texto blanco debe leerse siempre.
const PALETAS: Record<Familia, Record<Momento, Paleta>> = {
  claro: {
    amanecer: ['#2f3d80', '#8d4f7c', '#d9805c'],
    dia: ['#1a5ba8', '#2f7bc6', '#5f9fd6'],
    atardecer: ['#2b2a68', '#86396d', '#d56d48'],
    noche: ['#060b22', '#111d4a', '#2b356c'],
  },
  gris: {
    amanecer: ['#3a4260', '#665c7a', '#94767c'],
    dia: ['#465a74', '#5b7089', '#768ba2'],
    atardecer: ['#363a58', '#64516c', '#946b6c'],
    noche: ['#0b101e', '#192236', '#2d374b'],
  },
  oscuro: {
    amanecer: ['#262d42', '#434560', '#5f5668'],
    dia: ['#2a394b', '#40536a', '#566a80'],
    atardecer: ['#25283f', '#443d56', '#64505f'],
    noche: ['#080c17', '#141b2c', '#252e40'],
  },
  nieve: {
    amanecer: ['#46547a', '#75708f', '#a08c9c'],
    dia: ['#4a6482', '#67829f', '#8aa1b8'],
    atardecer: ['#3f4568', '#6e5f80', '#9b7f8d'],
    noche: ['#111a30', '#24304c', '#3f4d6b'],
  },
}

export function paletaDe({ tipo, momento }: Escena): Paleta {
  const familia: Familia =
    tipo === 'despejado' || tipo === 'parcial' ? 'claro' : tipo === 'nieve' ? 'nieve' : tipo === 'lluvia' || tipo === 'tormenta' ? 'oscuro' : 'gris'
  return PALETAS[familia][momento]
}

const TAU = Math.PI * 2
const azar = (a: number, b: number) => a + Math.random() * (b - a)

/** Dibuja una nube suave una sola vez; después solo se mueve la imagen. */
function hacerNube(luz: string, sombra: string): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = 520
  c.height = 260
  const g = c.getContext('2d')!
  const bola = (x: number, y: number, r: number, color: string, alfa: number) => {
    const d = g.createRadialGradient(x, y, 0, x, y, r)
    d.addColorStop(0, `rgba(${color},${alfa})`)
    d.addColorStop(0.5, `rgba(${color},${alfa * 0.6})`)
    d.addColorStop(0.8, `rgba(${color},${alfa * 0.16})`)
    d.addColorStop(1, `rgba(${color},0)`)
    g.fillStyle = d
    g.fillRect(x - r, y - r, r * 2, r * 2)
  }
  // Lomo irregular: varias jorobas de distinta altura sobre una base plana.
  const jorobas = Array.from({ length: 4 }, (_, i) => ({ x: 130 + i * 85 + azar(-20, 20), h: azar(35, 95), a: azar(45, 80) }))
  const altura = (x: number) => Math.max(...jorobas.map((j) => j.h * Math.exp(-(((x - j.x) / j.a) ** 2))))
  for (let i = 0; i < 70; i++) {
    const x = azar(75, 445)
    bola(x, 175 - azar(0, 0.6) * altura(x), azar(28, 54), sombra, 0.34)
  }
  for (let i = 0; i < 130; i++) {
    const x = azar(70, 450)
    const h = altura(x)
    bola(x, 168 - azar(0.35, 1) * h, azar(16, 26) + h * 0.2, luz, 0.36)
  }
  return c
}

/** Cada capa recibe el tiempo (s) y el paso (s) y se dibuja a sí misma. */
type Capa = (t: number, dt: number) => void

function crearCapas(g: CanvasRenderingContext2D, W: number, H: number, e: Escena): Capa[] {
  const { tipo, momento, avance } = e
  const noche = momento === 'noche'
  const capas: Capa[] = []
  const cielo = tipo === 'despejado' || tipo === 'parcial'

  if (cielo && noche) {
    const estrellas = Array.from({ length: 130 }, () => ({
      x: azar(0, W), y: Math.random() ** 1.4 * H, r: azar(0.4, 1.5), v: azar(0.5, 2), f: azar(0, TAU),
    }))
    let fugaz = { x: 0, y: 0, vida: 0 }
    let proxima = 5
    capas.push((t, dt) => {
      g.fillStyle = '#fff'
      for (const s of estrellas) {
        g.globalAlpha = 0.55 + 0.4 * Math.sin(t * s.v + s.f)
        g.beginPath()
        g.arc(s.x, s.y, s.r, 0, TAU)
        g.fill()
      }
      if (t > proxima) {
        fugaz = { x: azar(W * 0.3, W), y: azar(0, H * 0.25), vida: 1 }
        proxima = t + azar(9, 18)
      }
      if (fugaz.vida > 0) {
        fugaz.x -= 420 * dt
        fugaz.y += 170 * dt
        const cola = g.createLinearGradient(fugaz.x, fugaz.y, fugaz.x + 90, fugaz.y - 36)
        cola.addColorStop(0, '#fff')
        cola.addColorStop(1, 'rgba(255,255,255,0)')
        g.globalAlpha = Math.min(1, fugaz.vida * 2)
        g.strokeStyle = cola
        g.lineWidth = 1.6
        g.beginPath()
        g.moveTo(fugaz.x, fugaz.y)
        g.lineTo(fugaz.x + 90, fugaz.y - 36)
        g.stroke()
        fugaz.vida -= dt * 1.1
      }
      g.globalAlpha = 1
    })
    // Luna, a la derecha para no estorbar a la temperatura.
    const lx = W * 0.82
    const ly = H * 0.17
    capas.push((t) => {
      const halo = g.createRadialGradient(lx, ly, 10, lx, ly, 120 + Math.sin(t * 0.5) * 6)
      halo.addColorStop(0, 'rgba(214,218,255,.38)')
      halo.addColorStop(1, 'rgba(214,218,255,0)')
      g.fillStyle = halo
      g.fillRect(lx - 130, ly - 130, 260, 260)
      const cara = g.createLinearGradient(lx - 26, ly - 26, lx + 26, ly + 26)
      cara.addColorStop(0, '#fffdf2')
      cara.addColorStop(1, '#b9bfe6')
      g.fillStyle = cara
      g.beginPath()
      g.arc(lx, ly, 27, 0, TAU)
      g.fill()
      g.fillStyle = 'rgba(120,126,180,.28)'
      for (const [x, y, r] of [[-8, -6, 6], [9, 4, 4.5], [-3, 12, 3.5], [10, -12, 2.5]] as const) {
        g.beginPath()
        g.arc(lx + x, ly + y, r, 0, TAU)
        g.fill()
      }
    })
  }

  if (cielo && !noche) {
    const bajo = momento !== 'dia'
    const x = W * (0.7 + 0.18 * avance)
    const y = H * (0.25 - 0.12 * Math.sin(Math.PI * avance))
    const c = bajo ? '255,186,120' : '255,236,180'
    capas.push((t) => {
      const R = W * 0.75 + Math.sin(t * 0.6) * 12
      const halo = g.createRadialGradient(x, y, 0, x, y, R)
      halo.addColorStop(0, `rgba(${c},.75)`)
      halo.addColorStop(0.12, `rgba(${c},.42)`)
      halo.addColorStop(0.4, `rgba(${c},.12)`)
      halo.addColorStop(1, `rgba(${c},0)`)
      g.fillStyle = halo
      g.fillRect(0, 0, W, y + R)
      // Rayos anchos y muy tenues que giran despacio.
      g.save()
      g.translate(x, y)
      g.rotate(t * 0.035)
      const rayo = g.createRadialGradient(0, 0, 30, 0, 0, W * 0.8)
      rayo.addColorStop(0, `rgba(${c},.2)`)
      rayo.addColorStop(1, `rgba(${c},0)`)
      g.fillStyle = rayo
      for (let i = 0; i < 9; i++) {
        g.rotate(TAU / 9)
        const a = 0.09 + 0.035 * Math.sin(t * 0.4 + i * 2)
        g.beginPath()
        g.moveTo(0, 0)
        g.arc(0, 0, W * 0.8, -a, a)
        g.fill()
      }
      g.restore()
      const disco = g.createRadialGradient(x, y, 0, x, y, 34)
      disco.addColorStop(0, '#fffdf3')
      disco.addColorStop(0.7, bajo ? '#ffd9a0' : '#fff1c2')
      disco.addColorStop(1, `rgba(${c},0)`)
      g.fillStyle = disco
      g.fillRect(x - 34, y - 34, 68, 68)
    })
  }

  const cuantas = { despejado: 0, parcial: 4, nublado: 9, niebla: 3, lluvia: 8, nieve: 6, tormenta: 10 }[tipo]
  if (cuantas) {
    const [luz, sombra] = noche
      ? ['96,112,152', '30,40,70']
      : tipo === 'tormenta' || tipo === 'lluvia'
        ? ['140,156,178', '40,52,72']
        : momento === 'dia'
          ? ['224,234,248', '120,142,174']
          : ['255,214,196', '128,92,128']
    const moldes = [hacerNube(luz, sombra), hacerNube(luz, sombra), hacerNube(luz, sombra)]
    const nubes = Array.from({ length: cuantas }, (_, i) => {
      const escala = azar(0.7, 1.5)
      return { img: moldes[i % 3]!, x: (i / cuantas) * (W + 500) - 400, y: azar(-0.08, 0.5) * H, w: 420 * escala, h: 210 * escala, v: azar(4, 11), a: azar(0.38, 0.64) }
    })
    capas.push((_, dt) => {
      for (const n of nubes) {
        n.x += n.v * dt
        if (n.x > W + 20) n.x = -n.w - 20
        g.globalAlpha = n.a
        g.drawImage(n.img, n.x, n.y, n.w, n.h)
      }
      g.globalAlpha = 1
    })
  }

  if (tipo === 'niebla') {
    const bandas = Array.from({ length: 6 }, (_, i) => ({ y: H * (0.1 + i * 0.16), v: azar(0.08, 0.18), f: azar(0, TAU) }))
    capas.push((t) => {
      for (const b of bandas) {
        const y = b.y + Math.sin(t * b.v + b.f) * 24
        const x = W / 2 + Math.cos(t * b.v + b.f) * W * 0.3
        g.save()
        g.translate(x, y)
        g.scale(1, 0.16)
        const d = g.createRadialGradient(0, 0, 0, 0, 0, W)
        d.addColorStop(0, `rgba(226,234,244,${noche ? 0.14 : 0.3})`)
        d.addColorStop(1, 'rgba(226,234,244,0)')
        g.fillStyle = d
        g.fillRect(-W, -W, W * 2, W * 2)
        g.restore()
      }
    })
  }

  if (tipo === 'lluvia' || tipo === 'tormenta') {
    for (const [n, largo, vel, ancho, alfa] of [[60, 13, 620, 0.9, 0.3], [42, 24, 980, 1.5, 0.45]] as const) {
      const gotas = Array.from({ length: n }, () => ({ x: azar(0, W * 1.2), y: azar(-H, H) }))
      capas.push((_, dt) => {
        g.strokeStyle = `rgba(205,228,255,${alfa})`
        g.lineWidth = ancho
        g.lineCap = 'round'
        g.beginPath()
        for (const p of gotas) {
          p.y += vel * dt
          p.x -= vel * 0.14 * dt
          if (p.y > H) { p.y = -largo - azar(0, 80); p.x = azar(0, W * 1.2) }
          g.moveTo(p.x, p.y)
          g.lineTo(p.x + largo * 0.14, p.y - largo)
        }
        g.stroke()
      })
    }
  }

  if (tipo === 'nieve') {
    const copos = Array.from({ length: 85 }, () => ({ x: azar(0, W), y: azar(0, H), r: azar(1, 3.6), f: azar(0, TAU) }))
    capas.push((t, dt) => {
      g.fillStyle = 'rgba(255,255,255,.82)'
      g.beginPath()
      for (const c of copos) {
        c.y += (16 + c.r * 16) * dt
        if (c.y > H + 5) { c.y = -5; c.x = azar(0, W) }
        const x = c.x + Math.sin(t * 0.7 + c.f) * 14
        g.moveTo(x + c.r, c.y)
        g.arc(x, c.y, c.r, 0, TAU)
      }
      g.fill()
    })
  }

  if (tipo === 'tormenta') {
    let rayo: [number, number][] = []
    let vida = 0
    let proximo = 2.5
    capas.push((t, dt) => {
      if (t > proximo) {
        // Pocos destellos, suaves y muy espaciados: nada de parpadeo rápido.
        proximo = t + azar(6, 12)
        vida = 1
        let x = azar(W * 0.55, W * 0.95)
        rayo = [[x, 0]]
        for (let y = 0; y < H * 0.42; ) rayo.push([(x += azar(-22, 18)), (y += azar(14, 34))])
      }
      if (vida <= 0) return
      g.fillStyle = `rgba(200,212,255,${0.2 * vida})`
      g.fillRect(0, 0, W, H)
      g.lineJoin = 'round'
      for (const [ancho, alfa] of [[9, 0.18], [2.2, 0.95]] as const) {
        g.strokeStyle = `rgba(232,236,255,${alfa * vida})`
        g.lineWidth = ancho
        g.beginPath()
        rayo.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
        g.stroke()
      }
      vida -= dt * 1.7
    })
  }
  return capas
}

export function Cielo({ escena }: { escena: Escena }) {
  const lienzo = useRef<HTMLCanvasElement>(null)
  const { tipo, momento } = escena
  // El sol avanza en pasos para no reconstruir la escena cada minuto.
  const avance = Math.round(escena.avance * 20) / 20
  const [a, b, c] = paletaDe(escena)
  // El cielo nuevo aparece sobre el anterior, que se queda debajo hasta que termina el fundido.
  const degradado = `linear-gradient(${a}, ${b} 52%, ${c})`
  const [debajo, setDebajo] = useState(degradado)
  useEffect(() => {
    const fin = setTimeout(() => setDebajo(degradado), 900)
    return () => clearTimeout(fin)
  }, [degradado])

  useEffect(() => {
    const el = lienzo.current!
    const g = el.getContext('2d')!
    const quieto = matchMedia('(prefers-reduced-motion: reduce)')
    let capas: Capa[] = []
    let W = 0
    let H = 0
    let cuadro = 0
    let antes = 0
    let t = 0
    const cadencia = tipo === 'lluvia' || tipo === 'tormenta' || tipo === 'nieve' ? 0 : 1 / 32

    const pintar = (dt: number) => {
      g.clearRect(0, 0, W, H)
      for (const capa of capas) capa(t, dt)
    }
    const ciclo = (ms: number) => {
      cuadro = requestAnimationFrame(ciclo)
      const dt = ms / 1000 - antes
      if (dt < cadencia) return
      antes = ms / 1000
      const paso = Math.min(dt, 0.05)
      t += paso
      pintar(paso)
    }
    const iniciar = () => {
      cancelAnimationFrame(cuadro)
      const escala = Math.min(devicePixelRatio || 1, 2)
      W = el.clientWidth
      H = el.clientHeight
      el.width = W * escala
      el.height = H * escala
      g.setTransform(escala, 0, 0, escala, 0, 0)
      capas = crearCapas(g, W, H, { tipo, momento, avance })
      // "Reducir movimiento": un solo cuadro fijo.
      if (quieto.matches) pintar(0)
      else cuadro = requestAnimationFrame(ciclo)
    }
    iniciar()
    const observador = new ResizeObserver(() => {
      if (el.clientWidth !== W || el.clientHeight !== H) iniciar()
    })
    observador.observe(el)
    quieto.addEventListener('change', iniciar)
    return () => {
      cancelAnimationFrame(cuadro)
      observador.disconnect()
      quieto.removeEventListener('change', iniciar)
    }
  }, [tipo, momento, avance])

  useEffect(() => {
    document.documentElement.style.setProperty('--cielo', a)
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', a)
  }, [a])

  return (
    <>
    <div className="cielo" style={{ background: debajo }} aria-hidden="true">
      <canvas ref={lienzo} key={`${tipo}-${momento}`} style={{ background: degradado }} />
    </div>
    {/* Safari toma de aquí el color de su barra inferior. */}
    <div className="pie-cielo" style={{ backgroundColor: c }} aria-hidden="true" />
    </>
  )
}
