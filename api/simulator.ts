import db from './db.js'

function getRandomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

export function initSimulator() {
  setInterval(() => {
    try {
      const zones = db.prepare('SELECT id, capacity, is_open FROM zones').all() as any[]

      zones.forEach((zone) => {
        if (!zone.is_open) {
          db.prepare('UPDATE zones SET current_visitors = 0 WHERE id = ?').run(zone.id)
          return
        }

        const current = db.prepare(
          'SELECT current_visitors FROM zones WHERE id = ?'
        ).get(zone.id) as any

        let currentVisitors = current.current_visitors
        const change = getRandomInt(-8, 12)
        currentVisitors = Math.max(0, Math.min(zone.capacity, currentVisitors + change))

        db.prepare('UPDATE zones SET current_visitors = ? WHERE id = ?').run(
          currentVisitors,
          zone.id
        )
      })

      const devices = db.prepare('SELECT id FROM devices').all() as any[]
      const randomDeviceId = devices[Math.floor(Math.random() * devices.length)]?.id

      if (randomDeviceId && Math.random() > 0.6) {
        const device = db.prepare('SELECT status FROM devices WHERE id = ?').get(randomDeviceId) as any
        let newStatus = device.status

        if (device.status === 'available' && Math.random() > 0.5) {
          newStatus = 'in-use'
        } else if (device.status === 'in-use' && Math.random() > 0.4) {
          newStatus = 'available'
        } else if (device.status === 'reserved' && Math.random() > 0.7) {
          newStatus = 'in-use'
        }

        if (newStatus !== device.status) {
          db.prepare('UPDATE devices SET status = ? WHERE id = ?').run(newStatus, randomDeviceId)
        }
      }
    } catch (err) {
      console.error('Simulator error:', err)
    }
  }, 3000)

  console.log('Simulator started - updating visitor and device data every 3 seconds')
}
