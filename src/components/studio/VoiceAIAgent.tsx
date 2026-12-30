import React, { useEffect, useRef, useState } from 'react'
import { Mic, MicOff, Send, Volume2, VolumeX, Sparkles, X } from 'lucide-react'
import type { MaterialPreset, Point2D, StrokePath, StrokeStyle, ViewMode } from '../../types'

interface Message {
  id: string
  role: 'user' | 'ai'
  text: string
}

export interface AgentContext {
  strokes: StrokePath[]
  activeStyle: StrokeStyle
  material: MaterialPreset
  depth: number
  viewMode: ViewMode
  setStrokes: (next: StrokePath[]) => void
  setStyle: (style: StrokeStyle) => void
  setMaterial: (material: MaterialPreset) => void
  setDepth: (depth: number) => void
  setViewMode: (vm: ViewMode) => void
  saveCreation: () => void
  exportGLB: () => void
  exportVideo: () => void
}

interface VoiceAIAgentProps {
  open: boolean
  onClose: () => void
  ctx: AgentContext
}

type SpeechRecEvent = {
  results: {
    length: number
    [i: number]: {
      isFinal: boolean
      [j: number]: { transcript: string }
    }
  }
}

type SpeechRecInstance = {
  continuous: boolean
  interimResults: boolean
  lang: string
  onresult: ((e: SpeechRecEvent) => void) | null
  onerror: ((e: { error?: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}

/** Smooth a polyline with Chaikin corner-cutting */
function smoothPoints(pts: Point2D[]): Point2D[] {
  if (pts.length < 3) return pts
  const out: Point2D[] = [pts[0]]
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i]
    const b = pts[i + 1]
    out.push({ x: a.x * 0.75 + b.x * 0.25, y: a.y * 0.75 + b.y * 0.25 })
    out.push({ x: a.x * 0.25 + b.x * 0.75, y: a.y * 0.25 + b.y * 0.75 })
  }
  out.push(pts[pts.length - 1])
  return out
}

function makeShapeStrokes(kind: 'heart' | 'star' | 'spiral' | 'infinity' | 'cube' | 'letterA', color: string, style: StrokeStyle): StrokePath[] {
  const idBase = `ai_${Date.now()}`
  if (kind === 'letterA') {
    return [
      { id: `${idBase}_1`, color, width: 14, style, points: [{ x: 0.34, y: 0.78 }, { x: 0.5, y: 0.2 }, { x: 0.66, y: 0.78 }] },
      { id: `${idBase}_2`, color, width: 14, style, points: [{ x: 0.4, y: 0.56 }, { x: 0.6, y: 0.56 }] },
    ]
  }
  if (kind === 'cube') {
    return [
      { id: `${idBase}_1`, color, width: 10, style, points: [{ x: 0.32, y: 0.38 }, { x: 0.62, y: 0.38 }, { x: 0.62, y: 0.68 }, { x: 0.32, y: 0.68 }, { x: 0.32, y: 0.38 }] },
      { id: `${idBase}_2`, color, width: 10, style, points: [{ x: 0.42, y: 0.26 }, { x: 0.72, y: 0.26 }, { x: 0.72, y: 0.56 }, { x: 0.42, y: 0.56 }, { x: 0.42, y: 0.26 }] },
      { id: `${idBase}_3`, color, width: 9, style, points: [{ x: 0.32, y: 0.38 }, { x: 0.42, y: 0.26 }] },
      { id: `${idBase}_4`, color, width: 9, style, points: [{ x: 0.62, y: 0.38 }, { x: 0.72, y: 0.26 }] },
      { id: `${idBase}_5`, color, width: 9, style, points: [{ x: 0.62, y: 0.68 }, { x: 0.72, y: 0.56 }] },
      { id: `${idBase}_6`, color, width: 9, style, points: [{ x: 0.32, y: 0.68 }, { x: 0.42, y: 0.56 }] },
    ]
  }
  const pts: Point2D[] = []
  const steps = 64
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const a = t * Math.PI * 2
    if (kind === 'heart') {
      const x = 16 * Math.pow(Math.sin(a), 3)
      const y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)
      pts.push({ x: 0.5 + x * 0.017, y: 0.5 - y * 0.019 })
    } else if (kind === 'star') {
      const r = i % 2 === 0 ? 0.32 : 0.13
      pts.push({ x: 0.5 + Math.cos(a - Math.PI / 2) * r, y: 0.5 + Math.sin(a - Math.PI / 2) * r })
    } else if (kind === 'spiral') {
      const ang = t * Math.PI * 5
      const r = 0.04 + t * 0.32
      pts.push({ x: 0.5 + Math.cos(ang) * r, y: 0.5 + Math.sin(ang) * r })
    } else {
      const denom = 1 + Math.sin(a) * Math.sin(a)
      pts.push({ x: 0.5 + (0.34 * Math.cos(a)) / denom, y: 0.5 + (0.26 * Math.sin(a) * Math.cos(a)) / denom })
    }
  }
  return [{ id: idBase, color, width: 12, style, points: pts }]
}

