/** Idioma elegido en este dispositivo. Sin elección, español. */
export const LANGS = { es: 'Español', en: 'English', de: 'Deutsch' }
export type Lang = keyof typeof LANGS
const KEY = 'lazyiron.lang'

const read = (): Lang => {
  try {
    const v = localStorage.getItem(KEY)
    return v && v in LANGS ? (v as Lang) : 'es'
  } catch { return 'es' }
}
export const lang = read()
export const locale = { es: 'es-ES', en: 'en-GB', de: 'de-DE' }[lang]

/** Se recarga para que todo (fechas, números y textos) cambie a la vez. */
export function setLang(l: Lang) {
  if (l === lang) return
  localStorage.setItem(KEY, l)
  location.reload()
}
