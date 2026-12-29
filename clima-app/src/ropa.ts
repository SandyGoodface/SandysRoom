import { horaCorta, redondear, tipoDe, type Dia, type Hora, type Pronostico } from './clima'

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
  /** La misma idea para una hora o un día que aún no llega */
  futuro: string
  extra: string
}

// Del más caluroso al más frío.
export const NIVELES: Nivel[] = [
  { desde: 28, prendas: ['ligera', 'short'], clave: ['ligera', 'short'], extra: 'Ropa ligera',
    frase: 'Hace calor: ropa ligera, short y a buscar la sombra.',
    futuro: 'Hará calor: ropa ligera y short.' },
  { desde: 22, prendas: ['playera', 'pantalonLigero'], clave: ['playera', 'pantalonLigero'], extra: 'Una playera',
    frase: 'Está muy agradable. Con playera y pantalón ligero vas bien.',
    futuro: 'Estará muy agradable: playera y pantalón ligero.' },
  { desde: 17, prendas: ['playera', 'capaLigera', 'pantalon'], clave: ['playera', 'capaLigera'], extra: 'Una capa ligera',
    frase: 'Está templado: ponte una playera y una capa ligera que puedas quitarte.',
    futuro: 'Estará templado: playera y una capa ligera que puedas quitarte.' },
  { desde: 12, prendas: ['playera', 'sueter', 'pantalon'], clave: ['sueter'], extra: 'Un suéter',
    frase: 'Está fresco. Con un suéter es suficiente.',
    futuro: 'Estará fresco. Con un suéter es suficiente.' },
  { desde: 7, prendas: ['playera', 'sueter', 'chamarra', 'pantalon'], clave: ['sueter', 'chamarra'], extra: 'Una chamarra',
    frase: 'Hace frío: ponte un suéter y encima una chamarra.',
    futuro: 'Hará frío: un suéter y encima una chamarra.' },
  { desde: 2, prendas: ['playera', 'sueterFino', 'sueter', 'chamarraGruesa', 'bufanda', 'pantalon'],
    clave: ['sueterFino', 'sueter', 'chamarraGruesa'], extra: 'Una chamarra gruesa',
    frase: 'Hace mucho frío: dos suéteres, chamarra gruesa y bufanda.',
    futuro: 'Hará mucho frío: dos suéteres, chamarra gruesa y bufanda.' },
  { desde: -Infinity, prendas: ['termica', 'sueterFino', 'sueter', 'abrigo', 'gorro', 'guantes', 'pantalon'],
    clave: ['termica', 'abrigo', 'gorro'], extra: 'Un abrigo',
    frase: 'Está helando. Térmica, dos suéteres, abrigo, gorro y guantes.',
    futuro: 'Estará helando: térmica, dos suéteres, abrigo, gorro y guantes.' },
]

/** Usa la sensación redondeada, la misma que se lee en pantalla. */
export function nivelDe(sensacion: number): number {
  const s = redondear(sensacion)
  return NIVELES.findIndex((n) => s >= n.desde)
}

/** Las pocas prendas que resumen un conjunto, para verlo de un vistazo. */
export const claveDe = (sensacion: number, c: Conjunto): PrendaId[] => {
  const { clave } = NIVELES[nivelDe(sensacion)]!
  return c.prendas.includes('paraguas') ? [...clave, 'paraguas'] : clave
}

export type AvisoId = 'paraguas' | 'capa' | 'sol' | 'lentes' | 'agua' | 'viento' | 'botas' | 'tela'
export interface Aviso { id: AvisoId; titulo: string; detalle: string }

export interface Conjunto {
  frase: string
  prendas: PrendaId[]
  capas: number
  avisos: Aviso[]
}

interface Condiciones {
  sensacion: number
  /** Horas durante las que se usará la ropa */
  horas: Hora[]
  futuro?: boolean
}

