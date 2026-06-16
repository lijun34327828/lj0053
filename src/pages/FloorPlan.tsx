import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X } from 'lucide-react'
import { useStore } from '@/store/useStore'

const zoneConfig: Record<string, { color: string; x: number; y: number; w: number; h: number }> = {
  '标本展区': { color: '#d4873f', x: 20, y: 40, w: 360, h: 420 },
  '活体饲养区': { color: '#2d9d5e', x: 420, y: 40, w: 360, h: 190 },
  '互动体验区': { color: '#4a6fa5', x: 420, y: 270, w: 360, h: 190 },
}

interface ZoneDetail {
  id: string
  name: string
  description: string
  currentVisitors: number
  capacity: number
  status: string
  color: string
}

export default function FloorPlan() {
  const { zones, currentVisitors, fetchZones, fetchCurrentVisitors } = useStore()
  const [hoveredZone, setHoveredZone] = useState<string | null>(null)
  const [selectedZone, setSelectedZone] = useState<ZoneDetail | null>(null)

  useEffect(() => {
    fetchZones()
    fetchCurrentVisitors()
  }, [])

  const getZoneVisitors = (zoneId: string) => {
    const zv = currentVisitors?.zones?.find(z => z.zoneId === zoneId)
    return zv ? { current: zv.current, capacity: zv.capacity } : { current: 0, capacity: 100 }
  }

  const handleZoneClick = (zone: any) => {
    const visitors = getZoneVisitors(zone.id)
    setSelectedZone({
      id: zone.id,
      name: zone.name,
      description: zone.description || '',
      currentVisitors: visitors.current,
      capacity: visitors.capacity,
      status: zone.status,
      color: zoneConfig[zone.name]?.color || '#c8a45c',
    })
  }

  return (
    <div className="p-6 h-full overflow-auto">
      <div className="mb-6">
        <h2 className="font-serif text-2xl font-bold text-white">场馆平面图</h2>
        <p className="text-sm text-gray-400 mt-1">展区分布与实时状态</p>
      </div>

      <div className="bg-forest/60 backdrop-blur-sm border border-forest-light rounded-xl p-6">
        <svg viewBox="0 0 800 500" className="w-full max-w-4xl mx-auto">
          <defs>
            <filter id="glow">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <rect x="0" y="0" width="800" height="500" fill="#0f1d16" rx="12" />

          <path d="M 380 120 L 420 120" stroke="#2a4a3a" strokeWidth="16" strokeLinecap="round" opacity="0.6" />
          <path d="M 380 260 L 420 260" stroke="#2a4a3a" strokeWidth="16" strokeLinecap="round" opacity="0.6" />
          <path d="M 380 380 L 420 380" stroke="#2a4a3a" strokeWidth="16" strokeLinecap="round" opacity="0.6" />
          <path d="M 600 230 L 600 270" stroke="#2a4a3a" strokeWidth="16" strokeLinecap="round" opacity="0.6" />

          <text x="400" y="20" textAnchor="middle" fill="#e2e8f0" fontFamily="Noto Serif SC" fontSize="16" fontWeight="bold">
            场馆一层平面
          </text>

          {zones.map((zone, i) => {
            const config = zoneConfig[zone.name]
            if (!config) return null
            const visitors = getZoneVisitors(zone.id)
            const isHovered = hoveredZone === zone.id
            return (
              <motion.g
                key={zone.id}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.15, duration: 0.5 }}
                style={{ cursor: 'pointer', transformOrigin: `${config.x + config.w / 2}px ${config.y + config.h / 2}px` }}
                onMouseEnter={() => setHoveredZone(zone.id)}
                onMouseLeave={() => setHoveredZone(null)}
                onClick={() => handleZoneClick(zone)}
                filter={isHovered ? 'url(#glow)' : undefined}
              >
                <rect
                  x={config.x}
                  y={config.y}
                  width={config.w}
                  height={config.h}
                  rx="12"
                  fill={config.color}
                  opacity={isHovered ? 0.9 : 0.35}
                  stroke={config.color}
                  strokeWidth={isHovered ? 3 : 1.5}
                  style={{ transition: 'opacity 0.3s, stroke-width 0.3s' }}
                />
                <text
                  x={config.x + config.w / 2}
                  y={config.y + 35}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontFamily="Noto Serif SC"
                  fontSize="18"
                  fontWeight="bold"
                >
                  {zone.name}
                </text>
                <text
                  x={config.x + config.w / 2}
                  y={config.y + 60}
                  textAnchor="middle"
                  fill="#e2e8f0"
                  fontFamily="Noto Sans SC"
                  fontSize="13"
                  opacity="0.8"
                >
                  {visitors.current} / {visitors.capacity} 人
                </text>
                <circle
                  cx={config.x + config.w - 20}
                  cy={config.y + 20}
                  r="6"
                  fill={zone.status === 'open' ? '#2d9d5e' : '#ef4444'}
                />
                {isHovered && (
                  <text
                    x={config.x + config.w / 2}
                    y={config.y + config.h - 20}
                    textAnchor="middle"
                    fill="#e2e8f0"
                    fontFamily="Noto Sans SC"
                    fontSize="11"
                    opacity="0.6"
                  >
                    点击查看详情
                  </text>
                )}
              </motion.g>
            )
          })}

          <text x="60" y="480" fill="#6b7280" fontFamily="Noto Sans SC" fontSize="11">走廊</text>
          <text x="400" y="130" textAnchor="middle" fill="#4b5563" fontFamily="Noto Sans SC" fontSize="10">通道A</text>
          <text x="400" y="270" textAnchor="middle" fill="#4b5563" fontFamily="Noto Sans SC" fontSize="10">通道B</text>
          <text x="600" y="258" textAnchor="middle" fill="#4b5563" fontFamily="Noto Sans SC" fontSize="10">通道C</text>
        </svg>
      </div>

      <div className="flex justify-center gap-6 mt-4">
        {Object.entries(zoneConfig).map(([name, config]) => (
          <div key={name} className="flex items-center gap-2 text-sm text-gray-300">
            <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: config.color }} />
            <span>{name}</span>
          </div>
        ))}
      </div>

      <AnimatePresence>
        {selectedZone && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 flex items-center justify-center z-50"
            onClick={() => setSelectedZone(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-forest border border-forest-light rounded-xl p-6 w-[420px] max-w-[90vw]"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-4 h-4 rounded-full" style={{ backgroundColor: selectedZone.color }} />
                  <h3 className="font-serif text-xl font-bold text-white">{selectedZone.name}</h3>
                </div>
                <button onClick={() => setSelectedZone(null)} className="text-gray-400 hover:text-white">
                  <X size={20} />
                </button>
              </div>

              <p className="text-sm text-gray-400 mb-4">{selectedZone.description}</p>

              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">当前人数</span>
                  <span className="text-white font-bold tabular-nums">{selectedZone.currentVisitors}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">容量上限</span>
                  <span className="text-white font-bold tabular-nums">{selectedZone.capacity}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-gray-400">运行状态</span>
                  <span className={selectedZone.status === 'open' ? 'text-emerald' : 'text-red-400'}>
                    {selectedZone.status === 'open' ? '开放中' : '已关闭'}
                  </span>
                </div>
                <div className="mt-2">
                  <div className="w-full h-2 bg-forest-dark rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.min((selectedZone.currentVisitors / selectedZone.capacity) * 100, 100)}%`,
                        backgroundColor: selectedZone.color,
                      }}
                    />
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
