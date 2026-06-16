import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Layout from '@/components/Layout'
import Dashboard from '@/pages/Dashboard'
import FloorPlan from '@/pages/FloorPlan'
import VisitorReserve from '@/pages/VisitorReserve'
import DeviceReserve from '@/pages/DeviceReserve'
import AdminLogin from '@/pages/AdminLogin'
import AdminPanel from '@/pages/AdminPanel'

export default function App() {
  return (
    <Router>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/floor-plan" element={<FloorPlan />} />
          <Route path="/visitor-reserve" element={<VisitorReserve />} />
          <Route path="/device-reserve" element={<DeviceReserve />} />
          <Route path="/admin" element={<AdminPanel />} />
          <Route path="/admin/login" element={<AdminLogin />} />
        </Route>
      </Routes>
    </Router>
  )
}
