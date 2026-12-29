import { describe, expect, it } from 'vitest'
import { interpretar, luz, type Crudo } from './clima'
import { crudo } from './datosPrueba'
import { vestir, vestirDia, vestirHora } from './ropa'

const en = (d: Crudo, hora = '12:10') => interpretar(d, Date.parse(`2026-01-10T${hora}Z`))!
const con = (o: Parameters<typeof crudo>[0]) => vestir(en(crudo(o)))

describe('ropa según la sensación térmica', () => {
  it.each([
    [35, ['ligera', 'short'], 1],
    [28, ['ligera', 'short'], 1],
    [27, ['playera', 'pantalonLigero'], 1],
    [22, ['playera', 'pantalonLigero'], 1],
    [21, ['playera', 'capaLigera', 'pantalon'], 2],
    [17, ['playera', 'capaLigera', 'pantalon'], 2],
    [16, ['playera', 'sueter', 'pantalon'], 2],
    [12, ['playera', 'sueter', 'pantalon'], 2],
    [11, ['playera', 'sueter', 'chamarra', 'pantalon'], 3],
    [7, ['playera', 'sueter', 'chamarra', 'pantalon'], 3],
    [6, ['playera', 'sueterFino', 'sueter', 'chamarraGruesa', 'bufanda', 'pantalon'], 4],
    [2, ['playera', 'sueterFino', 'sueter', 'chamarraGruesa', 'bufanda', 'pantalon'], 4],
    [1, ['termica', 'sueterFino', 'sueter', 'abrigo', 'gorro', 'guantes', 'pantalon'], 4],
    [-15, ['termica', 'sueterFino', 'sueter', 'abrigo', 'gorro', 'guantes', 'pantalon'], 4],
  ])('%i °C', (temp, prendas, capas) => {
    const c = con({ temp })
    expect(c.prendas).toEqual(prendas)
    expect(c.capas).toBe(capas)
  })

  it('usa la sensación y no la temperatura', () => {
    const d = crudo({ temp: 20 })
    d.current.apparent_temperature = 9
    expect(vestir(en(d)).prendas).toContain('chamarra')
  })

  it('paraguas solo desde 40 %', () => {
    expect(con({ lluvia: 39 }).prendas).not.toContain('paraguas')
    const c = con({ lluvia: 40 })
    expect(c.prendas).toContain('paraguas')
    expect(c.avisos[0]!.id).toBe('paraguas')
  })

  it('ignora la lluvia que ya pasó', () => {
    const d = crudo()
    d.hourly.precipitation_probability[5] = 90
    expect(vestir(en(d)).prendas).not.toContain('paraguas')
  })

  it('avisa si más tarde hace falta otra capa', () => {
    const d = crudo({ temp: 20 })
    d.hourly.apparent_temperature[21] = 13
    expect(vestir(en(d)).avisos).toEqual([{ id: 'capa', titulo: 'Un suéter', detalle: 'A las 9 pm se sentirán 13°' }])
  })
})

describe('ropa de una hora o un día', () => {
  it('la hora usa solo sus propias condiciones', () => {
    const d = crudo({ temp: 20 })
    d.hourly.apparent_temperature[18] = 9
    d.hourly.precipitation_probability[18] = 60
    d.hourly.wind_gusts_10m[18] = 50
    const p = en(d)
    const a = vestirHora(p.horas[6]!)
    expect(a.prendas).toEqual(['playera', 'sueter', 'chamarra', 'pantalon', 'paraguas'])
    expect(a.avisos.map((x) => x.titulo)).toEqual(['Paraguas', 'Impermeable'])
    expect(a.avisos[0]!.detalle).toBe('60 % de lluvia')
    expect(vestirHora(p.horas[5]!)).toMatchObject({ prendas: ['playera', 'capaLigera', 'pantalon'], avisos: [] })
  })

  it('el día junta sus 24 horas y dice cuándo', () => {
    const d = crudo({ temp: 24 })
    d.hourly.precipitation_probability[24 + 17] = 70
    d.hourly.apparent_temperature[24 + 22] = 14
    d.hourly.apparent_temperature[24 + 3] = 1 // de madrugada: no cuenta
    const dia = en(d).dias[1]!
    expect(dia.horas).toHaveLength(24)
    expect(vestirDia(dia).avisos.map((x) => x.detalle)).toEqual(['70 % de lluvia hacia las 5 pm', 'A las 10 pm se sentirán 14°'])
  })

  it('hoy solo cuenta lo que queda', () => {
    const d = crudo()
    d.hourly.precipitation_probability[5] = 90
    const hoy = en(d).dias[0]!
    expect(hoy.lluvia).toBe(0)
    expect(hoy.horas).toHaveLength(12)
  })
})

describe('pronóstico', () => {
  it('24 horas y 7 días desde ahora', () => {
    const p = en(crudo(), '23:30')
    expect(p.horas).toHaveLength(24)
    expect(p.horas[0]!.tiempo).toBe('2026-01-10T23:00')
    expect(p.dias).toHaveLength(7)
  })

  it('usa la hora local de la ciudad', () => {
    const d = crudo()
    d.utc_offset_seconds = -8 * 3600
    expect(interpretar(d, Date.parse('2026-01-11T04:00Z'))!.ahora).toBe('2026-01-10T20:00')
  })

  it('con datos guardados viejos usa el pronóstico de la hora, y null si ya no alcanza', () => {
    const d = crudo({ hora: '08:00' })
    d.current.temperature_2m = 3
    expect(en(d).actual.temp).toBe(20)
    expect(interpretar(d, Date.parse('2026-02-10T12:00Z'))).toBeNull()
  })

  it('momento del día', () => {
    const m = (h: string) => luz(`2026-01-10T${h}`, en(crudo()).dias[0]!, true).momento
    expect([m('03:00'), m('07:10'), m('12:00'), m('17:40'), m('19:00')]).toEqual(['noche', 'amanecer', 'dia', 'atardecer', 'noche'])
  })
})
