export interface Ciudad {
  nombre: string
  region?: string
  lat: number
  lon: number
  /** true cuando viene del GPS y no de la búsqueda */
  gps?: boolean
}

/** Respuesta de Open-Meteo (solo los campos pedidos). Las horas son locales de la ciudad. */
export interface Crudo {
  utc_offset_seconds: number
  current: {
    time: string
    temperature_2m: number
    apparent_temperature: number
    is_day: number
    weather_code: number
    wind_speed_10m: number
  }
  hourly: {
    time: string[]
    temperature_2m: number[]
    apparent_temperature: number[]
    precipitation_probability: (number | null)[]
    weather_code: number[]
    is_day: number[]
    uv_index: (number | null)[]
    wind_speed_10m: number[]
    wind_gusts_10m: (number | null)[]
    relative_humidity_2m: number[]
    precipitation: (number | null)[]
  }
  daily: {
    time: string[]
    weather_code: number[]
    temperature_2m_max: number[]
    temperature_2m_min: number[]
    precipitation_probability_max: (number | null)[]
    sunrise: string[]
    sunset: string[]
  }
}

export interface Hora {
  /** AAAA-MM-DDTHH:mm, hora local de la ciudad */
  tiempo: string
  temp: number
  sensacion: number
  lluvia: number
  codigo: number
  esDia: boolean
  uv: number
  /** km/h */
  viento: number
  rachas: number
  /** % */
  humedad: number
  /** mm en la hora */
  mm: number
}

export interface Dia {
  fecha: string
  codigo: number
  max: number
  min: number
  lluvia: number
  /** Sensación media entre las 8 y las 20 h: con ella se elige la ropa del día. */
  sensacion: number
  amanecer: string
  atardecer: string
  /** Las 24 horas; en el caso de hoy, solo las que quedan. */
  horas: Hora[]
}

export interface Pronostico {
  /** Hora local de la ciudad */
  ahora: string
  actual: { temp: number; sensacion: number; codigo: number; esDia: boolean; viento: number }
  hoy: { max: number; min: number; amanecer: string; atardecer: string }
  horas: Hora[]
  dias: Dia[]
}

/** Redondea sin producir nunca "-0". */
export const redondear = (n: number) => Math.round(n) || 0

export function urlPronostico(c: Ciudad): string {
  const q = new URLSearchParams({
    latitude: c.lat.toFixed(3),
    longitude: c.lon.toFixed(3),
    current: 'temperature_2m,apparent_temperature,is_day,weather_code,wind_speed_10m',
    hourly:
      'temperature_2m,apparent_temperature,precipitation_probability,weather_code,is_day,uv_index,wind_speed_10m,wind_gusts_10m,relative_humidity_2m,precipitation',
    daily:
      'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset',
    timezone: 'auto',
    forecast_days: '8',
  })
  return `https://api.open-meteo.com/v1/forecast?${q}`
}

export async function pedirPronostico(c: Ciudad, signal: AbortSignal): Promise<Crudo> {
  const r = await fetch(urlPronostico(c), { signal })
  if (!r.ok) throw new Error(`Open-Meteo respondió ${r.status}`)
  return r.json()
}

