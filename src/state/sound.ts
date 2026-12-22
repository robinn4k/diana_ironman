let ctx: AudioContext | undefined
/** iOS solo deja sonar si el audio se activó dentro de un toque. */
export const unlockSound = () => {
  try { ctx ??= new AudioContext(); if (ctx.state !== 'running') void ctx.resume() } catch { /* sin audio */ }
}
export function playJingle(big: boolean): void {
  if (!ctx) return
  const notes = big ? [523, 659, 784, 1047, 784, 1047] : [659, 880]
  notes.forEach((f, i) => {
    const at = ctx!.currentTime + i * 0.11
    const o = ctx!.createOscillator()
    const g = ctx!.createGain()
    o.type = 'triangle'
    o.frequency.value = f
    g.gain.setValueAtTime(0.0001, at)
    g.gain.exponentialRampToValueAtTime(0.16, at + 0.02)
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.28)
    o.connect(g).connect(ctx!.destination)
    o.start(at)
    o.stop(at + 0.3)
  })
}
