import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Buscador } from './Buscador'
import { Cielo, type Escena } from './Cielo'
import {
  describir, horaCorta, interpretar, luz, nombreDia, pedirPronostico, redondear, tipoDe,
  type Ciudad, type Crudo, type Pronostico,
} from './clima'
import { Icono, IconoClima } from './Iconos'
import { Prenda } from './Prenda'
import { LLUVIA_PARAGUAS, NIVELES, nivelDe, PRENDAS, vestir, type Conjunto } from './ropa'
import { FiltroRefraccion, Vidrio } from './Vidrio'

interface Guardado { llave: string; ms: number; crudo: Crudo }

const llaveDe = (c: Ciudad) => `${c.lat.toFixed(3)},${c.lon.toFixed(3)}`
const MIN = 60_000

function leer<T>(clave: string, vacio: T): T {
  try {
    return (JSON.parse(localStorage.getItem('clima:' + clave) ?? 'null') as T) ?? vacio
  } catch {
    return vacio
  }
}
function escribir(clave: string, valor: unknown) {
  try {
    localStorage.setItem('clima:' + clave, JSON.stringify(valor))
  } catch {
    // Sin espacio o en modo privado: la app sigue funcionando sin guardar.
  }
}

function localizar(): Promise<Ciudad> {
  return new Promise((ok, mal) => {
    if (!navigator.geolocation) return mal(new Error('sin geolocalización'))
    navigator.geolocation.getCurrentPosition(
      // Dos decimales (~1 km) bastan para el clima y no revelan el domicilio.
      ({ coords }) => ok({ nombre: 'Mi ubicación', lat: +coords.latitude.toFixed(2), lon: +coords.longitude.toFixed(2), gps: true }),
      mal,
      { maximumAge: 10 * MIN, timeout: 12_000 },
    )
  })
}

export function App() {
  const [ciudad, setCiudad] = useState<Ciudad | null>(() => leer('ciudad', null))
  const [recientes, setRecientes] = useState<Ciudad[]>(() => leer('recientes', []))
  const [guardado, setGuardado] = useState<Guardado | null>(() => leer('datos', null))
  const [ms, setMs] = useState(Date.now)
  const [cargando, setCargando] = useState(false)
  const [fallo, setFallo] = useState(false)
  const [aviso, setAviso] = useState('')
  const [buscando, setBuscando] = useState(false)
  const pedido = useRef<AbortController>(undefined)

  const cargar = useCallback(async (c: Ciudad) => {
    pedido.current?.abort()
    const corte = (pedido.current = new AbortController())
    const limite = setTimeout(() => corte.abort('tiempo'), 15_000)
    setCargando(true)
    setFallo(false)
    try {
      const crudo = await pedirPronostico(c, corte.signal)
      const nuevo = { llave: llaveDe(c), ms: Date.now(), crudo }
      setGuardado(nuevo)
      setMs(Date.now())
      escribir('datos', nuevo)
    } catch {
      if (pedido.current === corte) setFallo(true)
    } finally {
      clearTimeout(limite)
      if (pedido.current === corte) setCargando(false)
    }
  }, [])

  useEffect(() => {
    if (!ciudad) return
    escribir('ciudad', ciudad)
    void cargar(ciudad)
  }, [ciudad, cargar])

  const elegir = useCallback((c: Ciudad) => {
    setCiudad(c)
    setAviso('')
    setBuscando(false)
    scrollTo(0, 0)
    if (c.gps) return
    setRecientes((r) => {
      const lista = [c, ...r.filter((x) => llaveDe(x) !== llaveDe(c))].slice(0, 6)
      escribir('recientes', lista)
      return lista
    })
  }, [])

  const quitar = (c: Ciudad) => {
    const lista = recientes.filter((x) => llaveDe(x) !== llaveDe(c))
    setRecientes(lista)
    escribir('recientes', lista)
  }

  const ubicar = useCallback(() => {
    setBuscando(false)
    setAviso('Buscando tu ubicación…')
    localizar().then(elegir, () => setAviso('No pude obtener tu ubicación. Revisa el permiso o busca tu ciudad.'))
  }, [elegir])

  // Si la última vez se usó el GPS, sigue a la persona al abrir la app.
  useEffect(() => {
    if (leer<Ciudad | null>('ciudad', null)?.gps)
      localizar().then((c) => setCiudad((a) => (a?.gps && llaveDe(a) !== llaveDe(c) ? c : a)), () => {})
  }, [])

  // El reloj avanza cada minuto y los datos se renuevan al volver a la app.
  const ultimo = guardado?.ms ?? 0
  useEffect(() => {
    const revisar = () => {
      if (document.hidden) return
      setMs(Date.now())
      if (ciudad && Date.now() - ultimo > 15 * MIN) void cargar(ciudad)
    }
    const reloj = setInterval(() => !document.hidden && setMs(Date.now()), MIN)
    document.addEventListener('visibilitychange', revisar)
    addEventListener('online', revisar)
    return () => {
      clearInterval(reloj)
      document.removeEventListener('visibilitychange', revisar)
      removeEventListener('online', revisar)
    }
  }, [ciudad, ultimo, cargar])

  const p = useMemo(
    () => (ciudad && guardado?.llave === llaveDe(ciudad) ? interpretar(guardado.crudo, ms) : null),
    [ciudad, guardado, ms],
  )
  const conjunto = useMemo(() => p && vestir(p), [p])
  const escena: Escena = p ? { tipo: tipoDe(p.actual.codigo), ...luz(p) } : { tipo: 'parcial', momento: 'dia', avance: 0.7 }
  const edad = Math.floor((ms - ultimo) / MIN)

  return (
    <>
      <Cielo escena={escena} />
      <FiltroRefraccion />
      <div className="velo" aria-hidden="true" />
      <main>
        {aviso && <p className="aviso" role="status">{aviso}</p>}
        {!ciudad && <Bienvenida ubicar={ubicar} buscar={() => setBuscando(true)} />}
        {ciudad && p && conjunto && (
          <div key={llaveDe(ciudad)}>
            {fallo && (
              <p className="aviso" role="status">
                Sin conexión. Datos de hace {edad < 60 ? `${Math.max(1, edad)} min` : `${Math.floor(edad / 60)} h`}.{' '}
                <button onClick={() => cargar(ciudad)}>Reintentar</button>
              </p>
            )}
            <Ahora ciudad={ciudad} p={p} />
            <QuePonerme c={conjunto} />
            <Horas p={p} />
            <Semana p={p} c={conjunto} />
            <footer>Datos de <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Open-Meteo</a></footer>
          </div>
        )}
        {ciudad && !p && (fallo ? (
          <Vidrio entra className="mensaje">
            <h1>No pude traer el clima</h1>
            <p>Revisa tu conexión a internet e inténtalo otra vez.</p>
            <button className="boton" onClick={() => cargar(ciudad)}>Reintentar</button>
          </Vidrio>
        ) : (
          <Esqueleto ciudad={ciudad} cargando={cargando} />
        ))}
      </main>
      <Barra listo={!!p} buscar={() => setBuscando(true)} />
      <Buscador abierto={buscando} cerrar={() => setBuscando(false)} elegir={elegir} recientes={recientes} quitar={quitar} ubicar={ubicar} />
    </>
  )
}

