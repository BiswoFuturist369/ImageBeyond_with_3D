import React, { useEffect, useRef, useState } from 'react'
import { Camera, CameraOff, Circle, Square, Activity, AlertCircle } from 'lucide-react'
import type { LiveMotionState, MotionFrame } from '../../types'

interface CameraMotionPanelProps {
  onLiveMotion: (state: LiveMotionState) => void
  onRecordComplete: (frames: MotionFrame[]) => void
  disabled?: boolean
}

type DemoMode = 'none' | 'wave' | 'orbit' | 'pulse'

export const CameraMotionPanel: React.FC<CameraMotionPanelProps> = ({
  onLiveMotion,
  onRecordComplete,
  disabled,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null)
  const overlayRef = useRef<HTMLCanvasElement>(null)
  const procCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const prevFrameRef = useRef<Uint8ClampedArray | null>(null)
  const streamRef = useRef<MediaStream | null>(null)

  const [cameraOn, setCameraOn] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [demoMode, setDemoMode] = useState<DemoMode>('wave')
  const [recording, setRecording] = useState(false)
  const [recordElapsed, setRecordElapsed] = useState(0)
  const [hud, setHud] = useState({ energy: 0, left: 0, right: 0, top: 0, bottom: 0 })

  const recordingRef = useRef(false)
  const recordStartRef = useRef(0)
  const framesRef = useRef<MotionFrame[]>([])
  const cameraOnRef = useRef(false)
  const demoModeRef = useRef<DemoMode>('wave')

  useEffect(() => {
    cameraOnRef.current = cameraOn
  }, [cameraOn])
  useEffect(() => {
    demoModeRef.current = demoMode
  }, [demoMode])

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }
    prevFrameRef.current = null
    setCameraOn(false)
  }

  const startCamera = async () => {
    setError(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
      setDemoMode('none')
      setCameraOn(true)
    } catch {
      setError('Camera unavailable or permission denied. Use a Demo Performer below to drive the 3D avatar.')
      setCameraOn(false)
    }
  }

  // Automatically prompt for the device's front camera permission when entering Camera mode
  useEffect(() => {
    startCamera()
    return () => stopCamera()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Real-time optical-motion tracking loop + demo performer fallback
  useEffect(() => {
    if (!procCanvasRef.current) {
      procCanvasRef.current = document.createElement('canvas')
      procCanvasRef.current.width = 96
      procCanvasRef.current.height = 72
    }

    let rafId = 0
    let lastHudUpdate = 0
    const startClock = performance.now()

    const loop = (now: number) => {
      rafId = requestAnimationFrame(loop)
      const t = (now - startClock) / 1000
      const overlay = overlayRef.current
      const octx = overlay?.getContext('2d')

      let state: LiveMotionState = {
        cx: 0,
        cy: 0,
        spread: 0.3,
        energy: 0.1,
        left: 0.1,
        right: 0.1,
        top: 0.1,
        bottom: 0.1,
        active: false,
      }

      if (cameraOnRef.current && videoRef.current && videoRef.current.readyState >= 2) {
        const proc = procCanvasRef.current!
        const pctx = proc.getContext('2d', { willReadFrequently: true })!
        const pw = proc.width
        const ph = proc.height

        // Mirror horizontally so movement matches user
        pctx.save()
        pctx.scale(-1, 1)
        pctx.drawImage(videoRef.current, -pw, 0, pw, ph)
        pctx.restore()

        const data = pctx.getImageData(0, 0, pw, ph).data
        const prev = prevFrameRef.current

        let sumDiff = 0
        let sumX = 0
        let sumY = 0
        let leftSum = 0
        let rightSum = 0
        let topSum = 0
        let bottomSum = 0
        let minX = pw
        let maxX = 0

        if (prev && prev.length === data.length) {
          for (let y = 0; y < ph; y++) {
            for (let x = 0; x < pw; x++) {
              const i = (y * pw + x) * 4
              const d =
                Math.abs(data[i] - prev[i]) +
                Math.abs(data[i + 1] - prev[i + 1]) +
                Math.abs(data[i + 2] - prev[i + 2])
              if (d > 52) {
                const w = d / 765
                sumDiff += w
                sumX += x * w
                sumY += y * w
                if (x < pw / 2) leftSum += w
                else rightSum += w
                if (y < ph / 2) topSum += w
                else bottomSum += w
                if (x < minX) minX = x
                if (x > maxX) maxX = x
              }
            }
          }
        }
        prevFrameRef.current = new Uint8ClampedArray(data)

        const norm = pw * ph * 0.045
        const energy = Math.min(1, sumDiff / norm)
        const cx = sumDiff > 0.1 ? (sumX / sumDiff / pw) * 2 - 1 : 0
        const cy = sumDiff > 0.1 ? (sumY / sumDiff / ph) * 2 - 1 : 0
        const spread = sumDiff > 0.1 && maxX > minX ? Math.min(1, (maxX - minX) / pw) : 0.2

        state = {
          cx,
          cy,
          spread,
          energy,
          left: Math.min(1, leftSum / (norm * 0.55)),
          right: Math.min(1, rightSum / (norm * 0.55)),
          top: Math.min(1, topSum / (norm * 0.55)),
          bottom: Math.min(1, bottomSum / (norm * 0.55)),
          active: true,
        }
      } else if (demoModeRef.current !== 'none') {
        const m = demoModeRef.current
        if (m === 'wave') {
          state = {
            cx: Math.sin(t * 1.4) * 0.35,
            cy: Math.sin(t * 2.2) * 0.15,
            spread: 0.55 + Math.sin(t * 1.8) * 0.2,
            energy: 0.65,
            left: 0.5 + Math.sin(t * 2.8) * 0.45,
            right: 0.5 + Math.sin(t * 2.8 + Math.PI) * 0.45,
            top: 0.6 + Math.sin(t * 1.9) * 0.3,
            bottom: 0.35 + Math.cos(t * 2.1) * 0.2,
            active: true,
          }
        } else if (m === 'orbit') {
          state = {
            cx: Math.cos(t * 1.8) * 0.65,
            cy: Math.sin(t * 1.8) * 0.35,
            spread: 0.72,
            energy: 0.78,
            left: 0.5 + Math.cos(t * 1.8) * 0.4,
            right: 0.5 - Math.cos(t * 1.8) * 0.4,
            top: 0.5 - Math.sin(t * 1.8) * 0.4,
            bottom: 0.5 + Math.sin(t * 1.8) * 0.4,
            active: true,
          }
        } else {
          const p = Math.abs(Math.sin(t * 2.6))
          state = {
            cx: Math.sin(t * 0.9) * 0.2,
            cy: -p * 0.28,
            spread: 0.3 + p * 0.65,
            energy: 0.3 + p * 0.7,
            left: 0.25 + p * 0.75,
            right: 0.25 + p * 0.75,
            top: 0.25 + p * 0.75,
            bottom: 0.2 + p * 0.65,
            active: true,
          }
        }
      }

      onLiveMotion(state)

      // Record frame if active
      if (recordingRef.current) {
        const elapsed = now - recordStartRef.current
        framesRef.current.push({
          t: elapsed,
          cx: state.cx,
          cy: state.cy,
          spread: state.spread,
          energy: state.energy,
          left: state.left,
          right: state.right,
          top: state.top,
          bottom: state.bottom,
        })
        if (elapsed >= 6000) {
          finishRecording()
        } else if (now - lastHudUpdate > 90) {
          setRecordElapsed(elapsed)
        }
      }

      // Draw HUD overlay reticle
      if (overlay && octx) {
        const w = overlay.width
        const h = overlay.height
        octx.clearRect(0, 0, w, h)
        const px = (state.cx * 0.5 + 0.5) * w
        const py = (state.cy * 0.5 + 0.5) * h
        const r = 24 + state.spread * 48

        octx.strokeStyle = recordingRef.current ? '#ff2e88' : '#2de2e6'
        octx.lineWidth = 2
        octx.beginPath()
        octx.arc(px, py, r, 0, Math.PI * 2)
        octx.stroke()

        octx.beginPath()
        octx.moveTo(px - r - 12, py)
        octx.lineTo(px + r + 12, py)
        octx.moveTo(px, py - r - 12)
        octx.lineTo(px, py + r + 12)
        octx.strokeStyle = 'rgba(255, 107, 26, 0.7)'
        octx.lineWidth = 1.2
        octx.stroke()
      }

      if (now - lastHudUpdate > 110) {
        lastHudUpdate = now
        setHud({
          energy: Math.round(state.energy * 100),
          left: Math.round(state.left * 100),
          right: Math.round(state.right * 100),
          top: Math.round(state.top * 100),
          bottom: Math.round(state.bottom * 100),
        })
      }
    }

    rafId = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(rafId)
  }, [])

  const finishRecording = () => {
    recordingRef.current = false
    setRecording(false)
    setRecordElapsed(0)
    const captured = [...framesRef.current]
    framesRef.current = []
    if (captured.length > 4) {
      onRecordComplete(captured)
    }
  }

  const toggleRecording = () => {
    if (disabled) return
    if (recording) {
      finishRecording()
    } else {
      framesRef.current = []
      recordStartRef.current = performance.now()
      recordingRef.current = true
      setRecording(true)
    }
  }

  return (
    <div className="flex h-full flex-col bg-[#080507]">
      {/* Camera Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0d090b] px-3 py-2">
        <div className="flex items-center gap-2">
          {cameraOn ? (
            <button
              onClick={stopCamera}
              className="inline-flex items-center gap-1.5 rounded-full border border-red-500/50 bg-red-500/15 px-3 py-1.5 font-mono-tech text-[10px] font-bold tracking-[0.14em] text-red-300 uppercase hover:bg-red-500/25"
            >
              <CameraOff className="h-3.5 w-3.5" />
              Stop Cam
            </button>
          ) : (
            <button
              onClick={startCamera}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#2de2e6]/60 bg-[#2de2e6]/15 px-3 py-1.5 font-mono-tech text-[10px] font-bold tracking-[0.14em] text-[#2de2e6] uppercase hover:bg-[#2de2e6]/25"
            >
              <Camera className="h-3.5 w-3.5" />
              Open Front Camera
            </button>
          )}
        </div>

        <button
          onClick={toggleRecording}
          disabled={disabled}
          className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono-tech text-[10px] font-bold tracking-[0.14em] uppercase transition disabled:opacity-40 ${
            recording
              ? 'animate-pulse bg-[#ff2e88] text-white shadow-[0_0_20px_rgba(255,46,136,0.7)]'
              : 'border border-[#ff6b1a]/60 bg-[#ff6b1a]/20 text-[#ffb380] hover:bg-[#ff6b1a]/35'
          }`}
        >
          {recording ? (
            <>
              <Square className="h-3 w-3 fill-current" />
              Stop ({(recordElapsed / 1000).toFixed(1)}s)
            </>
          ) : (
            <>
              <Circle className="h-3 w-3 fill-[#ff6b1a]" />
              Record Motion Moment
            </>
          )}
        </button>
      </div>

      {/* Demo performer selector */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-white/10 bg-black/45 px-3 py-1.5 font-mono-tech text-[9px] uppercase">
        <span className="mr-1 text-[#9b8e85]">Demo Performer:</span>
        {(['wave', 'orbit', 'pulse'] as DemoMode[]).map((m) => (
          <button
            key={m}
            onClick={() => {
              if (cameraOn) stopCamera()
              setDemoMode(m)
            }}
            className={`rounded border px-2 py-0.5 tracking-[0.14em] transition ${
              !cameraOn && demoMode === m
                ? 'border-[#2de2e6] bg-[#2de2e6]/20 text-[#2de2e6]'
                : 'border-white/10 bg-white/5 text-[#b7aba2] hover:border-white/30'
            }`}
          >
            {m}
          </button>
        ))}
      </div>

      {/* Viewport */}
      <div className="relative flex-1 overflow-hidden bg-[#060406]">
        <video
          ref={videoRef}
          playsInline
          muted
          className={`h-full w-full -scale-x-100 object-cover ${cameraOn ? 'opacity-85' : 'hidden'}`}
        />

        {!cameraOn && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[radial-gradient(circle_at_center,#1d0d08_0%,#060406_70%)] p-6 text-center">
            <Activity className="mb-3 h-10 w-10 text-[#2de2e6]" />
            <div className="font-display text-sm font-bold tracking-wider text-white uppercase">
              {demoMode !== 'none' ? `Simulating: ${demoMode} Motion` : 'Camera Standby'}
            </div>
            <p className="mt-1.5 max-w-xs font-mono-tech text-[10px] leading-relaxed text-[#a89b91]">
              Tap &ldquo;Open Front Camera&rdquo; to control the animated 3D avatar live with your
              own body movement.
            </p>
            {error && (
              <div className="mt-4 inline-flex max-w-xs items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-left text-[11px] text-amber-200">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>
        )}

        <canvas
          ref={overlayRef}
          width={640}
          height={480}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
        />

        {/* Telemetry energy bars */}
        <div className="pointer-events-none absolute inset-x-3 bottom-3 rounded-xl border border-white/10 bg-black/65 p-2.5 backdrop-blur-md">
          <div className="grid grid-cols-5 gap-2 font-mono-tech text-[9px] uppercase">
            {[
              { label: 'Energy', val: hud.energy, color: '#ff6b1a' },
              { label: 'Left', val: hud.left, color: '#2de2e6' },
              { label: 'Right', val: hud.right, color: '#2de2e6' },
              { label: 'High', val: hud.top, color: '#ff2e88' },
              { label: 'Low', val: hud.bottom, color: '#ffa13b' },
            ].map((bar) => (
              <div key={bar.label}>
                <div className="mb-1 flex justify-between text-[#b9aba0]">
                  <span>{bar.label}</span>
                  <span className="text-white">{bar.val}</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full transition-all duration-100"
                    style={{ width: `${bar.val}%`, backgroundColor: bar.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
