import { Router, type Request, type Response } from 'express'
import db from '../db.js'

const router = Router()

router.get('/', (req: Request, res: Response): void => {
  try {
    const zones = db.prepare('SELECT * FROM zones').all() as any[]
    const result = zones.map(z => ({
      id: z.id,
      name: z.name,
      type: z.type,
      color: z.color,
      capacity: z.capacity,
      currentVisitors: z.current_visitors,
      status: z.is_open ? 'open' : 'closed',
      description: z.description,
    }))
    res.json({ success: true, data: result })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to get zones' })
  }
})

router.get('/:id', (req: Request, res: Response): void => {
  try {
    const zone = db.prepare('SELECT * FROM zones WHERE id = ?').get(req.params.id) as any
    if (!zone) {
      res.status(404).json({ success: false, error: 'Zone not found' })
      return
    }

    const devices = db.prepare(
      'SELECT id, name, status FROM devices WHERE zone_id = ?'
    ).all(req.params.id)

    const result = {
      id: zone.id,
      name: zone.name,
      type: zone.type,
      color: zone.color,
      capacity: zone.capacity,
      currentVisitors: zone.current_visitors,
      status: zone.is_open ? 'open' : 'closed',
      description: zone.description,
      devices,
    }

    res.json({ success: true, data: result })
  } catch (error) {
    res.status(500).json({ success: false, error: 'Failed to get zone detail' })
  }
})

export default router
