import { useSyncExternalStore } from 'react'

interface Toast { id: number; text: string; action?: { label: string; run: () => void } }
let current: Toast | null = null
let timer: ReturnType<typeof setTimeout>
const subs = new Set<() => void>()
const emit = () => subs.forEach((f) => f())

export function toast(text: string, action?: Toast['action']): void {
  clearTimeout(timer)
  current = { id: Date.now(), text, action }
  timer = setTimeout(() => { current = null; emit() }, action ? 9000 : 3500)
  emit()
}

export function Toasts() {
  const x = useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => current)
  return (
    <div role="status" className="pointer-events-none fixed inset-x-3 z-40" style={{ bottom: 'calc(84px + env(safe-area-inset-bottom))' }}>
      {x && (
        <div key={x.id} className="anim-pop pointer-events-auto mx-auto flex min-h-14 max-w-md items-center justify-between gap-3 rounded-2xl bg-ink py-1 pl-5 pr-2 font-semibold text-card shadow-lg">
          {x.text}
          {x.action && <button className="min-h-12 rounded-xl px-4 font-extrabold underline underline-offset-4"
            onClick={() => { x.action!.run(); current = null; emit() }}>{x.action.label}</button>}
        </div>
      )}
    </div>
  )
}
