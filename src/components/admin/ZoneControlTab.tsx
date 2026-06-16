import { useState } from 'react'
import { Save, Lock, Unlock } from 'lucide-react'
import { useStore } from '@/store/useStore'
import { api } from '@/utils/api'

export default function ZoneControlTab() {
  const { zones, fetchZones } = useStore()
  const [capacities, setCapacities] = useState<Record<string, number>>({})
  const [saving, setSaving] = useState<string | null>(null)

  const handleToggleStatus = async (zoneId: string, currentStatus: string) => {
    setSaving(zoneId)
    try {
      await api.admin.setZoneStatus(zoneId, { status: currentStatus === 'open' ? 'closed' : 'open' })
      fetchZones()
    } catch (err: any) {
      alert(err.message || '操作失败')
    } finally {
      setSaving(null)
    }
  }

  const handleSaveCapacity = async (zoneId: string) => {
    if (!capacities[zoneId]) return
    setSaving(zoneId)
    try {
      await api.admin.setZoneCapacity(zoneId, { capacity: capacities[zoneId] })
      fetchZones()
    } catch (err: any) {
      alert(err.message || '保存失败')
    } finally {
      setSaving(null)
    }
  }

  const zoneColorMap: Record<string, string> = {
    '标本展区': '#d4873f',
    '活体饲养区': '#2d9d5e',
    '互动体验区': '#4a6fa5',
  }

  return (
    <div className="grid grid-cols-3 gap-4">
      {zones.map(zone => {
        const color = zoneColorMap[zone.name] || '#c8a45c'
        const isClosed = zone.status === 'closed'
        return (
          <div
            key={zone.id}
            className={`bg-forest/80 backdrop-blur-sm border rounded-xl p-5 relative overflow-hidden transition-all duration-300 ${
              isClosed ? 'border-red-500/30' : 'border-forest-light'
            }`}
          >
            {isClosed && (
              <div className="absolute inset-0 bg-red-500/10 pointer-events-none" />
            )}

            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: color }} />
                <h4 className="font-serif font-bold text-white">{zone.name}</h4>
              </div>
              <button
                onClick={() => handleToggleStatus(zone.id, zone.status)}
                disabled={saving === zone.id}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 ${
                  isClosed
                    ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30'
                    : 'bg-emerald/20 text-emerald hover:bg-emerald/30'
                }`}
              >
                {isClosed ? <Lock size={14} /> : <Unlock size={14} />}
                {isClosed ? '已关闭' : '开放中'}
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs text-gray-400 block mb-1">当前容量上限</label>
                <div className="text-lg font-bold text-white tabular-nums">{zone.capacity}</div>
              </div>

              <div>
                <label className="text-xs text-gray-400 block mb-1">修改容量</label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={500}
                    placeholder={String(zone.capacity)}
                    value={capacities[zone.id] ?? ''}
                    onChange={e => setCapacities(prev => ({ ...prev, [zone.id]: Number(e.target.value) }))}
                    className="flex-1 bg-forest-dark border border-forest-light rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-gold transition-colors"
                  />
                  <button
                    onClick={() => handleSaveCapacity(zone.id)}
                    disabled={saving === zone.id || !capacities[zone.id]}
                    className="p-1.5 rounded-lg bg-gold/20 text-gold hover:bg-gold/30 transition-colors disabled:opacity-50"
                  >
                    <Save size={16} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
