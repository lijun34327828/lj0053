import { Router, type Request, type Response } from 'express'
import db from '../db.js'

const router = Router()

router.get('/billing', (req: Request, res: Response): void => {
  try {
    const billing = db.prepare(
      'SELECT db.*, d.name as device_name FROM device_billing db JOIN devices d ON db.device_id = d.id'
    ).all()
    res.json({ success: true, data: billing })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to get billing rates' })
  }
})

router.get('/', (req: Request, res: Response): void => {
  try {
    const devices = db.prepare(
      'SELECT d.*, z.name as zone_name FROM devices d JOIN zones z ON d.zone_id = z.id'
    ).all() as any[]

    const billingMap = new Map<string, any[]>()
    const billings = db.prepare('SELECT * FROM device_billing').all() as any[]
    billings.forEach((b) => {
      if (!billingMap.has(b.device_id)) billingMap.set(b.device_id, [])
      billingMap.get(b.device_id)!.push({
        duration: b.duration,
        price: b.price,
      })
    })

    const result = devices.map((d) => ({
      id: d.id,
      name: d.name,
      zoneId: d.zone_id,
      zoneName: d.zone_name,
      status: d.status,
      pricing: billingMap.get(d.id) || [],
    }))

    res.json({ success: true, data: result })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to get devices' })
  }
})

router.get('/:id', (req: Request, res: Response): void => {
  try {
    const device = db.prepare(
      'SELECT d.*, z.name as zone_name FROM devices d JOIN zones z ON d.zone_id = z.id WHERE d.id = ?'
    ).get(req.params.id) as any

    if (!device) {
      res.status(404).json({ success: false, error: 'Device not found' })
      return
    }

    const billing = db.prepare(
      'SELECT duration, price FROM device_billing WHERE device_id = ?'
    ).all(req.params.id)

    const result = {
      id: device.id,
      name: device.name,
      zoneId: device.zone_id,
      zoneName: device.zone_name,
      status: device.status,
      pricing: billing,
    }

    res.json({ success: true, data: result })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to get device detail' })
  }
})

export default router
