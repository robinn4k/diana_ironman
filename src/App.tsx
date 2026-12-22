import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { t } from './i18n/es'
import { Adventure } from './screens/Adventure'
import { FinalCard } from './screens/FinalCard'
import { ActivityForm } from './screens/ActivityForm'
import { DevBanner } from './screens/Dev'
import { Onboarding } from './screens/Onboarding'
import { Plan } from './screens/Plan'
import { Profile } from './screens/Profile'
import { Progress } from './screens/Progress'
import { Record } from './screens/Record'
import { Today } from './screens/Today'
import { AppProvider, useApp } from './state/app'
import { unlockSound } from './state/sound'
import { Celebrate } from './ui/Celebrate'
import { TabBar } from './ui/TabBar'
import { Toasts } from './ui/toast'
import { UpdateToast } from './ui/UpdateToast'

const Shell = ({ children }: { children: React.ReactNode }) => <main className="safe-top safe-x mx-auto max-w-lg pb-32">{children}</main>

function Screens() {
  const { challenge, settings, celebration } = useApp()
  const { pathname } = useLocation()
  useEffect(() => {
    if (!settings.sound) return
    window.addEventListener('pointerdown', unlockSound)
    return () => window.removeEventListener('pointerdown', unlockSound)
  }, [settings.sound])
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  if (!challenge) return <Shell><Onboarding /></Shell>
  const simple = settings.simple
  return (<>
    <Shell>
      <Routes>
        <Route path="/hoy" element={<Today />} />
        {!simple && <Route path="/aventura" element={<Adventure />} />}
        {!simple && <Route path="/tarjeta" element={<FinalCard />} />}
        <Route path="/plan" element={<Plan />} />
        <Route path="/progreso" element={<Progress />} />
        <Route path="/perfil" element={<Profile />} />
        <Route path="/gps" element={<Record />} />
        <Route path="/actividad" element={<ActivityForm />} />
        <Route path="/actividad/:id" element={<ActivityForm />} />
        <Route path="*" element={<Navigate to="/hoy" replace />} />
      </Routes>
    </Shell>
    {celebration && <Celebrate key={celebration.before.xp} data={celebration} />}
    <TabBar simple={simple} />
  </>)
}

export function App() {
  return (<>
    <DevBanner />
    <UpdateToast />
    <Toasts />
    <AppProvider fallback={<p className="grid min-h-dvh place-items-center font-bold">{t.app.loading}</p>}><Screens /></AppProvider>
  </>)
}
