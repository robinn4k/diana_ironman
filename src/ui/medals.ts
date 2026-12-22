import type { AchievementId } from '../domain/game'
import type { Pet } from '../domain/pets'

const files = import.meta.glob<string>('../assets/logros/*.webp', { eager: true, query: '?url', import: 'default' })
const photo = (name: string) => files[`../assets/logros/${name}.webp`]

/** Cada logro tiene su foto; los que aún no la tienen llevan un dibujo. */
export const MEDALS: Record<AchievementId, string | Pet> = {
  first: photo('sonrisa'), firstSwim: photo('rio'), firstBike: photo('copiloto'), firstRun: photo('asiento'),
  p25: photo('trapo'), p50: photo('baldosa'), p75: photo('lengua'), p100: photo('birrete'),
  worldSwim: photo('morro'), worldBike: photo('coche'), worldRun: photo('cesped'),
  streak3: photo('juguete'), streak7: photo('orejas'), rests4: photo('cachorro'), siesta: photo('siesta'),
  feelings5: photo('mirada'), nightOwl: photo('sorpresa'), backup: photo('gato'),
  streak14: { kind: 'cat', coat: 'ginger', name: '' }, comeback: { kind: 'dog', coat: 'ginger', name: '' },
  km100: { kind: 'cat', coat: 'black', name: '' }, missions3: { kind: 'dog', coat: 'white', name: '' },
  missions9: { kind: 'cat', coat: 'grey', name: '' }, variety: { kind: 'dog', coat: 'cocoa', name: '' },
  oddLaps: { kind: 'cat', coat: 'white', name: '' },
}
