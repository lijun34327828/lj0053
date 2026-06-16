import { create } from 'zustand'
import { api } from '@/utils/api'

interface Zone {
  id: string
  name: string
  description: string
  capacity: number
  currentVisitors: number
  status: 'open' | 'closed'
  color: string
}

interface Device {
  id: string
  name: string
  zoneId: string
  zoneName: string
  status: 'available' | 'in-use' | 'reserved'
  pricing: { duration: number; price: number }[]
}

interface VisitorData {
  totalVisitors: number
  zones: { zoneId: string; zoneName: string; current: number; capacity: number }[]
}

interface AdminAuth {
  isLoggedIn: boolean
  token: string | null
}

interface StoreState {
  zones: Zone[]
  devices: Device[]
  currentVisitors: VisitorData | null
  visitorStats: any
  adminAuth: AdminAuth
  selectedDate: string
  zonesLoading: boolean
  devicesLoading: boolean
  visitorsLoading: boolean
  statsLoading: boolean

  fetchZones: () => Promise<void>
  fetchDevices: () => Promise<void>
  fetchCurrentVisitors: () => Promise<void>
  fetchVisitorStats: () => Promise<void>
  adminLogin: (username: string, password: string) => Promise<void>
  adminLogout: () => void
  setSelectedDate: (date: string) => void
}

const today = new Date().toISOString().split('T')[0]

export const useStore = create<StoreState>((set) => ({
  zones: [],
  devices: [],
  currentVisitors: null,
  visitorStats: null,
  adminAuth: {
    isLoggedIn: !!localStorage.getItem('admin_token'),
    token: localStorage.getItem('admin_token'),
  },
  selectedDate: today,
  zonesLoading: false,
  devicesLoading: false,
  visitorsLoading: false,
  statsLoading: false,

  fetchZones: async () => {
    set({ zonesLoading: true })
    try {
      const zones = await api.zones.list()
      set({ zones, zonesLoading: false })
    } catch {
      set({ zonesLoading: false })
    }
  },

  fetchDevices: async () => {
    set({ devicesLoading: true })
    try {
      const devices = await api.devices.list()
      set({ devices, devicesLoading: false })
    } catch {
      set({ devicesLoading: false })
    }
  },

  fetchCurrentVisitors: async () => {
    set({ visitorsLoading: true })
    try {
      const currentVisitors = await api.visitors.current()
      set({ currentVisitors, visitorsLoading: false })
    } catch {
      set({ visitorsLoading: false })
    }
  },

  fetchVisitorStats: async () => {
    set({ statsLoading: true })
    try {
      const visitorStats = await api.visitors.stats()
      set({ visitorStats, statsLoading: false })
    } catch {
      set({ statsLoading: false })
    }
  },

  adminLogin: async (username: string, password: string) => {
    const data = await api.admin.login({ username, password })
    localStorage.setItem('admin_token', data.token)
    set({ adminAuth: { isLoggedIn: true, token: data.token } })
  },

  adminLogout: () => {
    localStorage.removeItem('admin_token')
    set({ adminAuth: { isLoggedIn: false, token: null } })
  },

  setSelectedDate: (date: string) => set({ selectedDate: date }),
}))
