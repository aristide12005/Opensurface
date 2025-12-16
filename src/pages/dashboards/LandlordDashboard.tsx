import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { supabase, Property, Reservation } from '@/lib/supabase'
import { Plus, Home, Calendar, Users, Settings, MessageCircle, MapPin, Check, X, Clock, Eye } from 'lucide-react'
import { format } from 'date-fns'
import { toast } from 'sonner'

interface ReservationWithProperty extends Reservation {
  property?: Property
  tenantName?: string
}

export default function LandlordDashboard() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [properties, setProperties] = useState<Property[]>([])
  const [reservations, setReservations] = useState<ReservationWithProperty[]>([])
  const [activeTab, setActiveTab] = useState<'properties' | 'reservations'>('reservations')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) return

    async function loadData() {
      const { data: propertiesData } = await supabase
        .from('properties')
        .select('*')
        .eq('landlord_id', user?.id)
        .order('created_at', { ascending: false })

      setProperties(propertiesData || [])

      const { data: reservationsData } = await supabase
        .from('reservations')
        .select('*')
        .eq('landlord_id', user?.id)
        .order('created_at', { ascending: false })

      if (reservationsData) {
        const withDetails = await Promise.all(
          reservationsData.map(async (r) => {
            const { data: prop } = await supabase
              .from('properties')
              .select('*')
              .eq('id', r.property_id)
              .maybeSingle()

            const { data: tenant } = await supabase
              .from('users')
              .select('full_name')
              .eq('id', r.tenant_id)
              .maybeSingle()

            return { ...r, property: prop, tenantName: tenant?.full_name }
          })
        )
        setReservations(withDetails)
      }

      setLoading(false)
    }

    loadData()
  }, [user])

  const handleReservationAction = async (reservationId: string, action: 'confirm' | 'cancel') => {
    const newStatus = action === 'confirm' ? 'confirmed' : 'cancelled'
    
    const { error } = await supabase
      .from('reservations')
      .update({ 
        status: newStatus, 
        exact_location_unlocked: action === 'confirm',
        updated_at: new Date().toISOString() 
      })
      .eq('id', reservationId)

    if (error) {
      toast.error('Failed to update reservation')
      return
    }

    setReservations(prev => 
      prev.map(r => r.id === reservationId 
        ? { ...r, status: newStatus, exact_location_unlocked: action === 'confirm' } 
        : r
      )
    )

    toast.success(action === 'confirm' ? 'Visit confirmed!' : 'Visit cancelled')
  }

  const stats = {
    totalProperties: properties.length,
    availableProperties: properties.filter(p => p.availability_status === 'available').length,
    pendingReservations: reservations.filter(r => r.status === 'requested').length
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      <header className="bg-white border-b border-slate-100">
        <div className="p-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-slate-500 text-sm">Landlord Dashboard</p>
              <h1 className="text-xl font-bold text-slate-900">{user?.full_name}</h1>
            </div>
            <div className="flex gap-2">
              <button onClick={() => navigate('/chat')} className="p-2 hover:bg-slate-100 rounded-lg transition relative">
                <MessageCircle className="w-6 h-6 text-slate-600" />
              </button>
              <button onClick={() => navigate('/settings')} className="p-2 hover:bg-slate-100 rounded-lg transition">
                <Settings className="w-6 h-6 text-slate-600" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="bg-primary/5 rounded-xl p-3 text-center">
              <p className="text-2xl font-bold text-slate-900">{stats.totalProperties}</p>
              <p className="text-xs text-slate-500">Properties</p>
            </div>
            <div className="bg-green-50 rounded-xl p-3 text-center">
              <p className="text-2xl font-bold text-slate-900">{stats.availableProperties}</p>
              <p className="text-xs text-slate-500">Available</p>
            </div>
            <div className="bg-amber-50 rounded-xl p-3 text-center">
              <p className="text-2xl font-bold text-slate-900">{stats.pendingReservations}</p>
              <p className="text-xs text-slate-500">Pending</p>
            </div>
          </div>
        </div>
      </header>

      <div className="p-4">
        <button
          onClick={() => navigate('/add-property')}
          className="w-full bg-primary text-white rounded-xl py-4 font-medium flex items-center justify-center gap-2 hover:bg-primary/90 transition mb-6"
        >
          <Plus className="w-5 h-5" />
          Add New Property
        </button>

        <div className="flex gap-2 mb-4">
          <button
            onClick={() => setActiveTab('reservations')}
            className={`flex-1 py-2.5 rounded-xl font-medium transition flex items-center justify-center gap-2 ${
              activeTab === 'reservations' ? 'bg-primary text-white' : 'bg-white text-slate-700'
            }`}
          >
            <Calendar className="w-4 h-4" />
            Reservations
            {stats.pendingReservations > 0 && (
              <span className="bg-white/20 text-xs px-1.5 py-0.5 rounded-full">{stats.pendingReservations}</span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('properties')}
            className={`flex-1 py-2.5 rounded-xl font-medium transition flex items-center justify-center gap-2 ${
              activeTab === 'properties' ? 'bg-primary text-white' : 'bg-white text-slate-700'
            }`}
          >
            <Home className="w-4 h-4" />
            Properties
          </button>
        </div>

        {activeTab === 'reservations' && (
          <div className="space-y-3">
            {reservations.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 text-center">
                <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <h3 className="font-medium text-slate-900 mb-1">No reservations yet</h3>
                <p className="text-sm text-slate-500">When tenants request visits, they will appear here</p>
              </div>
            ) : (
              reservations.map((reservation) => (
                <div key={reservation.id} className="bg-white rounded-2xl p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center">
                        <Users className="w-5 h-5 text-slate-400" />
                      </div>
                      <div>
                        <p className="font-medium text-slate-900">{reservation.tenantName || 'Tenant'}</p>
                        <p className="text-xs text-slate-500">
                          {reservation.property?.title || 'Property'}
                        </p>
                      </div>
                    </div>
                    <span className={`text-xs font-medium px-2 py-1 rounded-full capitalize ${
                      reservation.status === 'confirmed' ? 'bg-green-100 text-green-700' :
                      reservation.status === 'requested' ? 'bg-amber-100 text-amber-700' :
                      reservation.status === 'completed' ? 'bg-blue-100 text-blue-700' :
                      'bg-red-100 text-red-700'
                    }`}>
                      {reservation.status}
                    </span>
                  </div>

                  <div className="flex items-center gap-4 text-sm text-slate-500 mb-3">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      {format(new Date(reservation.visit_date), 'MMM d, yyyy')}
                    </span>
                    {reservation.visit_time && (
                      <span className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        {reservation.visit_time}
                      </span>
                    )}
                  </div>

                  {reservation.special_requests && (
                    <p className="text-sm text-slate-600 bg-slate-50 p-2 rounded-lg mb-3">
                      "{reservation.special_requests}"
                    </p>
                  )}

                  {reservation.status === 'requested' && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleReservationAction(reservation.id, 'confirm')}
                        className="flex-1 bg-green-500 text-white py-2 rounded-lg font-medium flex items-center justify-center gap-1 hover:bg-green-600 transition"
                      >
                        <Check className="w-4 h-4" />
                        Confirm
                      </button>
                      <button
                        onClick={() => handleReservationAction(reservation.id, 'cancel')}
                        className="flex-1 bg-red-500 text-white py-2 rounded-lg font-medium flex items-center justify-center gap-1 hover:bg-red-600 transition"
                      >
                        <X className="w-4 h-4" />
                        Decline
                      </button>
                    </div>
                  )}

                  {reservation.status === 'confirmed' && (
                    <button
                      onClick={() => navigate(`/chat`)}
                      className="w-full bg-primary text-white py-2 rounded-lg font-medium flex items-center justify-center gap-1 hover:bg-primary/90 transition"
                    >
                      <MessageCircle className="w-4 h-4" />
                      Message Tenant
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'properties' && (
          <div className="space-y-3">
            {properties.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 text-center">
                <Home className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <h3 className="font-medium text-slate-900 mb-1">No properties yet</h3>
                <p className="text-sm text-slate-500 mb-4">Start by adding your first property</p>
                <button
                  onClick={() => navigate('/add-property')}
                  className="bg-primary text-white px-6 py-2 rounded-xl font-medium hover:bg-primary/90 transition"
                >
                  Add Property
                </button>
              </div>
            ) : (
              properties.map((property) => (
                <div
                  key={property.id}
                  onClick={() => navigate(`/property/${property.id}`)}
                  className="bg-white rounded-2xl p-4 cursor-pointer hover:shadow-md transition"
                >
                  <div className="flex gap-3">
                    <div className="w-20 h-20 bg-slate-100 rounded-xl flex items-center justify-center">
                      <Home className="w-8 h-8 text-slate-400" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-start justify-between">
                        <h3 className="font-medium text-slate-900">{property.title}</h3>
                        <span className={`text-xs px-2 py-0.5 rounded-full capitalize ${
                          property.availability_status === 'available' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'
                        }`}>
                          {property.availability_status}
                        </span>
                      </div>
                      <p className="text-sm text-slate-500 flex items-center gap-1 mt-1">
                        <MapPin className="w-3 h-3" />
                        {property.location_area}
                      </p>
                      <div className="flex items-center justify-between mt-2">
                        <p className="text-primary font-semibold">
                          {property.exact_price?.toLocaleString()} XOF
                        </p>
                        <button className="text-xs text-slate-500 flex items-center gap-1">
                          <Eye className="w-3 h-3" />
                          View
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-100 px-4 py-2">
        <div className="flex justify-around">
          <button onClick={() => navigate('/dashboard')} className="flex flex-col items-center gap-1 text-primary">
            <Home className="w-6 h-6" />
            <span className="text-xs font-medium">Home</span>
          </button>
          <button onClick={() => navigate('/add-property')} className="flex flex-col items-center gap-1 text-slate-400">
            <Plus className="w-6 h-6" />
            <span className="text-xs">Add</span>
          </button>
          <button onClick={() => navigate('/chat')} className="flex flex-col items-center gap-1 text-slate-400">
            <MessageCircle className="w-6 h-6" />
            <span className="text-xs">Chat</span>
          </button>
          <button onClick={() => navigate('/settings')} className="flex flex-col items-center gap-1 text-slate-400">
            <Settings className="w-6 h-6" />
            <span className="text-xs">Settings</span>
          </button>
        </div>
      </nav>
    </div>
  )
}
