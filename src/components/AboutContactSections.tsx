import React, { useEffect, useRef, useState } from 'react'
import { Cpu, Camera, Download, ShieldCheck, Send, CheckCircle2, Mail, MapPin } from 'lucide-react'

/** Minimal rotating dotted particle globe inspired by the 2nd reference image */
const DottedGlobeCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // Fibonacci sphere points (optimized count for smooth 60fps)
    const count = 720
    const pts: { x: number; y: number; z: number }[] = []
    const goldenAngle = Math.PI * (3 - Math.sqrt(5))
    for (let i = 0; i < count; i++) {
      const y = 1 - (i / (count - 1)) * 2
      const r = Math.sqrt(1 - y * y)
      const theta = goldenAngle * i
      pts.push({
        x: Math.cos(theta) * r,
        y,
        z: Math.sin(theta) * r,
      })
    }

    let visible = false
    const obs = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting
      },
      { threshold: 0.02 },
    )
    obs.observe(canvas)

    let rafId = 0
    let angle = 0

    const draw = () => {
      rafId = requestAnimationFrame(draw)
      if (!visible || document.hidden) return
      angle += 0.0028
      const w = canvas.width
      const h = canvas.height
      ctx.clearRect(0, 0, w, h)

      const cx = w / 2
      const cy = h * 0.92
      const radius = Math.min(w * 0.42, h * 0.78)

      // Outer subtle rim arc
      ctx.beginPath()
      ctx.arc(cx, cy, radius * 1.03, Math.PI, Math.PI * 2)
      ctx.strokeStyle = 'rgba(184, 164, 255, 0.14)'
      ctx.lineWidth = 1.2
      ctx.stroke()

      const cosA = Math.cos(angle)
      const sinA = Math.sin(angle)
      const tilt = 0.28
      const cosT = Math.cos(tilt)
      const sinT = Math.sin(tilt)

      for (let i = 0; i < pts.length; i++) {
        const p = pts[i]
        const rx = p.x * cosA - p.z * sinA
        const rz = p.x * sinA + p.z * cosA
        const ry = p.y * cosT - rz * sinT
        const tz = p.y * sinT + rz * cosT

        if (ry > 0.22) continue // only upper hemisphere visible above horizon
        const sx = cx + rx * radius
        const sy = cy + ry * radius
        if (sy > h + 8) continue

        const depth = (tz + 1) * 0.5
        const alpha = Math.max(0.05, Math.min(0.85, depth * 0.85 * (1 - Math.max(0, (sy - h * 0.65) / (h * 0.35)))))
        const size = 0.7 + depth * 1.15
        ctx.fillStyle = i % 19 === 0 ? `rgba(158,240,223,${alpha})` : `rgba(218,212,245,${alpha})`
        ctx.beginPath()
        ctx.arc(sx, sy, size, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    draw()
    return () => {
      cancelAnimationFrame(rafId)
      obs.disconnect()
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      width={1100}
      height={460}
      className="pointer-events-none mx-auto -mt-12 block w-full max-w-5xl opacity-90 sm:-mt-20"
      aria-hidden="true"
    />
  )
}

export const AboutContactSections: React.FC = () => {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [sent, setSent] = useState(false)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !email.trim() || !message.trim()) return
    setSent(true)
    setName('')
    setEmail('')
    setMessage('')
  }

  const features = [
    {
      icon: Cpu,
      title: 'Live Draw-to-3D',
      desc: 'Every stroke on the left panel extrudes instantaneously into sculpted 3D tubes, ribbons, or crystalline geometry on the right.',
    },
    {
      icon: Camera,
      title: 'Front-Camera Motion',
      desc: 'Open your webcam to animate a sleek 3D avatar with your own movement — or explore instantly with built-in demo motion modes.',
    },
    {
      icon: Download,
      title: 'GLB & Video Export',
      desc: 'Download portable .GLB 3D models or record smooth animated .WEBM showcase videos straight from the live viewport.',
    },
    {
      icon: ShieldCheck,
      title: '10 Daily Creations',
      desc: 'Create up to 10 drawings or motion moments each day, saved and animated right inside your personal Work gallery.',
    },
  ]

  return (
    <>
      {/* ABOUT SECTION — clean neo-grotesque typography + dotted globe arc */}
      <section
        id="about"
        className="relative z-10 overflow-hidden border-t border-white/[0.06] bg-[#04030b]/90 pt-24 pb-0 backdrop-blur-md lg:pt-32"
      >
        <div className="mx-auto max-w-5xl px-4 text-center sm:px-6">
          <div className="futurax-pill mb-6">About</div>
          <h2 className="font-display mx-auto max-w-3xl text-3xl leading-[1.08] font-bold text-[#f4f3fb] sm:text-5xl md:text-6xl">
            We&apos;re building a new way
            <br className="hidden sm:block" /> to shape ideas in 3D
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-[#9893b0] sm:text-base">
            Our mission is to turn quick sketches and human movement into expressive 3D worlds
            — instantly, effortlessly, right in your browser.
          </p>

          <div className="mt-8">
            <a
              href="#contact"
              className="inline-flex items-center rounded-lg border border-white/[0.14] bg-white/[0.04] px-5 py-2.5 text-xs font-medium text-[#e7e4f5] transition hover:border-[#b8a4ff]/50 hover:bg-white/[0.08]"
            >
              Get in touch
            </a>
          </div>

          <div className="mt-14 grid grid-cols-1 gap-4 text-left sm:grid-cols-2 lg:grid-cols-4">
            {features.map((f) => {
              const Icon = f.icon
              return (
                <div
                  key={f.title}
                  className="rounded-2xl border border-white/[0.08] bg-[#0b0918]/75 p-5 backdrop-blur-md transition hover:border-[#b8a4ff]/35"
                >
                  <div className="mb-3.5 flex h-9 w-9 items-center justify-center rounded-xl border border-[#b8a4ff]/25 bg-[#b8a4ff]/10 text-[#c9bcff]">
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                  <h3 className="font-display text-base font-semibold text-white">{f.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#9690b0]">{f.desc}</p>
                </div>
              )
            })}
          </div>
        </div>

        {/* Subtle dotted hemisphere globe */}
        <DottedGlobeCanvas />
      </section>

      {/* CONTACT SECTION */}
      <section id="contact" className="relative z-10 mx-auto max-w-6xl px-4 py-24 sm:px-6 lg:py-28">
        <div className="grid grid-cols-1 gap-10 rounded-3xl border border-white/[0.09] bg-[#090716]/85 p-6 backdrop-blur-xl sm:p-10 lg:grid-cols-12 lg:p-12">
          <div className="lg:col-span-5">
            <div className="futurax-pill mb-5">Contact</div>
            <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
              Say hello to <span className="text-[#b8a4ff]">Futurax</span>
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#9893b0]">
              Have an idea for a custom 3D experience, collaboration, or feedback? Send us a note
              and our team will get back to you.
            </p>

            <div className="mt-8 space-y-3.5 text-sm text-[#cfcae5]">
              <a
                href="mailto:biswo3690@gmail.com"
                className="flex items-center gap-3 transition hover:text-white"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-[#b8a4ff]">
                  <Mail className="h-4 w-4" />
                </span>
                <span>biswo3690@gmail.com</span>
              </a>
              <a
                href="https://x.com/futurax369"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 transition hover:text-white"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-sm font-bold text-[#9ef0df]">
                  𝕏
                </span>
                <span>x.com/futurax369</span>
              </a>
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-[#9ef0df]">
                  <MapPin className="h-4 w-4" />
                </span>
                <span>BiswoFuturist369 · Worldwide</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            {sent ? (
              <div className="flex h-full min-h-[260px] flex-col items-center justify-center rounded-2xl border border-[#9ef0df]/30 bg-[#9ef0df]/[0.07] p-8 text-center">
                <CheckCircle2 className="mb-3 h-11 w-11 text-[#9ef0df]" />
                <h3 className="font-display text-xl font-semibold text-white">Message sent</h3>
                <p className="mt-2 max-w-sm text-sm text-[#b9d9d3]">
                  Thanks for reaching out to Futurax. We&apos;ll reply soon.
                </p>
                <button
                  onClick={() => setSent(false)}
                  className="mt-6 rounded-full border border-white/15 bg-white/5 px-5 py-2 text-xs font-medium text-white hover:border-[#9ef0df]/50"
                >
                  Send another message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#a9a3c2]">
                      Name
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex Mercer"
                      className="w-full rounded-xl border border-white/[0.1] bg-black/45 px-4 py-3 text-sm text-white placeholder:text-white/25 focus:border-[#b8a4ff]/60 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#a9a3c2]">
                      Email
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="biswo3690@gmail.com"
                      className="w-full rounded-xl border border-white/[0.1] bg-black/45 px-4 py-3 text-sm text-white placeholder:text-white/25 focus:border-[#b8a4ff]/60 focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-[#a9a3c2]">
                    Message
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell us what you'd love to create in 3D..."
                    className="w-full rounded-xl border border-white/[0.1] bg-black/45 px-4 py-3 text-sm text-white placeholder:text-white/25 focus:border-[#b8a4ff]/60 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#0a0814] transition hover:bg-[#e5deff]"
                >
                  <Send className="h-4 w-4" />
                  Send message
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="relative z-10 border-t border-white/[0.06] bg-[#04030a]/90 px-4 py-10 text-center">
        <div className="font-display text-2xl font-bold tracking-[0.22em] text-white sm:text-3xl">
          FURURAX
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-4 text-xs text-[#8f89aa]">
          <a href="mailto:biswo3690@gmail.com" className="transition hover:text-white">
            biswo3690@gmail.com
          </a>
          <span className="text-white/20">·</span>
          <a
            href="https://x.com/futurax369"
            target="_blank"
            rel="noopener noreferrer"
            className="transition hover:text-[#9ef0df]"
          >
            𝕏 @futurax369
          </a>
          <span className="text-white/20">·</span>
          <span>Created by BiswoFuturist369</span>
        </div>
        <div className="mt-3 text-[11px] text-[#6d6785]">
          © {new Date().getFullYear()} FURURAX. All rights reserved.
        </div>
      </footer>
    </>
  )
}
