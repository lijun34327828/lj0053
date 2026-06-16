import { useEffect, useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Users, CalendarCheck, Monitor, Activity, ArrowRight } from 'lucide-react'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'
import { useStore } from '@/store/useStore'

const zoneColors: Record<string, string> = {
  '标本展区': '#d4873f',
  '活体饲养区': '#2d9d5e',
  '互动体验区': '#4a6fa5',
}

function AnimatedCounter({ target, duration = 1000 }: { target: number; duration?: number }) {
  const [count, setCount] = useState(0)
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    let start = 0
    const startTime = performance.now()
    const step = (now: number) => {
      const elapsed = now - startTime
      const progress = Math.min(elapsed / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      start = Math.round(eased * target)
      setCount(start)
      if (progress < 1) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }, [target, duration])

  return <span ref={ref} className="tabular-nums">{count}</span>
}

export default function Dashboard() {
  const navigate = useNavigate()
  const { currentVisitors, zones, devices, fetchCurrentVisitors, fetchZones, fetchDevices } = useStore()
  const [todayReservations, setTodayReservations] = useState(0)
  const [deviceStats, setDeviceStats] = useState({ available: 0, inUse: 0, reserved: 0 })

  useEffect(() => {
    fetchCurrentVisitors()
    fetchZones()
    fetchDevices()
  }, [])

  useEffect(() => {
    const interval = setInterval(() => {
      fetchCurrentVisitors()
    }, 5000)
    return () => clearInterval(interval)
  }, [fetchCurrentVisitors])

  useEffect(() => {
    if (devices.length > 0) {
      const available = devices.filter(d => d.status === 'available').length
      const inUse = devices.filter(d => d.status === 'in-use').length
      const reserved = devices.filter(d => d.status === 'reserved').length
      setDeviceStats({ available, inUse, reserved })
      setTodayReservations(Math.floor(Math.random() * 50) + 20)
    }
  }, [devices])

  const totalVisitors = currentVisitors?.totalVisitors ?? 0
  const utilizationRate = devices.length > 0
    ? Math.round((deviceStats.inUse / devices.length) * 100)
    : 0

  const pieData = [
    { name: '空闲', value: deviceStats.available, color: '#2d9d5e' },
    { name: '使用中', value: deviceStats.inUse, color: '#d4873f' },
    { name: '已预约', value: deviceStats.reserved, color: '#4a6fa5' },
  ].filter(d => d.value > 0)

  const statCards = [
    { label: '当前在馆人数', value: totalVisitors, icon: Users, color: 'text-gold' },
    { label: '今日预约数', value: todayReservations, icon: CalendarCheck, color: 'text-emerald' },
    { label: '可用设备', value: deviceStats.available, icon: Monitor, color: 'text-indigo' },
    { label: '设备使用率', value: utilizationRate, icon: Activity, color: 'text-amber', suffix: '%' },
  ]

  return (
    <div className="p-6 space-y-6 h-full overflow-auto">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-serif text-2xl font-bold text-white">实时看板</h2>
          <p className="text-sm text-gray-400 mt-1">场馆运营数据概览</p>
        </div>
        <div className="flex items-center gap-2 text-xs text-gray-400">
          <div className="w-2 h-2 rounded-full bg-emerald animate-pulse" />
          数据每5秒自动刷新
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        {statCards.map((card, i) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="bg-forest/80 backdrop-blur-sm border border-forest-light rounded-xl p-5 hover:shadow-lg hover:shadow-forest-light/20 transition-all duration-300 hover:-translate-y-0.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-400">{card.label}</span>
              <card.icon size={20} className={card.color} />
            </div>
            <div className="mt-3">
              <span className={`text-3xl font-bold ${card.color} tabular-nums`}>
                <AnimatedCounter target={card.value} />
              </span>
              {card.suffix && <span className="text-xl text-gray-400 ml-1">{card.suffix}</span>}
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-4">
        {zones.map((zone, i) => {
          const color = zoneColors[zone.name] || '#c8a45c'
          const current = currentVisitors?.zones?.find(z => z.zoneId === zone.id)?.current ?? zone.currentVisitors ?? 0
          const capacity = zone.capacity || 100
          const percentage = Math.min((current / capacity) * 100, 100)
          return (
            <motion.div
              key={zone.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.4 + i * 0.1 }}
              className="bg-forest/80 backdrop-blur-sm border border-forest-light rounded-xl p-5 hover:shadow-lg transition-all duration-300"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: color }} />
                  <h3 className="font-serif font-bold text-white">{zone.name}</h3>
                </div>
                <span className={`text-xs px-2 py-1 rounded-full ${
                  zone.status === 'open'
                    ? 'bg-emerald/20 text-emerald'
                    : 'bg-red-500/20 text-red-400'
                }`}>
                  {zone.status === 'open' ? '开放中' : '已关闭'}
                </span>
              </div>
              <div className="text-sm text-gray-400 mb-2">
                在馆人数 <span className="text-white font-bold tabular-nums">{current}</span>
                <span className="mx-1">/</span>
                <span className="tabular-nums">{capacity}</span>
              </div>
              <div className="w-full h-2 bg-forest-dark rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${percentage}%` }}
                  transition={{ duration: 1, delay: 0.5 + i * 0.1 }}
                  className="h-full rounded-full"
                  style={{ backgroundColor: color }}
                />
              </div>
              <div className="text-xs text-gray-500 mt-1 text-right tabular-nums">
                {Math.round(percentage)}%
              </div>
            </motion.div>
          )
        })}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.7 }}
          className="bg-forest/80 backdrop-blur-sm border border-forest-light rounded-xl p-5"
        >
          <h3 className="font-serif font-bold text-white mb-4">设备占用分布</h3>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={80}
                  dataKey="value"
                  stroke="none"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={index} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1a2f23',
                    border: '1px solid #2a4a3a',
                    borderRadius: '8px',
                    color: '#e2e8f0',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[200px] flex items-center justify-center text-gray-500">
              暂无设备数据
            </div>
          )}
          <div className="flex justify-center gap-4 mt-2">
            {pieData.map(d => (
              <div key={d.name} className="flex items-center gap-1.5 text-xs text-gray-400">
                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.color }} />
                {d.name} ({d.value})
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.8 }}
          className="bg-forest/80 backdrop-blur-sm border border-forest-light rounded-xl p-5"
        >
          <h3 className="font-serif font-bold text-white mb-4">快捷操作</h3>
          <div className="space-y-3">
            {[
              { label: '预约入馆', desc: '选择日期和时段预约参观', to: '/visitor-reserve', color: 'bg-emerald/20 text-emerald hover:bg-emerald/30' },
              { label: '预约设备', desc: '预约互动体验设备', to: '/device-reserve', color: 'bg-indigo/20 text-indigo hover:bg-indigo/30' },
              { label: '场馆平面', desc: '查看展区分布和实时状态', to: '/floor-plan', color: 'bg-amber/20 text-amber hover:bg-amber/30' },
              { label: '管理面板', desc: '管理员操作入口', to: '/admin', color: 'bg-gold/20 text-gold hover:bg-gold/30' },
            ].map(action => (
              <button
                key={action.to}
                onClick={() => navigate(action.to)}
                className={`w-full flex items-center justify-between p-3 rounded-lg ${action.color} transition-all duration-200 hover:-translate-y-0.5`}
              >
                <div className="text-left">
                  <div className="font-medium text-sm">{action.label}</div>
                  <div className="text-xs opacity-70">{action.desc}</div>
                </div>
                <ArrowRight size={16} />
              </button>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  )
}
