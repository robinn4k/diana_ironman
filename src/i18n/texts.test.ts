import { expect, it } from 'vitest'
import { de } from './de'
import { en } from './en'
import { es } from './es'

const flat = (o: object, p = ''): Record<string, unknown> =>
  Object.entries(o).reduce((a, [k, v]) => (v && typeof v === 'object' ? { ...a, ...flat(v, `${p}${k}.`) } : { ...a, [p + k]: v }), {})

it.each([['en', en], ['de', de]])('%s tiene los mismos textos que el español, sin huecos', (_, texts) => {
  const a = flat(es), b = flat(texts)
  expect(Object.keys(b).sort()).toEqual(Object.keys(a).sort())
  for (const k in a) if (a[k] !== '') expect(b[k], k).toBeTruthy()
})
