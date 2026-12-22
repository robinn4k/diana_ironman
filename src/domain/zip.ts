export interface ZipEntry { name: string; data: ArrayBuffer }

export const isZip = (b: ArrayBuffer): boolean => b.byteLength > 22 && new DataView(b).getUint32(0) === 0x504b0304

/** Extrae los archivos de un ZIP normal (sin cifrar ni ZIP64) cuyo nombre pase el filtro. */
export async function unzip(buffer: ArrayBuffer, want: (name: string) => boolean): Promise<ZipEntry[]> {
  const v = new DataView(buffer)
  let end = buffer.byteLength - 22
  while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--
  if (end < 0) throw new Error('zip')
  const out: ZipEntry[] = []
  let at = v.getUint32(end + 16, true)
  for (let i = v.getUint16(end + 10, true); i > 0; i--) {
    if (v.getUint32(at, true) !== 0x02014b50) throw new Error('zip')
    const [method, size, nameLength] = [v.getUint16(at + 10, true), v.getUint32(at + 20, true), v.getUint16(at + 28, true)]
    const local = v.getUint32(at + 42, true)
    const name = new TextDecoder().decode(new Uint8Array(buffer, at + 46, nameLength))
    at += 46 + nameLength + v.getUint16(at + 30, true) + v.getUint16(at + 32, true)
    if (!want(name)) continue
    const start = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true)
    const raw = buffer.slice(start, start + size)
    if (method !== 0 && method !== 8) throw new Error('zip')
    out.push({ name, data: method === 0 ? raw : await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer() })
  }
  return out
}

/** Las letras de un ZIP: sin duplicados de macOS y, si la familia trae variante "Alternate", la normal. */
export function pickFonts<T extends { name: string }>(files: T[]): T[] {
  const fonts = files.filter((f) => /\.(ttf|otf|woff2?)$/i.test(f.name) && !/(^|\/)(__MACOSX|\._)/.test(f.name))
  const main = fonts.filter((f) => !/alternate|italic|oblique/i.test(f.name))
  const list = main.length ? main : fonts
  // La extragruesa se colaría en los botones: solo se usa si no hay negrita.
  const light = list.filter((f) => !/fat|black|heavy/i.test(f.name))
  return light.length ? light : list
}
