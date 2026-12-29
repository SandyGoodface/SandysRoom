import { useId, type ReactNode } from 'react'
import type { PrendaId } from './ropa'

// Ilustraciones originales en un lienzo de 100 × 100.
const MANGA_LARGA =
  'M37 15 L23 21 Q15 25 13 35 L6 74 Q12 78 19 77 L27 48 L26 86 Q50 91 74 86 L73 48 L81 77 Q88 78 94 74 L87 35 Q85 25 77 21 L63 15 Q50 25 37 15Z'
const MANGA_CORTA =
  'M37 15 L21 21 Q15 24 12 31 L5 46 Q11 52 20 53 L27 45 L26 86 Q50 91 74 86 L73 45 L80 53 Q89 52 95 46 L88 31 Q85 24 79 21 L63 15 Q50 27 37 15Z'
const PANTALON = 'M30 10 H70 Q74 48 77 89 Q67 92 57 90 L50 42 L43 90 Q33 92 23 89 Q26 48 30 10Z'

const L = 'rgba(255,255,255,.55)'
const S = 'rgba(20,20,50,.2)'
const linea = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const

interface Dibujo {
  forma: string
  color: [string, string]
  detalle: ReactNode
  /** Partes que van detrás de la forma */
  detras?: ReactNode
}

const costuras = <path d="M27 46 L26 86 M73 46 L74 86" stroke={S} strokeWidth="2.4" {...linea} />
const punos = <path d="M8 67 Q14 71 21 70 M92 67 Q86 71 79 70" stroke={S} strokeWidth="2.4" {...linea} />

