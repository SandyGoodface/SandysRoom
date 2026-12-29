import { fechaLarga, horaCorta, luz, nombreDia, type Hora, type Momento, type Pronostico } from './clima'
import { horasDesdeAhora } from './Piezas'
import { vestir, vestirDia, vestirHora, type Conjunto } from './ropa'

/** Lo que la persona eligió ver; vacío significa "ahora". */
export interface Seleccion { dia?: string; hora?: string }

/** Todo lo que muestra la pantalla para una selección. */
export interface Vista {
  ahora: boolean
  cuando: string
  temp: number
  sensacion: number
  codigo: number
  max: number
  min: number
  conjunto: Conjunto
  tituloRopa: string
  tituloDatos: string
  /** Horas que resumen los detalles */
  datos: Hora[]
  sol: { amanecer: string; atardecer: string }
  tira: { titulo: string; horas: Hora[]; ahora: boolean }
  elegida?: string
  /** Día resaltado en la lista de 7 días */
  fecha: string
  cielo: { momento: Momento; avance: number }
}

export function verVista(p: Pronostico, { dia: fechaDia, hora: tiempo }: Seleccion): Vista {
  const proximas = horasDesdeAhora(p)
  const actual = proximas[0]!
  const dia = p.dias.slice(1).find((d) => d.fecha === fechaDia)
  const horas = dia?.horas ?? proximas
  const tira = dia
    ? { titulo: `${nombreDia(dia.fecha, p.dias.indexOf(dia))} por hora`, horas, ahora: false }
    : { titulo: 'Próximas horas', horas, ahora: true }

  // Si la hora elegida ya pasó, se vuelve a "ahora".
  const hora = horas.find((h) => h.tiempo === tiempo && h !== actual)
  if (dia && !hora) {
    const i = p.dias.indexOf(dia)
    return {
      ahora: false, cuando: i === 1 ? `Mañana, ${fechaLarga(dia.fecha).toLowerCase()}` : fechaLarga(dia.fecha),
      temp: dia.max, sensacion: dia.sensacion, codigo: dia.codigo, max: dia.max, min: dia.min,
      conjunto: vestirDia(dia), tituloRopa: `Ropa para ${i === 1 ? 'mañana' : 'el ' + nombreDia(dia.fecha, i).toLowerCase()}`,
      tituloDatos: 'Detalles del día', datos: dia.horas, sol: dia, tira, fecha: dia.fecha, cielo: { momento: 'dia', avance: 0.6 },
    }
  }

  const h = hora ?? actual
  const i = Math.max(0, p.dias.findIndex((d) => h.tiempo.startsWith(d.fecha)))
  const suDia = p.dias[i]!
  const corta = horaCorta(h.tiempo)
  const aLas = `a ${corta.startsWith('1 ') ? 'la' : 'las'} ${corta}`
  return {
    ahora: !hora,
    cuando: hora ? `${nombreDia(suDia.fecha, i)} ${aLas}` : 'Ahora',
    temp: h.temp, sensacion: h.sensacion, codigo: h.codigo,
    max: i ? suDia.max : p.hoy.max, min: i ? suDia.min : p.hoy.min,
    conjunto: hora ? vestirHora(h) : vestir(p),
    tituloRopa: hora ? `Ropa ${aLas}` : 'Qué ponerme hoy',
    tituloDatos: hora ? `Detalles ${aLas}` : 'Detalles de ahora',
    datos: [h], sol: suDia, tira, elegida: h.tiempo, fecha: suDia.fecha,
    cielo: luz(hora ? h.tiempo : p.ahora, suDia, h.esDia),
  }
}
