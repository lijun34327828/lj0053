import { Router, type Request, type Response } from 'express'
import db from '../db.js'

const router = Router()

router.get('/current', (req: Request, res: Response): void => {
  try {
    const zonesData = db.prepare(
      'SELECT id, name, current_visitors, capacity, is_open FROM zones'
    ).all() as any[]

    const zones = zonesData.map(z => ({
      zoneId: z.id,
      zoneName: z.name,
      current: z.current_visitors,
      capacity: z.capacity,
      isOpen: z.is_open ? true : false,
    }))

    const totalVisitors = zones.reduce((sum: number, z: any) => sum + z.current, 0)

    res.json({ success: true, data: { totalVisitors, zones } })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to get current visitors' })
  }
})

router.get('/stats', (req: Request, res: Response): void => {
  try {
    const today = new Date().toISOString().split('T')[0]

    const todayResult = db.prepare(
      "SELECT COALESCE(SUM(visitor_count), 0) as count FROM visitor_reservations WHERE date = ? AND status = 'active'"
    ).get(today) as { count: number }

    const weeklyData = []
    for (let i = 6; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const dateStr = d.toISOString().split('T')[0]
      const result = db.prepare(
        "SELECT COALESCE(SUM(visitor_count), 0) as count FROM visitor_reservations WHERE date = ? AND status = 'active'"
      ).get(dateStr) as { count: number }
      weeklyData.push({ date: dateStr, count: result.count })
    }

    const hourlyData = []
    for (let h = 8; h <= 18; h++) {
      const timeSlot = `${String(h).padStart(2, '0')}:00`
      const result = db.prepare(
        "SELECT COALESCE(SUM(visitor_count), 0) as count FROM visitor_reservations WHERE date = ? AND time_slot = ? AND status = 'active'"
      ).get(today, timeSlot) as { count: number }
      hourlyData.push({ hour: timeSlot, count: result.count })
    }

    res.json({
      success: true,
      data: {
        todayTotal: todayResult.count,
        weeklyData,
        hourlyData,
      },
    })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to get visitor stats' })
  }
})

router.get('/capacity', (req: Request, res: Response): void => {
  try {
    const zones = db.prepare(
      'SELECT id, name, capacity, current_visitors, is_open FROM zones'
    ).all()

    const today = new Date().toISOString().split('T')[0]
    const dailyCap = db.prepare(
      'SELECT * FROM daily_capacity WHERE date = ?'
    ).get(today) as any

    res.json({
      success: true,
      data: {
        zones,
        dailyCapacity: dailyCap || { max_capacity: 500, reserved: 0 },
      },
    })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to get capacity info' })
  }
})

export default router
