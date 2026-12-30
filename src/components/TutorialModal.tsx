import React from 'react'
import { X, Brush, Camera, Compass, Download, Sparkles } from 'lucide-react'

interface TutorialModalProps {
  onClose: () => void
  onStartStudio?: () => void
}

const STEPS = [
  {
    icon: Brush,
    accent: '#b8a4ff',
    title: '1. Draw Mode — Solid 3D Extrusion',
    desc: 'Pick a color and choose Solid (default beveled 3D), Tube, Ribbon, or Crystal on the left canvas. Sketch any letter, logo, or shape and watch it build solidly on the right in real time. Try the quick "A", "Spiral", or "∞" buttons too.',
  },
  {
    icon: Compass,
    accent: '#38bdf8',
    title: '2. Switch Views: 3D · 2D · CAD',
    desc: 'In the top-left of the right viewport, toggle between Solid 3D orbit view, flat Orthographic 2D front projection, or AutoCAD blueprint view with crisp edge outlines and live W × H × D millimeter dimensions.',
  },
  {
    icon: Camera,
    accent: '#9ef0df',
    title: '3. Front-Camera Motion Capture',
    desc: 'Tap "Camera" in the Studio header. Your browser will ask for front-camera permission — once allowed, move your hands or body and watch the 3D avatar mirror your energy live. Hit "Record Motion Moment" to save the animated clip. No camera? Use the built-in Demo Performer presets.',
  },
  {
    icon: Download,
    accent: '#f0abfc',
    title: '4. Resize, Save & Download',
    desc: 'Drag the middle divider bar left or right to expand either panel. You can save up to 10 drawings or motion moments per day into your animated Work gallery, and export anytime as a .GLB 3D model or .WEBM video.',
  },
]

export const TutorialModal: React.FC<TutorialModalProps> = ({ onClose, onStartStudio }) => {
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
      <div className="relative w-full max-w-2xl overflow-hidden rounded-2xl border border-[#b8a4ff]/30 bg-[#090717] shadow-[0_30px_100px_rgba(0,0,0,0.9)]">
        <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#b8a4ff]/35 bg-[#b8a4ff]/15 text-[#d7ccff]">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <h2 className="font-display text-lg font-bold text-white">Quick Tutorial</h2>
              <p className="text-xs text-[#9893b0]">
                How to draw, use CAD view &amp; capture live motion in Futurax
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-full border border-white/12 bg-white/5 p-2 text-white hover:border-[#b8a4ff]/60"
            aria-label="Close tutorial"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2">
          {STEPS.map((step) => {
            const Icon = step.icon
            return (
              <div
                key={step.title}
                className="rounded-xl border border-white/[0.08] bg-[#0e0b20]/80 p-4"
              >
                <div
                  className="mb-2.5 flex h-8 w-8 items-center justify-center rounded-lg border"
                  style={{
                    borderColor: step.accent + '44',
                    backgroundColor: step.accent + '18',
                    color: step.accent,
                  }}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <h3 className="font-display text-sm font-semibold text-white">{step.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#9f99b8]">{step.desc}</p>
              </div>
            )
          })}
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-white/[0.08] bg-[#0b081b] px-6 py-3.5">
          <button
            onClick={onClose}
            className="rounded-full border border-white/12 px-4 py-2 text-xs font-medium text-[#d5d0eb] hover:border-white/30"
          >
            Got it
          </button>
          {onStartStudio && (
            <button
              onClick={() => {
                onClose()
                onStartStudio()
              }}
              className="rounded-full bg-white px-5 py-2 text-xs font-semibold text-[#0a0814] hover:bg-[#e7e0ff]"
            >
              Open Studio
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
