import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { ArrowLeft, User, Shield, Globe, Bell, Lock, LogOut, ChevronRight } from 'lucide-react'
import { toast } from 'sonner'

export default function SettingsPage() {
  const navigate = useNavigate()
  const { user, signOut } = useAuth()

  const handleSignOut = async () => {
    await signOut()
    toast.success('Signed out successfully')
    navigate('/')
  }

  const settingsSections = [
    {
      title: 'Account',
      items: [
        { icon: User, label: 'Edit Profile', action: () => {} },
        { icon: Shield, label: 'Verification Status', badge: user?.verification_status, action: () => {} },
      ]
    },
    {
      title: 'Preferences',
      items: [
        { icon: Globe, label: 'Language', value: 'English', action: () => {} },
        { icon: Bell, label: 'Notifications', action: () => {} },
      ]
    },
    {
      title: 'Privacy & Security',
      items: [
        { icon: Lock, label: 'Change Password', action: () => {} },
        { icon: Shield, label: 'Privacy Settings', action: () => {} },
      ]
    },
  ]

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-10 bg-white border-b border-slate-100">
        <div className="flex items-center gap-4 p-4">
          <button onClick={() => navigate(-1)} className="p-2 hover:bg-slate-100 rounded-lg transition">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-semibold">Settings</h1>
        </div>
      </header>

      <div className="p-4">
        <div className="bg-white rounded-2xl p-4 mb-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center">
              <User className="w-8 h-8 text-primary" />
            </div>
            <div>
              <h2 className="font-semibold text-lg text-slate-900">{user?.full_name}</h2>
              <p className="text-slate-500">{user?.email}</p>
              <span className="inline-block mt-1 text-xs font-medium text-primary bg-primary/10 px-2 py-0.5 rounded-full capitalize">
                {user?.role}
              </span>
            </div>
          </div>
        </div>

        {settingsSections.map((section) => (
          <div key={section.title} className="mb-6">
            <h3 className="text-sm font-medium text-slate-500 mb-2 px-2">{section.title}</h3>
            <div className="bg-white rounded-2xl overflow-hidden">
              {section.items.map((item, index) => {
                const Icon = item.icon
                return (
                  <button
                    key={item.label}
                    onClick={item.action}
                    className={`w-full flex items-center justify-between p-4 hover:bg-slate-50 transition ${
                      index < section.items.length - 1 ? 'border-b border-slate-100' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className="w-5 h-5 text-slate-600" />
                      <span className="text-slate-900">{item.label}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {'badge' in item && item.badge && (
                        <span className="text-xs font-medium text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full capitalize">
                          {item.badge}
                        </span>
                      )}
                      {'value' in item && item.value && (
                        <span className="text-sm text-slate-500">{item.value}</span>
                      )}
                      <ChevronRight className="w-5 h-5 text-slate-400" />
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        ))}

        <button
          onClick={handleSignOut}
          className="w-full flex items-center justify-center gap-2 p-4 bg-red-50 text-red-600 rounded-2xl font-medium hover:bg-red-100 transition"
        >
          <LogOut className="w-5 h-5" />
          Sign Out
        </button>

        <p className="text-center text-slate-400 text-sm mt-8">
          OpenSurface v1.0.0
        </p>
      </div>
    </div>
  )
}
