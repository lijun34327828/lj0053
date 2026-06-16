import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { LogOut } from 'lucide-react'
import { useStore } from '@/store/useStore'
import { api } from '@/utils/api'
import PricingTab from '@/components/admin/PricingTab'
import ZoneControlTab from '@/components/admin/ZoneControlTab'
import StatsTab from '@/components/admin/StatsTab'

const tabs = [
  { key: 'pricing', label: '票价管理' },
  { key: 'zone', label: '展区管控' },
  { key: 'stats', label: '客流统计' },
]

export default function AdminPanel() {
  const navigate = useNavigate()
  const { adminAuth, adminLogout, fetchZones, fetchCurrentVisitors } = useStore()
  const [activeTab, setActiveTab] = useState('pricing')
  const [adminStats, setAdminStats] = useState<any>(null)

  useEffect(() => {
    if (!adminAuth.isLoggedIn) {
      navigate('/admin/login')
      return
    }
    fetchZones()
    fetchCurrentVisitors()
    api.admin.stats().then(setAdminStats).catch(() => {})
  }, [adminAuth.isLoggedIn])

  const handleLogout = () => {
    adminLogout()
    navigate('/admin/login')
  }

  if (!adminAuth.isLoggedIn) return null

  return (
    <div className="p-6 h-full overflow-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="font-serif text-2xl font-bold text-white">管理面板</h2>
          <p className="text-sm text-gray-400 mt-1">系统管理与数据统计</p>
        </div>
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-forest-light text-gray-300 hover:text-red-400 transition-colors text-sm"
        >
          <LogOut size={16} />
          退出登录
        </button>
      </div>

      <div className="flex gap-2 mb-6">
        {tabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`px-5 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
              activeTab === tab.key
                ? 'bg-gold text-forest-dark'
                : 'bg-forest-light text-gray-400 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <motion.div
        key={activeTab}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
      >
        {activeTab === 'pricing' && <PricingTab />}
        {activeTab === 'zone' && <ZoneControlTab />}
        {activeTab === 'stats' && <StatsTab adminStats={adminStats} />}
      </motion.div>
    </div>
  )
}
