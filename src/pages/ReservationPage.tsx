import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Calendar, Clock, MapPin, Lock, AlertCircle, CheckCircle } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { supabase, Property } from '@/lib/supabase'
import { toast } from 'sonner'
import { format, addDays } from 'date-fns'

export default function ReservationPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [property, setProperty] = useState<Property | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [selectedDate, setSelectedDate] = useState<string>('')
  const [selectedTime, setSelectedTime] = useState<string>('')
  const [specialRequests, setSpecialRequests] = useState('')

  const availableDates = Array.from({ length: 14 }, (_, i) => {
    const date = addDays(new Date(), i + 1)
    return format(date, 'yyyy-MM-dd')
  })

  const availableTimes = ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00', '17:00']

  useEffect(() => {
    async function loadProperty() {
      if (!id) return

      const { data } = await supabase
        .from('properties')
        .select('*')
        .eq('id', id)
        .maybeSingle()

      if (data) {
        setProperty(data)
      } else {
        setProperty(null)
      }

      setLoading(false)
    }

    loadProperty()
  }, [id])

  const handleSubmit = async () => {
    if (!user || !property || !selectedDate || !selectedTime) {
      toast.error('Please select a date and time')
      return
    }

    setSubmitting(true)

    try {
      const { error } = await supabase.from('reservations').insert({
        property_id: property.id,
        tenant_id: user.id,
        landlord_id: property.landlord_id,
        visit_date: `${selectedDate}T${selectedTime}:00`,
        visit_time: selectedTime,
        status: 'requested',
        special_requests: specialRequests || null,
        exact_location_unlocked: false
      })

      if (error) throw error

      toast.success('Visit request sent successfully!')
      navigate(`/property/${id}`)
    } catch (err) {
      toast.error('Failed to send request. Please try again.')
    } finally {
      setSubmitting(false)
    }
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

  return (
    <div className="min-h-screen bg-white pb-24">
      <header className="sticky top-0 z-10 bg-white border-b border-slate-100">
        <div className="flex items-center gap-4 p-4">
          <button onClick={() => navigate(-1)} className="p-2 hover:bg-slate-100 rounded-lg transition">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-semibold">Request Visit</h1>
        </div>
      </header>

      <div className="p-4">
        <div className="bg-slate-50 rounded-2xl p-4 mb-6">
          <h2 className="font-semibold text-slate-900 mb-1">{property.title}</h2>
          <p className="text-sm text-slate-500 flex items-center gap-1">
            <MapPin className="w-4 h-4" />
            {property.location_area}
          </p>
          <p className="text-primary font-semibold mt-2">
            {property.price_range_min?.toLocaleString()} - {property.price_range_max?.toLocaleString()} XOF/month
          </p>
        </div>

        <div className="mb-6">
          <h3 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-primary" />
            Select Date
          </h3>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {availableDates.map((date) => {
              const dateObj = new Date(date)
              const dayName = format(dateObj, 'EEE')
              const dayNum = format(dateObj, 'd')
              const month = format(dateObj, 'MMM')

              return (
                <button
                  key={date}
                  onClick={() => setSelectedDate(date)}
                  className={`p-3 rounded-xl border-2 transition text-center ${
                    selectedDate === date
                      ? 'border-primary bg-primary/5'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <p className="text-xs text-slate-500">{dayName}</p>
                  <p className="text-lg font-semibold text-slate-900">{dayNum}</p>
                  <p className="text-xs text-slate-500">{month}</p>
                </button>
              )
            })}
          </div>
        </div>

        <div className="mb-6">
          <h3 className="font-semibold text-slate-900 mb-3 flex items-center gap-2">
            <Clock className="w-5 h-5 text-primary" />
            Select Time
          </h3>
          <div className="grid grid-cols-4 gap-2">
            {availableTimes.map((time) => (
              <button
                key={time}
                onClick={() => setSelectedTime(time)}
                className={`py-3 rounded-xl border-2 transition font-medium ${
                  selectedTime === time
                    ? 'border-primary bg-primary text-white'
                    : 'border-slate-200 hover:border-slate-300 text-slate-700'
                }`}
              >
                {time}
              </button>
            ))}
          </div>
        </div>

        <div className="mb-6">
          <h3 className="font-semibold text-slate-900 mb-3">Special Requests (Optional)</h3>
          <textarea
            value={specialRequests}
            onChange={(e) => setSpecialRequests(e.target.value)}
            placeholder="Any specific requests or questions for the landlord..."
            rows={3}
            className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary focus:ring-1 focus:ring-primary outline-none transition resize-none"
          />
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6">
          <div className="flex items-start gap-3">
            <Lock className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="font-medium text-amber-800 mb-1">Important</h4>
              <p className="text-sm text-amber-700">
                The exact address will be unlocked once the landlord confirms your visit request. This protects the privacy of both parties.
              </p>
            </div>
          </div>
        </div>

        <div className="bg-green-50 border border-green-200 rounded-xl p-4">
          <div className="flex items-start gap-3">
            <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="font-medium text-green-800 mb-1">What happens next?</h4>
              <ul className="text-sm text-green-700 space-y-1">
                <li>1. Your request will be sent to the landlord</li>
                <li>2. You will receive a confirmation notification</li>
                <li>3. The exact location will be revealed</li>
                <li>4. Chat will be enabled for coordination</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 p-4">
        <button
          onClick={handleSubmit}
          disabled={!selectedDate || !selectedTime || submitting}
          className="w-full bg-primary text-white py-4 rounded-xl font-semibold hover:bg-primary/90 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {submitting ? (
            'Sending Request...'
          ) : (
            <>
              <Calendar className="w-5 h-5" />
              Confirm Visit Request
            </>
          )}
        </button>
      </div>
    </div>
  )
}