const COLOR_MAP: Record<string, string> = {
  lavender: '#b8a4ff',
  purple: '#a855f7',
  violet: '#8b5cf6',
  mint: '#9ef0df',
  cyan: '#22d3ee',
  teal: '#2dd4bf',
  blue: '#60a5fa',
  pink: '#f472b6',
  orchid: '#e879f9',
  magenta: '#ec4899',
  red: '#fb7185',
  orange: '#ff782e',
  amber: '#fbbf24',
  gold: '#f59e0b',
  yellow: '#fde047',
  white: '#f8fafc',
  silver: '#e2e8f0',
  green: '#34d399',
}

const QUICK_PROMPTS = [
  'Improvise this',
  'Make it crystal',
  'Mirror it',
  'Show CAD view',
  'Make it mint',
  'Draw a heart',
]

export const VoiceAIAgent: React.FC<VoiceAIAgentProps> = ({ open, onClose, ctx }) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'ai',
      text: 'Hi! I am Futurax AI. Tap the mic to talk or type an instruction — say "improvise this", "make it crystal", "mirror it", "show CAD view", or "draw a star".',
    },
  ])
  const [input, setInput] = useState('')
  const [listening, setListening] = useState(false)
  const [interim, setInterim] = useState('')
  const [speakBack, setSpeakBack] = useState(true)
  const recRef = useRef<SpeechRecInstance | null>(null)
  const ctxRef = useRef(ctx)
  const speakRef = useRef(speakBack)
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    ctxRef.current = ctx
  }, [ctx])

  useEffect(() => {
    speakRef.current = speakBack
  }, [speakBack])

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, interim])

  const speak = (text: string) => {
    if (!speakRef.current || typeof window === 'undefined' || !('speechSynthesis' in window)) return
    try {
      window.speechSynthesis.cancel()
      const utter = new SpeechSynthesisUtterance(text)
      utter.rate = 1.04
      utter.pitch = 1.02
      window.speechSynthesis.speak(utter)
    } catch {
      // ignore speech errors
    }
  }

  const pushMsg = (role: 'user' | 'ai', text: string) => {
    setMessages((prev) => [...prev.slice(-24), { id: `${Date.now()}_${Math.random()}`, role, text }])
    if (role === 'ai') speak(text)
  }

  const executeCommand = (raw: string) => {
    const cmd = raw.trim().toLowerCase()
    if (!cmd) return
    pushMsg('user', raw.trim())
    const c = ctxRef.current
    const actions: string[] = []

    // 1. Style switching (instant conversion!)
    if (cmd.includes('crystal')) {
      c.setStyle('crystal')
      actions.push('switched to Crystal')
    } else if (cmd.includes('ribbon')) {
      c.setStyle('ribbon')
      actions.push('switched to Ribbon')
    } else if (cmd.includes('tube')) {
      c.setStyle('tube')
      actions.push('switched to Tube')
    } else if (cmd.includes('solid')) {
      c.setStyle('solid')
      actions.push('switched to Solid')
    }

    // 2. View mode switching
    if (cmd.includes('cad') || cmd.includes('autocad') || cmd.includes('blueprint')) {
      c.setViewMode('cad')
      actions.push('opened AutoCAD blueprint view')
    } else if (cmd.includes('2d') || cmd.includes('flat')) {
      c.setViewMode('2d')
      actions.push('switched to 2D view')
    } else if (cmd.includes('3d')) {
      c.setViewMode('3d')
      actions.push('switched to 3D view')
    }

    // 3. Material presets
    if (cmd.includes('chrome') || cmd.includes('metallic') || cmd.includes('metal')) {
      c.setMaterial('chrome')
      actions.push('applied Chrome material')
    } else if (cmd.includes('obsidian') || cmd.includes('black') || cmd.includes('dark')) {
      c.setMaterial('obsidian')
      actions.push('applied Obsidian material')
    } else if (cmd.includes('mint')) {
      c.setMaterial('cyber')
      actions.push('applied Mint material')
    } else if (cmd.includes('lavender')) {
      c.setMaterial('amber')
      actions.push('applied Lavender material')
    } else if (cmd.includes('orchid') || cmd.includes('plasma')) {
      c.setMaterial('plasma')
      actions.push('applied Orchid material')
    }

    // 4. Recolor strokes directly
    const matchedColor = Object.keys(COLOR_MAP).find((k) => cmd.includes(k))
    let updatedStrokes = c.strokes
    let strokesModified = false

    if (matchedColor && updatedStrokes.length > 0 && !cmd.includes('draw ')) {
      updatedStrokes = updatedStrokes.map((s) => ({ ...s, color: COLOR_MAP[matchedColor] }))
      strokesModified = true
      actions.push(`recolored to ${matchedColor}`)
    }

    // 5. Generate shapes on command
    if (cmd.includes('draw ') || cmd.includes('create ') || cmd.includes('make a ')) {
      const col = matchedColor ? COLOR_MAP[matchedColor] : '#b8a4ff'
      if (cmd.includes('heart')) {
        updatedStrokes = makeShapeStrokes('heart', col, c.activeStyle)
        strokesModified = true
        actions.push('drew a 3D heart')
      } else if (cmd.includes('star')) {
        updatedStrokes = makeShapeStrokes('star', col, c.activeStyle)
        strokesModified = true
        actions.push('drew a 3D star')
      } else if (cmd.includes('spiral')) {
        updatedStrokes = makeShapeStrokes('spiral', col, c.activeStyle)
        strokesModified = true
        actions.push('drew a spiral')
      } else if (cmd.includes('infinity')) {
        updatedStrokes = makeShapeStrokes('infinity', col, c.activeStyle)
        strokesModified = true
        actions.push('drew an infinity loop')
      } else if (cmd.includes('cube') || cmd.includes('box')) {
        updatedStrokes = makeShapeStrokes('cube', col, c.activeStyle)
        strokesModified = true
        actions.push('drew a 3D cube wireframe')
      } else if (cmd.includes('letter a') || cmd.endsWith(' a')) {
        updatedStrokes = makeShapeStrokes('letterA', col, c.activeStyle)
        strokesModified = true
        actions.push('drew a solid letter A')
      }
    }

    // 6. Improvise / Enhance / Smooth
    if (
      cmd.includes('improvise') ||
      cmd.includes('improve') ||
      cmd.includes('enhance') ||
      cmd.includes('polish') ||
      cmd.includes('smooth') ||
      cmd.includes('better') ||
      cmd.includes('upgrade')
    ) {
      if (updatedStrokes.length === 0) {
        updatedStrokes = makeShapeStrokes('spiral', '#9ef0df', 'crystal')
        c.setStyle('crystal')
        c.setMaterial('cyber')
        strokesModified = true
        actions.push('generated an improvised glowing crystal spiral since the canvas was empty')
      } else {
        updatedStrokes = updatedStrokes.map((s) => ({
          ...s,
          points: smoothPoints(s.points),
          width: Math.max(11, Math.min(18, Math.round(s.width * 1.15))),
        }))
        c.setDepth(Math.min(2.2, Math.max(1.2, c.depth + 0.25)))
        strokesModified = true
        actions.push('smoothed all strokes, balanced thickness, and boosted 3D depth')
      }
    }

    // 7. Mirror / Symmetry
    if (cmd.includes('mirror') || cmd.includes('symmetr')) {
      if (updatedStrokes.length > 0) {
        const mirrored: StrokePath[] = updatedStrokes.map((s) => ({
          ...s,
          id: `${s.id}_mir_${Date.now()}`,
          points: s.points.map((p) => ({ x: 1 - p.x, y: p.y })),
        }))
        updatedStrokes = [...updatedStrokes, ...mirrored]
        strokesModified = true
        actions.push('mirrored your drawing symmetrically')
      }
    }

    // 8. Thickness / Scale / Depth / Rotate
    if (cmd.includes('thick') || cmd.includes('bold') || cmd.includes('fatter')) {
      updatedStrokes = updatedStrokes.map((s) => ({ ...s, width: Math.min(28, s.width + 4) }))
      strokesModified = true
      actions.push('made strokes bolder')
    } else if (cmd.includes('thin') || cmd.includes('slim')) {
      updatedStrokes = updatedStrokes.map((s) => ({ ...s, width: Math.max(4, s.width - 4) }))
      strokesModified = true
      actions.push('made strokes slimmer')
    }

    if (cmd.includes('bigger') || cmd.includes('larger') || cmd.includes('scale up')) {
      updatedStrokes = updatedStrokes.map((s) => ({
        ...s,
        points: s.points.map((p) => ({
          x: Math.max(0.05, Math.min(0.95, 0.5 + (p.x - 0.5) * 1.2)),
          y: Math.max(0.05, Math.min(0.95, 0.5 + (p.y - 0.5) * 1.2)),
        })),
      }))
      strokesModified = true
      actions.push('scaled up your drawing')
    } else if (cmd.includes('smaller') || cmd.includes('shrink') || cmd.includes('scale down')) {
      updatedStrokes = updatedStrokes.map((s) => ({
        ...s,
        points: s.points.map((p) => ({
          x: 0.5 + (p.x - 0.5) * 0.8,
          y: 0.5 + (p.y - 0.5) * 0.8,
        })),
      }))
      strokesModified = true
      actions.push('scaled down your drawing')
    }

    if (cmd.includes('rotate') || cmd.includes('turn')) {
      updatedStrokes = updatedStrokes.map((s) => ({
        ...s,
        points: s.points.map((p) => ({
          x: Math.max(0.04, Math.min(0.96, 0.5 - (p.y - 0.5))),
          y: Math.max(0.04, Math.min(0.96, 0.5 + (p.x - 0.5))),
        })),
      }))
      strokesModified = true
      actions.push('rotated your drawing 90 degrees')
    }

    if (cmd.includes('deeper') || cmd.includes('more depth') || cmd.includes('extrude')) {
      c.setDepth(Math.min(2.4, Number((c.depth + 0.4).toFixed(1))))
      actions.push('increased 3D depth')
    } else if (cmd.includes('flatter') || cmd.includes('less depth')) {
      c.setDepth(Math.max(0.3, Number((c.depth - 0.4).toFixed(1))))
      actions.push('reduced 3D depth')
    }

    // 9. Clear / Undo / Save / Export
    if (cmd.includes('clear') || cmd.includes('reset canvas') || cmd.includes('erase all')) {
      updatedStrokes = []
      strokesModified = true
      actions.push('cleared the canvas')
    } else if (cmd.includes('undo') && updatedStrokes.length > 0) {
      updatedStrokes = updatedStrokes.slice(0, -1)
      strokesModified = true
      actions.push('undid the last stroke')
    }

    if (cmd.includes('save')) {
      c.saveCreation()
      actions.push('saved to your Work gallery')
    }
    if (cmd.includes('export') || cmd.includes('download glb') || cmd.includes('download 3d')) {
      c.exportGLB()
      actions.push('exported your .GLB 3D model')
    }
    if (cmd.includes('video')) {
      c.exportVideo()
      actions.push('started recording your animated video')
    }

    if (strokesModified) {
      c.setStrokes(updatedStrokes)
    }

    if (actions.length > 0) {
      pushMsg('ai', `Done — I ${actions.join(', ')}. What would you like to try next?`)
    } else {
      pushMsg(
        'ai',
        'I heard you! Try saying: "improvise this", "make it crystal", "mirror it", "make it mint", "show CAD view", "deeper", "draw a heart", or "save".',
      )
    }
  }

  const toggleMic = () => {
    if (listening && recRef.current) {
      recRef.current.stop()
      setListening(false)
      setInterim('')
      return
    }

    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecInstance
      webkitSpeechRecognition?: new () => SpeechRecInstance
    }
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition
    if (!SpeechRec) {
      pushMsg('ai', 'Real-time voice recognition is not supported in this browser — try Chrome/Edge, or type your instruction below.')
      return
    }

    try {
      const rec = new SpeechRec()
      rec.continuous = true
      rec.interimResults = true
      rec.lang = 'en-US'
      rec.onresult = (e: SpeechRecEvent) => {
        let live = ''
        for (let i = 0; i < e.results.length; i++) {
          const res = e.results[i]
          if (res.isFinal) {
            const finalText = res[0]?.transcript?.trim()
            if (finalText) executeCommand(finalText)
          } else {
            live += res[0]?.transcript ?? ''
          }
        }
        setInterim(live)
      }
      rec.onerror = (e) => {
        setListening(false)
        setInterim('')
        if (e?.error === 'not-allowed') {
          pushMsg('ai', 'Microphone permission was denied. Allow mic access in your browser to talk in real time.')
        }
      }
      rec.onend = () => {
        setListening(false)
        setInterim('')
      }
      recRef.current = rec
      rec.start()
      setListening(true)
    } catch {
      pushMsg('ai', 'Could not start microphone. Please check your browser audio permissions.')
    }
  }

  useEffect(() => {
    return () => {
      recRef.current?.stop()
    }
  }, [])

  if (!open) return null

  return (
    <div className="fixed right-4 bottom-4 z-[65] flex h-[430px] w-[calc(100vw-2rem)] max-w-[360px] flex-col overflow-hidden rounded-2xl border border-[#b8a4ff]/35 bg-[#090717]/95 shadow-[0_24px_80px_rgba(0,0,0,0.85)] backdrop-blur-xl">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#0e0b22] px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#b8a4ff]/20 text-[#d8ceff]">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <div className="font-display text-xs font-bold text-white">Futurax AI Agent</div>
            <div className="flex items-center gap-1.5 text-[10px] text-[#9893b0]">
              <span className={`h-1.5 w-1.5 rounded-full ${listening ? 'animate-pulse bg-[#9ef0df]' : 'bg-[#b8a4ff]'}`} />
              {listening ? 'Listening live...' : 'Voice & text ready'}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setSpeakBack((s) => !s)}
            className="rounded-lg p-1.5 text-[#b5b0ca] hover:bg-white/10 hover:text-white"
            title={speakBack ? 'Mute voice reply' : 'Enable voice reply'}
          >
            {speakBack ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>
          <button
            onClick={() => {
              recRef.current?.stop()
              setListening(false)
              onClose()
            }}
            className="rounded-lg p-1.5 text-[#b5b0ca] hover:bg-white/10 hover:text-white"
            aria-label="Close AI agent"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 space-y-2.5 overflow-y-auto px-3.5 py-3 text-xs">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`max-w-[90%] rounded-xl px-3 py-2 leading-relaxed ${
              m.role === 'user'
                ? 'ml-auto bg-[#b8a4ff] font-medium text-[#0a0717]'
                : 'border border-white/[0.08] bg-white/[0.05] text-[#e3dff4]'
            }`}
          >
            {m.text}
          </div>
        ))}
        {interim && (
          <div className="ml-auto max-w-[90%] rounded-xl border border-[#9ef0df]/40 bg-[#9ef0df]/10 px-3 py-2 text-[#9ef0df] italic">
            {interim}…
          </div>
        )}
      </div>

      {/* Quick prompt chips */}
      <div className="flex gap-1.5 overflow-x-auto border-t border-white/[0.06] px-3 py-2">
        {QUICK_PROMPTS.map((qp) => (
          <button
            key={qp}
            onClick={() => executeCommand(qp)}
            className="shrink-0 rounded-full border border-white/12 bg-white/[0.04] px-2.5 py-1 text-[10px] text-[#cfc9e8] transition hover:border-[#b8a4ff]/60 hover:text-white"
          >
            {qp}
          </button>
        ))}
      </div>

      {/* Voice + Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!input.trim()) return
          executeCommand(input)
          setInput('')
        }}
        className="flex items-center gap-2 border-t border-white/[0.08] bg-[#0b081b] p-2.5"
      >
        <button
          type="button"
          onClick={toggleMic}
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition ${
            listening
              ? 'animate-pulse bg-[#9ef0df] text-[#05211d] shadow-[0_0_20px_rgba(158,240,223,0.65)]'
              : 'border border-[#b8a4ff]/40 bg-[#b8a4ff]/15 text-[#dfd6ff] hover:bg-[#b8a4ff]/30'
          }`}
          title={listening ? 'Stop listening' : 'Start real-time voice command'}
        >
          {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
        </button>

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Say or type: improvise, crystal, CAD…"
          className="flex-1 rounded-full border border-white/12 bg-black/50 px-3.5 py-2 text-xs text-white placeholder:text-white/30 focus:border-[#b8a4ff]/60 focus:outline-none"
        />

        <button
          type="submit"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#0a0814] transition hover:bg-[#e5deff]"
          aria-label="Send instruction"
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </form>
    </div>
  )
}
