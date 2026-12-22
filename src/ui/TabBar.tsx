import { NavLink } from 'react-router-dom'
import { t } from '../i18n/es'
import { CalendarIcon, ChartIcon, HomeIcon, MapIcon, UserIcon } from './icons'

export function TabBar({ simple }: { simple: boolean }) {
  const tabs = [
    { to: '/hoy', label: t.nav.today, Icon: HomeIcon },
    ...(simple ? [] : [{ to: '/aventura', label: t.nav.adventure, Icon: MapIcon }]),
    { to: '/plan', label: t.nav.plan, Icon: CalendarIcon },
    { to: '/progreso', label: t.nav.progress, Icon: ChartIcon },
    { to: '/perfil', label: t.nav.profile, Icon: UserIcon },
  ]
  return (
    <nav aria-label={t.nav.label} className="fixed inset-x-0 bottom-0 z-20 border-t-2 border-line bg-card"
      style={{ paddingBottom: 'max(4px, calc(env(safe-area-inset-bottom) - 8px))' }}>
      <ul className="mx-auto flex max-w-lg">
        {tabs.map(({ to, label, Icon }) => (
          <li key={to} className="flex-1">
            <NavLink to={to} className={({ isActive }) =>
              `flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-bold ${isActive ? 'text-ink' : 'text-muted'}`}>
              {({ isActive }) => (<>
                <span className={`rounded-full px-4 py-1 ${isActive ? 'bg-accent text-on-accent' : ''}`}><Icon size={22} /></span>
                {label}
              </>)}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
