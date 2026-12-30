import React, { useEffect, useRef, useState } from 'react'
import { Play, Pause, Maximize2 } from 'lucide-react'

const SCENES = [
  { id: 0, title: 'Event Horizon', tag: 'Space · 01', color: '#b8a4ff', accent: '#9ef0df' },
  { id: 1, title: 'Beyond Life', tag: 'Void · 02', color: '#f0abfc', accent: '#b8a4ff' },
  { id: 2, title: 'Twisted Reality', tag: 'Warp · 03', color: '#9ef0df', accent: '#818cf8' },
  { id: 3, title: 'Infinite Drift', tag: 'Orbit · 04', color: '#c4b5fd', accent: '#f0abfc' },
]

export const CosmicVideoReel: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const progressBarRef = useRef<HTMLDivElement>(null)
  const [playing, setPlaying] = useState(true)
  const [sceneIdx, setSceneIdx] = useState(0)

  const sceneRef = useRef(sceneIdx)
  const playingRef = useRef(playing)
  const visibleRef = useRef(true)

  useEffect(() => {
    sceneRef.current = sceneIdx
  }, [sceneIdx])

  useEffect(() => {
    playingRef.current = playing
  }, [playing])

  useEffect(() => {
    const wrapper = wrapperRef.current
    if (!wrapper) return
    const obs = new IntersectionObserver(
      ([entry]) => {
        visibleRef.current = entry.isIntersecting
      },
      { threshold: 0.05 },
    )
    obs.observe(wrapper)
    return () => obs.disconnect()
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let rafId = 0
    let time = 0
    let last = performance.now()
    const sceneDuration = 7.5

    const stars = Array.from({ length: 84 }, (_, i) => ({
      a: (i * 2.39996) % (Math.PI * 2),
      r: (Math.sin(i * 19.3) * 0.5 + 0.5) * 1.15 + 0.08,
      s: 0.4 + (i % 5) * 0.25,
      z: (i * 0.6180339) % 1,
    }))

    const render = (now: number) => {
      rafId = requestAnimationFrame(render)
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000))
      last = now

      if (!visibleRef.current || document.hidden) return

      if (playingRef.current) {
        time += dt
        const p = ((time % sceneDuration) + sceneDuration) % sceneDuration
        if (progressBarRef.current) {
          progressBarRef.current.style.width = `${Math.round((p / sceneDuration) * 100)}%`
        }
        const autoIdx =
          ((Math.floor(time / sceneDuration) % SCENES.length) + SCENES.length) % SCENES.length
        if (autoIdx !== sceneRef.current) {
          sceneRef.current = autoIdx
          setSceneIdx(autoIdx)
        }
      }

      const safeIdx = ((sceneRef.current % SCENES.length) + SCENES.length) % SCENES.length
      const active = SCENES[safeIdx] ?? SCENES[0]
      const w = canvas.width
      const h = canvas.height
      const cx = w / 2
      const cy = h / 2

      const bg = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.max(w, h) * 0.72)
      bg.addColorStop(0, safeIdx === 2 ? '#0e2832' : safeIdx === 1 ? '#23103a' : '#1b113d')
      bg.addColorStop(0.5, '#090617')
      bg.addColorStop(1, '#04030a')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, w, h)

      // Starfield tunnel
      for (let idx = 0; idx < stars.length; idx++) {
        const st = stars[idx]
        const z = (((st.z - time * (0.24 + (safeIdx === 2 ? 0.18 : 0))) % 1) + 1) % 1
        const depth = 1 / (z + 0.16)
        const angle = st.a + time * (safeIdx === 2 ? 0.36 : 0.1)
        const x = cx + Math.cos(angle) * st.r * depth * 56
        const y = cy + Math.sin(angle) * st.r * depth * 34
        const size = Math.max(0.7, (1 - z) * 2.4 * st.s)
        ctx.fillStyle = idx % 3 === 0 ? active.accent : active.color
        ctx.globalAlpha = Math.min(0.9, (1 - z) * 1.05)
        ctx.beginPath()
        ctx.arc(x, y, size, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1

      // Twisted cosmic rings
      const ringCount = 12
      for (let i = 0; i < ringCount; i++) {
        const u = i / ringCount
        const radiusX = 24 + u * (w * 0.42) + Math.sin(time * 1.6 + i * 0.5) * 11
        const radiusY = radiusX * (0.42 + Math.cos(time * 0.9 + u * 3) * 0.14)

        ctx.save()
        ctx.translate(cx, cy)
        ctx.rotate(time * (safeIdx === 2 ? 0.52 : 0.2) * (i % 2 === 0 ? 1 : -1) + u * 1.5)
        ctx.strokeStyle = i % 2 === 0 ? active.color : active.accent
        ctx.lineWidth = Math.max(0.75, (1 - u) * 2.1)
        ctx.globalAlpha = (1 - u * 0.62) * 0.68
        ctx.beginPath()
        ctx.ellipse(0, 0, Math.max(8, radiusX), Math.max(6, radiusY), 0, 0, Math.PI * 2)
        ctx.stroke()
        ctx.restore()
      }
      ctx.globalAlpha = 1

      const pulse = 1 + Math.sin(time * 2.8) * 0.1
      const core = ctx.createRadialGradient(cx, cy, 4, cx, cy, 48 * pulse)
      core.addColorStop(0, '#f5f3ff')
      core.addColorStop(0.28, active.color)
      core.addColorStop(0.65, active.accent + '35')
      core.addColorStop(1, 'transparent')
      ctx.fillStyle = core
      ctx.beginPath()
      ctx.arc(cx, cy, 48 * pulse, 0, Math.PI * 2)
      ctx.fill()

      if (safeIdx === 0 || safeIdx === 1) {
        ctx.fillStyle = '#05030d'
        ctx.beginPath()
        ctx.arc(cx, cy, 16 * pulse, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = '#e4dcff'
        ctx.lineWidth = 1.3
        ctx.stroke()
      }
    }

    rafId = requestAnimationFrame(render)
    return () => cancelAnimationFrame(rafId)
  }, [])

  const handleFullscreen = () => {
    if (!wrapperRef.current) return
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    else wrapperRef.current.requestFullscreen?.().catch(() => {})
  }

  const activeScene = SCENES[sceneIdx] ?? SCENES[0]

  return (
    <div
      ref={wrapperRef}
      className="relative mx-auto w-full max-w-4xl overflow-hidden rounded-2xl border border-white/[0.1] bg-[#070513]/75 shadow-[0_24px_70px_rgba(0,0,0,0.7)] backdrop-blur-xl"
    >
      <div className="flex items-center justify-between border-b border-white/[0.07] bg-black/30 px-4 py-2.5">
        <div className="flex items-center gap-2 text-xs font-medium text-[#cfc8ee]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#9ef0df]" />
          <span>Visual Reel</span>
          <span className="text-white/25">·</span>
          <span className="text-[#9993b5]">{activeScene.tag}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setPlaying((p) => !p)}
            className="flex h-7 w-7 items-center justify-center rounded-full border border-white/12 bg-white/5 text-white transition hover:border-[#b8a4ff]/60"
            aria-label={playing ? 'Pause reel' : 'Play reel'}
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 pl-0.5" />}
          </button>
          <button
            onClick={handleFullscreen}
            className="flex h-7 w-7 items-center justify-center rounded-full border border-white/12 bg-white/5 text-white transition hover:border-[#9ef0df]/60"
            aria-label="Toggle fullscreen"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="relative aspect-[16/8] w-full bg-[#05030d]">
        <canvas ref={canvasRef} width={720} height={360} className="h-full w-full object-cover" />

        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-[#05030d]/90 via-[#05030d]/35 to-transparent px-5 pb-4 pt-12">
          <div className="text-left">
            <div className="text-[11px] font-medium text-[#a9a2cc]">
              Space · Beyond Life · Twisted Reality
            </div>
            <div className="font-display text-lg font-semibold text-white sm:text-2xl">
              {activeScene.title}
            </div>
          </div>
          <div className="hidden items-center gap-1.5 sm:flex">
            {SCENES.map((sc) => (
              <button
                key={sc.id}
                onClick={() => {
                  sceneRef.current = sc.id
                  setSceneIdx(sc.id)
                  if (progressBarRef.current) progressBarRef.current.style.width = '0%'
                }}
                className={`pointer-events-auto rounded-full border px-2.5 py-1 text-[10px] font-medium transition ${
                  sc.id === sceneIdx
                    ? 'border-[#b8a4ff]/60 bg-[#b8a4ff]/20 text-white'
                    : 'border-white/10 bg-black/35 text-[#9a93b8] hover:border-white/30'
                }`}
              >
                0{sc.id + 1}
              </button>
            ))}
          </div>
        </div>

        <div className="absolute inset-x-0 bottom-0 h-[2px] bg-white/10">
          <div
            ref={progressBarRef}
            className="h-full bg-gradient-to-r from-[#b8a4ff] to-[#9ef0df]"
            style={{ width: '0%' }}
          />
        </div>
      </div>
    </div>
  )
}
