import { execFileSync } from 'node:child_process'
import { expect, it } from 'vitest'
import { isZip, pickFonts, unzip } from './zip'

/** ZIP real con un archivo comprimido y otro sin comprimir, hecho con Python. */
const bytes = Buffer.from(execFileSync('python3', ['-c', `
import zipfile,io,base64
b=io.BytesIO(); z=zipfile.ZipFile(b,'w')
z.writestr('d/A-Bold.ttf','hola '*500,zipfile.ZIP_DEFLATED); z.writestr('B.otf','tal cual',zipfile.ZIP_STORED); z.writestr('x.pdf','no'); z.close()
print(base64.b64encode(b.getvalue()).decode())`]).toString(), 'base64')
const zip = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length) as ArrayBuffer

it('extrae solo lo pedido, comprimido o no', async () => {
  expect(isZip(zip)).toBe(true)
  const files = await unzip(zip, (n) => /\.(ttf|otf)$/.test(n))
  expect(files.map((f) => [f.name, new TextDecoder().decode(f.data)])).toEqual([['d/A-Bold.ttf', 'hola '.repeat(500)], ['B.otf', 'tal cual']])
})
it('rechaza un ZIP cortado', async () => {
  await expect(unzip(zip.slice(0, 200), () => true)).rejects.toThrow()
})
it('de una familia completa elige la normal, sin Alternate ni extragruesa', () => {
  const names = ['A-Alternate-Bold.ttf', 'A-Bold.ttf', 'A-Fat.ttf', 'A-Light.ttf', '__MACOSX/._A-Bold.ttf', 'l.pdf'].map((name) => ({ name }))
  expect(pickFonts(names).map((f) => f.name)).toEqual(['A-Bold.ttf', 'A-Light.ttf'])
})
