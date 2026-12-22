import { Navigate, Route, Routes } from 'react-router-dom'
import { t } from './i18n/es'
import { Onboarding } from './screens/Onboarding'
import { Plan } from './screens/Plan'
import { Today } from './screens/Today'
import { AppProvider, useApp } from './state/app'
import { Title } from './ui/bits'
import { TabBar } from './ui/TabBar'
import { UpdateToast } from './ui/UpdateToast'

const Shell = ({ children }: { children: React.ReactNode }) => <main className="safe-top safe-x mx-auto max-w-lg pb-32">{children}</main>

function Screens() {
  const { challenge } = useApp()
  if (!challenge) return <Shell><Onboarding /></Shell>
  return (<>
    <Shell>
      <Routes>
        <Route path="/hoy" element={<Today />} />
        <Route path="/aventura" element={<Title>{t.nav.adventure}</Title>} />
        <Route path="/plan" element={<Plan />} />
        <Route path="/progreso" element={<Title>{t.nav.progress}</Title>} />
        <Route path="/perfil" element={<Title>{t.nav.profile}</Title>} />
        <Route path="*" element={<Navigate to="/hoy" replace />} />
      </Routes>
    </Shell>
    <TabBar simple={false} />
  </>)
}

export function App() {
  return (<>
    <UpdateToast />
    <AppProvider fallback={<p className="grid min-h-dvh place-items-center font-bold">{t.app.loading}</p>}><Screens /></AppProvider>
  </>)
}
