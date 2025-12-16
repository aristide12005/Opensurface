import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { supabase, Property, Reservation } from '@/lib/supabase'
import { MapPin, Calendar, Heart, Search, Settings, MessageCircle, Home, Clock, CheckCircle, Eye } from 'lucide-react'
import { format } from 'date-fns'

interface SavedProperty extends Property {
  primaryImage?: string
}

export default function TenantDashboard() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [reservations, setReservations] = useState<Reservation[]>([])
  const [savedProperties, setSavedProperties] = useState<SavedProperty[]>([])
  const [activeTab, setActiveTab] = useState<'reservations' | 'saved'>('reservations')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) return

    async function loadData() {
      const { data: reservationsData } = await supabase
        .from('reservations')
        .select('*')
        .eq('tenant_id', user?.id)
        .order('created_at', { ascending: false })

      setReservations(reservationsData || [])
      setSavedProperties([])
      setLoading(false)
    }

    loadData()
  }, [user])

  const stats = {
    saved: savedProperties.length,
    visits: reservations.filter(r => r.status === 'completed').length,
    activeSearches: 1
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed': return 'bg-green-100 text-green-700'
      case 'requested': return 'bg-amber-100 text-amber-700'
      case 'completed': return 'bg-blue-100 text-blue-700'
      case 'cancelled': return 'bg-red-100 text-red-700'
      default: return 'bg-slate-100 text-slate-700'
    }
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
              <p className="text-slate-500 text-sm">Welcome back,</p>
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
            <div className="bg-slate-50 rounded-xl p-3 text-center">
              <p className="text-2xl font-bold text-slate-900">{stats.saved}</p>
              <p className="text-xs text-slate-500">Saved</p>
            </div>
            <div className="bg-slate-50 rounded-xl p-3 text-center">
              <p className="text-2xl font-bold text-slate-900">{stats.visits}</p>
              <p className="text-xs text-slate-500">Visits</p>
            </div>
            <div className="bg-slate-50 rounded-xl p-3 text-center">
              <p className="text-2xl font-bold text-slate-900">{stats.activeSearches}</p>
              <p className="text-xs text-slate-500">Searches</p>
            </div>
          </div>
        </div>
      </header>

      <div className="p-4">
        <button
          onClick={() => navigate('/explore')}
          className="w-full bg-primary text-white rounded-xl py-4 font-medium flex items-center justify-center gap-2 hover:bg-primary/90 transition mb-6"
        >
          <Search className="w-5 h-5" />
          Explore Properties
        </button>

        <div className="flex gap-2 mb-4">
          <button
            onClick={() => setActiveTab('reservations')}
            className={`flex-1 py-2.5 rounded-xl font-medium transition ${
              activeTab === 'reservations' ? 'bg-primary text-white' : 'bg-white text-slate-700'
            }`}
          >
            Reservations
          </button>
          <button
            onClick={() => setActiveTab('saved')}
            className={`flex-1 py-2.5 rounded-xl font-medium transition ${
              activeTab === 'saved' ? 'bg-primary text-white' : 'bg-white text-slate-700'
            }`}
          >
            Saved
          </button>
        </div>

        {activeTab === 'reservations' && (
          <div className="space-y-3">
            {reservations.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 text-center">
                <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <h3 className="font-medium text-slate-900 mb-1">No reservations yet</h3>
                <p className="text-sm text-slate-500">Request a visit to get started</p>
              </div>
            ) : (
              reservations.map((reservation) => (
                <div
                  key={reservation.id}
                  onClick={() => navigate(`/property/${reservation.property_id}`)}
                  className="bg-white rounded-2xl p-4 cursor-pointer hover:shadow-md transition"
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center">
                        <Home className="w-5 h-5 text-slate-400" />
                      </div>
                      <div>
                        <p className="font-medium text-slate-900">Property Visit</p>
                        <p className="text-xs text-slate-500">{reservation.property_id.slice(0, 8)}...</p>
                      </div>
                    </div>
                    <span className={`text-xs font-medium px-2 py-1 rounded-full capitalize ${getStatusColor(reservation.status)}`}>
                      {reservation.status}
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-slate-500">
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
                  {reservation.exact_location_unlocked && (
                    <div className="mt-2 flex items-center gap-1 text-xs text-green-600">
                      <CheckCircle className="w-3 h-3" />
                      Location unlocked
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'saved' && (
          <div className="space-y-3">
            {savedProperties.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 text-center">
                <Heart className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <h3 className="font-medium text-slate-900 mb-1">No saved properties</h3>
                <p className="text-sm text-slate-500">Save properties you like to view them later</p>
              </div>
            ) : (
              savedProperties.map((property) => (
                <div
                  key={property.id}
                  onClick={() => navigate(`/property/${property.id}`)}
                  className="bg-white rounded-2xl p-4 cursor-pointer hover:shadow-md transition"
                >
                  <div className="flex gap-3">
                    <div className="w-20 h-20 bg-slate-100 rounded-xl flex items-center justify-center overflow-hidden">
                      {property.primaryImage ? (
                        <img src={property.primaryImage} alt={property.title} className="w-full h-full object-cover" />
                      ) : (
                        <Home className="w-8 h-8 text-slate-400" />
                      )}
                    </div>
                    <div className="flex-1">
                      <h3 className="font-medium text-slate-900 mb-1">{property.title}</h3>
                      <p className="text-sm text-slate-500 flex items-center gap-1 mb-1">
                        <MapPin className="w-3 h-3" />
                        {property.location_area}
                      </p>
                      <p className="text-primary font-semibold">
                        {property.price_range_min?.toLocaleString()} XOF
                      </p>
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
          <button onClick={() => navigate('/explore')} className="flex flex-col items-center gap-1 text-slate-400">
            <Search className="w-6 h-6" />
            <span className="text-xs">Explore</span>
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
