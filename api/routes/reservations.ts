import { Router, type Request, type Response } from 'express'
import { v4 as uuidv4 } from 'uuid'
import db from '../db.js'

const router = Router()

const TIME_SLOTS = [
  { label: '08:00 - 10:00', start: '08:00', end: '10:00' },
  { label: '10:00 - 12:00', start: '10:00', end: '12:00' },
  { label: '12:00 - 14:00', start: '12:00', end: '14:00' },
  { label: '14:00 - 16:00', start: '14:00', end: '16:00' },
  { label: '16:00 - 18:00', start: '16:00', end: '18:00' },
]

function generateCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000))
}

router.get('/slots', (req: Request, res: Response): void => {
  try {
    const date = req.query.date as string
    if (!date) {
      res.status(400).json({ success: false, error: 'Date parameter is required' })
      return
    }

    const dailyCap = db.prepare(
      'SELECT * FROM daily_capacity WHERE date = ?'
    ).get(date) as any

    const maxCapacity = dailyCap ? dailyCap.max_capacity : 500
    const totalReserved = dailyCap ? dailyCap.reserved : 0
    const isFull = totalReserved >= maxCapacity

    const slots = TIME_SLOTS.map((slot) => {
      const result = db.prepare(
        "SELECT COALESCE(SUM(visitor_count), 0) as count FROM visitor_reservations WHERE date = ? AND time_slot = ? AND status = 'active'"
      ).get(date, slot.label) as { count: number }

      const remaining = Math.max(0, maxCapacity - totalReserved - result.count)

      return {
        label: slot.label,
        start: slot.start,
        end: slot.end,
        reserved: result.count,
        remaining: isFull ? 0 : Math.min(remaining, maxCapacity - result.count),
      }
    })

    res.json({ success: true, data: { date, maxCapacity, totalReserved, isFull, slots } })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to get time slots' })
  }
})

router.post('/visitor', (req: Request, res: Response): void => {
  try {
    const { date, timeSlot, visitorName, visitorCount = 1 } = req.body

    if (!date || !timeSlot || !visitorName) {
      res.status(400).json({ success: false, error: 'Missing required fields' })
      return
    }

    const dailyCap = db.prepare(
      'SELECT * FROM daily_capacity WHERE date = ?'
    ).get(date) as any

    if (!dailyCap) {
      res.status(400).json({ success: false, error: 'No capacity config for this date' })
      return
    }

    if (dailyCap.reserved + visitorCount > dailyCap.max_capacity) {
      res.status(400).json({ success: false, error: 'Daily capacity reached' })
      return
    }

    const id = uuidv4()
    const code = generateCode()

    db.prepare(
      'INSERT INTO visitor_reservations (id, date, time_slot, visitor_name, visitor_count, code, status) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(id, date, timeSlot, visitorName, visitorCount, code, 'active')

    db.prepare(
      'UPDATE daily_capacity SET reserved = reserved + ? WHERE date = ?'
    ).run(visitorCount, date)

    const reservation = db.prepare(
      'SELECT * FROM visitor_reservations WHERE id = ?'
    ).get(id)

    res.json({ success: true, data: reservation })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to create visitor reservation' })
  }
})

router.get('/visitor/:date', (req: Request, res: Response): void => {
  try {
    const reservations = db.prepare(
      'SELECT * FROM visitor_reservations WHERE date = ? ORDER BY time_slot'
    ).all(req.params.date)

    res.json({ success: true, data: reservations })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to get visitor reservations' })
  }
})

router.post('/device', (req: Request, res: Response): void => {
  try {
    const { deviceId, date, startTime, duration } = req.body

    if (!deviceId || !date || !startTime || !duration) {
      res.status(400).json({ success: false, error: 'Missing required fields' })
      return
    }

    const device = db.prepare('SELECT * FROM devices WHERE id = ?').get(deviceId) as any
    if (!device) {
      res.status(404).json({ success: false, error: 'Device not found' })
      return
    }

    const conflict = db.prepare(
      "SELECT * FROM device_reservations WHERE device_id = ? AND date = ? AND status = 'active' AND start_time = ?"
    ).get(deviceId, date, startTime) as any

    if (conflict) {
      res.status(400).json({ success: false, error: 'Device is already reserved for this time slot' })
      return
    }

    const billing = db.prepare(
      'SELECT * FROM device_billing WHERE device_id = ? AND duration = ?'
    ).get(deviceId, duration) as any

    const price = billing ? billing.price : (duration / 60) * 35

    const id = uuidv4()

    db.prepare(
      'INSERT INTO device_reservations (id, device_id, date, start_time, duration, price, status) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(id, deviceId, date, startTime, duration, price, 'active')

    db.prepare(
      "UPDATE devices SET status = 'reserved' WHERE id = ?"
    ).run(deviceId)

    const reservation = db.prepare(
      'SELECT * FROM device_reservations WHERE id = ?'
    ).get(id)

    res.json({ success: true, data: reservation })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to create device reservation' })
  }
})

router.get('/device/:deviceId', (req: Request, res: Response): void => {
  try {
    const reservations = db.prepare(
      "SELECT * FROM device_reservations WHERE device_id = ? AND status = 'active' ORDER BY date, start_time"
    ).all(req.params.deviceId)

    res.json({ success: true, data: reservations })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to get device reservations' })
  }
})

router.delete('/:id', (req: Request, res: Response): void => {
  try {
    const id = req.params.id

    const visitorRes = db.prepare(
      'SELECT * FROM visitor_reservations WHERE id = ?'
    ).get(id) as any

    if (visitorRes) {
      if (visitorRes.status !== 'active') {
        res.status(400).json({ success: false, error: 'Reservation already cancelled' })
        return
      }
      db.prepare(
        "UPDATE visitor_reservations SET status = 'cancelled' WHERE id = ?"
      ).run(id)

      db.prepare(
        'UPDATE daily_capacity SET reserved = reserved - ? WHERE date = ?'
      ).run(visitorRes.visitor_count, visitorRes.date)

      res.json({ success: true, data: { id, status: 'cancelled' } })
      return
    }

    const deviceRes = db.prepare(
      'SELECT * FROM device_reservations WHERE id = ?'
    ).get(id) as any

    if (deviceRes) {
      if (deviceRes.status !== 'active') {
        res.status(400).json({ success: false, error: 'Reservation already cancelled' })
        return
      }
      db.prepare(
        "UPDATE device_reservations SET status = 'cancelled' WHERE id = ?"
      ).run(id)

      const activeCount = db.prepare(
        "SELECT COUNT(*) as count FROM device_reservations WHERE device_id = ? AND status = 'active'"
      ).get(deviceRes.device_id) as { count: number }

      if (activeCount.count === 0) {
        db.prepare(
          "UPDATE devices SET status = 'available' WHERE id = ?"
        ).run(deviceRes.device_id)
      }

      res.json({ success: true, data: { id, status: 'cancelled' } })
      return
    }

    res.status(404).json({ success: false, error: 'Reservation not found' })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to cancel reservation' })
  }
})

export default router
