import type { Crudo } from './clima'

/** Pronóstico inventado y constante, solo para las pruebas. Empieza el 2026-01-10 a las 0 h (UTC). */
export function crudo(o: { temp?: number; lluvia?: number; codigo?: number; hora?: string; uv?: number } = {}): Crudo {
  const { temp = 20, lluvia = 0, codigo = 0, hora = '12:00', uv = 0 } = o
  const fechas = Array.from({ length: 8 }, (_, i) => `2026-01-${10 + i}`)
  const time = fechas.flatMap((f) => Array.from({ length: 24 }, (_, h) => `${f}T${String(h).padStart(2, '0')}:00`))
  const lleno = <T,>(v: T) => time.map(() => v)
  const dias = <T,>(v: T) => fechas.map(() => v)
  return {
    utc_offset_seconds: 0,
    current: { time: `2026-01-10T${hora}`, temperature_2m: temp, apparent_temperature: temp, is_day: 1, weather_code: codigo, wind_speed_10m: 5 },
    hourly: {
      time, temperature_2m: lleno(temp), apparent_temperature: lleno(temp), precipitation_probability: lleno(lluvia),
      weather_code: lleno(codigo), is_day: time.map((t) => (+t.slice(11, 13) >= 7 && +t.slice(11, 13) < 18 ? 1 : 0)),
      uv_index: lleno(uv), wind_speed_10m: lleno(5), wind_gusts_10m: lleno(9),
      relative_humidity_2m: lleno(40), precipitation: lleno(0),
    },
    daily: {
      time: fechas, weather_code: dias(codigo), temperature_2m_max: dias(temp + 4), temperature_2m_min: dias(temp - 4),
      precipitation_probability_max: dias(lluvia), sunrise: fechas.map((f) => f + 'T07:00'), sunset: fechas.map((f) => f + 'T18:00'),
    },
  }
}
