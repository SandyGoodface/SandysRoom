import { horaCorta, redondear, tipoDe, type Pronostico } from './clima'

export type PrendaId =
  | 'ligera' | 'short' | 'playera' | 'pantalonLigero' | 'pantalon' | 'capaLigera' | 'sueterFino' | 'sueter'
  | 'chamarra' | 'chamarraGruesa' | 'bufanda' | 'termica' | 'abrigo' | 'gorro' | 'guantes' | 'paraguas'

export const PRENDAS: Record<PrendaId, { nombre: string; capa?: true }> = {
  ligera: { nombre: 'Ropa ligera', capa: true },
  short: { nombre: 'Short' },
  playera: { nombre: 'Playera', capa: true },
  pantalonLigero: { nombre: 'Pantalón ligero' },
  pantalon: { nombre: 'Pantalón' },
  capaLigera: { nombre: 'Capa ligera', capa: true },
  sueterFino: { nombre: 'Suéter delgado', capa: true },
  sueter: { nombre: 'Suéter', capa: true },
  chamarra: { nombre: 'Chamarra', capa: true },
  chamarraGruesa: { nombre: 'Chamarra gruesa', capa: true },
  bufanda: { nombre: 'Bufanda' },
  termica: { nombre: 'Térmica', capa: true },
  abrigo: { nombre: 'Abrigo', capa: true },
  gorro: { nombre: 'Gorro' },
  guantes: { nombre: 'Guantes' },
  paraguas: { nombre: 'Paraguas' },
}

export const LLUVIA_PARAGUAS = 40

interface Nivel {
  /** Aplica desde esta sensación térmica, inclusive */
  desde: number
  prendas: PrendaId[]
  /** Las que resumen el nivel en las listas pequeñas */
  clave: PrendaId[]
  frase: string
  extra: string
}

// Del más caluroso al más frío.
export const NIVELES: Nivel[] = [
  { desde: 28, prendas: ['ligera', 'short'], clave: ['ligera', 'short'], extra: 'Ropa ligera',
    frase: 'Hace calor: ropa ligera, short y a buscar la sombra.' },
  { desde: 22, prendas: ['playera', 'pantalonLigero'], clave: ['playera', 'pantalonLigero'], extra: 'Una playera',
    frase: 'Está muy agradable. Con playera y pantalón ligero vas bien.' },
  { desde: 17, prendas: ['playera', 'capaLigera', 'pantalon'], clave: ['playera', 'capaLigera'], extra: 'Una capa ligera',
    frase: 'Está templado: ponte una playera y una capa ligera que puedas quitarte.' },
  { desde: 12, prendas: ['playera', 'sueter', 'pantalon'], clave: ['sueter'], extra: 'Un suéter',
    frase: 'Está fresco. Con un suéter es suficiente.' },
  { desde: 7, prendas: ['playera', 'sueter', 'chamarra', 'pantalon'], clave: ['sueter', 'chamarra'], extra: 'Una chamarra',
    frase: 'Hace frío: ponte un suéter y encima una chamarra.' },
  { desde: 2, prendas: ['playera', 'sueterFino', 'sueter', 'chamarraGruesa', 'bufanda', 'pantalon'],
    clave: ['sueterFino', 'sueter', 'chamarraGruesa'], extra: 'Una chamarra gruesa',
    frase: 'Hace mucho frío: dos suéteres, chamarra gruesa y bufanda.' },
  { desde: -Infinity, prendas: ['termica', 'sueterFino', 'sueter', 'abrigo', 'gorro', 'guantes', 'pantalon'],
    clave: ['termica', 'abrigo', 'gorro'], extra: 'Un abrigo',
    frase: 'Está helando. Térmica, dos suéteres, abrigo, gorro y guantes.' },
]

/** Usa la sensación redondeada, la misma que se lee en pantalla. */
export function nivelDe(sensacion: number): number {
  const s = redondear(sensacion)
  return NIVELES.findIndex((n) => s >= n.desde)
}

export type AvisoId = 'paraguas' | 'capa' | 'sol' | 'lentes' | 'agua' | 'viento' | 'botas'
export interface Aviso { id: AvisoId; titulo: string; detalle: string }

export interface Conjunto {
  frase: string
  prendas: PrendaId[]
  capas: number
  avisos: Aviso[]
}

export function vestir(p: Pronostico): Conjunto {
  const i = nivelDe(p.actual.sensacion)
  const nivel = NIVELES[i]!
  // Lo que queda de hoy; de noche, al menos las próximas 6 horas.
  const hoy = p.ahora.slice(0, 10)
  const resto = p.horas.filter((h, k) => k < 6 || h.tiempo.startsWith(hoy))
  const mayor = (f: (h: (typeof resto)[number]) => number) => resto.reduce((a, b) => (f(b) > f(a) ? b : a))

  const lluvia = mayor((h) => h.lluvia)
  const fria = mayor((h) => -h.sensacion)
  const uv = mayor((h) => h.uv)
  const calor = mayor((h) => h.sensacion)
  const viento = mayor((h) => h.viento)
  const paraguas = lluvia.lluvia >= LLUVIA_PARAGUAS
  const iFria = nivelDe(fria.sensacion)
  // Una prenda más solo tiene sentido desde la capa ligera hacia el frío.
  const refresca = iFria > i && iFria >= 2
  const nieva = [p.actual.codigo, ...resto.map((h) => h.codigo)].some((c) => tipoDe(c) === 'nieve')

  const avisos: Aviso[] = []
  if (paraguas)
    avisos.push({ id: 'paraguas', titulo: 'Paraguas', detalle: `${redondear(lluvia.lluvia)} % de lluvia hacia las ${horaCorta(lluvia.tiempo)}` })
  if (refresca)
    avisos.push({ id: 'capa', titulo: NIVELES[iFria]!.extra, detalle: `A las ${horaCorta(fria.tiempo)} se sentirán ${redondear(fria.sensacion)}°` })
  if (nieva) avisos.push({ id: 'botas', titulo: 'Botas', detalle: 'Hay nieve y el piso puede estar resbaloso' })
  if (uv.uv >= 6) avisos.push({ id: 'sol', titulo: 'Bloqueador', detalle: `Índice UV de ${redondear(uv.uv)} hacia las ${horaCorta(uv.tiempo)}` })
  if (uv.uv >= 3 && ['despejado', 'parcial'].includes(tipoDe(uv.codigo)))
    avisos.push({ id: 'lentes', titulo: 'Lentes de sol', detalle: 'Habrá sol directo' })
  if (calor.sensacion >= 30) avisos.push({ id: 'agua', titulo: 'Agua', detalle: `La sensación llega a ${redondear(calor.sensacion)}°` })
  if (viento.viento >= 35) avisos.push({ id: 'viento', titulo: 'Algo contra el viento', detalle: `Viento de hasta ${redondear(viento.viento)} km/h` })

  const cola = paraguas ? ' Y lleva paraguas, que puede llover.' : refresca ? (i < 3 ? ' Más tarde refresca.' : ' Más tarde hará más frío.') : ''
  return {
    frase: nivel.frase + cola,
    prendas: paraguas ? [...nivel.prendas, 'paraguas'] : nivel.prendas,
    capas: nivel.prendas.filter((x) => PRENDAS[x].capa).length,
    avisos,
  }
}
