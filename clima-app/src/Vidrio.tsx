import { useEffect, useRef, type ElementType, type ReactNode, type PointerEvent } from 'react'

interface Props {
  como?: ElementType
  className?: string
  children: ReactNode
  /** Entra con resorte al aparecer en pantalla */
  entra?: boolean
  [atributo: string]: unknown
}

/** Superficie de vidrio: cuerpo desenfocado, canto que "dobla" la luz y brillo que sigue al dedo. */
export function Vidrio({ como: Como = 'section', className = '', children, entra, ...resto }: Props) {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!entra || !el) return
    const o = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting) return
        el.classList.add('visible')
        o.disconnect()
      },
      { threshold: 0.08 },
    )
    o.observe(el)
    return () => o.disconnect()
  }, [entra])

  const brillo = (e: PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty('--x', `${e.clientX - r.left}px`)
    e.currentTarget.style.setProperty('--y', `${e.clientY - r.top}px`)
  }

  return (
    <Como ref={ref} className={`vidrio ${entra ? 'entra' : ''} ${className}`} onPointerDown={brillo} {...resto}>
      <i className="canto" aria-hidden="true" />
      <i className="destello" aria-hidden="true" />
      {children}
    </Como>
  )
}

/** Filtro de refracción. Safari no aplica filtros SVG al fondo, así que solo se activa en Chromium. */
export const FiltroRefraccion = () => (
  <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
    <filter id="refraccion" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.012 0.018" numOctaves="1" seed="4" result="onda" />
      <feDisplacementMap in="SourceGraphic" in2="onda" scale="34" xChannelSelector="R" yChannelSelector="G" />
    </filter>
  </svg>
)
