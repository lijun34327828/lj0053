import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { LayoutDashboard, Map, CalendarPlus, Tablet, Shield } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'

const navItems = [
  { to: '/', icon: LayoutDashboard, label: '首页看板' },
  { to: '/floor-plan', icon: Map, label: '场馆平面' },
  { to: '/visitor-reserve', icon: CalendarPlus, label: '入馆预约' },
  { to: '/device-reserve', icon: Tablet, label: '设备预约' },
  { to: '/admin', icon: Shield, label: '管理面板' },
]

export default function Layout() {
  const location = useLocation()

  return (
    <div className="flex h-screen overflow-hidden bg-forest-dark">
      <aside className="w-60 flex-shrink-0 bg-forest border-r border-forest-light flex flex-col">
        <div className="px-5 py-6 border-b border-forest-light">
          <h1 className="font-serif text-xl font-bold text-gold tracking-wide">
            场馆智能管理平台
          </h1>
          <p className="text-xs text-gray-400 mt-1">Venue Management System</p>
        </div>

        <nav className="flex-1 py-4 space-y-1 px-3">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-forest-light text-gold shadow-md'
                    : 'text-gray-300 hover:bg-forest-light hover:text-gray-100'
                }`
              }
            >
              <item.icon size={18} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="px-5 py-4 border-t border-forest-light">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald animate-pulse" />
            <span className="text-xs text-gray-400">系统运行中</span>
          </div>
        </div>
      </aside>

      <main className="flex-1 overflow-auto bg-gradient-to-br from-forest-dark via-forest to-forest-dark">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
            className="h-full"
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  )
}
