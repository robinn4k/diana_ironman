import { de } from './de'
import { en } from './en'
import { es, type Texts } from './es'
import { lang } from './lang'

/** Todos los textos visibles de la app, en el idioma elegido. */
export const t: Texts = { es, en, de }[lang]
