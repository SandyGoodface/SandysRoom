import { useEffect, useRef, useState } from 'react'
import { buscarCiudades, type Ciudad } from './clima'
import { Icono } from './Iconos'

interface Props {
  abierto: boolean
  cerrar: () => void
  elegir: (c: Ciudad) => void
  recientes: Ciudad[]
  quitar: (c: Ciudad) => void
  ubicar: () => void
}

type Estado = 'inicio' | 'buscando' | 'listo' | 'error'

export function Buscador({ abierto, cerrar, elegir, recientes, quitar, ubicar }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const [texto, setTexto] = useState('')
  const [lista, setLista] = useState<Ciudad[]>([])
  const [estado, setEstado] = useState<Estado>('inicio')
  const consulta = texto.trim()

  useEffect(() => {
    const d = dialogo.current!
    if (abierto && !d.open) {
      setTexto('')
      d.showModal()
    } else if (!abierto && d.open) d.close()
  }, [abierto])

  useEffect(() => {
    setLista([])
    if (consulta.length < 2) return setEstado('inicio')
    setEstado('buscando')
    const corte = new AbortController()
    const espera = setTimeout(() => {
      buscarCiudades(consulta, corte.signal)
        .then((r) => {
          setLista(r)
          setEstado('listo')
        })
        .catch(() => corte.signal.aborted || setEstado('error'))
    }, 300)
    return () => {
      clearTimeout(espera)
      corte.abort()
    }
  }, [consulta])

  const fila = (c: Ciudad, borrable: boolean) => (
    <li key={`${c.lat},${c.lon}`}>
      <button className="fila" onClick={() => elegir(c)}>
        <strong>{c.nombre}</strong>
        {c.region && <span>{c.region}</span>}
      </button>
      {borrable && (
        <button className="quitar" aria-label={`Quitar ${c.nombre}`} onClick={() => quitar(c)}><Icono id="cerrar" /></button>
      )}
    </li>
  )

  return (
    <dialog ref={dialogo} className="hoja" aria-label="Buscar ciudad" onClose={cerrar} onClick={(e) => e.target === e.currentTarget && cerrar()}>
      <div className="hoja-interior">
        <div className="hoja-cabeza">
          <label className="campo">
            <Icono id="buscar" />
            <input
              type="search" autoFocus placeholder="Buscar ciudad" aria-label="Nombre de la ciudad" value={texto}
              autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="search" onChange={(e) => setTexto(e.target.value)}
            />
          </label>
          <button className="redondo" aria-label="Cerrar" onClick={cerrar}><Icono id="cerrar" /></button>
        </div>
        <button className="ubicar" onClick={ubicar}><Icono id="ubicacion" />Usar mi ubicación</button>
        <div className="resultados" aria-live="polite">
          {estado === 'inicio' && recientes.length > 0 && (
            <><h2>Recientes</h2><ul>{recientes.map((c) => fila(c, true))}</ul></>
          )}
          {estado === 'buscando' && <p>Buscando…</p>}
          {estado === 'error' && <p>No se pudo buscar. Revisa tu conexión e inténtalo otra vez.</p>}
          {estado === 'listo' && (lista.length ? <ul>{lista.map((c) => fila(c, false))}</ul> : <p>No encontré “{consulta}”. Prueba con otro nombre.</p>)}
        </div>
      </div>
    </dialog>
  )
}
