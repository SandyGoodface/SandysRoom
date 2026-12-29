import type { CSSProperties } from 'react'
import { horaCorta, horaExacta, redondear, type Hora, type Pronostico } from './clima'
import { Icono, IconoClima } from './Iconos'
import { Prenda } from './Prenda'
import { PRENDAS, type Conjunto, type PrendaId } from './ropa'

/** Las próximas 24 horas; la primera lleva la lectura actual en lugar del pronóstico. */
export const horasDesdeAhora = (p: Pronostico): Hora[] => p.horas.map((h, i) => (i ? h : conLecturaActual(h, p)))
const conLecturaActual = (h: Hora, { actual }: Pronostico): Hora => ({
  ...h, temp: actual.temp, sensacion: actual.sensacion, codigo: actual.codigo, esDia: actual.esDia, viento: actual.viento,
})

export function Capas({ n }: { n: number }) {
  return (
    <span className="capas">
      <span className="pila" aria-hidden="true">{Array.from({ length: n }, (_, i) => <i key={i} />)}</span>
      {n} {n === 1 ? 'capa' : 'capas'}
    </span>
  )
}

export function Minis({ prendas }: { prendas: PrendaId[] }) {
  return (
    <span className="minis" role="img" aria-label={`Ropa: ${prendas.map((x) => PRENDAS[x].nombre.toLowerCase()).join(', ')}`}>
      {prendas.map((x) => <Prenda key={x} id={x} />)}
    </span>
  )
}

export function Recomendacion({ c }: { c: Conjunto }) {
  return (
    <>
      <p className="frase">{c.frase}</p>
      {/* La clave reinicia la animación cuando cambia el conjunto. */}
      <ul className="prendas" key={c.prendas.join()}>
        {c.prendas.map((id, i) => (
          <li key={id} style={{ '--i': i } as CSSProperties}><Prenda id={id} /><span>{PRENDAS[id].nombre}</span></li>
        ))}
      </ul>
      <h3>No olvides</h3>
      {c.avisos.length ? (
        <ul className="avisos">
          {c.avisos.map((a) => (
            <li key={a.titulo}><Icono id={a.id} /><div><strong>{a.titulo}</strong><span>{a.detalle}</span></div></li>
          ))}
        </ul>
      ) : (
        <p className="nada">No necesitas nada extra.</p>
      )}
    </>
  )
}

export function TiraHoras({ horas, ahora, elegida, elegir }: { horas: Hora[]; ahora: boolean; elegida?: string; elegir: (h: Hora, i: number) => void }) {
  return (
    <ol className="horas">
      {horas.map((h, i) => (
        <li key={h.tiempo}>
          <button aria-pressed={h.tiempo === elegida} onClick={() => elegir(h, i)}>
            <span>{ahora && !i ? 'Ahora' : horaCorta(h.tiempo)}</span>
            <IconoClima codigo={h.codigo} esDia={h.esDia} />
            <strong>{redondear(h.temp)}°</strong>
            <small className={h.lluvia < 10 ? 'sin-lluvia' : ''}><span className="oculto">Lluvia </span>{redondear(h.lluvia)} %</small>
          </button>
        </li>
      ))}
    </ol>
  )
}

const nivelUV = (uv: number) => (uv < 3 ? 'Bajo' : uv < 6 ? 'Moderado' : uv < 8 ? 'Alto' : uv < 11 ? 'Muy alto' : 'Extremo')
const milimetros = (mm: number) => (mm < 0.1 ? 'Sin lluvia medible' : `${mm.toLocaleString('es-MX', { maximumFractionDigits: 1 })} mm`)

/** Datos de una o varias horas: probabilidades y viento al máximo, humedad promedio y lluvia sumada. */
export function Datos({ horas, sol }: { horas: Hora[]; sol?: { amanecer: string; atardecer: string } }) {
  const max = (f: (h: Hora) => number) => Math.max(...horas.map(f))
  const suma = (f: (h: Hora) => number) => horas.reduce((a, h) => a + f(h), 0)
  const uv = redondear(max((h) => h.uv))
  return (
    <dl className="datos">
      <div><dt><Icono id="paraguas" />Lluvia</dt><dd>{redondear(max((h) => h.lluvia))} %<span>{milimetros(suma((h) => h.mm))}</span></dd></div>
      <div><dt><Icono id="viento" />Viento</dt><dd>{redondear(max((h) => h.viento))} km/h<span>Rachas de {redondear(Math.max(max((h) => h.rachas), max((h) => h.viento)))} km/h</span></dd></div>
      <div><dt><Icono id="gota" />Humedad</dt><dd>{redondear(suma((h) => h.humedad) / horas.length)} %{horas.length > 1 && <span>Promedio</span>}</dd></div>
      <div><dt><Icono id="uv" />Índice UV</dt><dd>{uv}<span>{nivelUV(uv)}</span></dd></div>
      {sol && <div><dt><Icono id="amanecer" />Amanecer</dt><dd>{horaExacta(sol.amanecer)}</dd></div>}
      {sol && <div><dt><Icono id="atardecer" />Atardecer</dt><dd>{horaExacta(sol.atardecer)}</dd></div>}
    </dl>
  )
}
