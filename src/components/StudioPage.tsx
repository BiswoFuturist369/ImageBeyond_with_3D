import React, { useRef, useState } from 'react'
import {
  ArrowLeft,
  Download,
  Video,
  Save,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  GripVertical,
  HelpCircle,
  Mic,
} from 'lucide-react'
import type {
  CreationItem,
  DailyQuota,
  MaterialPreset,
  StrokePath,
  StrokeStyle,
  ViewMode,
} from '../types'
import { DrawCanvas } from './studio/DrawCanvas'
import { LiveVisualizer3D, type LiveVisualizerHandle } from './studio/LiveVisualizer3D'
import { VoiceAIAgent } from './studio/VoiceAIAgent'
import { TutorialModal } from './TutorialModal'
import { downloadBlob } from '../three/exportUtils'

interface StudioPageProps {
  quota: DailyQuota
  onBackHome: () => void
  onSaveCreation: (item: CreationItem) => boolean
}

const MATERIALS: { id: MaterialPreset; label: string; dot: string }[] = [
  { id: 'amber', label: 'Lavender', dot: '#b8a4ff' },
  { id: 'cyber', label: 'Mint', dot: '#9ef0df' },
  { id: 'obsidian', label: 'Obsidian', dot: '#2c2542' },
  { id: 'chrome', label: 'Chrome', dot: '#e5e7f5' },
  { id: 'plasma', label: 'Orchid', dot: '#e879f9' },
]

