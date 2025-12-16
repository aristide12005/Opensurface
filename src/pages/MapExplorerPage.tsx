import { useEffect, useRef, useState, useCallback } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Search, SlidersHorizontal, MapPin, X, Home, ChevronUp, User, Bed, Bath, Maximize } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { supabase, Property, PropertyImage } from '@/lib/supabase'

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

interface PropertyWithImages extends Property {
  images: PropertyImage[]
  matchScore?: number
}

interface Filters {
  priceMin: number
  priceMax: number
  propertyType: string
  bedrooms: number
  area: string
}

export default function MapExplorerPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { user } = useAuth()
  const mapRef = useRef<HTMLDivElement>(null)
  const mapInstanceRef = useRef<google.maps.Map | null>(null)
  const [mapLoaded, setMapLoaded] = useState(false)
  const [properties, setProperties] = useState<PropertyWithImages[]>([])
  const [selectedProperty, setSelectedProperty] = useState<PropertyWithImages | null>(null)
  const [showFilters, setShowFilters] = useState(false)
  const [showPropertyPanel, setShowPropertyPanel] = useState(true)
  const [searchQuery, setSearchQuery] = useState(searchParams.get('zone') || '')
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState<Filters>({
    priceMin: 0,
    priceMax: 0,
    propertyType: '',
    bedrooms: 0,
    area: searchParams.get('zone') || ''
  })
  const markersRef = useRef<google.maps.Marker[]>([])

  const calculateMatchScore = useCallback((property: Property): number => {
    let score = 70
    if (filters.propertyType && property.property_type === filters.propertyType) score += 10
    if (filters.bedrooms > 0 && property.bedrooms && property.bedrooms >= filters.bedrooms) score += 10
    if (filters.area && property.location_area?.toLowerCase().includes(filters.area.toLowerCase())) score += 10
    return Math.min(score, 100)
  }, [filters])

  const loadProperties = useCallback(async () => {
    setLoading(true)
    
    let query = supabase
      .from('properties')
      .select('*')
      .eq('published', true)
      .eq('availability_status', 'available')

    if (filters.propertyType) {
      query = query.eq('property_type', filters.propertyType)
    }
    if (filters.bedrooms > 0) {
      query = query.gte('bedrooms', filters.bedrooms)
    }
    if (filters.priceMin > 0) {
      query = query.gte('price_range_min', filters.priceMin)
    }
    if (filters.priceMax > 0) {
      query = query.lte('price_range_max', filters.priceMax)
    }
    if (filters.area) {
      query = query.ilike('location_area', `%${filters.area}%`)
    }

    const { data: propertiesData, error } = await query.order('created_at', { ascending: false })

    if (error) {
      console.error('Error loading properties:', error)
      setProperties([])
      setLoading(false)
      return
    }

    if (propertiesData && propertiesData.length > 0) {
      const propertyIds = propertiesData.map(p => p.id)
      const { data: imagesData } = await supabase
        .from('property_images')
        .select('*')
        .in('property_id', propertyIds)
        .order('order_index')

      const propsWithImages: PropertyWithImages[] = propertiesData.map(p => ({
        ...p,
        images: imagesData?.filter(i => i.property_id === p.id) || [],
        matchScore: calculateMatchScore(p)
      }))

      setProperties(propsWithImages)
    } else {
      setProperties([])
    }
    
    setLoading(false)
  }, [filters, calculateMatchScore])

  useEffect(() => {
    loadProperties()
  }, [loadProperties])

  useEffect(() => {
    if (!mapRef.current || mapLoaded) return

    const existingScript = document.querySelector(`script[src*="maps.googleapis.com"]`)
    if (existingScript && window.google?.maps) {
      initMap()
      return
    }

    const script = document.createElement('script')
    script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}`
    script.async = true
    script.onload = initMap
    document.head.appendChild(script)

    function initMap() {
      if (!mapRef.current || mapInstanceRef.current) return

      const newMap = new google.maps.Map(mapRef.current, {
        center: { lat: 14.6928, lng: -17.4467 },
        zoom: 13,
        styles: [
          { featureType: 'poi', stylers: [{ visibility: 'off' }] },
          { featureType: 'transit', stylers: [{ visibility: 'off' }] },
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

    markersRef.current.forEach(m => m.setMap(null))
    markersRef.current = []

    properties.forEach((property) => {
      const coords = ZONE_COORDINATES[property.location_area || ''] || {
        lat: 14.6928 + (Math.random() - 0.5) * 0.05,
        lng: -17.4467 + (Math.random() - 0.5) * 0.05
      }
      
      const marker = new google.maps.Marker({
        position: { 
          lat: coords.lat + (Math.random() - 0.5) * 0.008, 
          lng: coords.lng + (Math.random() - 0.5) * 0.008 
        },
        map: mapInstanceRef.current,
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 12,
          fillColor: selectedProperty?.id === property.id ? '#2B5D3A' : '#4A90E2',
          fillOpacity: 0.9,
          strokeColor: '#ffffff',
          strokeWeight: 2,
        },
        title: property.title,
      })

      marker.addListener('click', () => {
        setSelectedProperty(property)
      })

      markersRef.current.push(marker)
    })
  }, [mapLoaded, properties, selectedProperty])

  const formatPrice = (min?: number, max?: number) => {
    if (!min && !max) return 'Price on request'
    if (min && max && min !== max) return `${min.toLocaleString()} - ${max.toLocaleString()} XOF`
    return `${(min || max)?.toLocaleString()} XOF`
  }

  const handleSearch = () => {
    setFilters(prev => ({ ...prev, area: searchQuery }))
  }

  return (
    <div className="h-screen w-screen relative overflow-hidden bg-slate-50">
      <div ref={mapRef} className="absolute inset-0" />

      {(!mapLoaded || loading) && (
        <div className="absolute inset-0 bg-slate-100/80 flex items-center justify-center z-50">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-slate-600">{!mapLoaded ? 'Loading map...' : 'Loading properties...'}</p>
          </div>
        </div>
      )}

      <div className="absolute top-4 left-4 right-4 z-10">
        <div className="flex gap-2">
          <div className="flex-1 bg-white rounded-xl shadow-lg flex items-center px-4 py-3">
            <Search className="w-5 h-5 text-slate-400 mr-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="Search location, property type..."
              className="flex-1 outline-none text-slate-900 placeholder:text-slate-400"
            />
            {searchQuery && (
              <button onClick={() => { setSearchQuery(''); setFilters(prev => ({ ...prev, area: '' })); }} className="p-1 hover:bg-slate-100 rounded">
                <X className="w-4 h-4 text-slate-400" />
              </button>
            )}
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`p-3 rounded-xl shadow-lg transition ${showFilters ? 'bg-primary text-white' : 'bg-white text-slate-700 hover:bg-slate-50'}`}
          >
            <SlidersHorizontal className="w-5 h-5" />
          </button>
          <button
            onClick={() => navigate(user ? '/dashboard' : '/')}
            className="p-3 bg-white rounded-xl shadow-lg text-slate-700 hover:bg-slate-50 transition"
          >
            {user ? <User className="w-5 h-5" /> : <Home className="w-5 h-5" />}
          </button>
        </div>

        {showFilters && (
          <div className="mt-2 bg-white rounded-xl shadow-lg p-4 animate-in slide-in-from-top duration-200">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <label className="text-xs font-medium text-slate-500 mb-1 block">Property Type</label>
                <select
                  value={filters.propertyType}
                  onChange={(e) => setFilters({ ...filters, propertyType: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
                >
                  <option value="">All types</option>
                  <option value="apartment">Apartment</option>
                  <option value="house">House</option>
                  <option value="studio">Studio</option>
                  <option value="room">Room</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-500 mb-1 block">Min Bedrooms</label>
                <select
                  value={filters.bedrooms}
                  onChange={(e) => setFilters({ ...filters, bedrooms: parseInt(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
                >
                  <option value="0">Any</option>
                  <option value="1">1+</option>
                  <option value="2">2+</option>
                  <option value="3">3+</option>
                  <option value="4">4+</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-slate-500 mb-1 block">Min Price (XOF)</label>
                <input
                  type="number"
                  value={filters.priceMin || ''}
                  onChange={(e) => setFilters({ ...filters, priceMin: parseInt(e.target.value) || 0 })}
                  placeholder="0"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-slate-500 mb-1 block">Max Price (XOF)</label>
                <input
                  type="number"
                  value={filters.priceMax || ''}
                  onChange={(e) => setFilters({ ...filters, priceMax: parseInt(e.target.value) || 0 })}
                  placeholder="No limit"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <button
                onClick={() => setFilters({ priceMin: 0, priceMax: 0, propertyType: '', bedrooms: 0, area: '' })}
                className="px-4 py-2 text-sm text-slate-600 hover:bg-slate-100 rounded-lg transition"
              >
                Reset
              </button>
              <button
                onClick={() => setShowFilters(false)}
                className="px-4 py-2 text-sm bg-primary text-white rounded-lg hover:bg-primary/90 transition"
              >
                Apply Filters
              </button>
            </div>
          </div>
        )}
      </div>

      <div className={`absolute bottom-0 left-0 right-0 z-10 transition-transform duration-300 ${showPropertyPanel ? 'translate-y-0' : 'translate-y-[calc(100%-3rem)]'}`}>
        <button
          onClick={() => setShowPropertyPanel(!showPropertyPanel)}
          className="absolute -top-3 left-1/2 -translate-x-1/2 bg-white rounded-full shadow-lg px-4 py-1 flex items-center gap-1 text-sm text-slate-600"
        >
          <ChevronUp className={`w-4 h-4 transition-transform ${showPropertyPanel ? 'rotate-180' : ''}`} />
          {properties.length} {properties.length === 1 ? 'property' : 'properties'}
        </button>
        
        <div className="bg-white rounded-t-3xl shadow-2xl pt-6 pb-4 px-4 max-h-[45vh] overflow-y-auto">
          {properties.length === 0 ? (
            <div className="text-center py-8">
              <Home className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="font-medium text-slate-900 mb-1">No properties found</h3>
              <p className="text-sm text-slate-500 mb-4">Try adjusting your filters or check back later</p>
              {(user?.role === 'landlord' || user?.role === 'commissioner') && (
                <button
                  onClick={() => navigate('/add-property')}
                  className="bg-primary text-white px-6 py-2 rounded-xl font-medium hover:bg-primary/90 transition"
                >
                  Add Property
                </button>
              )}
            </div>
          ) : (
            <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide">
              {properties.map((property) => (
                <div
                  key={property.id}
                  onClick={() => setSelectedProperty(property)}
                  className={`flex-shrink-0 w-72 bg-white rounded-2xl border-2 transition cursor-pointer overflow-hidden ${
                    selectedProperty?.id === property.id ? 'border-primary shadow-lg' : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="h-36 bg-gradient-to-br from-slate-200 to-slate-300 relative">
                    {property.images[0]?.image_url ? (
                      <img src={property.images[0].image_url} alt={property.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Home className="w-12 h-12 text-slate-400" />
                      </div>
                    )}
                    {property.matchScore && property.matchScore > 70 && (
                      <div className="absolute top-2 right-2 bg-primary text-white text-xs font-bold px-2 py-1 rounded-full">
                        {property.matchScore}% match
                      </div>
                    )}
                  </div>
                  <div className="p-4">
                    <h3 className="font-semibold text-slate-900 mb-1 truncate">{property.title}</h3>
                    <p className="text-sm text-slate-500 mb-2 flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {property.location_area || 'Location hidden'}
                    </p>
                    <p className="text-primary font-semibold mb-2">
                      {formatPrice(property.price_range_min, property.price_range_max)}
                    </p>
                    <div className="flex items-center gap-3 text-xs text-slate-500">
                      {property.bedrooms !== undefined && property.bedrooms !== null && (
                        <span className="flex items-center gap-1"><Bed className="w-3 h-3" />{property.bedrooms}</span>
                      )}
                      {property.bathrooms !== undefined && property.bathrooms !== null && (
                        <span className="flex items-center gap-1"><Bath className="w-3 h-3" />{property.bathrooms}</span>
                      )}
                      {property.area_sqm && (
                        <span className="flex items-center gap-1"><Maximize className="w-3 h-3" />{property.area_sqm}m2</span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {selectedProperty && (
        <div className="absolute bottom-[48vh] left-4 right-4 md:left-auto md:right-4 md:w-96 z-20">
          <div className="bg-white rounded-2xl shadow-2xl overflow-hidden animate-in slide-in-from-bottom duration-300">
            <div className="h-48 bg-gradient-to-br from-slate-200 to-slate-300 relative">
              {selectedProperty.images[0]?.image_url ? (
                <img src={selectedProperty.images[0].image_url} alt={selectedProperty.title} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <Home className="w-16 h-16 text-slate-400" />
                </div>
              )}
              <button
                onClick={() => setSelectedProperty(null)}
                className="absolute top-2 right-2 bg-white/90 rounded-full p-1.5 hover:bg-white transition"
              >
                <X className="w-5 h-5 text-slate-600" />
              </button>
              {selectedProperty.matchScore && selectedProperty.matchScore > 70 && (
                <div className="absolute top-2 left-2 bg-primary text-white text-sm font-bold px-3 py-1 rounded-full">
                  {selectedProperty.matchScore}% match
                </div>
              )}
            </div>
            <div className="p-5">
              <h3 className="text-xl font-bold text-slate-900 mb-1">{selectedProperty.title}</h3>
              <p className="text-slate-500 mb-3 flex items-center gap-1">
                <MapPin className="w-4 h-4" />
                {selectedProperty.location_area || 'Exact location after reservation'}
              </p>
              <p className="text-xl text-primary font-bold mb-4">
                {formatPrice(selectedProperty.price_range_min, selectedProperty.price_range_max)}
              </p>
              <div className="flex items-center gap-4 text-sm text-slate-600 mb-4">
                {selectedProperty.bedrooms !== undefined && selectedProperty.bedrooms !== null && (
                  <span className="flex items-center gap-1"><Bed className="w-4 h-4" />{selectedProperty.bedrooms} beds</span>
                )}
                {selectedProperty.bathrooms !== undefined && selectedProperty.bathrooms !== null && (
                  <span className="flex items-center gap-1"><Bath className="w-4 h-4" />{selectedProperty.bathrooms} baths</span>
                )}
                {selectedProperty.area_sqm && (
                  <span className="flex items-center gap-1"><Maximize className="w-4 h-4" />{selectedProperty.area_sqm}m2</span>
                )}
              </div>
              <button
                onClick={() => navigate(`/property/${selectedProperty.id}`)}
                className="w-full bg-primary text-white py-3 rounded-xl font-medium hover:bg-primary/90 transition"
              >
                View Details
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
