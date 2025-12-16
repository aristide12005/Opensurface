import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from '@/contexts/AuthContext'
import { Toaster } from 'sonner'
import LandingPage from '@/pages/LandingPage'
import RoleSelectionPage from '@/pages/RoleSelectionPage'
import AuthPage from '@/pages/AuthPage'
import MapExplorerPage from '@/pages/MapExplorerPage'
import PropertyDetailsPage from '@/pages/PropertyDetailsPage'
import VirtualTourPage from '@/pages/VirtualTourPage'
import TenantDashboard from '@/pages/dashboards/TenantDashboard'
import LandlordDashboard from '@/pages/dashboards/LandlordDashboard'
import CommissionerDashboard from '@/pages/dashboards/CommissionerDashboard'
import AddPropertyPage from '@/pages/AddPropertyPage'
import ChatPage from '@/pages/ChatPage'
import ReservationPage from '@/pages/ReservationPage'
import SettingsPage from '@/pages/SettingsPage'

function ProtectedRoute({ children, roles }: { children: React.ReactNode; roles?: string[] }) {
  const { user, loading } = useAuth()
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }
  
  if (!user) return <Navigate to="/auth" replace />
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />
  
  return <>{children}</>
}

function DashboardRouter() {
  const { user } = useAuth()
  
  if (!user) return <Navigate to="/auth" replace />
  
  switch (user.role) {
    case 'tenant':
      return <TenantDashboard />
    case 'landlord':
      return <LandlordDashboard />
    case 'commissioner':
      return <CommissionerDashboard />
    default:
      return <Navigate to="/" replace />
  }
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/role-selection" element={<RoleSelectionPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/explore" element={<MapExplorerPage />} />
          <Route path="/property/:id" element={<PropertyDetailsPage />} />
          <Route path="/property/:id/tour" element={<VirtualTourPage />} />
          <Route path="/property/:id/reserve" element={
            <ProtectedRoute><ReservationPage /></ProtectedRoute>
          } />
          <Route path="/dashboard" element={
            <ProtectedRoute><DashboardRouter /></ProtectedRoute>
          } />
          <Route path="/add-property" element={
            <ProtectedRoute roles={['landlord', 'commissioner']}><AddPropertyPage /></ProtectedRoute>
          } />
          <Route path="/chat/:roomId" element={
            <ProtectedRoute><ChatPage /></ProtectedRoute>
          } />
          <Route path="/chat" element={
            <ProtectedRoute><ChatPage /></ProtectedRoute>
          } />
          <Route path="/settings" element={
            <ProtectedRoute><SettingsPage /></ProtectedRoute>
          } />
        </Routes>
      </BrowserRouter>
      <Toaster position="top-center" richColors />
    </AuthProvider>
  )
}

export default App
