import React, { useEffect, useRef, useState } from 'react'
import {
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
  Sparkles,
  X,
  Loader2,
  GripHorizontal,
} from 'lucide-react'
import type { MaterialPreset, Point2D, StrokePath, StrokeStyle, ViewMode } from '../../types'

interface Message {
  id: string
  role: 'user' | 'ai'
  text: string
  error?: boolean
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
  resultIndex: number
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

interface GeminiActions {
  style?: StrokeStyle | null
  material?: MaterialPreset | null
  viewMode?: ViewMode | null
  depth?: number | null
  color?: string | null
  improvise?: boolean | null
  mirror?: boolean | null
  scale?: number | null
  rotateDeg?: number | null
  widthDelta?: number | null
  clear?: boolean | null
  undo?: boolean | null
  save?: boolean | null
  exportGLB?: boolean | null
  exportVideo?: boolean | null
  replaceStrokes?: boolean | null
  drawStrokes?: Array<{
    color?: string
    width?: number
    style?: StrokeStyle
    points: Array<{ x: number; y: number }>
  }> | null
}

interface GeminiPayload {
  reply: string
  actions?: GeminiActions
}

const DEFAULT_MODEL = 'gemini-2.5-flash'
const PANEL_W = 380
const PANEL_H = 460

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

function getEnvKey(): string {
  try {
    return (import.meta.env.VITE_GEMINI_API_KEY as string | undefined)?.trim() ?? ''
  } catch {
    return ''
  }
}

function buildSystemPrompt(c: AgentContext): string {
  return `You are Futurax AI, a smart, friendly, real-time voice-and-text 3D CAD & drawing assistant inside the Futurax 3D studio (created by BiswoFuturist369).

Current Studio State:
- Existing strokes count: ${c.strokes.length}
- Current 3D geometry style: "${c.activeStyle}" (options: "solid", "tube", "ribbon", "crystal")
- Current material: "${c.material}" (options: "amber" [Lavender], "cyber" [Mint], "obsidian" [Dark], "chrome" [Metal], "plasma" [Orchid])
- Current extrusion depth: ${c.depth} (range 0.3 to 2.4)
- Current view mode: "${c.viewMode}" (options: "3d", "2d", "cad")

You MUST respond with STRICT JSON matching this exact schema (no markdown fences, no extra text outside JSON):
{
  "reply": "Short, natural, helpful conversational reply (1-3 sentences, suitable to be spoken aloud).",
  "actions": {
    "style": "solid" | "tube" | "ribbon" | "crystal" | null,
    "material": "amber" | "cyber" | "obsidian" | "chrome" | "plasma" | null,
    "viewMode": "3d" | "2d" | "cad" | null,
    "depth": number | null,
    "color": "#rrggbb" | null,
    "improvise": boolean | null,
    "mirror": boolean | null,
    "scale": number | null,
    "rotateDeg": number | null,
    "widthDelta": number | null,
    "clear": boolean | null,
    "undo": boolean | null,
    "save": boolean | null,
    "exportGLB": boolean | null,
    "exportVideo": boolean | null,
    "replaceStrokes": boolean | null,
    "drawStrokes": [
      {
        "color": "#b8a4ff",
        "width": 12,
        "style": "solid",
        "points": [{"x": 0.3, "y": 0.7}, {"x": 0.5, "y": 0.2}]
      }
    ] | null
  }
}

Rules:
- Answer ANY general question, greeting, or conversation naturally in "reply" with empty/null actions.
- When the user asks to draw a shape, object, icon, or letter (e.g. heart, rocket, house, sword, star, cube, crown, face, letter A, logo), generate clean, recognizable, well-proportioned polylines in "drawStrokes" with normalized coordinates x and y strictly in [0.1, 0.9] (y=0 is top, y=1 is bottom). Set "replaceStrokes": true unless they explicitly ask to "add".
- When the user asks to improvise/enhance/polish/smooth, set "improvise": true (and optionally tune material/depth/style for aesthetics).
- Only include non-null actions that the user actually asked for or that genuinely improve the result.
- Keep "reply" crisp, warm, and ready to speak aloud.`
}

function parseGeminiJson(rawText: string): GeminiPayload {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim()
  try {
    const parsed = JSON.parse(cleaned) as GeminiPayload
    if (typeof parsed.reply === 'string') return parsed
  } catch {
    // Fallback if model returned plain text
  }
  return { reply: rawText.trim() || 'Done!' }
}

const QUICK_PROMPTS = [
  'Draw a rocket',
  'Improvise this',
  'Make it crystal',
  'Mirror it',
  'Show CAD view',
  'Draw a crown',
]

function clampPos(x: number, y: number, w: number, h: number) {
  const maxX = Math.max(8, window.innerWidth - w - 8)
  const maxY = Math.max(8, window.innerHeight - h - 8)
  return {
    x: Math.max(8, Math.min(maxX, x)),
    y: Math.max(8, Math.min(maxY, y)),
  }
}

export const VoiceAIAgent: React.FC<VoiceAIAgentProps> = ({ open, onClose, ctx }) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'ai',
      text: 'Hi! I am Futurax AI. Drag my header bar to move me anywhere. Tap the mic to talk live or type anything — I can chat, draw 3D objects, switch CAD view, and improvise your sketch!',
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [listening, setListening] = useState(false)
  const [interim, setInterim] = useState('')
  const [speakBack, setSpeakBack] = useState(true)

