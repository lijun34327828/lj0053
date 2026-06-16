import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronLeft, ChevronRight, CheckCircle, Users } from 'lucide-react'
import { api } from '@/utils/api'
import { useStore } from '@/store/useStore'

export default function VisitorReserve() {
  const { selectedDate, setSelectedDate } = useStore()
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [slotsData, setSlotsData] = useState<any>(null)
  const [selectedSlot, setSelectedSlot] = useState<number | null>(null)
  const [visitorName, setVisitorName] = useState('')
  const [visitorCount, setVisitorCount] = useState(1)
  const [submitting, setSubmitting] = useState(false)
  const [confirmation, setConfirmation] = useState<any>(null)

  useEffect(() => {
    if (selectedDate) {
      api.reservations.slots(selectedDate).then(setSlotsData).catch(() => setSlotsData(null))
    }
  }, [selectedDate])

  const year = currentMonth.getFullYear()
  const month = currentMonth.getMonth()
  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const prevMonth = () => setCurrentMonth(new Date(year, month - 1, 1))
  const nextMonth = () => setCurrentMonth(new Date(year, month + 1, 1))

  const isDateFull = (dateStr: string) => {
    if (!slotsData || slotsData.date !== dateStr) return false
    return slotsData.isFull
  }

  const getSlotRemaining = (index: number) => {
    return slotsData?.slots?.[index]?.remaining ?? 0
  }

  const handleSubmit = async () => {
    if (selectedSlot === null) return
    if (!visitorName.trim()) return
    if (!slotsData?.slots) return
    setSubmitting(true)
    try {
      const slot = slotsData.slots[selectedSlot]
      const result = await api.reservations.createVisitor({
        date: selectedDate,
        timeSlot: slot.label,
        visitorName: visitorName.trim(),
        visitorCount,
      })
      setConfirmation({
        code: result?.code || result?.id || 'VR' + Date.now().toString(36).toUpperCase(),
        date: selectedDate,
        timeSlot: slot.label,
        visitorName: visitorName.trim(),
        visitorCount,
      })
      setSlotsData(prev => ({
        ...prev,
        totalReserved: prev.totalReserved + visitorCount,
        isFull: prev.totalReserved + visitorCount >= prev.maxCapacity,
      }))
    } catch (err: any) {
      alert(err.message || '预约失败')
    } finally {
      setSubmitting(false)
    }
  }

  const calendarDays = []
  for (let i = 0; i < firstDay; i++) {
    calendarDays.push(null)
  }
  for (let d = 1; d <= daysInMonth; d++) {
    calendarDays.push(d)
  }

  return (
    <div className="p-6 h-full overflow-auto">
      <div className="mb-6">
        <h2 className="font-serif text-2xl font-bold text-white">入馆预约</h2>
        <p className="text-sm text-gray-400 mt-1">选择日期和时段，预约参观</p>
      </div>

      <div className="grid grid-cols-2 gap-6">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="bg-forest/80 backdrop-blur-sm border border-forest-light rounded-xl p-5"
        >
          <div className="flex items-center justify-between mb-4">
            <button onClick={prevMonth} className="p-1.5 rounded-lg hover:bg-forest-light text-gray-400 hover:text-white transition-colors">
              <ChevronLeft size={20} />
            </button>
            <span className="font-serif font-bold text-white">
              {year}年{month + 1}月
            </span>
            <button onClick={nextMonth} className="p-1.5 rounded-lg hover:bg-forest-light text-gray-400 hover:text-white transition-colors">
              <ChevronRight size={20} />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {['日', '一', '二', '三', '四', '五', '六'].map(d => (
              <div key={d} className="text-xs text-gray-500 py-1">{d}</div>
            ))}
            {calendarDays.map((day, i) => {
              if (day === null) return <div key={`empty-${i}`} />
              const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
              const dateObj = new Date(year, month, day)
              const isPast = dateObj < today
              const isToday = dateStr === today.toISOString().split('T')[0]
              const isSelected = dateStr === selectedDate
              const isFull = isDateFull(dateStr)
              return (
                <button
                  key={dateStr}
                  disabled={isPast}
                  onClick={() => !isPast && setSelectedDate(dateStr)}
                  className={`py-2 text-sm rounded-lg transition-all duration-200 ${
                    isSelected
                      ? 'bg-gold text-forest-dark font-bold'
                      : isToday
                      ? 'bg-forest-light text-gold'
                      : isFull
                      ? 'text-gray-600 line-through cursor-not-allowed'
                      : isPast
                      ? 'text-gray-700 cursor-not-allowed'
                      : 'text-gray-300 hover:bg-forest-light hover:text-white'
                  }`}
                >
                  {day}
                </button>
              )
            })}
          </div>

          <div className="mt-4 text-xs text-gray-500">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-3 h-3 rounded bg-gold" />
              已选择日期
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-forest-light border border-gold" />
              今日
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="space-y-4"
        >
          <div className="bg-forest/80 backdrop-blur-sm border border-forest-light rounded-xl p-5">
            <h3 className="font-serif font-bold text-white mb-3">
              时段选择 <span className="text-xs text-gray-400 font-sans font-normal ml-2">{selectedDate}</span>
            </h3>
            <div className="space-y-2">
              {slotsData?.slots?.map((slot: any, i: number) => {
                const remaining = slot.remaining
                const isAvailable = remaining > 0
                return (
                  <button
                    key={slot.label}
                    disabled={!isAvailable}
                    onClick={() => setSelectedSlot(i)}
                    className={`w-full flex items-center justify-between p-3 rounded-lg border transition-all duration-200 ${
                      selectedSlot === i
                        ? 'border-gold bg-gold/10 text-white'
                        : !isAvailable
                        ? 'border-forest-dark bg-forest-dark/50 text-gray-600 cursor-not-allowed'
                        : 'border-forest-light bg-forest/50 text-gray-300 hover:border-forest-light hover:bg-forest-light/30'
                    }`}
                  >
                    <span className="text-sm font-medium">{slot.label}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      !isAvailable
                        ? 'bg-red-500/20 text-red-400'
                        : remaining < 10
                        ? 'bg-amber/20 text-amber'
                        : 'bg-emerald/20 text-emerald'
                    }`}>
                      {isAvailable ? `剩余 ${remaining} 位` : '已满'}
                    </span>
                  </button>
                )
              })}
              {!slotsData && (
                <div className="text-center text-gray-500 py-4 text-sm">加载中...</div>
              )}
            </div>
          </div>

          <div className="bg-forest/80 backdrop-blur-sm border border-forest-light rounded-xl p-5">
            <h3 className="font-serif font-bold text-white mb-3">预约信息</h3>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-gray-400 block mb-1">访客姓名</label>
                <input
                  type="text"
                  value={visitorName}
                  onChange={e => setVisitorName(e.target.value)}
                  placeholder="请输入姓名"
                  className="w-full bg-forest-dark border border-forest-light rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-gold transition-colors"
                />
              </div>
              <div>
                <label className="text-xs text-gray-400 block mb-1">参观人数</label>
                <div className="flex items-center gap-3">
                  {[1, 2, 3, 4, 5].map(n => (
                    <button
                      key={n}
                      onClick={() => setVisitorCount(n)}
                      className={`w-10 h-10 rounded-lg text-sm font-medium transition-all duration-200 ${
                        visitorCount === n
                          ? 'bg-gold text-forest-dark'
                          : 'bg-forest-dark border border-forest-light text-gray-400 hover:border-gold/50'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
              <button
                onClick={handleSubmit}
                disabled={submitting || selectedSlot === null || !visitorName.trim()}
                className="w-full py-2.5 rounded-lg bg-gold text-forest-dark font-bold text-sm hover:bg-gold-light transition-all duration-200 hover:-translate-y-0.5 disabled:opacity-50 disabled:hover:translate-y-0"
              >
                {submitting ? '提交中...' : '确认预约'}
              </button>
            </div>
          </div>
        </motion.div>
      </div>

      <AnimatePresence>
        {confirmation && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 flex items-center justify-center z-50"
            onClick={() => setConfirmation(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-forest border border-forest-light rounded-xl p-6 w-[400px] max-w-[90vw] text-center"
              onClick={e => e.stopPropagation()}
            >
              <CheckCircle size={48} className="text-emerald mx-auto mb-3" />
              <h3 className="font-serif text-xl font-bold text-white mb-2">预约成功</h3>
              <p className="text-sm text-gray-400 mb-4">请保存以下预约码</p>
              <div className="bg-forest-dark rounded-lg p-4 mb-4">
                <div className="text-2xl font-bold text-gold tabular-nums font-mono">{confirmation.code}</div>
              </div>
              <div className="text-sm text-gray-400 space-y-1 text-left">
                <div className="flex justify-between"><span>日期</span><span className="text-white">{confirmation.date}</span></div>
                <div className="flex justify-between"><span>时段</span><span className="text-white">{confirmation.timeSlot}</span></div>
                <div className="flex justify-between"><span>姓名</span><span className="text-white">{confirmation.visitorName}</span></div>
                <div className="flex justify-between"><span>人数</span><span className="text-white">{confirmation.visitorCount}人</span></div>
              </div>
              <button
                onClick={() => setConfirmation(null)}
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
