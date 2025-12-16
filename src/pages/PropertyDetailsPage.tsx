import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, MapPin, Bed, Bath, Maximize, Calendar, MessageCircle, Heart, Share2, CheckCircle, XCircle, Lock, Eye } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { supabase, Property, PropertyImage, Property360Scene, Reservation } from '@/lib/supabase'
import { toast } from 'sonner'

interface PropertyDetails extends Property {
  images: PropertyImage[]
  scenes: Property360Scene[]
  hasReservation?: boolean
  reservation?: Reservation
}

export default function PropertyDetailsPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [property, setProperty] = useState<PropertyDetails | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeImage, setActiveImage] = useState(0)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    async function loadProperty() {
      if (!id) return

      const { data: propData } = await supabase
        .from('properties')
        .select('*')
        .eq('id', id)
        .maybeSingle()

      if (propData) {
        const { data: images } = await supabase
          .from('property_images')
          .select('*')
          .eq('property_id', id)
          .order('order_index')

        const { data: scenes } = await supabase
          .from('property_360_scenes')
          .select('*')
          .eq('property_id', id)

        let hasReservation = false
        let reservation: Reservation | undefined

        if (user) {
          const { data: reservationData } = await supabase
            .from('reservations')
            .select('*')
            .eq('property_id', id)
            .eq('tenant_id', user.id)
            .in('status', ['requested', 'confirmed'])
            .maybeSingle()

          if (reservationData) {
            hasReservation = true
            reservation = reservationData
          }
        }

        setProperty({
          ...propData,
          images: images || [],
          scenes: scenes || [],
          hasReservation,
          reservation
        })
      } else {
        setProperty(null)
      }

      setLoading(false)
    }

    loadProperty()
  }, [id, user])

  const handleRequestVisit = () => {
    if (!user) {
      toast.info('Please sign in to request a visit')
      navigate('/auth?mode=login')
      return
    }
    navigate(`/property/${id}/reserve`)
  }

  const handleStartChat = async () => {
    if (!user || !property) {
      toast.info('Please sign in to start a chat')
      navigate('/auth?mode=login')
      return
    }

    const { data: existingRoom } = await supabase
      .from('chat_rooms')
      .select('*')
      .eq('property_id', property.id)
      .contains('participants', [user.id])
      .maybeSingle()

    if (existingRoom) {
      navigate(`/chat/${existingRoom.id}`)
    } else {
      const { data: newRoom, error } = await supabase
        .from('chat_rooms')
        .insert({
          property_id: property.id,
          participants: [user.id, property.landlord_id]
        })
        .select()
        .maybeSingle()

      if (error) {
        toast.error('Failed to create chat room')
        return
      }

      navigate(`/chat/${newRoom.id}`)
    }
  }

  const formatPrice = (price?: number) => {
    if (!price) return 'Price on request'
    return `${price.toLocaleString()} XOF/month`
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (!property) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-white">
        <p className="text-slate-600 mb-4">Property not found</p>
        <button onClick={() => navigate('/explore')} className="text-primary font-medium">
          Back to explore
        </button>
      </div>
    )
  }

  const isLocationUnlocked = property.hasReservation && property.reservation?.exact_location_unlocked

  return (
    <div className="min-h-screen bg-white pb-24">
      <div className="sticky top-0 z-10 bg-white/90 backdrop-blur border-b border-slate-100">
        <div className="flex items-center justify-between p-4">
          <button onClick={() => navigate(-1)} className="p-2 hover:bg-slate-100 rounded-lg transition">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex gap-2">
            <button onClick={() => setSaved(!saved)} className={`p-2 rounded-lg transition ${saved ? 'bg-red-50 text-red-500' : 'hover:bg-slate-100'}`}>
              <Heart className={`w-5 h-5 ${saved ? 'fill-current' : ''}`} />
            </button>
            <button className="p-2 hover:bg-slate-100 rounded-lg transition">
              <Share2 className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      <div className="relative h-72 bg-gradient-to-br from-slate-200 to-slate-300">
        {property.images.length > 0 ? (
          <>
            <img src={property.images[activeImage]?.image_url} alt={property.title} className="w-full h-full object-cover" />
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
              {property.images.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setActiveImage(i)}
                  className={`w-2 h-2 rounded-full transition ${i === activeImage ? 'bg-white' : 'bg-white/50'}`}
                />
              ))}
            </div>
          </>
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <div className="text-center text-slate-400">
              <Maximize className="w-16 h-16 mx-auto mb-2" />
              <p>No images available</p>
            </div>
          </div>
        )}
      </div>

      {property.scenes.length > 0 && (
        <button
          onClick={() => navigate(`/property/${id}/tour`)}
          className="mx-4 -mt-6 relative z-10 bg-primary text-white rounded-xl py-3 px-6 font-medium flex items-center justify-center gap-2 shadow-lg hover:bg-primary/90 transition w-[calc(100%-2rem)]"
        >
          <Eye className="w-5 h-5" />
          Take 360 Virtual Tour
        </button>
      )}

      <div className="p-4">
        <div className="flex items-start justify-between mb-2">
          <h1 className="text-2xl font-bold text-slate-900">{property.title}</h1>
          <span className="bg-green-100 text-green-700 text-xs font-medium px-2 py-1 rounded-full capitalize">
            {property.availability_status}
          </span>
        </div>

        <div className="flex items-center gap-1 text-slate-500 mb-4">
          {isLocationUnlocked ? (
            <>
              <MapPin className="w-4 h-4 text-primary" />
              <span className="text-primary font-medium">{property.address || property.location_area}</span>
            </>
          ) : (
            <>
              <Lock className="w-4 h-4" />
              <span>{property.location_area}</span>
              <span className="text-xs ml-2">(Exact location after reservation)</span>
            </>
          )}
        </div>

        <p className="text-2xl font-bold text-primary mb-6">
          {formatPrice(property.exact_price || property.price_range_min)}
        </p>

        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="bg-slate-50 rounded-xl p-4 text-center">
            <Bed className="w-6 h-6 mx-auto mb-1 text-slate-600" />
            <p className="text-lg font-semibold">{property.bedrooms || 0}</p>
            <p className="text-xs text-slate-500">Bedrooms</p>
          </div>
          <div className="bg-slate-50 rounded-xl p-4 text-center">
            <Bath className="w-6 h-6 mx-auto mb-1 text-slate-600" />
            <p className="text-lg font-semibold">{property.bathrooms || 0}</p>
            <p className="text-xs text-slate-500">Bathrooms</p>
          </div>
          <div className="bg-slate-50 rounded-xl p-4 text-center">
            <Maximize className="w-6 h-6 mx-auto mb-1 text-slate-600" />
            <p className="text-lg font-semibold">{property.area_sqm || '-'}</p>
            <p className="text-xs text-slate-500">m2</p>
          </div>
        </div>

        <div className="mb-6">
          <h2 className="text-lg font-semibold text-slate-900 mb-3">Description</h2>
          <p className="text-slate-600 leading-relaxed">{property.description || 'No description available.'}</p>
        </div>

        {property.amenities && Object.keys(property.amenities).length > 0 && (
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-3">Amenities</h2>
            <div className="flex flex-wrap gap-2">
              {Object.entries(property.amenities).map(([key, value]) => (
                <span key={key} className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-sm ${value ? 'bg-green-50 text-green-700' : 'bg-slate-100 text-slate-400'}`}>
                  {value ? <CheckCircle className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                  {key.charAt(0).toUpperCase() + key.slice(1)}
                </span>
              ))}
            </div>
          </div>
        )}

        {property.rules && Object.keys(property.rules).length > 0 && (
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-slate-900 mb-3">House Rules</h2>
            <div className="space-y-2">
              {Object.entries(property.rules).map(([key, value]) => (
                <div key={key} className="flex items-start gap-2 text-sm text-slate-600">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400 mt-2" />
                  <span>{value as string}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {!isLocationUnlocked && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6">
            <div className="flex items-start gap-3">
              <Lock className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-medium text-amber-800 mb-1">Location Protected</h3>
                <p className="text-sm text-amber-700">
                  The exact address will be revealed after your visit request is confirmed. This protects both tenants and landlords.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 p-4 flex gap-3">
        <button
          onClick={handleStartChat}
          className="flex-1 border-2 border-primary text-primary py-3 rounded-xl font-medium flex items-center justify-center gap-2 hover:bg-primary/5 transition"
        >
          <MessageCircle className="w-5 h-5" />
          Chat
        </button>
        {property.hasReservation ? (
          <button
            className="flex-1 bg-green-500 text-white py-3 rounded-xl font-medium flex items-center justify-center gap-2"
            disabled
          >
            <Calendar className="w-5 h-5" />
            Visit {property.reservation?.status === 'confirmed' ? 'Confirmed' : 'Requested'}
          </button>
        ) : (
          <button
            onClick={handleRequestVisit}
            className="flex-1 bg-primary text-white py-3 rounded-xl font-medium flex items-center justify-center gap-2 hover:bg-primary/90 transition"
          >
            <Calendar className="w-5 h-5" />
            Request Visit
          </button>
        )}
      </div>
    </div>
  )
}
