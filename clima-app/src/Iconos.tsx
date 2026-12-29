import type { ReactNode } from 'react'
import { describir, tipoDe } from './clima'
import type { AvisoId } from './ropa'

// Íconos originales en un lienzo de 32 × 32.
const trazo = { fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

const Sol = () => (
  // Sol de ocho puntas: dos cuadros redondeados que se cruzan.
  <g>
    <g fill="#ffc53d">
      <rect x="7" y="7" width="18" height="18" rx="4.5" />
      <rect x="7" y="7" width="18" height="18" rx="4.5" transform="rotate(45 16 16)" />
    </g>
    <circle cx="16" cy="16" r="6" fill="#fff0b8" />
  </g>
)
const Luna = () => (
  <g>
    <path d="M13 5 A11.5 11.5 0 1 0 27 20 A10 10 0 0 1 13 5Z" fill="#e6e4ff" />
    <circle cx="23" cy="8" r="1.8" fill="#fff" />
    <circle cx="27.5" cy="13" r="1.1" fill="#fff" />
  </g>
)
const Nube = ({ y = 0, color = '#fff' }: { y?: number; color?: string }) => (
  <g transform={`translate(0 ${y})`}>
    <rect x="3" y="14" width="26" height="11" rx="5.5" fill={color} />
    <circle cx="12.5" cy="14" r="6" fill={color} />
    <circle cx="20.5" cy="15.5" r="4.5" fill={color} />
    <path d="M9 20 H18" stroke="#9db4d3" strokeWidth="1.8" strokeLinecap="round" />
  </g>
)

export function IconoClima({ codigo, esDia = true, decorativo }: { codigo: number; esDia?: boolean; decorativo?: boolean }) {
  const Astro = esDia ? Sol : Luna
  const dibujo: Record<ReturnType<typeof tipoDe>, ReactNode> = {
    despejado: <Astro />,
    parcial: (
      <>
        <g transform="translate(12 0) scale(.62)"><Astro /></g>
        <Nube y={2} />
      </>
    ),
    nublado: <><g transform="translate(9 0) scale(.72)" opacity=".65"><Nube color="#c3d2e8" /></g><Nube y={2} /></>,
    niebla: (
      <g stroke="#fff" strokeWidth="2.8" strokeLinecap="round">
        <path d="M9 8 H23" opacity=".6" /><path d="M4 14 H20 M25 14 H28" /><path d="M6 20 H9 M14 20 H28" opacity=".8" /><path d="M10 26 H22" opacity=".6" />
      </g>
    ),
    lluvia: <><Nube y={-5} /><path d="M10 24 V27 M16 25 V29 M22 24 V27" stroke="#8fdcff" strokeWidth="2.6" strokeLinecap="round" /></>,
    nieve: <><Nube y={-5} /><g fill="#d9f3ff"><circle cx="10" cy="25" r="1.8" /><circle cx="16" cy="28" r="1.8" /><circle cx="22" cy="25" r="1.8" /></g></>,
    tormenta: <><Nube y={-5} color="#d5dbec" /><path d="M17 18 L12.5 25 H16 L14.5 30.5 L20.5 23 H17Z" fill="#ffd34d" stroke="#ffd34d" strokeLinejoin="round" /></>,
  }
  return (
    <svg viewBox="0 0 32 32" className="icono-clima" {...(decorativo ? { 'aria-hidden': true } : { role: 'img', 'aria-label': describir(codigo) })}>
      {dibujo[tipoDe(codigo)]}
    </svg>
  )
}

const DIBUJOS = {
  gancho: <path d="M16 13 V11.5 A3.5 3.5 0 1 0 12.5 8 M16 13 L28 21.5 Q29.5 25 26 25 H6 Q2.5 25 4 21.5 Z" />,
  reloj: <><circle cx="16" cy="16" r="11" /><path d="M16 9.5 V16 L20.5 19" /></>,
  semana: <><path d="M5 9 H27 M5 16 H21 M5 23 H15" /></>,
  buscar: <><circle cx="14.5" cy="14.5" r="8.5" /><path d="M21 21 L27 27" /></>,
  ubicacion: <><path d="M16 28 Q7 19.5 7 13 A9 9 0 0 1 25 13 Q25 19.5 16 28Z" /><circle cx="16" cy="13" r="3" /></>,
  cerrar: <path d="M9 9 L23 23 M23 9 L9 23" />,
  paraguas: <path d="M4 17 A12 12 0 0 1 28 17 Z M16 17 V24.5 A2.8 2.8 0 0 0 21.6 24.5 M16 5 V3" />,
  capa: <path d="M12 5 L6 8 L3.5 21 L8 22 L9.5 15 V27 H22.5 V15 L24 22 L28.5 21 L26 8 L20 5 Q16 9 12 5Z" />,
  sol: <><path d="M11 12 H21 L22.5 26 Q16 29 9.5 26Z M12.5 12 V6 H19.5 V12" /><circle cx="16" cy="19.5" r="2.5" /></>,
  lentes: <><path d="M3 12 H29" /><path d="M5 12 Q5 21 10 21 Q14.5 21 14.5 12 M17.5 12 Q17.5 21 22 21 Q27 21 27 12" /></>,
  agua: <path d="M16 4 Q25 15 25 20 A9 9 0 0 1 7 20 Q7 15 16 4Z M12 20 A4 4 0 0 0 16 24" />,
  viento: <path d="M4 12 H19 A3.5 3.5 0 1 0 15.5 8.5 M4 18 H25 A3.5 3.5 0 1 1 21.5 21.5 M4 24 H13" />,
  gota: <path d="M16 4 Q25 15 25 20 A9 9 0 0 1 7 20 Q7 15 16 4Z" />,
  tela: <path d="M6 7 Q16 12 26 7 V25 Q16 30 6 25Z M11 13 V23 M16 14 V24 M21 13 V23" />,
  termometro: <path d="M13 18 V8 A3 3 0 0 1 19 8 V18 A6 6 0 1 1 13 18Z M16 13 V22" />,
  uv: <><circle cx="16" cy="16" r="5" /><path d="M16 4 V6 M16 26 V28 M4 16 H6 M26 16 H28 M7.5 7.5 L9 9 M23 23 L24.5 24.5 M24.5 7.5 L23 9 M9 23 L7.5 24.5" /></>,
  amanecer: <path d="M4 25 H28 M9 20 A7 7 0 0 1 23 20 M16 10 V4 M12.5 7 L16 3.5 L19.5 7 M4.5 14 L6.5 15.5 M27.5 14 L25.5 15.5" />,
  atardecer: <path d="M4 25 H28 M9 20 A7 7 0 0 1 23 20 M16 3.5 V9.5 M12.5 6.5 L16 10 L19.5 6.5 M4.5 14 L6.5 15.5 M27.5 14 L25.5 15.5" />,
  volver: <path d="M19 7 L10 16 L19 25" />,
  botas: <path d="M10 5 H18 V16 L26 19.5 Q28 21 28 25 H10Z M10 21 H16 M10 10 H18" />,
} satisfies Record<AvisoId | string, ReactNode>

export function Icono({ id }: { id: keyof typeof DIBUJOS }) {
  return <svg viewBox="0 0 32 32" className="icono" aria-hidden="true" {...trazo}>{DIBUJOS[id]}</svg>
}
