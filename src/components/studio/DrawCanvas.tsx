import React, { useEffect, useRef, useState } from 'react'
import { Undo2, Redo2, Trash2, Sparkles, Wand2 } from 'lucide-react'
import type { Point2D, StrokePath, StrokeStyle } from '../../types'

interface DrawCanvasProps {
  strokes: StrokePath[]
  activeStyle: StrokeStyle
  onStyleChange: (style: StrokeStyle) => void
  onChange: (strokes: StrokePath[]) => void
  disabled?: boolean
}

const COLORS = ['#b8a4ff', '#9ef0df', '#ff6b1a', '#f0abfc', '#f8fafc', '#60a5fa']

const STYLES: { id: StrokeStyle; label: string }[] = [
  { id: 'solid', label: 'Solid' },
  { id: 'tube', label: 'Tube' },
  { id: 'ribbon', label: 'Ribbon' },
  { id: 'crystal', label: 'Crystal' },
]

export const DrawCanvas: React.FC<DrawCanvasProps> = ({
  strokes,
  activeStyle,
  onStyleChange,
  onChange,
  disabled,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const isDrawingRef = useRef(false)
  const baseStrokesRef = useRef<StrokePath[]>(strokes)
  const activeStrokeRef = useRef<StrokePath | null>(null)
  const lastSyncRef = useRef(0)

  const [color, setColor] = useState('#b8a4ff')
  const [width, setWidth] = useState(12)
  const [redoStack, setRedoStack] = useState<StrokePath[]>([])

  // Keep baseStrokesRef synced when not actively drawing
  useEffect(() => {
    if (!isDrawingRef.current) {
      baseStrokesRef.current = strokes
    }
  }, [strokes])

  const redraw = React.useCallback((allStrokes: StrokePath[], live?: StrokePath | null) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const w = canvas.width
    const h = canvas.height
    ctx.clearRect(0, 0, w, h)

    // Clean precision grid backdrop
    ctx.fillStyle = '#070513'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = 'rgba(184, 164, 255, 0.08)'
    ctx.lineWidth = 1
    const step = Math.max(28, Math.round(w / 16))
    for (let x = step; x < w; x += step) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, h)
      ctx.stroke()
    }
    for (let y = step; y < h; y += step) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(w, y)
      ctx.stroke()
    }

    // Center crosshair guides
    ctx.strokeStyle = 'rgba(158, 240, 223, 0.16)'
    ctx.setLineDash([6, 6])
    ctx.beginPath()
    ctx.moveTo(w / 2, 0)
    ctx.lineTo(w / 2, h)
    ctx.moveTo(0, h / 2)
    ctx.lineTo(w, h / 2)
    ctx.stroke()
    ctx.setLineDash([])

    const drawOne = (s: StrokePath) => {
      if (s.points.length < 2) return
      ctx.save()
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.strokeStyle = s.color
      ctx.lineWidth = Math.max(2, s.width * (w / 560))
      ctx.shadowColor = s.color
      ctx.shadowBlur = s.style === 'solid' ? 4 : 10

      ctx.beginPath()
      ctx.moveTo(s.points[0].x * w, s.points[0].y * h)
      for (let i = 1; i < s.points.length; i++) {
        ctx.lineTo(s.points[i].x * w, s.points[i].y * h)
      }
      ctx.stroke()

      if (s.style === 'crystal') {
        ctx.fillStyle = '#f5f3ff'
        for (let i = 0; i < s.points.length; i += 6) {
          const p = s.points[i]
          ctx.beginPath()
          ctx.arc(p.x * w, p.y * h, Math.max(2, s.width * 0.28), 0, Math.PI * 2)
          ctx.fill()
        }
      }
      ctx.restore()
    }

    allStrokes.forEach(drawOne)
    if (live) drawOne(live)
  }, [])

  useEffect(() => {
    const resize = () => {
      const container = containerRef.current
      const canvas = canvasRef.current
      if (!container || !canvas) return
      const rect = container.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.max(200, Math.floor(rect.width * dpr))
      canvas.height = Math.max(200, Math.floor(rect.height * dpr))
      redraw(baseStrokesRef.current, activeStrokeRef.current)
    }
    resize()
    const obs = new ResizeObserver(resize)
    if (containerRef.current) obs.observe(containerRef.current)
    return () => obs.disconnect()
  }, [redraw])

  useEffect(() => {
    if (!isDrawingRef.current) {
      redraw(strokes, null)
    }
  }, [strokes, redraw])

  const getNormPoint = (e: React.PointerEvent<HTMLCanvasElement>): Point2D => {
    const rect = e.currentTarget.getBoundingClientRect()
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    }
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (disabled) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const pt = getNormPoint(e)
    // Snapshot the committed strokes cleanly ONCE at stroke start — prevents duplication!
    baseStrokesRef.current = [...strokes]
    activeStrokeRef.current = {
      id: `st_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      points: [pt],
      color,
      width,
      style: activeStyle,
    }
    isDrawingRef.current = true
    setRedoStack([])
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !activeStrokeRef.current) return
    const pt = getNormPoint(e)
    const pts = activeStrokeRef.current.points
    const last = pts[pts.length - 1]
    const dist = Math.hypot(pt.x - last.x, pt.y - last.y)
    if (dist < 0.008) return
    pts.push(pt)

    redraw(baseStrokesRef.current, activeStrokeRef.current)

    // Smoothly throttle live 3D sync (~18fps) using clean baseStrokesRef (never duplicating!)
    const now = performance.now()
    if (pts.length >= 2 && now - lastSyncRef.current > 55) {
      lastSyncRef.current = now
      onChange([
        ...baseStrokesRef.current,
        { ...activeStrokeRef.current, points: [...pts] },
      ])
    }
  }

  const handlePointerUp = () => {
    if (!isDrawingRef.current || !activeStrokeRef.current) return
    isDrawingRef.current = false
    const finished = activeStrokeRef.current
    activeStrokeRef.current = null
    if (finished.points.length >= 2) {
      const next = [...baseStrokesRef.current, { ...finished, points: [...finished.points] }]
      baseStrokesRef.current = next
      onChange(next)
    } else {
      redraw(baseStrokesRef.current, null)
    }
  }

  const handleUndo = () => {
    if (strokes.length === 0) return
    const next = strokes.slice(0, -1)
    setRedoStack((r) => [strokes[strokes.length - 1], ...r])
    baseStrokesRef.current = next
    onChange(next)
  }

  const handleRedo = () => {
    if (redoStack.length === 0) return
    const [first, ...rest] = redoStack
    setRedoStack(rest)
    const next = [...strokes, first]
    baseStrokesRef.current = next
    onChange(next)
  }

  const handleClear = () => {
    setRedoStack([])
    baseStrokesRef.current = []
    onChange([])
  }

  const stampShape = (kind: 'spiral' | 'infinity' | 'letterA') => {
    if (disabled) return
    setRedoStack([])
    if (kind === 'letterA') {
      const s1: StrokePath = {
        id: `stamp_a1_${Date.now()}`,
        points: [
          { x: 0.34, y: 0.78 },
          { x: 0.5, y: 0.22 },
          { x: 0.66, y: 0.78 },
        ],
        color,
        width: Math.max(12, width),
        style: activeStyle,
      }
      const s2: StrokePath = {
        id: `stamp_a2_${Date.now()}`,
        points: [
          { x: 0.4, y: 0.57 },
          { x: 0.6, y: 0.57 },
        ],
        color,
        width: Math.max(12, width),
        style: activeStyle,
      }
      const next = [...strokes, s1, s2]
      baseStrokesRef.current = next
      onChange(next)
      return
    }

    const pts: Point2D[] = []
    const steps = 64
    for (let i = 0; i <= steps; i++) {
      const t = i / steps
      if (kind === 'spiral') {
        const a = t * Math.PI * 5
        const r = 0.05 + t * 0.32
        pts.push({ x: 0.5 + Math.cos(a) * r, y: 0.5 + Math.sin(a) * r })
      } else {
        const a = t * Math.PI * 2
        const denom = 1 + Math.sin(a) * Math.sin(a)
        pts.push({
          x: 0.5 + (0.34 * Math.cos(a)) / denom,
          y: 0.5 + (0.26 * Math.sin(a) * Math.cos(a)) / denom,
        })
      }
    }
    const next = [
      ...strokes,
      { id: `stamp_${Date.now()}`, points: pts, color, width, style: activeStyle },
    ]
    baseStrokesRef.current = next
    onChange(next)
  }

  return (
    <div className="flex h-full flex-col bg-[#070513]">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#0b081b] px-3 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {COLORS.map((c) => (
            <button
              key={c}
              onClick={() => setColor(c)}
              className={`h-6 w-6 rounded-full border-2 transition ${
                color === c ? 'scale-110 border-white shadow-[0_0_10px_rgba(255,255,255,0.6)]' : 'border-transparent'
              }`}
              style={{ backgroundColor: c }}
              aria-label={`Select color ${c}`}
            />
          ))}
          <input
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            className="h-6 w-6 cursor-pointer rounded-full border border-white/20 bg-transparent"
            title="Custom color"
          />
        </div>

        <div className="flex items-center gap-1">
          {STYLES.map((s) => (
            <button
              key={s.id}
              onClick={() => onStyleChange(s.id)}
              className={`rounded-md border px-2 py-1 text-[10px] font-medium uppercase transition ${
                activeStyle === s.id
                  ? 'border-[#b8a4ff]/70 bg-[#b8a4ff]/25 text-white'
                  : 'border-white/10 bg-black/35 text-[#9893b0] hover:border-white/25'
              }`}
              title={`Transform drawing into ${s.label}`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Size & Actions Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] bg-black/35 px-3 py-1.5">
        <div className="flex items-center gap-2 text-[11px] text-[#a59fc0]">
          <span>Size</span>
          <input
            type="range"
            min={4}
            max={28}
            value={width}
            onChange={(e) => setWidth(Number(e.target.value))}
            className="w-20 accent-[#b8a4ff]"
          />
          <span className="w-5 font-medium text-white">{width}</span>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => stampShape('letterA')}
            disabled={disabled}
            className="rounded border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-semibold text-[#b8a4ff] hover:bg-[#b8a4ff]/15 disabled:opacity-40"
            title="Test solid 3D letter A"
          >
            A
          </button>
          <button
            onClick={() => stampShape('spiral')}
            disabled={disabled}
            className="inline-flex items-center gap-1 rounded border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-[#9ef0df] hover:bg-[#9ef0df]/15 disabled:opacity-40"
            title="Quick spiral"
          >
            <Wand2 className="h-3 w-3" /> Spiral
          </button>
          <button
            onClick={() => stampShape('infinity')}
            disabled={disabled}
            className="rounded border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-[#f0abfc] hover:bg-[#f0abfc]/15 disabled:opacity-40"
            title="Quick infinity"
          >
            ∞
          </button>
          <span className="mx-1 h-4 w-px bg-white/10" />
          <button
            onClick={handleUndo}
            disabled={strokes.length === 0}
            className="rounded p-1.5 text-[#dad6ee] hover:bg-white/10 disabled:opacity-30"
            title="Undo"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={handleRedo}
            disabled={redoStack.length === 0}
            className="rounded p-1.5 text-[#dad6ee] hover:bg-white/10 disabled:opacity-30"
            title="Redo"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={handleClear}
            disabled={strokes.length === 0}
            className="rounded p-1.5 text-rose-400 hover:bg-rose-500/15 disabled:opacity-30"
            title="Clear canvas"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Interactive Canvas */}
      <div ref={containerRef} className="relative flex-1 overflow-hidden">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={`h-full w-full touch-none ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-crosshair'}`}
        />
        {strokes.length === 0 && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
            <Sparkles className="mb-2 h-8 w-8 text-[#b8a4ff]/70" />
            <p className="font-display text-sm font-semibold text-white/80">
              Draw any letter or shape
            </p>
            <p className="mt-1 text-xs text-[#9893b0]">
              Solid beveled 3D, 2D &amp; AutoCAD view updates live on the right →
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
