import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Home, Building, Users, ChevronRight, Info } from 'lucide-react'

type Role = 'tenant' | 'landlord' | 'commissioner'

const roles = [
  {
    id: 'tenant' as Role,
    icon: Home,
    title: 'Tenant',
    description: 'Looking for a home',
    details: 'Browse properties, schedule visits, and find your perfect rental'
  },
  {
    id: 'landlord' as Role,
    icon: Building,
    title: 'Landlord',
    description: 'Renting out property',
    details: 'List your properties, manage tenants, and track your rentals'
  },
  {
    id: 'commissioner' as Role,
    icon: Users,
    title: 'Commissioner',
    description: 'Helping others rent',
    details: 'Connect tenants with landlords and earn commission'
  }
]

export default function RoleSelectionPage() {
  const navigate = useNavigate()
  const [selectedRole, setSelectedRole] = useState<Role | null>(null)
  const [hoveredRole, setHoveredRole] = useState<Role | null>(null)

  const handleContinue = () => {
    if (selectedRole) {
      navigate(`/auth?role=${selectedRole}`)
    }
  }

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <header className="p-6">
        <button onClick={() => navigate('/')} className="text-xl font-bold text-slate-900">
          OpenSurface
        </button>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-4 pb-20">
        <div className="max-w-lg w-full">
          <h1 className="text-3xl font-bold text-slate-900 text-center mb-2">
            Who are you?
          </h1>
          <p className="text-slate-500 text-center mb-8">
            Select your role to personalize your experience
          </p>

          <div className="space-y-4">
            {roles.map((role) => {
              const Icon = role.icon
              const isSelected = selectedRole === role.id
              const isHovered = hoveredRole === role.id

              return (
                <button
                  key={role.id}
                  onClick={() => setSelectedRole(role.id)}
                  onMouseEnter={() => setHoveredRole(role.id)}
                  onMouseLeave={() => setHoveredRole(null)}
                  className={`w-full p-5 rounded-2xl border-2 transition-all duration-200 text-left ${
                    isSelected
                      ? 'border-primary bg-primary/5'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div className={`p-3 rounded-xl ${isSelected ? 'bg-primary text-white' : 'bg-slate-100 text-slate-600'}`}>
                      <Icon className="w-6 h-6" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-lg text-slate-900">{role.title}</h3>
                      <p className="text-slate-500 text-sm">{role.description}</p>
                      {(isSelected || isHovered) && (
                        <p className="text-slate-400 text-xs mt-2 animate-in fade-in duration-200">
                          {role.details}
                        </p>
                      )}
                    </div>
                    {isSelected && (
                      <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center">
                        <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      </div>
                    )}
                  </div>
                </button>
              )
            })}
          </div>

          <button
            onClick={handleContinue}
            disabled={!selectedRole}
            className={`w-full mt-8 py-4 rounded-xl font-medium flex items-center justify-center gap-2 transition ${
              selectedRole
                ? 'bg-primary text-white hover:bg-primary/90'
                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
            }`}
          >
            Continue
            <ChevronRight className="w-5 h-5" />
          </button>

          <p className="text-center text-sm text-slate-400 mt-4">
            Already have an account?{' '}
            <button onClick={() => navigate('/auth?mode=login')} className="text-primary font-medium">
              Login
            </button>
          </p>
        </div>
      </main>
    </div>
  )
}