/** Elige prendas y avisos con todo lo que se sabe: sensación, lluvia, viento, humedad, UV y nieve. */
function elegir({ sensacion, horas, futuro }: Condiciones): Conjunto {
  const i = nivelDe(sensacion)
  const nivel = NIVELES[i]!
  const mayor = (f: (h: Hora) => number) => horas.reduce((a, b) => (f(b) > f(a) ? b : a))
  // Con una sola hora sobra decir a qué hora.
  const varias = horas.length > 1
  const hacia = (h: Hora) => (varias ? ` hacia las ${horaCorta(h.tiempo)}` : '')

  const lluvia = mayor((h) => h.lluvia)
  const aguacero = mayor((h) => h.mm)
  const fria = mayor((h) => (+h.tiempo.slice(11, 13) >= 8 || !futuro ? -h.sensacion : -Infinity))
  const uv = mayor((h) => h.uv)
  const calor = Math.max(sensacion, mayor((h) => h.sensacion).sensacion)
  const viento = mayor((h) => h.viento)
  const rachas = mayor((h) => h.rachas)
  const bochorno = mayor((h) => (h.sensacion >= 25 ? h.humedad : 0))
  const paraguas = redondear(lluvia.lluvia) >= LLUVIA_PARAGUAS
  const iFria = nivelDe(fria.sensacion)
  // Una prenda más solo tiene sentido desde la capa ligera hacia el frío.
  const refresca = varias && iFria > i && iFria >= 2

  const avisos: Aviso[] = []
  if (paraguas)
    avisos.push({ id: 'paraguas', titulo: 'Paraguas', detalle: `${redondear(lluvia.lluvia)} % de lluvia${hacia(lluvia)}` })
  if (paraguas && rachas.rachas >= 40)
    avisos.push({ id: 'capa', titulo: 'Impermeable', detalle: `Con rachas de ${redondear(rachas.rachas)} km/h el paraguas puede no bastar` })
  if (refresca)
    avisos.push({ id: 'capa', titulo: NIVELES[iFria]!.extra, detalle: `A las ${horaCorta(fria.tiempo)} se sentirán ${redondear(fria.sensacion)}°` })
  if (horas.some((h) => tipoDe(h.codigo) === 'nieve'))
    avisos.push({ id: 'botas', titulo: 'Botas', detalle: 'Hay nieve y el piso puede estar resbaloso' })
  else if (paraguas && aguacero.mm >= 4)
    avisos.push({ id: 'botas', titulo: 'Zapatos para agua', detalle: `Puede llover fuerte${hacia(aguacero)}` })
  if (uv.uv >= 6) avisos.push({ id: 'sol', titulo: 'Bloqueador', detalle: `Índice UV de ${redondear(uv.uv)}${hacia(uv)}` })
  if (uv.uv >= 3 && ['despejado', 'parcial'].includes(tipoDe(uv.codigo)))
    avisos.push({ id: 'lentes', titulo: 'Lentes de sol', detalle: 'Habrá sol directo' })
  if (redondear(calor) >= 30) avisos.push({ id: 'agua', titulo: 'Agua', detalle: `La sensación llega a ${redondear(calor)}°` })
  if (bochorno.sensacion >= 25 && bochorno.humedad >= 70)
    avisos.push({ id: 'tela', titulo: 'Tela fresca', detalle: `Algodón o lino: hay ${redondear(bochorno.humedad)} % de humedad` })
  if (viento.viento >= 35) avisos.push({ id: 'viento', titulo: 'Algo contra el viento', detalle: `Viento de hasta ${redondear(viento.viento)} km/h${hacia(viento)}` })
  else if (!paraguas && rachas.rachas >= 45)
    avisos.push({ id: 'viento', titulo: 'Algo contra el viento', detalle: `Rachas de hasta ${redondear(rachas.rachas)} km/h${hacia(rachas)}` })

  const cola = paraguas ? ' Y lleva paraguas, que puede llover.' : refresca ? (i < 3 ? ' Más tarde refresca.' : ' Más tarde hará más frío.') : ''
  return {
    frase: (futuro ? nivel.futuro : nivel.frase) + cola,
    prendas: paraguas ? [...nivel.prendas, 'paraguas'] : nivel.prendas,
    capas: nivel.prendas.filter((x) => PRENDAS[x].capa).length,
    avisos,
  }
}

/** Para salir ahora: la sensación actual y lo que queda de hoy (de noche, al menos 6 horas). */
export function vestir(p: Pronostico): Conjunto {
  const hoy = p.ahora.slice(0, 10)
  const horas = p.horas.filter((h, k) => k < 6 || h.tiempo.startsWith(hoy))
  horas[0] = { ...horas[0]!, codigo: p.actual.codigo }
  return elegir({ sensacion: p.actual.sensacion, horas })
}

export const vestirHora = (h: Hora): Conjunto => elegir({ sensacion: h.sensacion, horas: [h], futuro: true })

export const vestirDia = (d: Dia): Conjunto => elegir({ sensacion: d.sensacion, horas: d.horas, futuro: true })
