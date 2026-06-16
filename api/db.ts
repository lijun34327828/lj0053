import Database from 'better-sqlite3'
import { v4 as uuidv4 } from 'uuid'
import path from 'path'
import { fileURLToPath } from 'url'
import fs from 'fs'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const dataDir = path.join(__dirname, '..', 'data')
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true })
}

const dbPath = path.join(dataDir, 'venue.db')
const db = new Database(dbPath)

db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

db.exec(`
  CREATE TABLE IF NOT EXISTS zones (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    type TEXT NOT NULL CHECK(type IN ('specimen', 'livestock', 'interactive')),
    color TEXT NOT NULL,
    capacity INTEGER NOT NULL DEFAULT 200,
    current_visitors INTEGER NOT NULL DEFAULT 0,
    is_open INTEGER NOT NULL DEFAULT 1,
    description TEXT
  );

  CREATE TABLE IF NOT EXISTS devices (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    zone_id TEXT NOT NULL REFERENCES zones(id),
    status TEXT NOT NULL DEFAULT 'available' CHECK(status IN ('available', 'in-use', 'reserved'))
  );

  CREATE TABLE IF NOT EXISTS device_billing (
    id TEXT PRIMARY KEY,
    device_id TEXT NOT NULL REFERENCES devices(id),
    duration INTEGER NOT NULL,
    price REAL NOT NULL
  );

  CREATE TABLE IF NOT EXISTS visitor_reservations (
    id TEXT PRIMARY KEY,
    date TEXT NOT NULL,
    time_slot TEXT NOT NULL,
    visitor_name TEXT NOT NULL,
    visitor_count INTEGER NOT NULL DEFAULT 1,
    code TEXT NOT NULL UNIQUE,
    status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'used', 'cancelled'))
  );

  CREATE TABLE IF NOT EXISTS device_reservations (
    id TEXT PRIMARY KEY,
    device_id TEXT NOT NULL REFERENCES devices(id),
    date TEXT NOT NULL,
    start_time TEXT NOT NULL,
    duration INTEGER NOT NULL,
    price REAL NOT NULL,
    status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active', 'completed', 'cancelled'))
  );

  CREATE TABLE IF NOT EXISTS pricing_config (
    id TEXT PRIMARY KEY,
    date TEXT NOT NULL UNIQUE,
    type TEXT NOT NULL CHECK(type IN ('weekday', 'weekend', 'holiday')),
    adult_price REAL NOT NULL DEFAULT 50,
    child_price REAL NOT NULL DEFAULT 25,
    senior_price REAL NOT NULL DEFAULT 30
  );

  CREATE TABLE IF NOT EXISTS admin_users (
    id TEXT PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS daily_capacity (
    id TEXT PRIMARY KEY,
    date TEXT NOT NULL UNIQUE,
    max_capacity INTEGER NOT NULL DEFAULT 500,
    reserved INTEGER NOT NULL DEFAULT 0
  );
`)

const zonesCount = db.prepare('SELECT COUNT(*) as count FROM zones').get() as { count: number }
if (zonesCount.count === 0) {
  const insertZone = db.prepare(
    'INSERT INTO zones (id, name, type, color, capacity, current_visitors, is_open, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  )

  insertZone.run('zone-1', '标本展区', 'specimen', '#d4873f', 200, 0, 1, '陈列珍稀动植物标本')
  insertZone.run('zone-2', '活体饲养区', 'livestock', '#2d9d5e', 150, 0, 1, '活体动物饲养与观察区')
  insertZone.run('zone-3', '互动体验区', 'interactive', '#4a6fa5', 100, 0, 1, '互动触摸设备体验区')

  const insertDevice = db.prepare(
    'INSERT INTO devices (id, name, zone_id, status) VALUES (?, ?, ?, ?)'
  )

  const deviceIds = ['dev-1', 'dev-2', 'dev-3', 'dev-4', 'dev-5', 'dev-6']
  deviceIds.forEach((id, i) => {
    insertDevice.run(id, `互动触摸屏${i + 1}号`, 'zone-3', 'available')
  })

  const insertBilling = db.prepare(
    'INSERT INTO device_billing (id, device_id, duration, price) VALUES (?, ?, ?, ?)'
  )

  const billingOptions = [
    { duration: 30, price: 20 },
    { duration: 60, price: 35 },
    { duration: 90, price: 50 },
  ]

  deviceIds.forEach((deviceId) => {
    billingOptions.forEach((opt) => {
      insertBilling.run(uuidv4(), deviceId, opt.duration, opt.price)
    })
  })

  db.prepare(
    'INSERT INTO admin_users (id, username, password) VALUES (?, ?, ?)'
  ).run(uuidv4(), 'admin', 'admin123')

  const insertCapacity = db.prepare(
    'INSERT INTO daily_capacity (id, date, max_capacity, reserved) VALUES (?, ?, ?, ?)'
  )

  const today = new Date()
  for (let i = 0; i < 30; i++) {
    const d = new Date(today)
    d.setDate(d.getDate() + i)
    const dateStr = d.toISOString().split('T')[0]
    insertCapacity.run(uuidv4(), dateStr, 500, 0)
  }

  const insertPricing = db.prepare(
    'INSERT INTO pricing_config (id, date, type, adult_price, child_price, senior_price) VALUES (?, ?, ?, ?, ?, ?)'
  )

  for (let i = 0; i < 30; i++) {
    const d = new Date(today)
    d.setDate(d.getDate() + i)
    const dateStr = d.toISOString().split('T')[0]
    const dayOfWeek = d.getDay()
    const type = dayOfWeek === 0 || dayOfWeek === 6 ? 'weekend' : 'weekday'
    insertPricing.run(uuidv4(), dateStr, type, 50, 25, 30)
  }
}

export default db
