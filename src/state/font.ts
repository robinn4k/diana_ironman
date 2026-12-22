import Dexie, { type Table } from 'dexie'
import { isZip, pickFonts, unzip } from '../domain/zip'

/**
 * Fuente propia: los archivos se leen en el dispositivo y no salen de él. Van en otra base de datos
 * para no engordar las copias ni redistribuir una fuente con licencia.
 */
interface StoredFont { weight: number; name: string; data: ArrayBuffer }
class FontDB extends Dexie {
  fonts!: Table<StoredFont, number>
  constructor() { super('lazyiron-font'); this.version(1).stores({ fonts: 'weight' }) }
}
const store = new FontDB()
const FAMILY = 'Mi fuente'
let active: FontFace[] = []

/** Lee el grosor de la tabla OS/2; si no se puede, lo deduce del nombre. */
export function fontWeight(data: ArrayBuffer, name: string): number {
  try {
    const v = new DataView(data)
    for (let i = 0; i < v.getUint16(4); i++) {
      const at = 12 + i * 16
      if (v.getUint32(at) === 0x4f532f32) {
        const w = v.getUint16(v.getUint32(at + 8) + 4)
        if (w >= 1 && w <= 1000) return w
      }
    }
  } catch { /* formato comprimido */ }
  return /light|thin/i.test(name) ? 300 : /fat|black|heavy/i.test(name) ? 900 : /bold/i.test(name) ? 700 : 400
}

/**
 * Las versiones de prueba sustituyen los números (y la @) por un sello de la fundición. Se nota porque
 * el 1 y el 8 se dibujan igual: en ese caso esos caracteres se dejan a la fuente de la app.
 */
const WITHOUT_DIGITS = 'U+0-2F, U+3A-3F, U+41-10FFFF'
async function hasStampedDigits(data: ArrayBuffer): Promise<boolean> {
  const probe = await new FontFace('Prueba de fuente', data).load()
  document.fonts.add(probe)
  try {
    const g = Object.assign(document.createElement('canvas'), { width: 80, height: 60 }).getContext('2d', { willReadFrequently: true })!
    const draw = (c: string) => {
      g.clearRect(0, 0, 80, 60)
      g.font = "40px 'Prueba de fuente'"
      g.fillText(c, 5, 45)
      return g.getImageData(0, 0, 80, 60).data.join()
    }
    return draw('1') === draw('8')
  } finally { document.fonts.delete(probe) }
}

async function apply(fonts: StoredFont[]): Promise<void> {
  const faces = await Promise.all(fonts.map(async (f) => new FontFace(FAMILY, f.data, {
    weight: String(f.weight), ...(await hasStampedDigits(f.data) ? { unicodeRange: WITHOUT_DIGITS } : {}),
  }).load()))
  active.forEach((f) => document.fonts.delete(f))
  active = faces
  faces.forEach((f) => document.fonts.add(f))
  const root = document.documentElement.style
  for (const [v, next] of [['--app-font', 'Quicksand Variable'], ['--app-display', 'Comfortaa Variable']]) {
    if (faces.length) root.setProperty(v, `'${FAMILY}', '${next}', system-ui, sans-serif`)
    else root.removeProperty(v)
  }
}

export async function restoreFonts(): Promise<void> {
  try { await apply(await store.fonts.toArray()) } catch { /* se queda la fuente de la app */ }
}
/** Lanza un error si algún archivo no es una fuente válida; en ese caso no cambia nada. */
export async function installFonts(files: File[]): Promise<void> {
  const found = (await Promise.all(files.map(async (f) => {
    const data = await f.arrayBuffer()
    if (!isZip(data)) return [{ name: f.name, data }]
    return pickFonts(await unzip(data, (n) => pickFonts([{ name: n }]).length > 0)).map((x) => ({ ...x, name: x.name.split('/').at(-1)! }))
  }))).flat()
  if (!found.length) throw new Error('sin fuentes')
  const fonts = found.map((f) => ({ ...f, weight: fontWeight(f.data, f.name) }))
  // Un grosor por archivo; el último gana.
  const all = [...new Map([...(await store.fonts.toArray()), ...fonts].map((f) => [f.weight, f])).values()]
  await apply(all)
  await store.fonts.bulkPut(all)
}
export async function removeFonts(): Promise<void> { await store.fonts.clear(); await apply([]) }
export const installedFonts = async (): Promise<string[]> => (await store.fonts.toArray()).map((f) => f.name)
