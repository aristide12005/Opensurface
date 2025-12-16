import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { supabase, Property } from '@/lib/supabase'
import { Plus, Home, TrendingUp, DollarSign, Settings, MessageCircle, MapPin, Star, Users, BarChart3 } from 'lucide-react'

export default function CommissionerDashboard() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [properties, setProperties] = useState<Property[]>([])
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
      setLoading(false)
    }

    loadData()
  }, [user])

  const stats = {
    totalListings: properties.length,
    conversions: 0,
    totalCommission: 0,
    reputation: user?.trust_score || 0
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
              <p className="text-slate-500 text-sm">Commissioner Dashboard</p>
              <h1 className="text-xl font-bold text-slate-900">{user?.full_name}</h1>
            </div>
            <div className="flex gap-2">
              <button onClick={() => navigate('/chat')} className="p-2 hover:bg-slate-100 rounded-lg transition">
                <MessageCircle className="w-6 h-6 text-slate-600" />
              </button>
              <button onClick={() => navigate('/settings')} className="p-2 hover:bg-slate-100 rounded-lg transition">
                <Settings className="w-6 h-6 text-slate-600" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-primary/5 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <Home className="w-5 h-5 text-primary" />
                <span className="text-sm text-slate-600">Listings</span>
              </div>
              <p className="text-2xl font-bold text-slate-900">{stats.totalListings}</p>
            </div>
            <div className="bg-green-50 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="w-5 h-5 text-green-600" />
                <span className="text-sm text-slate-600">Conversions</span>
              </div>
              <p className="text-2xl font-bold text-slate-900">{stats.conversions}</p>
            </div>
            <div className="bg-amber-50 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <DollarSign className="w-5 h-5 text-amber-600" />
                <span className="text-sm text-slate-600">Commission</span>
              </div>
              <p className="text-2xl font-bold text-slate-900">{stats.totalCommission.toLocaleString()} XOF</p>
            </div>
            <div className="bg-blue-50 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <Star className="w-5 h-5 text-blue-600" />
                <span className="text-sm text-slate-600">Reputation</span>
              </div>
              <p className="text-2xl font-bold text-slate-900">{stats.reputation}/100</p>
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
          Add New Listing
        </button>

        <div className="bg-white rounded-2xl p-4 mb-4">
          <h2 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-primary" />
            Performance Overview
          </h2>
          <div className="h-40 bg-slate-50 rounded-xl flex items-center justify-center">
            <p className="text-slate-400">Performance charts coming soon</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4">
          <h2 className="font-semibold text-slate-900 mb-4 flex items-center gap-2">
            <Home className="w-5 h-5 text-primary" />
            My Listings
          </h2>
          {properties.length === 0 ? (
            <div className="text-center py-8">
              <Home className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="font-medium text-slate-900 mb-1">No listings yet</h3>
              <p className="text-sm text-slate-500 mb-4">Start adding properties to earn commission</p>
              <button
                onClick={() => navigate('/add-property')}
                className="bg-primary text-white px-6 py-2 rounded-xl font-medium hover:bg-primary/90 transition"
              >
                Add First Listing
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {properties.map((property) => (
                <div
                  key={property.id}
                  onClick={() => navigate(`/property/${property.id}`)}
                  className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl cursor-pointer hover:bg-slate-100 transition"
                >
                  <div className="w-12 h-12 bg-slate-200 rounded-lg flex items-center justify-center">
                    <Home className="w-6 h-6 text-slate-400" />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-slate-900">{property.title}</p>
                    <p className="text-sm text-slate-500 flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {property.location_area}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-primary">
                      {property.exact_price?.toLocaleString()} XOF
                    </p>
                    <span className={`text-xs px-2 py-0.5 rounded-full capitalize ${
                      property.availability_status === 'available' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'
                    }`}>
                      {property.availability_status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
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
