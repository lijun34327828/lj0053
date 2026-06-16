import { useEffect, useState } from 'react'
import { Save } from 'lucide-react'
import { api } from '@/utils/api'

const pricingTypes = ['平日', '周末', '节假日']

interface DayPricing {
  date: string
  type: string
  adultPrice: number
  childPrice: number
  seniorPrice: number
}

export default function PricingTab() {
  const [days, setDays] = useState<DayPricing[]>([])
  const [editingDay, setEditingDay] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchPricing()
  }, [])

  const fetchPricing = async () => {
    setLoading(true)
    try {
      const today = new Date()
      const endDate = new Date(today)
      endDate.setDate(endDate.getDate() + 13)
      const startStr = today.toISOString().split('T')[0]
      const endStr = endDate.toISOString().split('T')[0]

      const data = await api.admin.getPricing(startStr, endStr)

      const result: DayPricing[] = []
      for (let i = 0; i < 14; i++) {
        const d = new Date(today)
        d.setDate(d.getDate() + i)
        const dateStr = d.toISOString().split('T')[0]
        const existing = data?.find((p: any) => p.date === dateStr)

        if (existing) {
          result.push({
            date: dateStr,
            type: existing.type,
            adultPrice: existing.adultPrice,
            childPrice: existing.childPrice,
            seniorPrice: existing.seniorPrice,
          })
        } else {
          const dayOfWeek = d.getDay()
          const isWeekend = dayOfWeek === 0 || dayOfWeek === 6
          const type = isWeekend ? '周末' : '平日'
          const base = isWeekend ? 80 : 50
          result.push({
            date: dateStr,
            type,
            adultPrice: base,
            childPrice: Math.round(base * 0.5),
            seniorPrice: Math.round(base * 0.6),
          })
        }
      }
      setDays(result)
    } catch (err) {
      console.error('Failed to fetch pricing:', err)
      const generated: DayPricing[] = []
      const today = new Date()
      for (let i = 0; i < 14; i++) {
        const d = new Date(today)
        d.setDate(d.getDate() + i)
        const dayOfWeek = d.getDay()
        const dateStr = d.toISOString().split('T')[0]
        const type = dayOfWeek === 0 || dayOfWeek === 6 ? '周末' : '平日'
        generated.push({
          date: dateStr,
          type,
          adultPrice: type === '平日' ? 50 : 80,
          childPrice: type === '平日' ? 25 : 40,
          seniorPrice: type === '平日' ? 30 : 50,
        })
      }
      setDays(generated)
    } finally {
      setLoading(false)
    }
  }

  const handleTypeChange = (date: string, newType: string) => {
    setDays(prev => prev.map(d => {
      if (d.date !== date) return d
      const base = newType === '节假日' ? 100 : newType === '周末' ? 80 : 50
      return {
        ...d,
        type: newType,
        adultPrice: base,
        childPrice: Math.round(base * 0.5),
        seniorPrice: Math.round(base * 0.6),
      }
    }))
  }

  const handlePriceChange = (date: string, field: keyof DayPricing, value: number) => {
    setDays(prev => prev.map(d => d.date === date ? { ...d, [field]: value } : d))
  }

  const handleSave = async (day: DayPricing) => {
    setSaving(true)
    try {
      await api.admin.setPricing({
        date: day.date,
        type: day.type,
        adultPrice: day.adultPrice,
        childPrice: day.childPrice,
        seniorPrice: day.seniorPrice,
      })
      setEditingDay(null)
    } catch (err: any) {
      alert(err.message || '保存失败')
    } finally {
      setSaving(false)
    }
  }

  const typeColor: Record<string, string> = {
    '平日': 'bg-emerald/20 text-emerald',
    '周末': 'bg-amber/20 text-amber',
    '节假日': 'bg-red-500/20 text-red-400',
  }

  if (loading) {
    return (
      <div className="bg-forest/80 backdrop-blur-sm border border-forest-light rounded-xl p-5">
        <h3 className="font-serif font-bold text-white mb-4">未来14天票价管理</h3>
        <div className="text-center text-gray-500 py-8">加载中...</div>
      </div>
    )
  }

  return (
    <div className="bg-forest/80 backdrop-blur-sm border border-forest-light rounded-xl p-5">
      <h3 className="font-serif font-bold text-white mb-4">未来14天票价管理</h3>
      <div className="grid grid-cols-7 gap-2">
        {days.map(day => {
          const isEditing = editingDay === day.date
          const dateObj = new Date(day.date)
          const dayNames = ['日', '一', '二', '三', '四', '五', '六']
          return (
            <div
              key={day.date}
              onClick={() => setEditingDay(isEditing ? null : day.date)}
              className={`p-3 rounded-lg border cursor-pointer transition-all duration-200 ${
                isEditing
                  ? 'border-gold bg-gold/10'
                  : 'border-forest-light bg-forest/50 hover:border-gold/30'
              }`}
            >
              <div className="text-center mb-2">
                <div className="text-xs text-gray-400">
                  {dateObj.getMonth() + 1}/{dateObj.getDate()} 周{dayNames[dateObj.getDay()]}
                </div>
                <span className={`text-xs px-1.5 py-0.5 rounded ${typeColor[day.type]}`}>
                  {day.type}
                </span>
              </div>

              {isEditing ? (
                <div className="space-y-2">
                  <select
                    value={day.type}
                    onChange={e => handleTypeChange(day.date, e.target.value)}
                    className="w-full bg-forest-dark border border-forest-light rounded px-1 py-0.5 text-xs text-white"
                  >
                    {pricingTypes.map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                  <div className="space-y-1">
                    <div className="flex items-center gap-1">
                      <span className="text-xs text-gray-500 w-6">成</span>
                      <input
                        type="number"
                        value={day.adultPrice}
                        onChange={e => handlePriceChange(day.date, 'adultPrice', Number(e.target.value))}
                        className="w-full bg-forest-dark border border-forest-light rounded px-1 py-0.5 text-xs text-white"
                      />
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-xs text-gray-500 w-6">儿</span>
                      <input
                        type="number"
                        value={day.childPrice}
                        onChange={e => handlePriceChange(day.date, 'childPrice', Number(e.target.value))}
                        className="w-full bg-forest-dark border border-forest-light rounded px-1 py-0.5 text-xs text-white"
                      />
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-xs text-gray-500 w-6">老</span>
                      <input
                        type="number"
                        value={day.seniorPrice}
                        onChange={e => handlePriceChange(day.date, 'seniorPrice', Number(e.target.value))}
                        className="w-full bg-forest-dark border border-forest-light rounded px-1 py-0.5 text-xs text-white"
                      />
                    </div>
                  </div>
                  <button
                    onClick={e => { e.stopPropagation(); handleSave(day) }}
                    disabled={saving}
                    className="w-full py-1 rounded bg-gold text-forest-dark text-xs font-bold flex items-center justify-center gap-1 hover:bg-gold-light transition-colors disabled:opacity-50"
                  >
                    <Save size={12} />
                    保存
                  </button>
                </div>
              ) : (
                <div className="text-center space-y-0.5">
                  <div className="text-xs text-white tabular-nums">¥{day.adultPrice}</div>
                  <div className="text-xs text-gray-500 tabular-nums">¥{day.childPrice}</div>
                  <div className="text-xs text-gray-500 tabular-nums">¥{day.seniorPrice}</div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
