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

const MODEL_CHAIN = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-3.8-flash']
const PANEL_W = 380
const PANEL_H = 460

/** Instant local fallback if all Gemini models are temporarily overloaded (503/429) */
function runLocalFallback(raw: string, style: StrokeStyle): GeminiPayload | null {
  const cmd = raw.toLowerCase()
  const actions: GeminiActions = {}
  const notes: string[] = []

  if (cmd.includes('tree')) {
    actions.replaceStrokes = true
    actions.drawStrokes = [
      // Trunk
      { color: '#a16207', width: 14, style: 'solid', points: [{ x: 0.5, y: 0.84 }, { x: 0.5, y: 0.52 }] },
      // Branches
      { color: '#a16207', width: 9, style: 'solid', points: [{ x: 0.5, y: 0.62 }, { x: 0.38, y: 0.48 }] },
      { color: '#a16207', width: 9, style: 'solid', points: [{ x: 0.5, y: 0.6 }, { x: 0.62, y: 0.46 }] },
      // Layered pine/canopy tiers
      { color: '#34d399', width: 14, style, points: [{ x: 0.28, y: 0.54 }, { x: 0.5, y: 0.34 }, { x: 0.72, y: 0.54 }, { x: 0.28, y: 0.54 }] },
      { color: '#6ee7b7', width: 13, style, points: [{ x: 0.33, y: 0.42 }, { x: 0.5, y: 0.22 }, { x: 0.67, y: 0.42 }, { x: 0.33, y: 0.42 }] },
      { color: '#9ef0df', width: 12, style, points: [{ x: 0.39, y: 0.31 }, { x: 0.5, y: 0.14 }, { x: 0.61, y: 0.31 }, { x: 0.39, y: 0.31 }] },
    ]
    notes.push('drew a solid 3D layered tree')
  } else if (cmd.includes('rocket')) {
    actions.replaceStrokes = true
    actions.drawStrokes = [
      { color: '#b8a4ff', width: 12, style, points: [{ x: 0.42, y: 0.72 }, { x: 0.42, y: 0.38 }, { x: 0.5, y: 0.18 }, { x: 0.58, y: 0.38 }, { x: 0.58, y: 0.72 }, { x: 0.42, y: 0.72 }] },
      { color: '#9ef0df', width: 11, style, points: [{ x: 0.42, y: 0.56 }, { x: 0.31, y: 0.74 }, { x: 0.42, y: 0.68 }] },
      { color: '#9ef0df', width: 11, style, points: [{ x: 0.58, y: 0.56 }, { x: 0.69, y: 0.74 }, { x: 0.58, y: 0.68 }] },
      { color: '#ff782e', width: 10, style, points: [{ x: 0.45, y: 0.73 }, { x: 0.5, y: 0.86 }, { x: 0.55, y: 0.73 }] },
    ]
    notes.push('drew a sleek 3D rocket')
  } else if (cmd.includes('house')) {
    actions.replaceStrokes = true
    actions.drawStrokes = [
      { color: '#b8a4ff', width: 12, style, points: [{ x: 0.3, y: 0.48 }, { x: 0.5, y: 0.24 }, { x: 0.7, y: 0.48 }] },
      { color: '#9ef0df', width: 12, style, points: [{ x: 0.33, y: 0.48 }, { x: 0.33, y: 0.78 }, { x: 0.67, y: 0.78 }, { x: 0.67, y: 0.48 }] },
      { color: '#f0abfc', width: 10, style, points: [{ x: 0.45, y: 0.78 }, { x: 0.45, y: 0.6 }, { x: 0.55, y: 0.6 }, { x: 0.55, y: 0.78 }] },
    ]
    notes.push('drew a solid 3D house')
  } else if (cmd.includes('crown')) {
    actions.replaceStrokes = true
    actions.drawStrokes = [
      { color: '#fbbf24', width: 13, style, points: [{ x: 0.25, y: 0.72 }, { x: 0.22, y: 0.38 }, { x: 0.38, y: 0.54 }, { x: 0.5, y: 0.26 }, { x: 0.62, y: 0.54 }, { x: 0.78, y: 0.38 }, { x: 0.75, y: 0.72 }, { x: 0.25, y: 0.72 }] },
    ]
    notes.push('drew a solid 3D crown')
  } else if (cmd.includes('heart')) {
    const pts: Array<{ x: number; y: number }> = []
    for (let i = 0; i <= 48; i++) {
      const a = (i / 48) * Math.PI * 2
      const x = 16 * Math.pow(Math.sin(a), 3)
      const y = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)
      pts.push({ x: 0.5 + x * 0.017, y: 0.5 - y * 0.019 })
    }
    actions.replaceStrokes = true
    actions.drawStrokes = [{ color: '#f472b6', width: 13, style, points: pts }]
    notes.push('drew a solid 3D heart')
  } else if (cmd.includes('star')) {
    const pts: Array<{ x: number; y: number }> = []
    for (let i = 0; i <= 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2
      const r = i % 2 === 0 ? 0.32 : 0.14
      pts.push({ x: 0.5 + Math.cos(a) * r, y: 0.5 + Math.sin(a) * r })
    }
    actions.replaceStrokes = true
    actions.drawStrokes = [{ color: '#fde047', width: 12, style, points: pts }]
    notes.push('drew a 3D star')
  }

  if (cmd.includes('crystal')) { actions.style = 'crystal'; notes.push('switched to Crystal') }
  else if (cmd.includes('ribbon')) { actions.style = 'ribbon'; notes.push('switched to Ribbon') }
  else if (cmd.includes('tube')) { actions.style = 'tube'; notes.push('switched to Tube') }
  else if (cmd.includes('solid')) { actions.style = 'solid'; notes.push('switched to Solid') }

  if (cmd.includes('cad') || cmd.includes('autocad')) { actions.viewMode = 'cad'; notes.push('switched to AutoCAD view') }
  else if (cmd.includes('2d')) { actions.viewMode = '2d'; notes.push('switched to 2D view') }
  else if (cmd.includes('3d')) { actions.viewMode = '3d'; notes.push('switched to 3D view') }

  if (cmd.includes('improvise') || cmd.includes('smooth') || cmd.includes('enhance')) {
    actions.improvise = true
    notes.push('smoothed and enhanced your drawing')
  }
  if (cmd.includes('mirror') || cmd.includes('symmetry')) {
    actions.mirror = true
    notes.push('mirrored your drawing')
  }
  if (cmd.includes('clear')) {
    actions.clear = true
    notes.push('cleared the canvas')
  }
  if (cmd.includes('undo')) {
    actions.undo = true
    notes.push('undid the last stroke')
  }

  if (notes.length === 0) return null
  return { reply: `Done — I ${notes.join(', ')}!`, actions }
}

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
      let lastErr = ''

      // 1. Production path: call secure Vercel serverless proxy (/api/gemini) so API key stays hidden server-side
      let proxyHandled = false
      try {
        const proxyRes = await fetch('/api/gemini', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        })
        if (proxyRes.ok) {
          const data = (await proxyRes.json()) as {
            candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>
          }
          const rawReply = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? ''
          if (rawReply) {
            const parsed = parseGeminiJson(rawReply)
            applyActions(parsed.actions)
            pushMsg('ai', parsed.reply)
            return
          }
          proxyHandled = true
        } else if (proxyRes.status !== 404 && proxyRes.status !== 405) {
          const errData = (await proxyRes.json().catch(() => ({}))) as { error?: { message?: string } }
          lastErr = errData?.error?.message || `HTTP ${proxyRes.status}`
          proxyHandled = true
        }
      } catch {
        // Ignore and try local dev env fallback if available
      }

      // 2. Local dev fallback (only when /api/gemini is absent and local VITE_GEMINI_API_KEY exists)
      const localKey = getEnvKey()
      if (!proxyHandled && localKey) {
        for (const candidateModel of MODEL_CHAIN) {
          const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${candidateModel}:generateContent?key=${encodeURIComponent(localKey)}`
          const res = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
          })

          if (!res.ok) {
            const errData = (await res.json().catch(() => ({}))) as { error?: { message?: string } }
            lastErr = errData?.error?.message || `HTTP ${res.status}`
            if (res.status === 429 || res.status === 503 || res.status === 500 || res.status === 404) {
              continue
            }
            break
          }

          const data = (await res.json()) as {
            candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>
          }
          const rawReply = data?.candidates?.[0]?.content?.parts?.[0]?.text ?? ''
          if (!rawReply) {
            lastErr = 'Empty model response'
            continue
          }

          const parsed = parseGeminiJson(rawReply)
          applyActions(parsed.actions)
          pushMsg('ai', parsed.reply)
          return
        }
      }

      // 3. Seamless local command/shape fallback during traffic spikes
      const local = runLocalFallback(text, ctxRef.current.activeStyle)
      if (local) {
        applyActions(local.actions)
        pushMsg('ai', local.reply)
        return
      }

      pushMsg('ai', lastErr || 'AI servers are briefly busy — please try again in a moment.', true)
    } catch {
      const local = runLocalFallback(text, ctxRef.current.activeStyle)
      if (local) {
        applyActions(local.actions)
        pushMsg('ai', local.reply)
      } else {
        pushMsg('ai', 'Network error — please check your internet connection and try again.', true)
      }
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
