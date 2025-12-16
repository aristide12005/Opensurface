import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { supabase } from '@/lib/supabase'
import { toast } from 'sonner'
import { ArrowLeft, ArrowRight, MapPin, Home, Image, Eye, DollarSign, FileText, Check, Upload, X, Plus } from 'lucide-react'

type Step = 'identity' | 'location' | 'details' | 'photos' | 'tour' | 'pricing' | 'rules' | 'preview'

const STEPS: { id: Step; label: string; icon: typeof Home }[] = [
  { id: 'identity', label: 'Identity', icon: Home },
  { id: 'location', label: 'Location', icon: MapPin },
  { id: 'details', label: 'Details', icon: FileText },
  { id: 'photos', label: 'Photos', icon: Image },
  { id: 'tour', label: '360 Tour', icon: Eye },
  { id: 'pricing', label: 'Pricing', icon: DollarSign },
  { id: 'rules', label: 'Rules', icon: FileText },
  { id: 'preview', label: 'Preview', icon: Check },
]

interface PropertyData {
  title: string
  property_type: string
  description: string
  location_area: string
  address: string
  bedrooms: number
  bathrooms: number
  area_sqm: number
  price_range_min: number
  price_range_max: number
  exact_price: number
  amenities: Record<string, boolean>
  rules: Record<string, string>
}

