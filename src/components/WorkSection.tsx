import React, { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { Sparkles, Eye, MoveUpRight, Plus } from 'lucide-react'
import type { CreationItem } from '../types'
import { buildCreationRig, type AnimatedRig } from '../three/buildCreationMesh'
import { CreationInspectorModal } from './CreationInspectorModal'

interface WorkSectionProps {
  presets: CreationItem[]
  userCreations: CreationItem[]
  onDeleteCreation: (id: string) => void
  onOpenStudio: () => void
}

type FilterTab = 'all' | 'mine' | 'featured'

export const WorkSection: React.FC<WorkSectionProps> = ({
  presets,
  userCreations,
  onDeleteCreation,
  onOpenStudio,
}) => {
  const [filter, setFilter] = useState<FilterTab>('all')
  const [selected, setSelected] = useState<CreationItem | null>(null)
  const sectionRef = useRef<HTMLElement>(null)
  const visibleRef = useRef(false)
  const canvasRefs = useRef<Map<string, HTMLCanvasElement>>(new Map())

  useEffect(() => {
    const el = sectionRef.current
    if (!el) return
    const obs = new IntersectionObserver(
      ([entry]) => {
        visibleRef.current = entry.isIntersecting
      },
      { threshold: 0.02, rootMargin: '120px' },
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  const items = useMemo(() => {
    if (filter === 'mine') return userCreations
    if (filter === 'featured') return presets
    return [...userCreations, ...presets]
  }, [filter, presets, userCreations])

  // Single shared offscreen WebGL renderer blitting 3D animated frames onto every card canvas
  useEffect(() => {
    if (items.length === 0) return

    const thumbW = 280
    const thumbH = 200
    let renderer: THREE.WebGLRenderer | null = null
    try {
      renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'low-power' })
    } catch (err) {
      console.warn('WorkSection WebGL unavailable:', err)
      return
    }
    renderer.setPixelRatio(1)
    renderer.setSize(thumbW, thumbH, false)
    renderer.toneMapping = THREE.ACESFilmicToneMapping

    const camera = new THREE.PerspectiveCamera(42, thumbW / thumbH, 0.1, 40)
    camera.position.set(0, 0.6, 4.4)
    camera.lookAt(0, 0, 0)

    const entries: { id: string; scene: THREE.Scene; rig: AnimatedRig }[] = items.map((item) => {
      const scene = new THREE.Scene()
      scene.add(new THREE.AmbientLight('#5e528f', 1.5))
      const key = new THREE.DirectionalLight('#f4f2ff', 2.8)
      key.position.set(4, 6, 5)
      scene.add(key)
      const rim = new THREE.PointLight('#9ef0df', 20, 18)
      rim.position.set(-4, 2, -3)
      scene.add(rim)
      const rig = buildCreationRig(item, false)
      scene.add(rig.group)
      return { id: item.id, scene, rig }
    })

    let rafId = 0
    let disposed = false
    const clock = new THREE.Clock()
    let cursor = 0
    let lastDraw = 0

    // Render 1 initial snapshot for all cards so nothing looks blank on first scroll
    const renderOne = (idx: number, t: number) => {
      const entry = entries[idx]
      if (!entry || !renderer) return
      const targetCanvas = canvasRefs.current.get(entry.id)
      if (!targetCanvas) return
      const ctx = targetCanvas.getContext('2d')
      if (!ctx) return
      try {
        entry.rig.update(t + idx * 0.55)
        renderer.render(entry.scene, camera)
        ctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height)
        ctx.drawImage(renderer.domElement, 0, 0, targetCanvas.width, targetCanvas.height)
      } catch {
        // ignore transient context loss
      }
    }
    entries.forEach((_, idx) => renderOne(idx, 0.2))

    // Round-robin 3 cards per tick at ~30fps only when section is in view
    const animate = (now: number) => {
      if (disposed || !renderer) return
      rafId = requestAnimationFrame(animate)
      if (!visibleRef.current || document.hidden || now - lastDraw < 33) return
      lastDraw = now
      const t = clock.getElapsedTime()
      const batch = Math.min(3, entries.length)
      for (let b = 0; b < batch; b++) {
        renderOne(cursor % entries.length, t)
        cursor++
      }
    }
    rafId = requestAnimationFrame(animate)

    return () => {
      disposed = true
      cancelAnimationFrame(rafId)
      entries.forEach((e) => e.rig.dispose())
      renderer?.dispose()
      renderer = null
    }
  }, [items])

  return (
    <section ref={sectionRef} id="work" className="relative z-10 mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:py-32">
      <div className="mb-12 flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div>
          <div className="futurax-pill mb-4">Work</div>
          <h2 className="font-display text-3xl font-bold text-white sm:text-5xl">
            Floating 3D gallery
          </h2>
          <p className="mt-3 max-w-xl text-sm text-[#9893b0] sm:text-base">
            10 animated 3D sculptures floating in space — plus every drawing and motion moment
            you save from the studio stays alive right here.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'all', label: `All (${userCreations.length + presets.length})` },
              { id: 'mine', label: `Your Vault (${userCreations.length})` },
              { id: 'featured', label: `Featured 10 (${presets.length})` },
            ] as { id: FilterTab; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`rounded-full border px-4 py-2 text-xs font-medium transition ${
                filter === tab.id
                  ? 'border-[#b8a4ff]/60 bg-white text-[#0a0814]'
                  : 'border-white/[0.1] bg-[#0d0a1c]/70 text-[#b4aecb] hover:border-[#b8a4ff]/40'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filter === 'mine' && userCreations.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#b8a4ff]/30 bg-[#0b0918]/75 px-6 py-16 text-center backdrop-blur-md">
          <Sparkles className="mb-4 h-9 w-9 text-[#b8a4ff]" />
          <h3 className="font-display text-xl font-semibold text-white">Your gallery is empty</h3>
          <p className="mt-2 max-w-md text-sm text-[#9893b0]">
            Draw anything or record a front-camera motion moment in the studio and click
            &ldquo;Save creation&rdquo; to display it floating here.
          </p>
          <button
            onClick={onOpenStudio}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#0a0814] transition hover:bg-[#e5deff]"
          >
            <Plus className="h-4 w-4" />
            Create your first 3D design
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {items.map((item) => (
          <button
            key={item.id}
            onClick={() => setSelected(item)}
            className="group relative flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0b0919]/80 text-left backdrop-blur-md transition duration-300 hover:-translate-y-1.5 hover:border-[#b8a4ff]/45 hover:shadow-[0_18px_48px_rgba(0,0,0,0.65),0_0_28px_rgba(124,92,255,0.18)]"
          >
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-gradient-to-b from-[#171133] via-[#090716] to-[#05040d]">
              <canvas
                ref={(el) => {
                  if (el) canvasRefs.current.set(item.id, el)
                  else canvasRefs.current.delete(item.id)
                }}
                width={280}
                height={200}
                className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              />
              <span
                className="absolute top-2.5 left-2.5 rounded-full border px-2.5 py-0.5 text-[10px] font-medium backdrop-blur-md"
                style={{
                  borderColor: item.accentColor + '55',
                  backgroundColor: 'rgba(8,6,20,0.68)',
                  color: item.accentColor,
                }}
              >
                {item.kind === 'preset' ? item.category : item.kind === 'motion' ? 'Motion' : 'Drawing'}
              </span>
              <span className="absolute top-2.5 right-2.5 flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-black/55 text-white opacity-0 transition group-hover:opacity-100">
                <MoveUpRight className="h-3.5 w-3.5" />
              </span>
            </div>

            <div className="flex flex-1 flex-col justify-between p-4">
              <div>
                <h3 className="font-display text-sm font-semibold text-white transition group-hover:text-[#cfc2ff]">
                  {item.title}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs text-[#918bab]">{item.subtitle}</p>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-2.5 text-[11px] text-[#7c7696]">
                <span className="capitalize">{item.material}</span>
                <span className="inline-flex items-center gap-1 text-[#9ef0df]">
                  <Eye className="h-3 w-3" />
                  Inspect
                </span>
              </div>
            </div>
          </button>
        ))}
      </div>

      {selected && (
        <CreationInspectorModal
          item={selected}
          onClose={() => setSelected(null)}
          onDelete={onDeleteCreation}
        />
      )}
    </section>
  )
}
