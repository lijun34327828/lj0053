import { Router, type Request, type Response } from 'express'
import { v4 as uuidv4 } from 'uuid'
import db from '../db.js'

const router = Router()

const activeTokens = new Map<string, string>()

const typeMapCN: Record<string, string> = {
  weekday: '平日',
  weekend: '周末',
  holiday: '节假日',
}

const typeMapEN: Record<string, string> = {
  '平日': 'weekday',
  '周末': 'weekend',
  '节假日': 'holiday',
}

function convertPricingToCN(p: any) {
  return {
    id: p.id,
    date: p.date,
    type: typeMapCN[p.type] || p.type,
    adultPrice: p.adult_price,
    childPrice: p.child_price,
    seniorPrice: p.senior_price,
  }
}

router.post('/login', (req: Request, res: Response): void => {
  try {
    const { username, password } = req.body

    if (!username || !password) {
      res.status(400).json({ success: false, error: 'Missing username or password' })
      return
    }

    const user = db.prepare(
      'SELECT * FROM admin_users WHERE username = ? AND password = ?'
    ).get(username, password) as any

    if (!user) {
      res.status(401).json({ success: false, error: 'Invalid credentials' })
      return
    }

    const token = uuidv4()
    activeTokens.set(token, user.id)

    res.json({ success: true, data: { token } })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Login failed' })
  }
})

router.get('/pricing', (req: Request, res: Response): void => {
  try {
    const { startDate, endDate } = req.query

    let query = 'SELECT * FROM pricing_config'
    const params: string[] = []

    if (startDate && endDate) {
      query += ' WHERE date >= ? AND date <= ?'
      params.push(startDate as string, endDate as string)
    }

    query += ' ORDER BY date'

    const pricing = db.prepare(query).all(...params) as any[]
    const result = pricing.map(convertPricingToCN)

    res.json({ success: true, data: result })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to get pricing' })
  }
})

router.put('/pricing', (req: Request, res: Response): void => {
  try {
    const { date, type, adultPrice, childPrice, seniorPrice } = req.body

    if (!date || !type) {
      res.status(400).json({ success: false, error: 'Missing required fields' })
      return
    }

    const typeEN = typeMapEN[type] || type

    if (!['weekday', 'weekend', 'holiday'].includes(typeEN)) {
      res.status(400).json({ success: false, error: 'Invalid pricing type' })
      return
    }

    const existing = db.prepare(
      'SELECT * FROM pricing_config WHERE date = ?'
    ).get(date) as any

    if (existing) {
      db.prepare(
        'UPDATE pricing_config SET type = ?, adult_price = ?, child_price = ?, senior_price = ? WHERE date = ?'
      ).run(typeEN, adultPrice ?? 50, childPrice ?? 25, seniorPrice ?? 30, date)
    } else {
      db.prepare(
        'INSERT INTO pricing_config (id, date, type, adult_price, child_price, senior_price) VALUES (?, ?, ?, ?, ?, ?)'
      ).run(uuidv4(), date, typeEN, adultPrice ?? 50, childPrice ?? 25, seniorPrice ?? 30)
    }

    const result = db.prepare(
      'SELECT * FROM pricing_config WHERE date = ?'
    ).get(date)

    res.json({ success: true, data: convertPricingToCN(result) })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to update pricing' })
  }
})

router.put('/zones/:id/status', (req: Request, res: Response): void => {
  try {
    const { status, isOpen } = req.body
    const zoneId = req.params.id

    const zone = db.prepare('SELECT * FROM zones WHERE id = ?').get(zoneId) as any
    if (!zone) {
      res.status(404).json({ success: false, error: 'Zone not found' })
      return
    }

    let openValue: number
    if (status !== undefined) {
      openValue = status === 'open' ? 1 : 0
    } else if (isOpen !== undefined) {
      openValue = isOpen ? 1 : 0
    } else {
      res.status(400).json({ success: false, error: 'Status or isOpen is required' })
      return
    }

    db.prepare('UPDATE zones SET is_open = ? WHERE id = ?').run(openValue, zoneId)

    const updated = db.prepare('SELECT * FROM zones WHERE id = ?').get(zoneId) as any
    const result = {
      id: updated.id,
      name: updated.name,
      type: updated.type,
      color: updated.color,
      capacity: updated.capacity,
      currentVisitors: updated.current_visitors,
      status: updated.is_open ? 'open' : 'closed',
      description: updated.description,
    }

    res.json({ success: true, data: result })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to update zone status' })
  }
})

router.put('/zones/:id/capacity', (req: Request, res: Response): void => {
  try {
    const { capacity } = req.body
    const zoneId = req.params.id

    if (capacity === undefined || capacity < 0) {
      res.status(400).json({ success: false, error: 'Invalid capacity value' })
      return
    }

    const zone = db.prepare('SELECT * FROM zones WHERE id = ?').get(zoneId) as any
    if (!zone) {
      res.status(404).json({ success: false, error: 'Zone not found' })
      return
    }

    db.prepare('UPDATE zones SET capacity = ? WHERE id = ?').run(capacity, zoneId)

    const updated = db.prepare('SELECT * FROM zones WHERE id = ?').get(zoneId) as any
    const result = {
      id: updated.id,
      name: updated.name,
      type: updated.type,
      color: updated.color,
      capacity: updated.capacity,
      currentVisitors: updated.current_visitors,
      status: updated.is_open ? 'open' : 'closed',
      description: updated.description,
    }

    res.json({ success: true, data: result })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to update zone capacity' })
  }
})

router.get('/stats', (req: Request, res: Response): void => {
  try {
    const today = new Date().toISOString().split('T')[0]

    const todayVisitors = db.prepare(
      "SELECT COALESCE(SUM(visitor_count), 0) as count FROM visitor_reservations WHERE date = ? AND status = 'active'"
    ).get(today) as { count: number }

    const todayVisitorReservations = db.prepare(
      "SELECT COUNT(*) as count FROM visitor_reservations WHERE date = ? AND status = 'active'"
    ).get(today) as { count: number }

    const todayDeviceReservations = db.prepare(
      "SELECT COUNT(*) as count FROM device_reservations WHERE date = ? AND status = 'active'"
    ).get(today) as { count: number }

    const deviceRevenue = db.prepare(
      "SELECT COALESCE(SUM(price), 0) as total FROM device_reservations WHERE date = ? AND status = 'active'"
    ).get(today) as { total: number }

    const weeklyTrend = []
    for (let i = 6; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const dateStr = d.toISOString().split('T')[0]

      const vCount = db.prepare(
        "SELECT COALESCE(SUM(visitor_count), 0) as count FROM visitor_reservations WHERE date = ? AND status = 'active'"
      ).get(dateStr) as { count: number }

      const dRevenue = db.prepare(
        "SELECT COALESCE(SUM(price), 0) as total FROM device_reservations WHERE date = ? AND status = 'active'"
      ).get(dateStr) as { total: number }

      weeklyTrend.push({
        date: dateStr,
        visitors: vCount.count,
        revenue: dRevenue.total,
      })
    }

    res.json({
      success: true,
      data: {
        todayVisitors: todayVisitors.count,
        todayVisitorReservations: todayVisitorReservations.count,
        todayDeviceReservations: todayDeviceReservations.count,
        todayDeviceRevenue: deviceRevenue.total,
        weeklyTrend,
      },
    })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to get stats' })
  }
})

export default router