function Bienvenida({ ubicar, buscar }: { ubicar: () => void; buscar: () => void }) {
  return (
    <Vidrio entra className="mensaje bienvenida">
      <div className="muestra" aria-hidden="true"><Prenda id="playera" /><Prenda id="sueter" /><Prenda id="paraguas" /></div>
      <h1>¿Qué me pongo hoy?</h1>
      <p>Dime dónde estás y te digo cómo está el clima y qué ropa conviene.</p>
      <button className="boton" onClick={ubicar}><Icono id="ubicacion" />Usar mi ubicación</button>
      <button className="boton suave" onClick={buscar}><Icono id="buscar" />Buscar ciudad</button>
    </Vidrio>
  )
}

function Esqueleto({ ciudad, cargando }: { ciudad: Ciudad; cargando: boolean }) {
  return (
    <div aria-busy={cargando}>
      <header className="ahora"><h1>{ciudad.nombre}</h1><p className="grados tenue">--</p><p role="status">Consultando el clima…</p></header>
      {[300, 170].map((h) => <Vidrio key={h} className="tarjeta" style={{ height: h }}>{null}</Vidrio>)}
    </div>
  )
}

function Ahora({ ciudad, p }: { ciudad: Ciudad; p: Pronostico }) {
  return (
    <header className="ahora" id="hoy">
      <h1>{ciudad.nombre}</h1>
      <p className="grados">{redondear(p.actual.temp)}<span>°</span></p>
      <p className="estado">{describir(p.actual.codigo)}</p>
      <dl>
        <div><dt>Sensación</dt><dd>{redondear(p.actual.sensacion)}°</dd></div>
        <div><dt>Máxima</dt><dd>{redondear(p.hoy.max)}°</dd></div>
        <div><dt>Mínima</dt><dd>{redondear(p.hoy.min)}°</dd></div>
      </dl>
    </header>
  )
}

function QuePonerme({ c }: { c: Conjunto }) {
  return (
    <Vidrio entra className="tarjeta ropa" aria-labelledby="t-ropa">
      <div className="titulo">
        <h2 id="t-ropa">Qué ponerme hoy</h2>
        <span className="capas">
          <span className="pila" aria-hidden="true">{Array.from({ length: c.capas }, (_, i) => <i key={i} />)}</span>
          {c.capas} {c.capas === 1 ? 'capa' : 'capas'}
        </span>
      </div>
      <p className="frase">{c.frase}</p>
      {/* La clave reinicia la animación cuando cambia el conjunto. */}
      <ul className="prendas" key={c.prendas.join()}>
        {c.prendas.map((id, i) => (
          <li key={id} style={{ '--i': i } as React.CSSProperties}><Prenda id={id} /><span>{PRENDAS[id].nombre}</span></li>
        ))}
      </ul>
      <h3>No olvides</h3>
      {c.avisos.length ? (
        <ul className="avisos">
          {c.avisos.map((a) => (
            <li key={a.id}><Icono id={a.id} /><div><strong>{a.titulo}</strong><span>{a.detalle}</span></div></li>
          ))}
        </ul>
      ) : (
        <p className="nada">Hoy no necesitas nada extra.</p>
      )}
    </Vidrio>
  )
}

