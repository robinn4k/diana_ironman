import { useRegisterSW } from 'virtual:pwa-register/react'
import { useRecorder } from '../state/recorder'
import { t } from '../i18n/es'

export function UpdateToast() {
  const { needRefresh: [ready, setReady], updateServiceWorker } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      // Una app instalada puede pasar días abierta: buscamos versión al volver a primer plano.
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && navigator.onLine) void reg?.update().catch(() => {})
      })
    },
  })
  // Actualizar recarga la app: nunca se ofrece a media grabación.
  const { recording } = useRecorder()
  if (!ready || recording) return null
  return (
    <div role="status" className="safe-top fixed inset-x-3 top-0 z-50">
      <div className="card mx-auto flex max-w-lg items-center gap-2 border-2 border-line text-sm font-semibold">
        <p className="flex-1">{t.update.ready}</p>
        <button className="btn" onClick={() => setReady(false)}>{t.update.later}</button>
        <button className="btn" onClick={() => void updateServiceWorker(true)}>{t.update.apply}</button>
      </div>
    </div>
  )
}