export default function AddPropertyPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [currentStep, setCurrentStep] = useState<Step>('identity')
  const [submitting, setSubmitting] = useState(false)
  const [images, setImages] = useState<{ file: File; preview: string; roomType: string }[]>([])
  const [tourImages, setTourImages] = useState<{ file: File; preview: string; roomName: string }[]>([])
  const fileInputRef = useRef<HTMLInputElement>(null)
  const tourInputRef = useRef<HTMLInputElement>(null)

  const [formData, setFormData] = useState<PropertyData>({
    title: '',
    property_type: 'apartment',
    description: '',
    location_area: '',
    address: '',
    bedrooms: 1,
    bathrooms: 1,
    area_sqm: 50,
    price_range_min: 0,
    price_range_max: 0,
    exact_price: 0,
    amenities: { wifi: false, parking: false, ac: false, balcony: false, security: false, pool: false, gym: false, furnished: false },
    rules: { pets: '', smoking: '', visitors: '' },
  })

  const currentStepIndex = STEPS.findIndex(s => s.id === currentStep)

  const updateField = (field: keyof PropertyData, value: unknown) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const toggleAmenity = (key: string) => {
    setFormData(prev => ({
      ...prev,
      amenities: { ...prev.amenities, [key]: !prev.amenities[key] }
    }))
  }

  const updateRule = (key: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      rules: { ...prev.rules, [key]: value }
    }))
  }

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    const newImages = files.map(file => ({
      file,
      preview: URL.createObjectURL(file),
      roomType: 'general'
    }))
    setImages(prev => [...prev, ...newImages])
  }

  const handleTourUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    const newTours = files.map(file => ({
      file,
      preview: URL.createObjectURL(file),
      roomName: 'Room'
    }))
    setTourImages(prev => [...prev, ...newTours])
  }

  const removeImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index))
  }

  const removeTourImage = (index: number) => {
    setTourImages(prev => prev.filter((_, i) => i !== index))
  }

  const goNext = () => {
    const nextIndex = currentStepIndex + 1
    if (nextIndex < STEPS.length) {
      setCurrentStep(STEPS[nextIndex].id)
    }
  }

  const goPrev = () => {
    const prevIndex = currentStepIndex - 1
    if (prevIndex >= 0) {
      setCurrentStep(STEPS[prevIndex].id)
    }
  }

  const uploadImage = async (file: File, bucket: string, folder: string): Promise<string | null> => {
    try {
      const fileExt = file.name.split('.').pop()
      const fileName = `${folder}/${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`
      
      const { data, error } = await supabase.storage
        .from(bucket)
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: true
        })

      if (error) {
        console.error('Upload error:', error)
        return null
      }

      const { data: urlData } = supabase.storage
        .from(bucket)
        .getPublicUrl(data.path)

      return urlData.publicUrl
    } catch (err) {
      console.error('Upload error:', err)
      return null
    }
  }

  const handleSubmit = async () => {
    if (!user) {
      toast.error('Please sign in to add a property')
      return
    }

    if (!formData.title || !formData.location_area) {
      toast.error('Please fill in all required fields')
      return
    }

    setSubmitting(true)

    try {
      const { data: propertyData, error: propertyError } = await supabase
        .from('properties')
        .insert({
          landlord_id: user.id,
          title: formData.title,
          description: formData.description,
          property_type: formData.property_type,
          price_range_min: formData.price_range_min || formData.exact_price,
          price_range_max: formData.price_range_max || formData.exact_price,
          exact_price: formData.exact_price,
          location_area: formData.location_area,
          address: formData.address,
          bedrooms: formData.bedrooms,
          bathrooms: formData.bathrooms,
          area_sqm: formData.area_sqm,
          amenities: formData.amenities,
          rules: formData.rules,
          availability_status: 'available',
          published: true
        })
        .select()
        .maybeSingle()

      if (propertyError) throw propertyError
      if (!propertyData) throw new Error('Failed to create property')

      const propertyId = propertyData.id

      if (images.length > 0) {
        toast.info('Uploading images...')
        for (let i = 0; i < images.length; i++) {
          const img = images[i]
          const imageUrl = await uploadImage(img.file, 'property-images', `properties/${propertyId}`)
          
          if (imageUrl) {
            await supabase.from('property_images').insert({
              property_id: propertyId,
              image_url: imageUrl,
              room_type: img.roomType,
              is_primary: i === 0,
              order_index: i
            })
          }
        }
      }

      if (tourImages.length > 0) {
        toast.info('Uploading 360 tour images...')
        for (const tour of tourImages) {
          const sceneUrl = await uploadImage(tour.file, 'property-360-tours', `properties/${propertyId}`)
          
          if (sceneUrl) {
            await supabase.from('property_360_scenes').insert({
              property_id: propertyId,
              scene_name: tour.roomName,
              scene_url: sceneUrl,
              scene_type: 'room',
              room_type: tour.roomName.toLowerCase()
            })
          }
        }
      }

      toast.success('Property added successfully!')
      navigate('/dashboard')
    } catch (err) {
      toast.error('Failed to add property. Please try again.')
      console.error(err)
    } finally {
      setSubmitting(false)
    }
  }

  const renderStep = () => {
    switch (currentStep) {
      case 'identity':
        return (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Property Name</label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => updateField('title', e.target.value)}
                placeholder="e.g., Modern 2-Bedroom Apartment"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary focus:ring-1 focus:ring-primary outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Property Type</label>
              <div className="grid grid-cols-2 gap-3">
                {['apartment', 'house', 'studio', 'room'].map(type => (
                  <button
                    key={type}
                    onClick={() => updateField('property_type', type)}
                    className={`py-3 rounded-xl border-2 font-medium capitalize transition ${
                      formData.property_type === type
                        ? 'border-primary bg-primary/5 text-primary'
                        : 'border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Description</label>
              <textarea
                value={formData.description}
                onChange={(e) => updateField('description', e.target.value)}
                placeholder="Describe your property..."
                rows={4}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary focus:ring-1 focus:ring-primary outline-none resize-none"
              />
            </div>
          </div>
        )

      case 'location':
        return (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Area / Neighborhood</label>
              <input
                type="text"
                value={formData.location_area}
                onChange={(e) => updateField('location_area', e.target.value)}
                placeholder="e.g., Point E - Dakar"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary focus:ring-1 focus:ring-primary outline-none"
              />
              <p className="text-xs text-slate-500 mt-1">This will be shown to all users</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Exact Address (Private)</label>
              <input
                type="text"
                value={formData.address}
                onChange={(e) => updateField('address', e.target.value)}
                placeholder="Full address"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary focus:ring-1 focus:ring-primary outline-none"
              />
              <p className="text-xs text-slate-500 mt-1">Only revealed after visit confirmation</p>
            </div>
          </div>
        )

      case 'details':
        return (
          <div className="space-y-6">
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Bedrooms</label>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => updateField('bedrooms', Math.max(0, formData.bedrooms - 1))}
                    className="w-10 h-10 rounded-lg border border-slate-200 flex items-center justify-center hover:bg-slate-50"
                  >-</button>
                  <span className="w-10 text-center font-semibold">{formData.bedrooms}</span>
                  <button
                    onClick={() => updateField('bedrooms', formData.bedrooms + 1)}
                    className="w-10 h-10 rounded-lg border border-slate-200 flex items-center justify-center hover:bg-slate-50"
                  >+</button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Bathrooms</label>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => updateField('bathrooms', Math.max(0, formData.bathrooms - 1))}
                    className="w-10 h-10 rounded-lg border border-slate-200 flex items-center justify-center hover:bg-slate-50"
                  >-</button>
                  <span className="w-10 text-center font-semibold">{formData.bathrooms}</span>
                  <button
                    onClick={() => updateField('bathrooms', formData.bathrooms + 1)}
                    className="w-10 h-10 rounded-lg border border-slate-200 flex items-center justify-center hover:bg-slate-50"
                  >+</button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Area (m2)</label>
                <input
                  type="number"
                  value={formData.area_sqm}
                  onChange={(e) => updateField('area_sqm', parseInt(e.target.value) || 0)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 text-center"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-3">Amenities</label>
              <div className="grid grid-cols-2 gap-2">
                {Object.keys(formData.amenities).map(amenity => (
                  <button
                    key={amenity}
                    onClick={() => toggleAmenity(amenity)}
                    className={`py-2.5 px-4 rounded-xl border-2 font-medium capitalize transition text-left ${
                      formData.amenities[amenity]
                        ? 'border-primary bg-primary/5 text-primary'
                        : 'border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      {formData.amenities[amenity] && <Check className="w-4 h-4" />}
                      {amenity}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )

      case 'photos':
        return (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Property Photos</label>
              <p className="text-xs text-slate-500 mb-4">Add at least 3 photos of different rooms</p>
              
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageUpload}
                className="hidden"
              />

              <div className="grid grid-cols-3 gap-3">
                {images.map((img, index) => (
                  <div key={index} className="relative aspect-square rounded-xl overflow-hidden bg-slate-100">
                    <img src={img.preview} alt="" className="w-full h-full object-cover" />
                    <button
                      onClick={() => removeImage(index)}
                      className="absolute top-1 right-1 bg-black/50 text-white p-1 rounded-full"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="aspect-square rounded-xl border-2 border-dashed border-slate-300 flex flex-col items-center justify-center text-slate-400 hover:border-primary hover:text-primary transition"
                >
                  <Plus className="w-8 h-8 mb-1" />
                  <span className="text-xs">Add Photo</span>
                </button>
              </div>
            </div>
          </div>
        )

      case 'tour':
        return (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">360 Virtual Tour</label>
              <p className="text-xs text-slate-500 mb-4">Upload 360 panorama images for each room (optional but recommended)</p>
              
              <input
                ref={tourInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleTourUpload}
                className="hidden"
              />

              <div className="space-y-3">
                {tourImages.map((img, index) => (
                  <div key={index} className="flex items-center gap-3 bg-slate-50 p-3 rounded-xl">
                    <div className="w-16 h-16 rounded-lg overflow-hidden bg-slate-200">
                      <img src={img.preview} alt="" className="w-full h-full object-cover" />
                    </div>
                    <input
                      type="text"
                      value={img.roomName}
                      onChange={(e) => {
                        const newTours = [...tourImages]
                        newTours[index].roomName = e.target.value
                        setTourImages(newTours)
                      }}
                      placeholder="Room name"
                      className="flex-1 px-3 py-2 rounded-lg border border-slate-200"
                    />
                    <button onClick={() => removeTourImage(index)} className="p-2 hover:bg-slate-200 rounded-lg">
                      <X className="w-5 h-5 text-slate-500" />
                    </button>
                  </div>
                ))}

                <button
                  onClick={() => tourInputRef.current?.click()}
                  className="w-full py-4 rounded-xl border-2 border-dashed border-slate-300 flex items-center justify-center gap-2 text-slate-500 hover:border-primary hover:text-primary transition"
                >
                  <Upload className="w-5 h-5" />
                  Add 360 Image
                </button>
              </div>
            </div>
          </div>
        )

      case 'pricing':
        return (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Monthly Rent (XOF)</label>
              <input
                type="number"
                value={formData.exact_price || ''}
                onChange={(e) => updateField('exact_price', parseInt(e.target.value) || 0)}
                placeholder="e.g., 300000"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-primary focus:ring-1 focus:ring-primary outline-none text-xl font-semibold"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Price Range Min</label>
                <input
                  type="number"
                  value={formData.price_range_min || ''}
                  onChange={(e) => updateField('price_range_min', parseInt(e.target.value) || 0)}
                  placeholder="Min"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Price Range Max</label>
                <input
                  type="number"
                  value={formData.price_range_max || ''}
                  onChange={(e) => updateField('price_range_max', parseInt(e.target.value) || 0)}
                  placeholder="Max"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200"
                />
              </div>
            </div>
          </div>
        )

      case 'rules':
        return (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Pet Policy</label>
              <input
                type="text"
                value={formData.rules.pets}
                onChange={(e) => updateRule('pets', e.target.value)}
                placeholder="e.g., No pets allowed"
                className="w-full px-4 py-3 rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Smoking Policy</label>
              <input
                type="text"
                value={formData.rules.smoking}
                onChange={(e) => updateRule('smoking', e.target.value)}
                placeholder="e.g., No smoking inside"
                className="w-full px-4 py-3 rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Visitor Policy</label>
              <input
                type="text"
                value={formData.rules.visitors}
                onChange={(e) => updateRule('visitors', e.target.value)}
                placeholder="e.g., Visitors allowed until 10pm"
                className="w-full px-4 py-3 rounded-xl border border-slate-200"
              />
            </div>
          </div>
        )

      case 'preview':
        return (
          <div className="space-y-6">
            <div className="bg-slate-50 rounded-2xl p-4">
              <h3 className="font-semibold text-lg text-slate-900 mb-1">{formData.title || 'Property Title'}</h3>
              <p className="text-sm text-slate-500 flex items-center gap-1 mb-2">
                <MapPin className="w-4 h-4" />
                {formData.location_area || 'Location'}
              </p>
              <p className="text-xl font-bold text-primary mb-3">
                {formData.exact_price?.toLocaleString() || '0'} XOF/month
              </p>
              <p className="text-sm text-slate-600">{formData.description || 'No description'}</p>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="bg-slate-50 rounded-xl p-3">
                <p className="text-lg font-semibold">{formData.bedrooms}</p>
                <p className="text-xs text-slate-500">Bedrooms</p>
              </div>
              <div className="bg-slate-50 rounded-xl p-3">
                <p className="text-lg font-semibold">{formData.bathrooms}</p>
                <p className="text-xs text-slate-500">Bathrooms</p>
              </div>
              <div className="bg-slate-50 rounded-xl p-3">
                <p className="text-lg font-semibold">{formData.area_sqm}</p>
                <p className="text-xs text-slate-500">m2</p>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-medium text-slate-700 mb-2">Amenities</h4>
              <div className="flex flex-wrap gap-2">
                {Object.entries(formData.amenities)
                  .filter(([_, v]) => v)
                  .map(([k]) => (
                    <span key={k} className="bg-green-50 text-green-700 px-3 py-1 rounded-full text-sm capitalize">{k}</span>
                  ))}
              </div>
            </div>

            <div className="bg-green-50 border border-green-200 rounded-xl p-4">
              <p className="text-sm text-green-700">
                Your property will be published and visible to tenants. The exact address will only be revealed after a visit is confirmed.
              </p>
            </div>
          </div>
        )
    }
  }

  return (
    <div className="min-h-screen bg-white pb-24">
      <header className="sticky top-0 z-10 bg-white border-b border-slate-100">
        <div className="flex items-center justify-between p-4">
          <button onClick={() => navigate(-1)} className="p-2 hover:bg-slate-100 rounded-lg transition">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="font-semibold">Add Property</h1>
          <div className="w-9" />
        </div>

        <div className="px-4 pb-4">
          <div className="flex gap-1">
            {STEPS.map((step, index) => (
              <div
                key={step.id}
                className={`h-1 flex-1 rounded-full transition ${
                  index <= currentStepIndex ? 'bg-primary' : 'bg-slate-200'
                }`}
              />
            ))}
          </div>
          <p className="text-xs text-slate-500 mt-2">
            Step {currentStepIndex + 1} of {STEPS.length}: {STEPS[currentStepIndex].label}
          </p>
        </div>
      </header>

      <div className="p-4">
        {renderStep()}
      </div>

      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 p-4 flex gap-3">
        {currentStepIndex > 0 && (
          <button
            onClick={goPrev}
            className="flex-1 border-2 border-slate-200 text-slate-700 py-3 rounded-xl font-medium flex items-center justify-center gap-2 hover:bg-slate-50 transition"
          >
            <ArrowLeft className="w-5 h-5" />
            Back
          </button>
        )}
        {currentStep === 'preview' ? (
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="flex-1 bg-primary text-white py-3 rounded-xl font-medium flex items-center justify-center gap-2 hover:bg-primary/90 transition disabled:opacity-50"
          >
            {submitting ? 'Publishing...' : 'Publish Property'}
          </button>
        ) : (
          <button
            onClick={goNext}
            className="flex-1 bg-primary text-white py-3 rounded-xl font-medium flex items-center justify-center gap-2 hover:bg-primary/90 transition"
          >
            Next
            <ArrowRight className="w-5 h-5" />
          </button>
        )}
      </div>
    </div>
  )
}
