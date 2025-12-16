import { useNavigate } from 'react-router-dom'
import { useEffect, useRef, useState, useCallback } from 'react'
import { MapPin, ZoomIn, ZoomOut, Info, Menu } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'

const GOOGLE_MAPS_API_KEY = 'AIzaSyCO0kKndUNlmQi3B5mxy4dblg_8WYcuKuk'

const ZONE_COORDINATES: Record<string, { lat: number; lng: number }> = {
  'Point E - Dakar': { lat: 14.6928, lng: -17.4467 },
  'Plateau - Dakar': { lat: 14.6694, lng: -17.4380 },
  'Mermoz - Dakar': { lat: 14.7074, lng: -17.4685 },
  'Almadies - Dakar': { lat: 14.7440, lng: -17.5136 },
  'Sacre Coeur - Dakar': { lat: 14.7207, lng: -17.4551 },
  'Fann - Dakar': { lat: 14.6850, lng: -17.4600 },
  'Ouakam - Dakar': { lat: 14.7200, lng: -17.4900 },
  'Yoff - Dakar': { lat: 14.7600, lng: -17.4700 },
}

interface ZoneInfo {
  name: string
  count: number
  avgPrice: number
  lat: number
  lng: number
}

export default function LandingPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const mapRef = useRef<HTMLDivElement>(null)
  const mapInstanceRef = useRef<google.maps.Map | null>(null)
  const [selectedZone, setSelectedZone] = useState<ZoneInfo | null>(null)
  const [zones, setZones] = useState<ZoneInfo[]>([])
  const [mapLoaded, setMapLoaded] = useState(false)
  const [totalProperties, setTotalProperties] = useState(0)

  const loadZones = useCallback(async () => {
    const { data, error } = await supabase
      .from('properties')
      .select('location_area, price_range_min, price_range_max, exact_price')
      .eq('published', true)

    if (error) {
      console.error('Error loading properties:', error)
      return
    }

    if (data && data.length > 0) {
      const grouped: Record<string, { count: number; totalPrice: number }> = {}
      
      data.forEach(p => {
        const area = p.location_area || 'Unknown'
        if (!grouped[area]) grouped[area] = { count: 0, totalPrice: 0 }
        grouped[area].count++
        const price = p.exact_price || ((p.price_range_min || 0) + (p.price_range_max || 0)) / 2
        grouped[area].totalPrice += price
      })

      const zoneList: ZoneInfo[] = Object.entries(grouped).map(([name, data]) => {
        const coords = ZONE_COORDINATES[name] || { 
          lat: 14.6928 + (Math.random() - 0.5) * 0.1, 
          lng: -17.4467 + (Math.random() - 0.5) * 0.1 
        }
        return {
          name,
          count: data.count,
          avgPrice: Math.round(data.totalPrice / data.count),
          lat: coords.lat,
          lng: coords.lng
        }
      })

      setZones(zoneList)
      setTotalProperties(data.length)
    } else {
      setZones([])
      setTotalProperties(0)
    }
  }, [])

  useEffect(() => {
    loadZones()
  }, [loadZones])

  useEffect(() => {
    if (!mapRef.current || mapLoaded) return

    const existingScript = document.querySelector(`script[src*="maps.googleapis.com"]`)
    if (existingScript) {
      initMap()
      return
    }

    const script = document.createElement('script')
    script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}&libraries=visualization`
    script.async = true
    script.onload = initMap
    document.head.appendChild(script)

    function initMap() {
      if (!mapRef.current || mapInstanceRef.current) return
      
      const newMap = new google.maps.Map(mapRef.current, {
        center: { lat: 14.6928, lng: -17.4467 },
        zoom: 12,
        styles: [
          { featureType: 'poi', stylers: [{ visibility: 'off' }] },
          { featureType: 'transit', stylers: [{ visibility: 'off' }] },
          { featureType: 'water', stylers: [{ color: '#e0f2fe' }] },
          { featureType: 'landscape', stylers: [{ color: '#f8fafc' }] },
        ],
        mapTypeControl: false,
        streetViewControl: false,
        fullscreenControl: false,
      })

      mapInstanceRef.current = newMap
      setMapLoaded(true)
    }
  }, [mapLoaded])

  useEffect(() => {
    if (!mapInstanceRef.current || !mapLoaded) return

    zones.forEach(zone => {
      const circle = new google.maps.Circle({
        strokeColor: '#2B5D3A',
        strokeOpacity: 0.4,
        strokeWeight: 2,
        fillColor: '#2B5D3A',
        fillOpacity: 0.15 + Math.min(zone.count / 30, 0.35),
        map: mapInstanceRef.current,
        center: { lat: zone.lat, lng: zone.lng },
        radius: 600 + zone.count * 80,
      })

      circle.addListener('click', () => {
        setSelectedZone(zone)
      })
    })
  }, [zones, mapLoaded])

  const handleZoom = (delta: number) => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setZoom((mapInstanceRef.current.getZoom() || 12) + delta)
    }
  }

  const handleExplore = () => {
    navigate('/explore')
  }

  return (
    <div className="h-screen w-screen relative overflow-hidden bg-slate-50">
      <div ref={mapRef} className="absolute inset-0" />

      {!mapLoaded && (
        <div className="absolute inset-0 bg-slate-100 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-slate-600">Loading map...</p>
          </div>
        </div>
      )}

      <div className="absolute top-4 left-4 right-4 flex justify-between items-start z-10">
        <div className="bg-white rounded-xl shadow-lg px-4 py-3">
          <h1 className="text-xl font-bold text-slate-900">OpenSurface</h1>
          <p className="text-xs text-slate-500">
            {totalProperties > 0 ? `${totalProperties} properties available` : 'Find your trusted home'}
          </p>
        </div>

        <div className="flex gap-2">
          {user ? (
            <button
              onClick={() => navigate('/dashboard')}
              className="bg-white rounded-xl shadow-lg px-4 py-2 text-sm font-medium hover:bg-slate-50 transition flex items-center gap-2"
            >
              <Menu className="w-4 h-4" />
              Dashboard
            </button>
          ) : (
            <>
              <button
                onClick={() => navigate('/auth?mode=login')}
                className="bg-white rounded-xl shadow-lg px-4 py-2 text-sm font-medium hover:bg-slate-50 transition"
              >
                Login
              </button>
              <button
                onClick={() => navigate('/role-selection')}
                className="bg-primary text-white rounded-xl shadow-lg px-4 py-2 text-sm font-medium hover:bg-primary/90 transition"
              >
                Sign up
              </button>
            </>
          )}
        </div>
      </div>

      <div className="absolute bottom-4 left-4 flex flex-col gap-2 z-10">
        <button
          onClick={() => handleZoom(1)}
          className="bg-white rounded-lg shadow-lg p-2 hover:bg-slate-50 transition"
        >
          <ZoomIn className="w-5 h-5 text-slate-700" />
        </button>
        <button
          onClick={() => handleZoom(-1)}
          className="bg-white rounded-lg shadow-lg p-2 hover:bg-slate-50 transition"
        >
          <ZoomOut className="w-5 h-5 text-slate-700" />
        </button>
        <button
          onClick={() => mapInstanceRef.current?.setCenter({ lat: 14.6928, lng: -17.4467 })}
          className="bg-white rounded-lg shadow-lg p-2 hover:bg-slate-50 transition"
        >
          <MapPin className="w-5 h-5 text-slate-700" />
        </button>
      </div>

      <button
        onClick={handleExplore}
        className="absolute bottom-4 right-4 z-10 bg-primary text-white rounded-xl shadow-lg px-6 py-3 font-medium hover:bg-primary/90 transition flex items-center gap-2"
      >
        Explore Properties
        <MapPin className="w-5 h-5" />
      </button>

      <div className="absolute bottom-4 right-48 z-10">
        <button className="bg-white rounded-lg shadow-lg p-2 hover:bg-slate-50 transition">
          <Info className="w-5 h-5 text-slate-700" />
        </button>
      </div>

      {selectedZone && (
        <div className="absolute bottom-20 left-1/2 -translate-x-1/2 z-20 bg-white rounded-2xl shadow-2xl p-6 min-w-80 animate-in slide-in-from-bottom duration-300">
          <h3 className="text-lg font-bold text-slate-900 mb-1">{selectedZone.name}</h3>
          <p className="text-slate-600 mb-3">{selectedZone.count} home{selectedZone.count !== 1 ? 's' : ''} available</p>
          <p className="text-sm text-slate-500 mb-4">
            Average price: {selectedZone.avgPrice.toLocaleString()} XOF
          </p>
          <button
            onClick={() => navigate(`/explore?zone=${encodeURIComponent(selectedZone.name)}`)}
            className="w-full bg-primary text-white rounded-xl py-2.5 font-medium hover:bg-primary/90 transition"
          >
            View homes
          </button>
          <button
            onClick={() => setSelectedZone(null)}
            className="absolute top-2 right-2 p-1 hover:bg-slate-100 rounded-full transition"
          >
            <span className="sr-only">Close</span>
            <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      {totalProperties === 0 && mapLoaded && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 bg-white/95 backdrop-blur rounded-2xl shadow-xl p-8 text-center max-w-md">
          <MapPin className="w-12 h-12 text-primary mx-auto mb-4" />
          <h2 className="text-xl font-bold text-slate-900 mb-2">No Properties Yet</h2>
          <p className="text-slate-600 mb-4">
            Be the first to list a property on OpenSurface or check back later for new listings.
          </p>
          {user?.role === 'landlord' || user?.role === 'commissioner' ? (
            <button
              onClick={() => navigate('/add-property')}
              className="bg-primary text-white px-6 py-2 rounded-xl font-medium hover:bg-primary/90 transition"
            >
              Add Your Property
            </button>
          ) : (
            <button
              onClick={() => navigate('/role-selection')}
              className="bg-primary text-white px-6 py-2 rounded-xl font-medium hover:bg-primary/90 transition"
            >
              Sign Up as Landlord
            </button>
          )}
        </div>
      )}
    </div>
  )
}
