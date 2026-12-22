import { useEffect } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { t } from './i18n/es'
import { TabBar } from './ui/TabBar'
import { UpdateToast } from './ui/UpdateToast'

const Blank = ({ title }: { title: string }) => <h1 className="text-3xl">{title}</h1>

export function App() {
  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)')
    const apply = () => { document.documentElement.dataset.mode = mq.matches ? 'dark' : 'light' }
    apply()
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [])
  return (
    <>
      <UpdateToast />
      <main className="safe-top safe-x mx-auto max-w-lg pb-32">
        <Routes>
          <Route path="/hoy" element={<Blank title={t.nav.today} />} />
          <Route path="/aventura" element={<Blank title={t.nav.adventure} />} />
          <Route path="/plan" element={<Blank title={t.nav.plan} />} />
          <Route path="/progreso" element={<Blank title={t.nav.progress} />} />
          <Route path="/perfil" element={<Blank title={t.nav.profile} />} />
          <Route path="*" element={<Navigate to="/hoy" replace />} />
        </Routes>
      </main>
      <TabBar simple={false} />
    </>
  )
}