const DIBUJOS: Record<PrendaId, Dibujo> = {
  ligera: {
    forma: 'M34 13 L42 12 Q43 32 50 32 Q57 32 58 12 L66 13 Q65 34 77 42 L75 86 Q50 91 25 86 L23 42 Q35 34 34 13Z',
    color: ['#ffd873', '#ff9f4a'],
    detalle: (
      <>
        <path d="M25 60 Q50 65 75 60 M25 70 Q50 75 75 70" stroke="#fff" strokeWidth="4" {...linea} />
        <path d="M38 14 Q38 38 50 38 Q62 38 62 14" stroke={L} strokeWidth="2.4" {...linea} />
      </>
    ),
  },
  short: {
    forma: 'M27 22 H73 L85 72 Q70 78 55 75 L50 50 L45 75 Q30 78 15 72Z',
    color: ['#62cfe0', '#2a92c4'],
    detalle: (
      <>
        <path d="M27 22 H73 L75 31 H25Z" fill={S} />
        <path d="M46 28 L43 43 M53 28 L57 41" stroke="#fff" strokeWidth="2.6" {...linea} />
        <path d="M18 66 Q31 71 46 69 M82 66 Q69 71 54 69" stroke={L} strokeWidth="2.6" {...linea} />
        <path d="M50 31 V50" stroke={S} strokeWidth="2.4" {...linea} />
      </>
    ),
  },
  playera: {
    forma: MANGA_CORTA,
    color: ['#ffffff', '#cfdcf2'],
    detalle: (
      <>
        {costuras}
        <path d="M34 17 Q50 34 66 17" stroke="#8ea5cc" strokeWidth="3" {...linea} />
        <path d="M8 42 Q14 47 22 48 M92 42 Q86 47 78 48" stroke={S} strokeWidth="2.2" {...linea} />
        <circle cx="61" cy="42" r="4.5" fill="#ff8a5c" />
      </>
    ),
  },
  pantalonLigero: {
    forma: PANTALON,
    color: ['#f3e2c0', '#cfae7b'],
    detalle: (
      <>
        <path d="M30 10 H70 L71 19 H29Z" fill={S} />
        <path d="M46 17 L44 30 M54 17 L56 29" stroke="#fff" strokeWidth="2.4" {...linea} />
        <path d="M24 82 Q33 85 43 83 M76 82 Q67 85 57 83" stroke={S} strokeWidth="2.4" {...linea} />
      </>
    ),
  },
  pantalon: {
    forma: PANTALON,
    color: ['#6b93dc', '#34559f'],
    detalle: (
      <>
        <path d="M30 10 H70 L71 19 H29Z" fill={S} />
        <path d="M50 19 V40 M29 27 Q37 29 39 20 M71 27 Q63 29 61 20" stroke={L} strokeWidth="2.2" {...linea} />
        <circle cx="50" cy="14.5" r="2.2" fill="#ffd27a" />
        <path d="M36 38 L33 78 M64 38 L67 78" stroke="rgba(255,255,255,.22)" strokeWidth="5" {...linea} />
      </>
    ),
  },
  capaLigera: {
    forma: MANGA_LARGA,
    color: ['#a4dcc0', '#4aa889'],
    detalle: (
      <>
        <path d="M41 17 Q50 24 59 17 L55 88 H45Z" fill="#f7fbff" />
        <path d="M37 15 L45 88 M63 15 L55 88" stroke={L} strokeWidth="3" {...linea} />
        {costuras}
        {punos}
        <path d="M31 66 H41 V77 H31Z M59 66 H69 V77 H59Z" fill={S} />
      </>
    ),
  },
  sueterFino: {
    forma: MANGA_LARGA,
    color: ['#ffc4c9', '#e07f95'],
    detalle: (
      <>
        {costuras}
        {punos}
        <path d="M36 16 L50 39 L64 16" stroke="#fff" strokeWidth="4" {...linea} />
        <path d="M26 79 Q50 84 74 79" stroke={S} strokeWidth="2.4" {...linea} />
      </>
    ),
  },
  sueter: {
    forma: MANGA_LARGA,
    color: ['#ff9468', '#d14f4a'],
    detalle: (
      <>
        {costuras}
        {punos}
        <path d="M35 16 Q50 33 65 16" stroke="#ffd9b8" strokeWidth="5" {...linea} />
        <path d="M27 50 l5.8 -6 5.8 6 5.8 -6 5.8 6 5.8 -6 5.8 6 5.8 -6 5.4 6" stroke="#ffe9d2" strokeWidth="3.2" {...linea} />
        <path d="M27 60 l5.8 -6 5.8 6 5.8 -6 5.8 6 5.8 -6 5.8 6 5.8 -6 5.4 6" stroke="#ffc34f" strokeWidth="3.2" {...linea} />
        <path d="M31 80 V86 M38 81 V87 M46 82 V88 M54 82 V88 M62 81 V87 M69 80 V86" stroke={S} strokeWidth="2.4" {...linea} />
      </>
    ),
  },
  chamarra: {
    forma: MANGA_LARGA,
    color: ['#7f9bc9', '#3d5488'],
    detalle: (
      <>
        {costuras}
        {punos}
        <path d="M36 14 L30 27 L45 33 L50 24 L55 33 L70 27 L64 14 Q50 25 36 14Z" fill="#a9bfe6" />
        <path d="M50 25 V88" stroke="#ffd27a" strokeWidth="3" strokeDasharray="3 2.4" fill="none" />
        <path d="M32 47 H43 V58 H32Z M57 47 H68 V58 H57Z" fill={S} />
        <path d="M32 47 H43 M57 47 H68" stroke={L} strokeWidth="2.2" {...linea} />
        <path d="M26 79 Q50 84 74 79" stroke={S} strokeWidth="3" {...linea} />
      </>
    ),
  },
  chamarraGruesa: {
    forma:
      'M36 17 L22 22 Q11 26 9 38 L3 73 Q11 80 21 77 L26 54 L23 86 Q50 93 77 86 L74 54 L79 77 Q89 80 97 73 L91 38 Q89 26 78 22 L64 17 Q50 24 36 17Z',
    color: ['#ffbe55', '#e2742f'],
    detras: <path d="M33 20 Q32 5 50 5 Q68 5 67 20 Q50 30 33 20Z" fill="#b9541f" />,
    detalle: (
      <>
        <path d="M27 38 Q38 43 50 40 Q62 43 73 38 M26 54 Q38 59 50 56 Q62 59 74 54 M24 71 Q38 76 50 73 Q62 76 76 71 M8 48 Q16 53 26 51 M5 63 Q14 68 23 65 M92 48 Q84 53 74 51 M95 63 Q86 68 77 65"
          stroke={S} strokeWidth="2.8" {...linea} />
        <path d="M31 33 Q38 36 45 34 M30 49 Q37 52 44 50 M28 65 Q36 68 44 66" stroke={L} strokeWidth="2.6" {...linea} />
        <path d="M50 24 V89" stroke="#8e3f16" strokeWidth="3" {...linea} />
        <path d="M34 18 Q50 29 66 18" stroke="#fff1dc" strokeWidth="6" {...linea} />
      </>
    ),
  },
  bufanda: {
    forma: 'M20 26 Q22 12 50 12 Q78 12 80 26 Q80 42 62 45 L65 84 Q56 87 47 84 L45 47 Q20 44 20 26Z',
    color: ['#f2788f', '#b8324f'],
    detalle: (
      <>
        <path d="M31 25 Q35 19 50 19 Q65 19 69 25 Q64 31 50 31 Q36 31 31 25Z" fill="rgba(70,0,25,.45)" />
        <path d="M46 56 Q55 59 63 56 M46.6 66 Q55 69 64 66 M47 76 Q56 79 64.5 76" stroke="#ffe0d6" strokeWidth="3.6" {...linea} />
        <path d="M27 38 L32 32 M40 45 L42 35 M57 45 L55 35 M71 40 L66 33" stroke="#ffe0d6" strokeWidth="3.6" {...linea} />
        <path d="M49 85 V92 M54 86 V93 M59 86 V93 M64 85 V92" stroke="#d9506a" strokeWidth="2.8" {...linea} />
      </>
    ),
  },
  termica: {
    forma:
      'M39 13 L28 19 Q20 23 18 33 L12 75 Q17 78 23 77 L31 47 L30 87 Q50 91 70 87 L69 47 L77 77 Q83 78 88 75 L82 33 Q80 23 72 19 L61 13 Q50 18 39 13Z',
    color: ['#d3d9ea', '#8f9bbd'],
    detalle: (
      <>
        <path d="M39 13 Q50 18 61 13 L62 23 Q50 28 38 23Z" fill="#6f7ca3" />
        <path d="M31 47 L30 87 M69 47 L70 87 M38 26 Q34 36 31 47 M62 26 Q66 36 69 47" stroke="#5f6c94" strokeWidth="2" {...linea} />
        <path d="M50 42 Q43 50 47 56 Q42 55 43 50 Q37 57 41 64 Q44 69 50 69 Q56 69 59 64 Q63 55 50 42Z" fill="#ff8a5c" />
      </>
    ),
  },
  abrigo: {
    forma:
      'M37 9 L24 14 Q15 18 13 29 L7 67 Q13 71 20 69 L27 42 L21 91 Q50 97 79 91 L73 42 L80 69 Q87 71 93 67 L87 29 Q85 18 76 14 L63 9 Q50 18 37 9Z',
    color: ['#b58a66', '#74492f'],
    detalle: (
      <>
        <path d="M37 9 L30 25 L40 29 L36 35 L50 50 L64 35 L60 29 L70 25 L63 9 L50 32Z" fill="#8f6243" />
        <path d="M37 9 L50 32 L63 9 Q50 18 37 9Z" fill="#f4e6d2" />
        <path d="M50 50 V94" stroke="rgba(30,10,0,.4)" strokeWidth="2.6" {...linea} />
        <path d="M27 42 L25 60 M73 42 L75 60 M30 66 H41 M59 66 H70" stroke="rgba(30,10,0,.35)" strokeWidth="2.8" {...linea} />
        <g fill="#ffdca3"><circle cx="44" cy="55" r="2.5" /><circle cx="56" cy="55" r="2.5" /><circle cx="44" cy="67" r="2.5" /><circle cx="56" cy="67" r="2.5" /></g>
      </>
    ),
  },
  gorro: {
    forma: 'M17 66 Q16 25 50 25 Q84 25 83 66 Q50 74 17 66Z',
    color: ['#8f8af0', '#5148b4'],
    detras: <circle cx="50" cy="19" r="11" fill="#f5f2ff" />,
    detalle: (
      <>
        <path d="M35 30 Q27 45 29 62 M50 26 V64 M65 30 Q73 45 71 62" stroke={S} strokeWidth="3" {...linea} />
        <path d="M27 48 Q29 36 37 32" stroke={L} strokeWidth="3" {...linea} />
        <path d="M13 64 Q13 60 18 61 Q50 69 82 61 Q87 60 87 64 V78 Q87 82 82 83 Q50 91 18 83 Q13 82 13 78Z" fill="#c9c5ff" />
        <path d="M24 66 V80 M35 68 V82 M45 69 V83 M55 69 V83 M65 68 V82 M76 66 V80" stroke="rgba(60,50,150,.35)" strokeWidth="2.8" {...linea} />
      </>
    ),
  },
  guantes: {
    forma:
      'M29 88 V62 Q14 55 11 44 Q11 37 18 40 L29 48 V24 Q29 18 34 18 Q39 18 39 24 V15 Q39 9 44.5 9 Q50 9 50 15 V13 Q50 7 55.5 7 Q61 7 61 13 V19 Q61 14 66.5 14 Q72 14 72 20 V56 Q72 66 65 71 V88 Q47 92 29 88Z',
    color: ['#54c7a6', '#1f8272'],
    detalle: (
      <>
        <path d="M39 24 V42 M50 15 V41 M61 19 V42" stroke={S} strokeWidth="2.8" {...linea} />
        <path d="M29 73 Q47 78 65 72 V88 Q47 92 29 88Z" fill="#bff0df" />
        <path d="M36 76 V88 M44 77 V89 M52 77 V89 M59 75 V88" stroke="rgba(10,80,70,.35)" strokeWidth="2.6" {...linea} />
        <path d="M34 25 V40 M66.5 21 V34" stroke={L} strokeWidth="2.6" {...linea} />
      </>
    ),
  },
  paraguas: {
    forma: 'M8 52 Q10 14 50 13 Q90 14 92 52 Q85 44 78 52 Q71 44 64 52 Q57 44 50 52 Q43 44 36 52 Q29 44 22 52 Q15 44 8 52Z',
    color: ['#5fb8ff', '#2c62d6'],
    detras: (
      <>
        <path d="M50 8 V80 Q50 90 59 90 Q67 90 67 82" stroke="#e9eefb" strokeWidth="5" {...linea} />
      </>
    ),
    detalle: (
      <>
        <path d="M50 13 Q35 24 36 52 Q43 44 50 52 Q57 44 64 52 Q65 24 50 13Z" fill="rgba(255,255,255,.35)" />
        <path d="M17 38 Q22 25 34 20" stroke={L} strokeWidth="3" {...linea} />
      </>
    ),
  },
}

export function Prenda({ id }: { id: PrendaId }) {
  const uid = useId()
  const d = DIBUJOS[id]
  return (
    <svg viewBox="0 0 100 100" className="prenda-svg" aria-hidden="true">
      <defs>
        <linearGradient id={uid} x1="0.1" y1="0" x2="0.6" y2="1">
          <stop offset="0" stopColor={d.color[0]} />
          <stop offset="1" stopColor={d.color[1]} />
        </linearGradient>
      </defs>
      {d.detras}
      <path d={d.forma} fill={`url(#${uid})`} stroke={`url(#${uid})`} strokeWidth="3" strokeLinejoin="round" />
      {d.detalle}
    </svg>
  )
}