function Horas({ p }: { p: Pronostico }) {
  return (
    <Vidrio entra className="tarjeta" id="horas" aria-labelledby="t-horas">
      <div className="titulo"><h2 id="t-horas">Próximas horas</h2></div>
      <ol className="horas" tabIndex={0} aria-label="Próximas 24 horas">
        {p.horas.map((h, i) => (
          <li key={h.tiempo} className={i ? '' : 'actual'}>
            <span>{i ? horaCorta(h.tiempo) : 'Ahora'}</span>
            <IconoClima codigo={i ? h.codigo : p.actual.codigo} esDia={i ? h.esDia : p.actual.esDia} />
            <strong>{redondear(i ? h.temp : p.actual.temp)}°</strong>
            <small>{h.lluvia >= 10 ? <><span className="oculto">Lluvia </span>{redondear(h.lluvia)} %</> : ''}</small>
          </li>
        ))}
      </ol>
    </Vidrio>
  )
}

function Semana({ p, c }: { p: Pronostico; c: Conjunto }) {
  return (
    <Vidrio entra className="tarjeta" id="semana" aria-labelledby="t-semana">
      <div className="titulo"><h2 id="t-semana">7 días</h2></div>
      <ol className="semana">
        {p.dias.map((d, i) => {
          // Hoy coincide siempre con la tarjeta principal.
          const clave = NIVELES[nivelDe(i ? d.sensacion : p.actual.sensacion)]!.clave
          const paraguas = i ? redondear(d.lluvia) >= LLUVIA_PARAGUAS : c.prendas.includes('paraguas')
          const prendas = paraguas ? [...clave, 'paraguas' as const] : clave
          return (
            <li key={d.fecha}>
              <strong>{nombreDia(d.fecha, i)}</strong>
              <span className="cielo-dia">
                <IconoClima codigo={d.codigo} />
                <small>{d.lluvia >= 10 ? <><span className="oculto">Lluvia </span>{redondear(d.lluvia)} %</> : ''}</small>
              </span>
              <span className="minis" role="img" aria-label={`Ropa: ${prendas.map((x) => PRENDAS[x].nombre.toLowerCase()).join(', ')}`}>
                {prendas.map((x) => <Prenda key={x} id={x} />)}
              </span>
              <span className="rango">
                <b><span className="oculto">Máxima </span>{redondear(i ? d.max : p.hoy.max)}°</b>
                <span><span className="oculto">Mínima </span>{redondear(i ? d.min : p.hoy.min)}°</span>
              </span>
            </li>
          )
        })}
      </ol>
      <p className="nota">La ropa de los próximos días sale de su sensación promedio entre 8 am y 8 pm.</p>
    </Vidrio>
  )
}

const SECCIONES = [
  { id: 'hoy', nombre: 'Hoy', icono: 'gancho' },
  { id: 'horas', nombre: 'Horas', icono: 'reloj' },
  { id: 'semana', nombre: '7 días', icono: 'semana' },
] as const

function Barra({ listo, buscar }: { listo: boolean; buscar: () => void }) {
  const [activa, setActiva] = useState(0)
  const fijada = useRef(0)

  useEffect(() => {
    if (!listo) return
    const alMover = () => {
      // Tras tocar una pestaña, el indicador no pasa por las intermedias.
      if (Date.now() < fijada.current) return
      const alFinal = innerHeight + scrollY >= document.documentElement.scrollHeight - 8
      const linea = innerHeight * 0.45
      const i = SECCIONES.findLastIndex((s) => (document.getElementById(s.id)?.getBoundingClientRect().top ?? Infinity) < linea)
      setActiva(alFinal && scrollY > 0 ? SECCIONES.length - 1 : Math.max(0, i))
    }
    alMover()
    addEventListener('scroll', alMover, { passive: true })
    return () => removeEventListener('scroll', alMover)
  }, [listo])

  const ir = (i: number) => {
    fijada.current = Date.now() + 900
    setActiva(i)
    const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
    if (i === 0) scrollTo({ top: 0, behavior })
    else document.getElementById(SECCIONES[i]!.id)?.scrollIntoView({ behavior, block: 'start' })
  }

  return (
    <div className="barra">
      {listo && (
        <Vidrio como="nav" className="pestanas" aria-label="Secciones">
          <i className="indicador" style={{ transform: `translateX(${activa * 100}%)` }} aria-hidden="true" />
          {SECCIONES.map((s, i) => (
            <button key={s.id} aria-current={i === activa ? 'true' : undefined} onClick={() => ir(i)}><Icono id={s.icono} />{s.nombre}</button>
          ))}
        </Vidrio>
      )}
      <Vidrio como="button" className="lupa" aria-label="Buscar ciudad" onClick={buscar}><Icono id="buscar" /></Vidrio>
    </div>
  )
}