export async function buscarCiudades(texto: string, signal: AbortSignal): Promise<Ciudad[]> {
  const q = new URLSearchParams({ name: texto, count: '8', language: 'es', format: 'json' })
  const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${q}`, { signal })
  if (!r.ok) throw new Error(`Open-Meteo respondió ${r.status}`)
  const { results = [] } = (await r.json()) as {
    results?: { name: string; admin1?: string; country?: string; latitude: number; longitude: number }[]
  }
  return results.map((x) => ({
    nombre: x.name,
    region: [x.admin1, x.country].filter((s) => s && s !== x.name).join(', '),
    lat: x.latitude,
    lon: x.longitude,
  }))
}

const media = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length

/**
 * Convierte la respuesta en lo que muestra la pantalla para el instante `ms`.
 * Devuelve null si el pronóstico guardado ya no cubre ese momento.
 */
export function interpretar(d: Crudo, ms: number): Pronostico | null {
  const ahora = new Date(ms + d.utc_offset_seconds * 1000).toISOString().slice(0, 16)
  const h = d.hourly
  const todas: Hora[] = h.time.map((tiempo, i) => ({
    tiempo,
    temp: h.temperature_2m[i]!,
    sensacion: h.apparent_temperature[i]!,
    lluvia: h.precipitation_probability[i] ?? 0,
    codigo: h.weather_code[i]!,
    esDia: h.is_day[i] === 1,
    uv: h.uv_index[i] ?? 0,
    viento: h.wind_speed_10m[i]!,
    rachas: h.wind_gusts_10m[i] ?? h.wind_speed_10m[i]!,
    humedad: h.relative_humidity_2m[i]!,
    mm: h.precipitation[i] ?? 0,
  }))
  const inicio = todas.findIndex((x) => x.tiempo.slice(0, 13) === ahora.slice(0, 13))
  const iHoy = d.daily.time.indexOf(ahora.slice(0, 10))
  const estaHora = todas[inicio]
  if (!estaHora || iHoy < 0) return null

  // La lectura "actual" caduca: con datos guardados de hace rato se usa el pronóstico de esta hora.
  const edadMin = (Date.parse(ahora + 'Z') - Date.parse(d.current.time + 'Z')) / 60000
  const actual =
    edadMin < 60
      ? {
          temp: d.current.temperature_2m,
          sensacion: d.current.apparent_temperature,
          codigo: d.current.weather_code,
          esDia: d.current.is_day === 1,
          viento: d.current.wind_speed_10m,
        }
      : estaHora

  const dias: Dia[] = d.daily.time
    .map((fecha, i) => {
      const horas = todas.filter((x) => x.tiempo.startsWith(fecha))
      const deldia = horas.filter((x) => {
        const hora = +x.tiempo.slice(11, 13)
        return hora >= 8 && hora <= 20
      })
      const quedan = i === iHoy ? horas.slice(+ahora.slice(11, 13)) : horas
      return {
        fecha,
        codigo: d.daily.weather_code[i]!,
        max: d.daily.temperature_2m_max[i]!,
        min: d.daily.temperature_2m_min[i]!,
        // Hoy ya no importa la lluvia que pasó.
        lluvia: i === iHoy ? Math.max(...quedan.map((x) => x.lluvia)) : (d.daily.precipitation_probability_max[i] ?? 0),
        sensacion: deldia.length ? media(deldia.map((x) => x.sensacion)) : d.daily.temperature_2m_max[i]!,
        amanecer: d.daily.sunrise[i]!,
        atardecer: d.daily.sunset[i]!,
        horas: quedan,
      }
    })
    .slice(iHoy, iHoy + 7)

  const hoy = dias[0]!
  return {
    ahora,
    actual,
    hoy: {
      // La lectura real puede superar lo pronosticado.
      max: Math.max(hoy.max, actual.temp),
      min: Math.min(hoy.min, actual.temp),
      amanecer: d.daily.sunrise[iHoy]!,
      atardecer: d.daily.sunset[iHoy]!,
    },
    horas: todas.slice(inicio, inicio + 24),
    dias,
  }
}

export type Tipo = 'despejado' | 'parcial' | 'nublado' | 'niebla' | 'lluvia' | 'nieve' | 'tormenta'

export function tipoDe(codigo: number): Tipo {
  if (codigo >= 95) return 'tormenta'
  if ((codigo >= 71 && codigo <= 77) || codigo === 85 || codigo === 86) return 'nieve'
  if (codigo >= 51) return 'lluvia'
  if (codigo >= 45) return 'niebla'
  if (codigo === 3) return 'nublado'
  if (codigo === 2) return 'parcial'
  return 'despejado'
}

const DESCRIPCION: Record<number, string> = {
  0: 'Despejado', 1: 'Casi despejado', 2: 'Algunas nubes', 3: 'Nublado',
  45: 'Niebla', 48: 'Niebla helada',
  51: 'Llovizna ligera', 53: 'Llovizna', 55: 'Llovizna intensa', 56: 'Llovizna helada', 57: 'Llovizna helada',
  61: 'Lluvia ligera', 63: 'Lluvia', 65: 'Lluvia fuerte', 66: 'Lluvia helada', 67: 'Lluvia helada',
  71: 'Nevada ligera', 73: 'Nevada', 75: 'Nevada fuerte', 77: 'Granos de nieve',
  80: 'Chubascos ligeros', 81: 'Chubascos', 82: 'Chubascos fuertes', 85: 'Chubascos de nieve', 86: 'Chubascos de nieve',
  95: 'Tormenta', 96: 'Tormenta con granizo', 99: 'Tormenta con granizo',
}
export const describir = (codigo: number) => DESCRIPCION[codigo] ?? 'Variable'

export function horaCorta(tiempo: string): string {
  const h = +tiempo.slice(11, 13)
  return `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`
}

export function nombreDia(fecha: string, i: number): string {
  if (i === 0) return 'Hoy'
  if (i === 1) return 'Mañana'
  const s = new Intl.DateTimeFormat('es-MX', { weekday: 'long', timeZone: 'UTC' }).format(new Date(fecha + 'T12:00Z'))
  return s[0]!.toUpperCase() + s.slice(1)
}

export function horaExacta(tiempo: string): string {
  const h = +tiempo.slice(11, 13)
  return `${h % 12 || 12}:${tiempo.slice(14, 16)} ${h < 12 ? 'am' : 'pm'}`
}

export function fechaLarga(fecha: string): string {
  const s = new Intl.DateTimeFormat('es-MX', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(fecha.slice(0, 10) + 'T12:00Z'))
  return s[0]!.toUpperCase() + s.slice(1)
}

export type Momento = 'amanecer' | 'dia' | 'atardecer' | 'noche'

const minutos = (t: string) => +t.slice(11, 13) * 60 + +t.slice(14, 16)

/** Parte del día y avance del sol (0 = sale, 1 = se mete). */
export function luz(p: Pronostico): { momento: Momento; avance: number } {
  const m = minutos(p.ahora)
  const sale = minutos(p.hoy.amanecer)
  const mete = minutos(p.hoy.atardecer)
  // Días y noches polares: no hay amanecer utilizable.
  if (!(mete > sale)) return { momento: p.actual.esDia ? 'dia' : 'noche', avance: 0.5 }
  const avance = Math.min(1, Math.max(0, (m - sale) / (mete - sale)))
  if (m >= sale - 30 && m < sale + 50) return { momento: 'amanecer', avance }
  if (m >= mete - 60 && m < mete + 30) return { momento: 'atardecer', avance }
  return { momento: m >= sale && m < mete ? 'dia' : 'noche', avance }
}
