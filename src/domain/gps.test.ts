import { describe, expect, it } from 'vitest'
import { buildTrack, closeAt, elapsedMs, haversine, toRoute, type Fix } from './gps'

const LAT = 40, M = 1 / 111_195 // grados por metro hacia el norte
/** Lectura a `m` metros al norte del origen, en el segundo `s`. */
const fix = (s: number, m: number, over: Partial<Fix> = {}): Fix => ({ t: s * 1000, lat: LAT + m * M, lon: -3, acc: 6, leg: 0, ...over })
const run = (from: number, to: number, speed = 3, startM = 0, leg = 0) =>
  Array.from({ length: to - from + 1 }, (_, i) => fix(from + i, startM + i * speed, { leg }))

describe('GPS', () => {
  it('haversine acierta con distancias conocidas', () => {
    expect(haversine([0, 0], [0, 0])).toBe(0)
    expect(haversine([0, 0], [1, 0])).toBeCloseTo(111_195, -1)
    expect(haversine([40.4168, -3.7038], [41.3874, 2.1686])).toBeGreaterThan(503_000)
    expect(haversine([40.4168, -3.7038], [41.3874, 2.1686])).toBeLessThan(507_000)
    expect(haversine([0, 179.999], [0, -179.999])).toBeLessThan(230)
  })
  it('mide una carrera recta', () => {
    const t = buildTrack('run', run(0, 1000))
    expect(t.meters).toBeGreaterThan(2990)
    expect(t.meters).toBeLessThanOrEqual(3001)
    expect(t).toMatchObject({ gaps: [], rejected: 0 })
    expect(t.segments).toHaveLength(1)
  })
  it('descarta puntos imprecisos, repetidos, desordenados o rotos', () => {
    const good = run(0, 100)
    const bad = [...good.slice(0, 50), fix(49.5, 400, { acc: 80 }), good[10], good[49], fix(49.6, 0, { lat: NaN }), ...good.slice(50)]
    const t = buildTrack('run', bad)
    expect(t.meters).toBeCloseTo(buildTrack('run', good).meters, 6)
    expect(t.rejected).toBe(4)
  })
  it('descarta un salto imposible y sigue como si nada', () => {
    const t = buildTrack('run', [...run(0, 50), fix(50.5, 900), ...run(51, 100, 3, 153)])
    expect(t.meters).toBeGreaterThan(290)
    expect(t.meters).toBeLessThan(301)
    expect(t).toMatchObject({ gaps: [], rejected: 1 })
  })
  it('si el primer punto era malo, se recoloca sin sumar el salto', () => {
    const t = buildTrack('run', [fix(0, 5000), ...run(1, 100)])
    expect(t.meters).toBeGreaterThan(285)
    expect(t.meters).toBeLessThan(300)
    expect(t.gaps).toHaveLength(1)
  })
  it('lo rápido depende del deporte', () => {
    const fast = run(0, 100, 15)
    expect(buildTrack('bike', fast).meters).toBeGreaterThan(1480)
    const slowRun = buildTrack('run', run(0, 100, 24))
    expect(slowRun.meters).toBeLessThan(200)
  })
  it('un hueco con la pantalla bloqueada se marca y no suma', () => {
    const t = buildTrack('run', [...run(0, 100), ...run(400, 500, 3, 1200)])
    expect(t.gaps).toHaveLength(1)
    expect(t.gaps[0].seconds).toBe(300)
    expect(t.segments).toHaveLength(2)
    expect(t.meters).toBeGreaterThan(590)
    expect(t.meters).toBeLessThan(601)
  })
  it('estar parado sin lecturas no es un hueco', () => {
    expect(buildTrack('run', [...run(0, 100), ...run(200, 250, 3, 305)]).gaps).toEqual([])
  })
  it('en pausa no suma aunque te muevas', () => {
    const t = buildTrack('run', [...run(0, 100), ...run(110, 210, 3, 330, 1)])
    expect(t.gaps).toEqual([])
    expect(t.segments).toHaveLength(2)
    expect(t.meters).toBeLessThan(601)
  })
  it('parado, el temblor del GPS apenas suma', () => {
    const t = buildTrack('run', Array.from({ length: 600 }, (_, i) => fix(i, 2.500 * Math.sin(i * 1.700))))
    expect(t.meters).toBeLessThan(20)
  })
  it('el tiempo sale de las marcas de reloj y descuenta las pausas', () => {
    const legs = [{ from: 1000, to: 61_000 }, { from: 100_000 }]
    expect(elapsedMs(legs, 130_000)).toBe(90_000)
    expect(elapsedMs(closeAt(legs, 110_000), 999_999)).toBe(70_000)
    expect(elapsedMs(closeAt(legs, 0), 999_999)).toBe(60_000)
  })
  it('la ruta guardada redondea y quita tramos de un punto', () => {
    const r = toRoute('a', buildTrack('run', [...run(0, 50), fix(60, 200, { leg: 1 })]))
    expect(r.segments).toHaveLength(1)
    expect(r.segments[0][0]).toEqual([40, -3])
  })
})
