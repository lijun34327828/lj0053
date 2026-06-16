const BASE_URL = '/api'

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${url}`, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  })
  const data = await res.json()
  if (!data.success) throw new Error(data.error || 'Request failed')
  return data.data
}

export const api = {
  visitors: {
    current: () => request<any>('/visitors/current'),
    stats: () => request<any>('/visitors/stats'),
    capacity: () => request<any>('/visitors/capacity'),
  },
  zones: {
    list: () => request<any>('/zones'),
    get: (id: string) => request<any>(`/zones/${id}`),
  },
  devices: {
    list: () => request<any>('/devices'),
    get: (id: string) => request<any>(`/devices/${id}`),
    billing: () => request<any>('/devices/billing'),
  },
  reservations: {
    slots: (date: string) => request<any>(`/reservations/slots?date=${date}`),
    createVisitor: (data: any) => request<any>('/reservations/visitor', { method: 'POST', body: JSON.stringify(data) }),
    getVisitorByDate: (date: string) => request<any>(`/reservations/visitor/${date}`),
    createDevice: (data: any) => request<any>('/reservations/device', { method: 'POST', body: JSON.stringify(data) }),
    getDeviceReservations: (deviceId: string) => request<any>(`/reservations/device/${deviceId}`),
    cancel: (id: string) => request<any>(`/reservations/${id}`, { method: 'DELETE' }),
  },
  admin: {
    login: (data: any) => request<any>('/admin/login', { method: 'POST', body: JSON.stringify(data) }),
    getPricing: (startDate?: string, endDate?: string) => {
      let url = '/admin/pricing'
      if (startDate && endDate) {
        url += `?startDate=${startDate}&endDate=${endDate}`
      }
      return request<any>(url)
    },
    setPricing: (data: any) => request<any>('/admin/pricing', { method: 'PUT', body: JSON.stringify(data) }),
    setZoneStatus: (id: string, data: any) => request<any>(`/admin/zones/${id}/status`, { method: 'PUT', body: JSON.stringify(data) }),
    setZoneCapacity: (id: string, data: any) => request<any>(`/admin/zones/${id}/capacity`, { method: 'PUT', body: JSON.stringify(data) }),
    stats: () => request<any>('/admin/stats'),
  },
}
