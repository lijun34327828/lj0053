import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Monitor, CheckCircle } from 'lucide-react'
import { useStore } from '@/store/useStore'
import { api } from '@/utils/api'

const durationOptions = [
  { minutes: 30, price: 20 },
  { minutes: 60, price: 35 },
  { minutes: 90, price: 50 },
]

const statusConfig: Record<string, { label: string; color: string; bgColor: string }> = {
  available: { label: '空闲', color: 'text-emerald', bgColor: 'bg-emerald/20' },
  'in-use': { label: '使用中', color: 'text-amber', bgColor: 'bg-amber/20' },
  reserved: { label: '已预约', color: 'text-indigo', bgColor: 'bg-indigo/20' },
}

const timeOptions = []
for (let h = 9; h <= 16; h++) {
  timeOptions.push(`${String(h).padStart(2, '0')}:00`)
  timeOptions.push(`${String(h).padStart(2, '0')}:30`)
}

export default function DeviceReserve() {
  const { devices, fetchDevices } = useStore()
  const [selectedDevice, setSelectedDevice] = useState<string | null>(null)
  const [duration, setDuration] = useState(0)
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [startTime, setStartTime] = useState('09:00')
  const [submitting, setSubmitting] = useState(false)
  const [confirmation, setConfirmation] = useState<any>(null)

  useEffect(() => {
    fetchDevices()
    const interval = setInterval(fetchDevices, 10000)
    return () => clearInterval(interval)
  }, [])

  const device = devices.find(d => d.id === selectedDevice)
  const selectedPrice = durationOptions[duration]?.price ?? 0

  const handleSelectDevice = (id: string) => {
    const d = devices.find(dev => dev.id === id)
    if (d?.status !== 'available') return
    setSelectedDevice(id)
    setDuration(0)
  }

  const handleSubmit = async () => {
    if (!selectedDevice || !date || !startTime) return
    setSubmitting(true)
    try {
      const result = await api.reservations.createDevice({
        deviceId: selectedDevice,
        date,
        startTime,
        duration: durationOptions[duration].minutes,
        price: selectedPrice,
      })
      setConfirmation({
        code: result?.reservationCode || result?.id || 'DR' + Date.now().toString(36).toUpperCase(),
        deviceName: device?.name,
        date,
        startTime,
        duration: durationOptions[duration].minutes,
        price: selectedPrice,
      })
      fetchDevices()
    } catch (err: any) {
      alert(err.message || '预约失败')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="p-6 h-full overflow-auto">
      <div className="mb-6">
        <h2 className="font-serif text-2xl font-bold text-white">设备预约</h2>
        <p className="text-sm text-gray-400 mt-1">选择可用设备，预约使用时段</p>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2">
          <div className="grid grid-cols-3 gap-3">
            {devices.map((d, i) => {
              const cfg = statusConfig[d.status] || statusConfig.available
              const isSelected = selectedDevice === d.id
              const isAvailable = d.status === 'available'
              return (
                <motion.button
                  key={d.id}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  onClick={() => handleSelectDevice(d.id)}
                  className={`p-4 rounded-xl border text-left transition-all duration-200 ${
                    isSelected
                      ? 'border-gold bg-gold/10'
                      : isAvailable
                      ? 'border-forest-light bg-forest/80 hover:border-forest-light hover:bg-forest-light/30'
                      : 'border-forest-dark bg-forest-dark/50 cursor-not-allowed opacity-60'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <Monitor size={18} className={isAvailable ? 'text-gold' : 'text-gray-500'} />
                    <span className={`text-xs px-2 py-0.5 rounded-full ${cfg.bgColor} ${cfg.color}`}>
                      {cfg.label}
                    </span>
                  </div>
                  <div className="text-sm font-medium text-white mb-1">{d.name}</div>
                  <div className="text-xs text-gray-500">{d.zoneName}</div>
                </motion.button>
              )
            })}
          </div>
          {devices.length === 0 && (
            <div className="text-center text-gray-500 py-12">暂无设备数据</div>
          )}
        </div>

        <div>
          <AnimatePresence mode="wait">
            {device ? (
              <motion.div
                key={device.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="bg-forest/80 backdrop-blur-sm border border-forest-light rounded-xl p-5 space-y-4"
              >
                <div>
                  <h3 className="font-serif font-bold text-white text-lg">{device.name}</h3>
                  <p className="text-xs text-gray-400 mt-1">{device.zoneName}</p>
                </div>

                <div>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${
                    statusConfig[device.status]?.bgColor
                  } ${statusConfig[device.status]?.color}`}>
                    {statusConfig[device.status]?.label}
                  </span>
                </div>

                <div>
                  <label className="text-xs text-gray-400 block mb-2">使用时长</label>
                  <div className="space-y-2">
                    {durationOptions.map((opt, i) => (
                      <button
                        key={opt.minutes}
                        onClick={() => setDuration(i)}
                        className={`w-full flex items-center justify-between p-2.5 rounded-lg border transition-all duration-200 ${
                          duration === i
                            ? 'border-gold bg-gold/10 text-white'
                            : 'border-forest-light bg-forest/50 text-gray-400 hover:border-gold/30'
                        }`}
                      >
                        <span className="text-sm">{opt.minutes}分钟</span>
                        <span className="text-sm font-bold text-gold">¥{opt.price}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs text-gray-400 block mb-1">使用日期</label>
                  <input
                    type="date"
                    value={date}
                    min={new Date().toISOString().split('T')[0]}
                    onChange={e => setDate(e.target.value)}
                    className="w-full bg-forest-dark border border-forest-light rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-gold transition-colors"
                  />
                </div>

                <div>
                  <label className="text-xs text-gray-400 block mb-1">开始时间</label>
                  <select
                    value={startTime}
                    onChange={e => setStartTime(e.target.value)}
                    className="w-full bg-forest-dark border border-forest-light rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-gold transition-colors appearance-none"
                  >
                    {timeOptions.map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>

                <div className="bg-forest-dark rounded-lg p-3 text-center">
                  <span className="text-xs text-gray-400">费用</span>
                  <div className="text-2xl font-bold text-gold tabular-nums mt-1">¥{selectedPrice}</div>
                </div>

                <button
                  onClick={handleSubmit}
                  disabled={submitting || device.status !== 'available' || duration === undefined}
                  className="w-full py-2.5 rounded-lg bg-gold text-forest-dark font-bold text-sm hover:bg-gold-light transition-all duration-200 hover:-translate-y-0.5 disabled:opacity-50 disabled:hover:translate-y-0"
                >
                  {submitting ? '提交中...' : '确认预约'}
                </button>
              </motion.div>
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-forest/80 backdrop-blur-sm border border-forest-light rounded-xl p-8 text-center"
              >
                <Monitor size={40} className="text-gray-600 mx-auto mb-3" />
                <p className="text-sm text-gray-500">请选择一个空闲设备</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <AnimatePresence>
        {confirmation && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 flex items-center justify-center z-50"
            onClick={() => { setConfirmation(null); setSelectedDevice(null) }}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-forest border border-forest-light rounded-xl p-6 w-[400px] max-w-[90vw] text-center"
              onClick={e => e.stopPropagation()}
            >
              <CheckCircle size={48} className="text-emerald mx-auto mb-3" />
              <h3 className="font-serif text-xl font-bold text-white mb-2">设备预约成功</h3>
              <p className="text-sm text-gray-400 mb-4">请保存以下预约码</p>
              <div className="bg-forest-dark rounded-lg p-4 mb-4">
                <div className="text-2xl font-bold text-gold tabular-nums font-mono">{confirmation.code}</div>
              </div>
              <div className="text-sm text-gray-400 space-y-1 text-left">
                <div className="flex justify-between"><span>设备</span><span className="text-white">{confirmation.deviceName}</span></div>
                <div className="flex justify-between"><span>日期</span><span className="text-white">{confirmation.date}</span></div>
                <div className="flex justify-between"><span>开始时间</span><span className="text-white">{confirmation.startTime}</span></div>
                <div className="flex justify-between"><span>时长</span><span className="text-white">{confirmation.duration}分钟</span></div>
                <div className="flex justify-between"><span>费用</span><span className="text-gold font-bold">¥{confirmation.price}</span></div>
              </div>
              <button
                onClick={() => { setConfirmation(null); setSelectedDevice(null) }}
                className="mt-4 w-full py-2 rounded-lg bg-gold text-forest-dark font-bold text-sm hover:bg-gold-light transition-colors"
              >
                知道了
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
