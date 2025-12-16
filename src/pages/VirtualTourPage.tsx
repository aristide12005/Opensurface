import { useEffect, useState, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, ChevronLeft, ChevronRight, Maximize2, RotateCcw, Home, X } from 'lucide-react'
import { supabase, Property360Scene } from '@/lib/supabase'

export default function VirtualTourPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const containerRef = useRef<HTMLDivElement>(null)
  const [scenes, setScenes] = useState<Property360Scene[]>([])
  const [currentSceneIndex, setCurrentSceneIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [isDragging, setIsDragging] = useState(false)
  const [rotation, setRotation] = useState({ x: 0, y: 0 })
  const [startPos, setStartPos] = useState({ x: 0, y: 0 })

  useEffect(() => {
    async function loadScenes() {
      if (!id) return

      const { data } = await supabase
        .from('property_360_scenes')
        .select('*')
        .eq('property_id', id)

      if (data && data.length > 0) {
        setScenes(data)
      } else {
        setScenes([])
      }

      setLoading(false)
    }

    loadScenes()
  }, [id])

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true)
    setStartPos({ x: e.clientX, y: e.clientY })
  }

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return
    const deltaX = e.clientX - startPos.x
    const deltaY = e.clientY - startPos.y
    setRotation(prev => ({
      x: prev.x + deltaY * 0.3,
      y: prev.y + deltaX * 0.3
    }))
    setStartPos({ x: e.clientX, y: e.clientY })
  }

  const handleMouseUp = () => {
    setIsDragging(false)
  }

  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0]
    setIsDragging(true)
    setStartPos({ x: touch.clientX, y: touch.clientY })
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging) return
    const touch = e.touches[0]
    const deltaX = touch.clientX - startPos.x
    const deltaY = touch.clientY - startPos.y
    setRotation(prev => ({
      x: Math.max(-45, Math.min(45, prev.x + deltaY * 0.3)),
      y: prev.y + deltaX * 0.3
    }))
    setStartPos({ x: touch.clientX, y: touch.clientY })
  }

  const handleTouchEnd = () => {
    setIsDragging(false)
  }

  const goToScene = (index: number) => {
    setCurrentSceneIndex(index)
    setRotation({ x: 0, y: 0 })
  }

  const resetView = () => {
    setRotation({ x: 0, y: 0 })
  }

  const currentScene = scenes[currentSceneIndex]

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900">
        <div className="text-center text-white">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <p>Loading virtual tour...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="h-screen w-screen bg-slate-900 overflow-hidden relative">
      <div
        ref={containerRef}
        className="absolute inset-0 cursor-grab active:cursor-grabbing select-none"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {currentScene?.scene_url ? (
          <div
            className="w-full h-full"
            style={{
              backgroundImage: `url(${currentScene.scene_url})`,
              backgroundSize: 'cover',
              backgroundPosition: `${50 + rotation.y * 0.5}% ${50 + rotation.x * 0.5}%`,
              transform: `scale(1.2)`
            }}
          />
        ) : (
          <div
            className="w-full h-full flex items-center justify-center relative"
            style={{
              background: `
                radial-gradient(ellipse at ${50 + rotation.y * 0.2}% ${50 + rotation.x * 0.2}%, 
                  #4a5568 0%, 
                  #2d3748 30%, 
                  #1a202c 70%, 
                  #0d1117 100%
                )
              `,
            }}
          >
            <div 
              className="absolute inset-0"
              style={{
                transform: `perspective(1000px) rotateX(${-rotation.x * 0.2}deg) rotateY(${rotation.y * 0.2}deg)`,
                transformStyle: 'preserve-3d'
              }}
            >
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64">
                <div className="absolute inset-0 border border-slate-600 rounded-lg transform -translate-z-32" style={{ transform: 'translateZ(-100px)' }} />
                <div className="absolute w-px h-40 bg-gradient-to-b from-slate-600 to-transparent left-0 top-1/2 -translate-y-1/2" style={{ transform: 'translateZ(-50px)' }} />
                <div className="absolute w-px h-40 bg-gradient-to-b from-slate-600 to-transparent right-0 top-1/2 -translate-y-1/2" style={{ transform: 'translateZ(-50px)' }} />
              </div>
            </div>

            <div className="relative z-10 text-center">
              <Home className="w-20 h-20 text-slate-600 mx-auto mb-4" />
              <p className="text-slate-400 text-lg">{currentScene?.scene_name || 'Room View'}</p>
              <p className="text-slate-500 text-sm mt-2">Drag to look around</p>
            </div>
          </div>
        )}
      </div>

      <button
        onClick={() => navigate(`/property/${id}`)}
        className="absolute top-4 left-4 z-20 bg-black/50 backdrop-blur text-white p-2 rounded-xl hover:bg-black/70 transition"
      >
        <X className="w-6 h-6" />
      </button>

      <div className="absolute top-4 right-4 z-20 flex gap-2">
        <button
          onClick={resetView}
          className="bg-black/50 backdrop-blur text-white p-2 rounded-xl hover:bg-black/70 transition"
        >
          <RotateCcw className="w-6 h-6" />
        </button>
        <button
          onClick={() => containerRef.current?.requestFullscreen()}
          className="bg-black/50 backdrop-blur text-white p-2 rounded-xl hover:bg-black/70 transition"
        >
          <Maximize2 className="w-6 h-6" />
        </button>
      </div>

      <div className="absolute bottom-0 left-0 right-0 z-20">
        <div className="p-4">
          <div className="bg-black/50 backdrop-blur rounded-2xl p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-white font-semibold text-lg">{currentScene?.scene_name}</h2>
              <span className="text-white/60 text-sm">{currentSceneIndex + 1} / {scenes.length}</span>
            </div>
            
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
              {scenes.map((scene, index) => (
                <button
                  key={scene.id}
                  onClick={() => goToScene(index)}
                  className={`flex-shrink-0 px-4 py-2 rounded-xl text-sm font-medium transition ${
                    index === currentSceneIndex
                      ? 'bg-primary text-white'
                      : 'bg-white/20 text-white hover:bg-white/30'
                  }`}
                >
                  {scene.scene_name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {scenes.length > 1 && (
        <>
          <button
            onClick={() => goToScene((currentSceneIndex - 1 + scenes.length) % scenes.length)}
            className="absolute left-4 top-1/2 -translate-y-1/2 z-20 bg-black/50 backdrop-blur text-white p-3 rounded-xl hover:bg-black/70 transition"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <button
            onClick={() => goToScene((currentSceneIndex + 1) % scenes.length)}
            className="absolute right-4 top-1/2 -translate-y-1/2 z-20 bg-black/50 backdrop-blur text-white p-3 rounded-xl hover:bg-black/70 transition"
          >
            <ChevronRight className="w-6 h-6" />
          </button>
        </>
      )}

      <div className="absolute bottom-28 left-1/2 -translate-x-1/2 z-20">
        <p className="text-white/60 text-sm animate-pulse">
          {isDragging ? 'Looking around...' : 'Drag to explore'}
        </p>
      </div>
    </div>
  )
}