  // Movable panel position (initialized bottom-right)
  const [pos, setPos] = useState<{ x: number; y: number }>(() => {
    if (typeof window === 'undefined') return { x: 24, y: 120 }
    const pw = Math.min(PANEL_W, window.innerWidth - 32)
    return clampPos(window.innerWidth - pw - 20, window.innerHeight - PANEL_H - 20, pw, PANEL_H)
  })
  const dragOffsetRef = useRef<{ dx: number; dy: number } | null>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  const recRef = useRef<SpeechRecInstance | null>(null)
  const ctxRef = useRef(ctx)
  const speakRef = useRef(speakBack)
  const messagesRef = useRef(messages)
  const scrollRef = useRef<HTMLDivElement>(null)
  const sendingRef = useRef(false)

  useEffect(() => {
    ctxRef.current = ctx
  }, [ctx])
  useEffect(() => {
    speakRef.current = speakBack
  }, [speakBack])
  useEffect(() => {
    messagesRef.current = messages
  }, [messages])

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
  }, [messages, interim, loading])

  // Keep panel inside viewport on window resize
  useEffect(() => {
    const onResize = () => {
      const rect = panelRef.current?.getBoundingClientRect()
      const pw = rect?.width ?? Math.min(PANEL_W, window.innerWidth - 32)
      const ph = rect?.height ?? PANEL_H
      setPos((p) => clampPos(p.x, p.y, pw, ph))
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const handleDragStart = (e: React.PointerEvent<HTMLDivElement>) => {
    // Do not start drag when clicking buttons inside the header
    if ((e.target as HTMLElement).closest('button')) return
    dragOffsetRef.current = {
      dx: e.clientX - pos.x,
      dy: e.clientY - pos.y,
    }
    e.currentTarget.setPointerCapture(e.pointerId)
    document.body.style.userSelect = 'none'
  }

  const handleDragMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragOffsetRef.current) return
    const rect = panelRef.current?.getBoundingClientRect()
    const pw = rect?.width ?? Math.min(PANEL_W, window.innerWidth - 32)
    const ph = rect?.height ?? PANEL_H
    setPos(clampPos(e.clientX - dragOffsetRef.current.dx, e.clientY - dragOffsetRef.current.dy, pw, ph))
  }

  const handleDragEnd = () => {
    dragOffsetRef.current = null
    document.body.style.userSelect = ''
  }

  const speak = (text: string) => {
    if (!speakRef.current || typeof window === 'undefined' || !('speechSynthesis' in window)) return
    try {
      window.speechSynthesis.cancel()
      const utter = new SpeechSynthesisUtterance(text)
      utter.rate = 1.03
      utter.pitch = 1.0
      window.speechSynthesis.speak(utter)
    } catch {
      // ignore speech errors
    }
  }

  const pushMsg = (role: 'user' | 'ai', text: string, error = false) => {
    setMessages((prev) => [
      ...prev.slice(-30),
      { id: `${Date.now()}_${Math.random()}`, role, text, error },
    ])
    if (role === 'ai' && !error) speak(text)
  }

  const applyActions = (actions?: GeminiActions) => {
    if (!actions) return
    const c = ctxRef.current

    if (actions.style && ['solid', 'tube', 'ribbon', 'crystal'].includes(actions.style)) {
      c.setStyle(actions.style)
    }
    if (
      actions.material &&
      ['amber', 'cyber', 'obsidian', 'chrome', 'plasma'].includes(actions.material)
    ) {
      c.setMaterial(actions.material)
    }
    if (actions.viewMode && ['3d', '2d', 'cad'].includes(actions.viewMode)) {
      c.setViewMode(actions.viewMode)
    }
    if (typeof actions.depth === 'number' && Number.isFinite(actions.depth)) {
      c.setDepth(Math.max(0.3, Math.min(2.4, Number(actions.depth.toFixed(1)))))
    }

    let nextStrokes = [...c.strokes]
    let modified = false

    if (actions.clear) {
      nextStrokes = []
      modified = true
    }
    if (actions.undo && nextStrokes.length > 0) {
      nextStrokes = nextStrokes.slice(0, -1)
      modified = true
    }

    if (Array.isArray(actions.drawStrokes) && actions.drawStrokes.length > 0) {
      const built: StrokePath[] = actions.drawStrokes
        .filter((s) => Array.isArray(s.points) && s.points.length >= 2)
        .map((s, idx) => ({
          id: `gem_${Date.now()}_${idx}`,
          color: typeof s.color === 'string' && s.color.startsWith('#') ? s.color : '#b8a4ff',
          width: typeof s.width === 'number' ? Math.max(4, Math.min(28, s.width)) : 12,
          style:
            s.style && ['solid', 'tube', 'ribbon', 'crystal'].includes(s.style)
              ? s.style
              : actions.style ?? c.activeStyle,
          points: s.points.map((p) => ({
            x: Math.max(0.02, Math.min(0.98, Number(p.x) || 0.5)),
            y: Math.max(0.02, Math.min(0.98, Number(p.y) || 0.5)),
          })),
        }))
      if (built.length > 0) {
        nextStrokes = actions.replaceStrokes ? built : [...nextStrokes, ...built]
        modified = true
      }
    }

    if (typeof actions.color === 'string' && actions.color.startsWith('#') && nextStrokes.length > 0) {
      nextStrokes = nextStrokes.map((s) => ({ ...s, color: actions.color! }))
      modified = true
    }

    if (actions.improvise && nextStrokes.length > 0) {
      nextStrokes = nextStrokes.map((s) => ({
        ...s,
        points: smoothPoints(s.points),
        width: Math.max(10, Math.min(20, Math.round(s.width * 1.1))),
      }))
      modified = true
    }

    if (actions.mirror && nextStrokes.length > 0) {
      const mirrored: StrokePath[] = nextStrokes.map((s) => ({
        ...s,
        id: `${s.id}_mir_${Date.now()}`,
        points: s.points.map((p) => ({ x: 1 - p.x, y: p.y })),
      }))
      nextStrokes = [...nextStrokes, ...mirrored]
      modified = true
    }

    if (typeof actions.widthDelta === 'number' && actions.widthDelta !== 0 && nextStrokes.length > 0) {
      nextStrokes = nextStrokes.map((s) => ({
        ...s,
        width: Math.max(4, Math.min(28, s.width + actions.widthDelta!)),
      }))
      modified = true
    }

    if (typeof actions.scale === 'number' && actions.scale > 0.2 && actions.scale < 3 && actions.scale !== 1 && nextStrokes.length > 0) {
      nextStrokes = nextStrokes.map((s) => ({
        ...s,
        points: s.points.map((p) => ({
          x: Math.max(0.03, Math.min(0.97, 0.5 + (p.x - 0.5) * actions.scale!)),
          y: Math.max(0.03, Math.min(0.97, 0.5 + (p.y - 0.5) * actions.scale!)),
        })),
      }))
      modified = true
    }

    if (typeof actions.rotateDeg === 'number' && actions.rotateDeg !== 0 && nextStrokes.length > 0) {
      const rad = (actions.rotateDeg * Math.PI) / 180
      const cos = Math.cos(rad)
      const sin = Math.sin(rad)
      nextStrokes = nextStrokes.map((s) => ({
        ...s,
        points: s.points.map((p) => {
          const dx = p.x - 0.5
          const dy = p.y - 0.5
          return {
            x: Math.max(0.03, Math.min(0.97, 0.5 + dx * cos - dy * sin)),
            y: Math.max(0.03, Math.min(0.97, 0.5 + dx * sin + dy * cos)),
          }
        }),
      }))
      modified = true
    }

    if (modified) c.setStrokes(nextStrokes)

    if (actions.save) c.saveCreation()
    if (actions.exportGLB) c.exportGLB()
    if (actions.exportVideo) c.exportVideo()
  }

  const sendToGemini = async (raw: string) => {
    const text = raw.trim()
    if (!text || sendingRef.current) return

    const activeKey = getEnvKey()
    if (!activeKey) {
      pushMsg('user', text)
      pushMsg('ai', 'AI service is currently unavailable. Please try again later.', true)
      return
    }

    sendingRef.current = true
    setLoading(true)
    pushMsg('user', text)

    const historyContents = messagesRef.current
      .filter((m) => m.id !== 'welcome' && !m.error)
      .slice(-10)
      .map((m) => ({
        role: m.role === 'user' ? 'user' : 'model',
        parts: [{ text: m.text }],
      }))

    const body = {
      systemInstruction: {
        parts: [{ text: buildSystemPrompt(ctxRef.current) }],
      },
      contents: [
        ...historyContents,
        { role: 'user', parts: [{ text }] },
      ],
      generationConfig: {
        temperature: 0.7,
        responseMimeType: 'application/json',
      },
    }

    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${DEFAULT_MODEL}:generateContent?key=${encodeURIComponent(activeKey)}`
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as { error?: { message?: string } }
        const msg = errData?.error?.message || `Service error (HTTP ${res.status})`
        pushMsg('ai', msg, true)
        return
      }

      const data = (await res.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> }
        }>
      }

      const rawReply = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? ''
      if (!rawReply) {
        pushMsg('ai', 'I could not generate a response. Please try rephrasing.', true)
        return
      }

      const parsed = parseGeminiJson(rawReply)
      applyActions(parsed.actions)
      pushMsg('ai', parsed.reply)
    } catch {
      pushMsg('ai', 'Network error — please check your internet connection and try again.', true)
    } finally {
      sendingRef.current = false
      setLoading(false)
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
      pushMsg('ai', 'Voice recognition is not supported in this browser — use Chrome/Edge or type below.', true)
      return
    }

    try {
      const rec = new SpeechRec()
      rec.continuous = true
      rec.interimResults = true
      rec.lang = 'en-US'
      rec.onresult = (e: SpeechRecEvent) => {
        let live = ''
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const res = e.results[i]
          if (res.isFinal) {
            const finalText = res[0]?.transcript?.trim()
            if (finalText) sendToGemini(finalText)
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
          pushMsg('ai', 'Microphone permission denied. Allow mic access in your browser to talk live.', true)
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
      pushMsg('ai', 'Could not start microphone. Please check your browser audio permissions.', true)
    }
  }

  useEffect(() => {
    return () => {
      recRef.current?.stop()
    }
  }, [])

  if (!open) return null

  return (
    <div
      ref={panelRef}
      style={{ left: `${pos.x}px`, top: `${pos.y}px` }}
      className="fixed z-[65] flex h-[460px] w-[calc(100vw-2rem)] max-w-[380px] flex-col overflow-hidden rounded-2xl border border-[#b8a4ff]/35 bg-[#090717]/95 shadow-[0_24px_80px_rgba(0,0,0,0.88)] backdrop-blur-xl"
    >
      {/* Draggable Header Bar */}
      <div
        onPointerDown={handleDragStart}
        onPointerMove={handleDragMove}
        onPointerUp={handleDragEnd}
        onPointerCancel={handleDragEnd}
        className="flex cursor-grab items-center justify-between border-b border-white/[0.08] bg-[#0e0b22] px-3.5 py-3 touch-none active:cursor-grabbing"
        title="Drag to move anywhere"
      >
        <div className="flex items-center gap-2">
          <GripHorizontal className="h-4 w-4 text-[#8d87a8]" />
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#b8a4ff]/20 text-[#d8ceff]">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <div className="font-display text-xs font-bold text-white">Futurax AI</div>
            <div className="flex items-center gap-1.5 text-[10px] text-[#9893b0]">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  loading
                    ? 'animate-ping bg-[#b8a4ff]'
                    : listening
                      ? 'animate-pulse bg-[#9ef0df]'
                      : 'bg-[#9ef0df]'
                }`}
              />
              {loading ? 'Thinking…' : listening ? 'Listening live…' : 'Voice & text ready'}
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
            className={`max-w-[90%] rounded-xl px-3 py-2 leading-relaxed whitespace-pre-wrap ${
              m.role === 'user'
                ? 'ml-auto bg-[#b8a4ff] font-medium text-[#0a0717]'
                : m.error
                  ? 'border border-rose-500/40 bg-rose-950/50 text-rose-200'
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
        {loading && (
          <div className="inline-flex items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.05] px-3 py-2 text-[#cfc9e8]">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#b8a4ff]" />
            Thinking…
          </div>
        )}
      </div>

      {/* Quick prompt chips */}
      <div className="flex gap-1.5 overflow-x-auto border-t border-white/[0.06] px-3 py-2">
        {QUICK_PROMPTS.map((qp) => (
          <button
            key={qp}
            disabled={loading}
            onClick={() => sendToGemini(qp)}
            className="shrink-0 rounded-full border border-white/12 bg-white/[0.04] px-2.5 py-1 text-[10px] text-[#cfc9e8] transition hover:border-[#b8a4ff]/60 hover:text-white disabled:opacity-40"
          >
            {qp}
          </button>
        ))}
      </div>

      {/* Voice + Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!input.trim() || loading) return
          const text = input
          setInput('')
          sendToGemini(text)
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
          placeholder="Ask or give 3D instructions…"
          className="flex-1 rounded-full border border-white/12 bg-black/50 px-3.5 py-2 text-xs text-white placeholder:text-white/30 focus:border-[#b8a4ff]/60 focus:outline-none"
        />

        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#0a0814] transition hover:bg-[#e5deff] disabled:opacity-40"
          aria-label="Send message"
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </form>
    </div>
  )
}