export const StudioPage: React.FC<StudioPageProps> = ({
  quota,
  onBackHome,
  onSaveCreation,
}) => {
  const [strokes, setStrokes] = useState<StrokePath[]>([])
  const [activeStyle, setActiveStyle] = useState<StrokeStyle>('solid')
  const [material, setMaterial] = useState<MaterialPreset>('amber')
  const [depth, setDepth] = useState(1.1)
  const [viewMode, setViewMode] = useState<ViewMode>('3d')
  const [title, setTitle] = useState('')
  const [splitPct, setSplitPct] = useState(48)
  const [exporting, setExporting] = useState(false)
  const [recordingPct, setRecordingPct] = useState<number | null>(null)
  const [toast, setToast] = useState<{ type: 'ok' | 'warn'; msg: string } | null>(null)
  const [showTutorial, setShowTutorial] = useState(false)
  const [showAgent, setShowAgent] = useState(false)

  const splitContainerRef = useRef<HTMLDivElement>(null)
  const visualizerRef = useRef<LiveVisualizerHandle>(null)
  const draggingRef = useRef(false)

  const limitReached = quota.count >= quota.limit

  const showToast = (type: 'ok' | 'warn', msg: string) => {
    setToast({ type, msg })
    window.setTimeout(() => setToast(null), 3400)
  }

  /** Transform ALL existing drawn strokes immediately when user taps Solid/Tube/Ribbon/Crystal */
  const handleStyleChange = (nextStyle: StrokeStyle) => {
    setActiveStyle(nextStyle)
    setStrokes((prev) =>
      prev.length > 0 ? prev.map((s) => ({ ...s, style: nextStyle })) : prev,
    )
  }

  const handleDividerPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingRef.current = true
    e.currentTarget.setPointerCapture(e.pointerId)
    document.body.style.userSelect = 'none'
  }

  const handleDividerPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current || !splitContainerRef.current) return
    const rect = splitContainerRef.current.getBoundingClientRect()
    const pct = ((e.clientX - rect.left) / rect.width) * 100
    setSplitPct(Math.max(20, Math.min(80, pct)))
  }

  const handleDividerPointerUp = () => {
    draggingRef.current = false
    document.body.style.userSelect = ''
  }

  const handleSave = () => {
    if (limitReached) {
      showToast('warn', 'Daily limit reached (10/10). Come back tomorrow to create more.')
      return
    }
    if (strokes.length === 0) {
      showToast('warn', 'Draw something on the left panel before saving!')
      return
    }

    const cleanTitle = title.trim() || `Futurax Sketch #${quota.count + 1}`

    const item: CreationItem = {
      id: `user_${Date.now()}`,
      title: cleanTitle,
      subtitle: `${strokes.length} sculpted 3D stroke${strokes.length === 1 ? '' : 's'} (${activeStyle})`,
      category: 'Drawing',
      kind: 'drawing',
      strokes,
      material,
      depth,
      accentColor: material === 'cyber' ? '#9ef0df' : material === 'plasma' ? '#e879f9' : '#b8a4ff',
      createdAt: new Date().toISOString().slice(0, 10),
    }

    const ok = onSaveCreation(item)
    if (ok) {
      setTitle('')
      showToast('ok', `"${cleanTitle}" saved to your Work gallery!`)
    } else {
      showToast('warn', 'Daily limit reached (10/10).')
    }
  }

  const handleExportGLB = async () => {
    if (!visualizerRef.current) return
    setExporting(true)
    try {
      const slug = (title.trim() || `futurax-${Date.now()}`)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
      await visualizerRef.current.exportGLB(`${slug}.glb`)
      showToast('ok', '3D model (.GLB) downloaded!')
    } catch {
      showToast('warn', 'Could not export 3D model.')
    } finally {
      setExporting(false)
    }
  }

  const handleDownloadVideo = async () => {
    if (!visualizerRef.current || recordingPct !== null) return
    setRecordingPct(0)
    try {
      const blob = await visualizerRef.current.recordVideo(4000, (p) => setRecordingPct(p))
      const slug = (title.trim() || `futurax-${Date.now()}`)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
      downloadBlob(blob, `${slug}.webm`)
      showToast('ok', 'Animated 3D video (.WEBM) downloaded!')
    } catch {
      showToast('warn', 'Video recording is not supported in this browser.')
    } finally {
      setRecordingPct(null)
    }
  }

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#05040d] text-white">
      {/* Top Studio HUD */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] bg-[#080614]/95 px-3 py-2.5 backdrop-blur-xl sm:px-4">
        <div className="flex items-center gap-2.5">
          <button
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-[#e4e0f5] transition hover:border-[#b8a4ff]/50 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Home
          </button>

          <div className="font-display text-sm font-bold tracking-[-0.03em] text-white">
            Futura<span className="text-[#b8a4ff]">x</span>
          </div>

          <button
            onClick={() => setShowAgent((o) => !o)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition ${
              showAgent
                ? 'border-[#9ef0df] bg-[#9ef0df] text-[#05211d] shadow-[0_0_18px_rgba(158,240,223,0.45)]'
                : 'border-[#9ef0df]/45 bg-[#9ef0df]/15 text-[#9ef0df] hover:bg-[#9ef0df]/25'
            }`}
          >
            <Mic className="h-3.5 w-3.5" />
            AI Agent
          </button>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Name your creation..."
            className="hidden w-44 rounded-full border border-white/12 bg-black/45 px-3 py-1.5 text-xs text-white placeholder:text-white/30 focus:border-[#b8a4ff]/60 focus:outline-none lg:block"
          />
          <div
            className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium ${
              limitReached
                ? 'border-rose-500/50 bg-rose-500/15 text-rose-300'
                : 'border-white/12 bg-black/50 text-[#dfdcf0]'
            }`}
          >
            <span className="text-[#9690b2]">Daily</span>
            <span className={limitReached ? 'font-semibold text-rose-300' : 'font-semibold text-[#9ef0df]'}>
              {quota.count}/{quota.limit}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setShowTutorial(true)}
            className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/[0.04] px-3 py-1.5 text-[11px] font-medium text-[#d8d3ec] transition hover:border-[#b8a4ff]/50"
            title="Open tutorial"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            Guide
          </button>

          <button
            onClick={handleSave}
            disabled={limitReached}
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0a0814] transition hover:bg-[#e7e0ff] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Save className="h-3.5 w-3.5" />
            Save
          </button>

          <button
            onClick={handleExportGLB}
            disabled={exporting}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#b8a4ff]/45 bg-[#b8a4ff]/15 px-3 py-1.5 text-[11px] font-medium text-[#e0d8ff] transition hover:bg-[#b8a4ff]/25 disabled:opacity-50"
          >
            {exporting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
            .GLB
          </button>

          <button
            onClick={handleDownloadVideo}
            disabled={recordingPct !== null}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#9ef0df]/45 bg-[#9ef0df]/15 px-3 py-1.5 text-[11px] font-medium text-[#9ef0df] transition hover:bg-[#9ef0df]/25 disabled:opacity-60"
          >
            {recordingPct !== null ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                {Math.round(recordingPct * 100)}%
              </>
            ) : (
              <>
                <Video className="h-3.5 w-3.5" />
                Video
              </>
            )}
          </button>
        </div>
      </header>

      {/* Secondary Material & Extrusion Strip */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] bg-[#070513] px-4 py-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11px] font-medium text-[#8d87a8]">Material</span>
          {MATERIALS.map((m) => (
            <button
              key={m.id}
              onClick={() => setMaterial(m.id)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition ${
                material === m.id
                  ? 'border-[#b8a4ff]/55 bg-[#b8a4ff]/20 text-white'
                  : 'border-white/10 bg-black/35 text-[#9893b0] hover:border-white/25'
              }`}
            >
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: m.dot }} />
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-[11px] text-[#9893b0]">
          <span>Depth</span>
          <input
            type="range"
            min={0.3}
            max={2.4}
            step={0.1}
            value={depth}
            onChange={(e) => setDepth(Number(e.target.value))}
            className="w-24 accent-[#b8a4ff]"
          />
          <span className="w-7 font-medium text-white">{depth.toFixed(1)}</span>
        </div>
      </div>

      {limitReached && (
        <div className="flex shrink-0 items-center justify-center gap-2 border-b border-rose-500/35 bg-rose-950/45 px-4 py-2 text-xs text-rose-200">
          <AlertTriangle className="h-4 w-4 text-rose-400" />
          <span>
            Daily limit reached (10 / 10). You can still orbit, inspect, and download your current
            work — come back tomorrow for 10 fresh creations.
          </span>
        </div>
      )}

      {/* Split-Screen Resizable Workspace */}
      <div
        ref={splitContainerRef}
        className="relative flex flex-1 flex-col overflow-hidden md:flex-row"
      >
        <div
          className="h-[46%] min-h-[220px] w-full shrink-0 overflow-hidden md:h-full md:w-[var(--left-w)]"
          style={{ ['--left-w' as string]: `${splitPct}%` }}
        >
          <DrawCanvas
            strokes={strokes}
            activeStyle={activeStyle}
            onStyleChange={handleStyleChange}
            onChange={setStrokes}
          />
        </div>

        {/* Expandable Middle Divider Bar */}
        <div
          onPointerDown={handleDividerPointerDown}
          onPointerMove={handleDividerPointerMove}
          onPointerUp={handleDividerPointerUp}
          onPointerCancel={handleDividerPointerUp}
          onDoubleClick={() => setSplitPct(50)}
          className="group relative z-20 flex h-3 w-full shrink-0 cursor-row-resize items-center justify-center border-y border-[#b8a4ff]/20 bg-[#0d0a1f] transition hover:bg-[#b8a4ff]/20 md:h-full md:w-3.5 md:cursor-col-resize md:border-x md:border-y-0"
          title="Drag left or right to resize · Double-click to reset 50/50"
        >
          <GripVertical className="hidden h-5 w-5 text-[#b8a4ff]/70 group-hover:text-white md:block" />

          <div className="pointer-events-auto absolute top-1/2 hidden -translate-y-1/2 flex-col gap-1.5 opacity-0 transition group-hover:opacity-100 md:flex">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                setSplitPct((p) => Math.max(22, p - 16))
              }}
              className="flex h-6 w-6 -translate-x-5 items-center justify-center rounded-full border border-[#b8a4ff]/50 bg-[#0c091d] text-[#d5caff] shadow-lg hover:bg-[#b8a4ff] hover:text-[#0b0818]"
              title="Expand 3D view left"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                setSplitPct((p) => Math.min(78, p + 16))
              }}
              className="flex h-6 w-6 translate-x-5 items-center justify-center rounded-full border border-[#9ef0df]/50 bg-[#0c091d] text-[#9ef0df] shadow-lg hover:bg-[#9ef0df] hover:text-[#06211e]"
              title="Expand canvas right"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-hidden">
          <LiveVisualizer3D
            ref={visualizerRef}
            strokes={strokes}
            material={material}
            depth={depth}
            viewMode={viewMode}
            onViewModeChange={setViewMode}
          />
        </div>
      </div>

      {/* Real-time Voice AI Co-Creator Agent */}
      <VoiceAIAgent
        open={showAgent}
        onClose={() => setShowAgent(false)}
        ctx={{
          strokes,
          activeStyle,
          material,
          depth,
          viewMode,
          setStrokes,
          setStyle: handleStyleChange,
          setMaterial,
          setDepth,
          setViewMode,
          saveCreation: handleSave,
          exportGLB: handleExportGLB,
          exportVideo: handleDownloadVideo,
        }}
      />

      {toast && (
        <div
          className={`fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border px-5 py-2.5 text-xs font-medium shadow-2xl backdrop-blur-xl ${
            toast.type === 'ok'
              ? 'border-[#9ef0df]/40 bg-[#091f20]/90 text-[#d7faf3]'
              : 'border-amber-500/40 bg-[#26160a]/90 text-amber-100'
          }`}
        >
          {toast.type === 'ok' ? (
            <CheckCircle2 className="h-4 w-4 text-[#9ef0df]" />
          ) : (
            <AlertTriangle className="h-4 w-4 text-amber-400" />
          )}
          {toast.msg}
        </div>
      )}

      {showTutorial && <TutorialModal onClose={() => setShowTutorial(false)} />}
    </div>
  )
}
