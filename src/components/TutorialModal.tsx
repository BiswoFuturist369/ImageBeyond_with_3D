import React from 'react'
import { X, Brush, Mic, Compass, Download, Sparkles } from 'lucide-react'

interface TutorialModalProps {
  onClose: () => void
  onStartStudio?: () => void
}

const STEPS = [
  {
    icon: Brush,
    accent: '#b8a4ff',
    title: '1. Draw First, Restyle Anytime',
    desc: 'Sketch any letter, logo, or shape on the left canvas. Tap Solid, Tube, Ribbon, or Crystal anytime AFTER drawing to instantly transform your entire 3D model without redrawing!',
  },
  {
    icon: Compass,
    accent: '#38bdf8',
    title: '2. Switch Views: 3D · 2D · CAD',
    desc: 'Toggle the top-left switcher on the right viewport between Solid 3D orbit view, flat Orthographic 2D front projection, or AutoCAD blueprint view with edge outlines and live W × H × D millimeter dimensions.',
  },
  {
    icon: Mic,
    accent: '#9ef0df',
    title: '3. Futurax AI Voice Agent',
    desc: 'Click "AI Agent" in the Studio header and tap the mic to talk in real time (or type). Try saying "improvise this", "make it crystal", "mirror it", "make it mint", "show CAD view", or "draw a heart". It modifies your sketch live and talks back!',
  },
  {
    icon: Download,
    accent: '#f0abfc',
    title: '4. Resize, Save & Export',
    desc: 'Drag the middle divider bar left or right to expand either panel. Save up to 10 drawings per day into your animated Work gallery, and download anytime as a .GLB 3D model or .WEBM video.',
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
                How to draw, switch 3D/CAD styles &amp; talk to the Futurax AI Agent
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
