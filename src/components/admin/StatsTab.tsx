import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { useStore } from '@/store/useStore'

const weeklyData = [
  { day: '周一', visitors: 120 },
  { day: '周二', visitors: 98 },
  { day: '周三', visitors: 145 },
  { day: '周四', visitors: 167 },
  { day: '周五', visitors: 189 },
  { day: '周六', visitors: 256 },
  { day: '周日', visitors: 234 },
]

const zoneData = [
  { name: '标本展区', visitors: 85, fill: '#d4873f' },
  { name: '活体饲养区', visitors: 62, fill: '#2d9d5e' },
  { name: '互动体验区', visitors: 47, fill: '#4a6fa5' },
]

export default function StatsTab({ adminStats }: { adminStats: any }) {
  const { currentVisitors } = useStore()

  const summaryCards = [
    { label: '今日总客流', value: adminStats?.todayTotal ?? currentVisitors?.totalVisitors ?? 0, unit: '人' },
    { label: '峰值时段', value: adminStats?.peakHour ?? '14:00', unit: '' },
    { label: '平均停留时长', value: adminStats?.avgDwellTime ?? 95, unit: '分钟' },
  ]

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-4">
        {summaryCards.map(card => (
          <div
            key={card.label}
            className="bg-forest/80 backdrop-blur-sm border border-forest-light rounded-xl p-5"
          >
            <div className="text-sm text-gray-400">{card.label}</div>
            <div className="mt-2 flex items-baseline gap-1">
              <span className="text-3xl font-bold text-gold tabular-nums">{card.value}</span>
              {card.unit && <span className="text-sm text-gray-400">{card.unit}</span>}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-forest/80 backdrop-blur-sm border border-forest-light rounded-xl p-5">
          <h4 className="font-serif font-bold text-white mb-4">周客流趋势</h4>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={weeklyData}>
              <defs>
                <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#c8a45c" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#c8a45c" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a4a3a" />
              <XAxis dataKey="day" stroke="#6b7280" fontSize={12} />
              <YAxis stroke="#6b7280" fontSize={12} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1a2f23',
                  border: '1px solid #2a4a3a',
                  borderRadius: '8px',
                  color: '#e2e8f0',
                  fontSize: '12px',
                }}
              />
              <Area
                type="monotone"
                dataKey="visitors"
                stroke="#c8a45c"
                fill="url(#areaGradient)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-forest/80 backdrop-blur-sm border border-forest-light rounded-xl p-5">
          <h4 className="font-serif font-bold text-white mb-4">展区客流对比</h4>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={zoneData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a4a3a" />
              <XAxis dataKey="name" stroke="#6b7280" fontSize={12} />
              <YAxis stroke="#6b7280" fontSize={12} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1a2f23',
                  border: '1px solid #2a4a3a',
                  borderRadius: '8px',
                  color: '#e2e8f0',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="visitors" radius={[6, 6, 0, 0]}>
                {zoneData.map((entry, index) => (
                  <Cell key={index} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}
