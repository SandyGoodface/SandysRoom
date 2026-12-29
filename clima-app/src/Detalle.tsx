import { useEffect, useRef, type CSSProperties } from 'react'
import { describir, fechaLarga, horaCorta, horaExacta, nombreDia, redondear, type Hora, type Pronostico } from './clima'
import { Icono, IconoClima } from './Iconos'
import { Prenda } from './Prenda'
import { PRENDAS, vestirDia, vestirHora, type Conjunto } from './ropa'

/** Qué está abierto: un día, una hora, o una hora a la que se llegó desde un día. */
export interface Abierto { dia?: string; hora?: string }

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

export function TiraHoras({ horas, ahora, abrir }: { horas: Hora[]; ahora?: boolean; abrir: (hora: string) => void }) {
  return (
    <ol className="horas">
      {horas.map((h, i) => (
        <li key={h.tiempo}>
          <button className={ahora && !i ? 'actual' : ''} onClick={() => abrir(h.tiempo)}>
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
function Datos({ horas, sol }: { horas: Hora[]; sol?: { amanecer: string; atardecer: string } }) {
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

interface Props {
  p: Pronostico
  /** La recomendación de la tarjeta principal: hoy debe decir lo mismo aquí. */
  hoy: Conjunto
  abierto: Abierto
  abrir: (a: Abierto | null) => void
}

export function Detalle({ p, hoy, abierto, abrir }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const titulo = useRef<HTMLHeadingElement>(null)
  const interior = useRef<HTMLDivElement>(null)
  const { dia: fecha, hora: tiempo } = abierto

  const dia = p.dias.find((d) => d.fecha === fecha)
  const enCurso = tiempo === p.horas[0]?.tiempo
  const hora = enCurso
    ? horasDesdeAhora(p)[0]
    : tiempo ? [...p.horas, ...p.dias.flatMap((d) => d.horas)].find((h) => h.tiempo === tiempo) : undefined
  const existe = tiempo ? !!hora : !!dia

  useEffect(() => {
    if (!existe) return abrir(null) // La hora ya pasó mientras la hoja estaba abierta.
    if (!dialogo.current!.open) dialogo.current!.showModal()
    interior.current!.scrollTop = 0
    titulo.current!.focus({ preventScroll: true })
  }, [fecha, tiempo, existe, abrir])

  if (!existe) return null
  const esHoy = dia === p.dias[0]
  const conjunto = hora ? vestirHora(hora, !enCurso) : esHoy ? hoy : vestirDia(dia!)

  return (
    <dialog ref={dialogo} className="hoja detalle" aria-labelledby="t-detalle" onClose={() => abrir(null)} onClick={(e) => e.target === e.currentTarget && abrir(null)}>
      <div className="hoja-interior" ref={interior}>
        <div className="detalle-cabeza">
          {hora && dia && <button className="redondo" aria-label="Volver al día" onClick={() => abrir({ dia: fecha })}><Icono id="volver" /></button>}
          <div>
            <h2 id="t-detalle" ref={titulo} tabIndex={-1}>{hora ? (enCurso ? 'Ahora' : horaCorta(hora.tiempo)) : nombreDia(dia!.fecha, p.dias.indexOf(dia!))}</h2>
            <p>{hora || p.dias.indexOf(dia!) < 2 ? fechaLarga(hora?.tiempo ?? dia!.fecha) : fechaLarga(dia!.fecha).split(', ')[1]}</p>
          </div>
          <button className="redondo" aria-label="Cerrar" onClick={() => abrir(null)}><Icono id="cerrar" /></button>
        </div>

        {hora ? (
          <div className="resumen">
            <IconoClima codigo={hora.codigo} esDia={hora.esDia} decorativo />
            <strong>{redondear(hora.temp)}°</strong>
            <p>{describir(hora.codigo)}<span>Sensación de {redondear(hora.sensacion)}°</span></p>
          </div>
        ) : (
          <div className="resumen">
            <IconoClima codigo={dia!.codigo} decorativo />
            <strong><span className="oculto">Máxima </span>{redondear(esHoy ? p.hoy.max : dia!.max)}°<small><span className="oculto">Mínima </span>{redondear(esHoy ? p.hoy.min : dia!.min)}°</small></strong>
            <p>{describir(dia!.codigo)}<span>Sensación de {redondear(esHoy ? p.actual.sensacion : dia!.sensacion)}° {esHoy ? 'ahora' : 'en promedio'}</span></p>
          </div>
        )}

        <div className="ropa visible" key={tiempo ?? fecha}>
          <div className="titulo"><h3 className="bloque">Qué ponerme</h3><Capas n={conjunto.capas} /></div>
          <Recomendacion c={conjunto} />
        </div>

        <h3 className="bloque" style={{ marginTop: 26 }}>{hora ? 'Detalles' : esHoy ? 'Lo que queda de hoy' : 'Detalles del día'}</h3>
        <Datos horas={hora ? [hora] : dia!.horas} sol={hora ? undefined : dia} />

        {!hora && (
          <>
            <h3 className="bloque">Por hora</h3>
            <TiraHoras horas={esHoy ? [conLecturaActual(dia!.horas[0]!, p), ...dia!.horas.slice(1)] : dia!.horas} ahora={esHoy} abrir={(h) => abrir({ dia: fecha, hora: h })} />
          </>
        )}
        <p className="nota">La sensación térmica ya toma en cuenta el viento y la humedad.</p>
      </div>
    </dialog>
  )
}
