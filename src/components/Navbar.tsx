import React from 'react'
import { ArrowUpRight, Menu, X } from 'lucide-react'
import type { DailyQuota } from '../types'

interface NavbarProps {
  quota: DailyQuota
  onOpenStudio: () => void
  onNavigateSection: (id: string) => void
  onOpenTutorial: () => void
}

export const Navbar: React.FC<NavbarProps> = ({
  quota,
  onOpenStudio,
  onNavigateSection,
  onOpenTutorial,
}) => {
  const [menuOpen, setMenuOpen] = React.useState(false)

  const links = [
    { id: 'home', label: 'Home' },
    { id: 'work', label: 'Work' },
    { id: 'about', label: 'About' },
    { id: 'contact', label: 'Contact' },
  ]

  const handleNav = (id: string) => {
    setMenuOpen(false)
    onNavigateSection(id)
  }

  return (
    <header className="fixed top-0 left-0 right-0 z-50 border-b border-white/[0.06] bg-[#060410]/70 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6">
        {/* Brand */}
        <button
          onClick={() => handleNav('home')}
          className="group flex items-center gap-2.5 text-left"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#b8a4ff]/35 bg-[#b8a4ff]/10 font-display text-sm font-bold text-[#dfd6ff] transition group-hover:border-[#b8a4ff]/70">
            F
          </span>
          <div className="leading-none">
            <div className="font-display text-base font-bold tracking-[-0.04em] text-white">
              Futura<span className="text-[#b8a4ff]">x</span>
            </div>
            <div className="mt-0.5 text-[9px] font-medium tracking-[0.18em] text-[#8d87a8] uppercase">
              Creative 3D Studio
            </div>
          </div>
        </button>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-8 md:flex">
          {links.map((l) => (
            <button
              key={l.id}
              onClick={() => handleNav(l.id)}
              className="text-[13px] font-medium text-[#b5b0ca] transition hover:text-white"
            >
              {l.label}
            </button>
          ))}
          <button
            onClick={onOpenTutorial}
            className="text-[13px] font-medium text-[#b5b0ca] transition hover:text-white"
          >
            Tutorial
          </button>
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-3">
          <div
            className="hidden items-center gap-2 rounded-full border border-white/[0.09] bg-[#100d20]/80 px-3 py-1.5 text-[11px] font-medium text-[#cfc9e6] sm:flex"
            title="Daily creations used today"
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                quota.count >= quota.limit
                  ? 'bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.9)]'
                  : 'bg-[#9ef0df] shadow-[0_0_8px_rgba(158,240,223,0.9)]'
              }`}
            />
            <span>
              {quota.count}/{quota.limit} today
            </span>
          </div>

          <button
            onClick={onOpenStudio}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#b8a4ff]/35 bg-white px-4 py-1.5 text-[13px] font-semibold text-[#0a0814] transition hover:bg-[#e7e0ff]"
          >
            Let&apos;s fly
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>

          <button
            className="rounded-lg border border-white/10 p-2 text-[#e8e5f5] md:hidden"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Toggle menu"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav */}
      {menuOpen && (
        <div className="border-t border-white/[0.08] bg-[#070512]/95 px-6 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            {links.map((l) => (
              <button
                key={l.id}
                onClick={() => handleNav(l.id)}
                className="py-1.5 text-left text-sm font-medium text-[#d8d3ec] hover:text-white"
              >
                {l.label}
              </button>
            ))}
            <div className="mt-2 flex items-center gap-2 border-t border-white/10 pt-3 text-xs text-[#9b95b5]">
              <span>Daily limit:</span>
              <span className="font-medium text-[#9ef0df]">
                {quota.count}/{quota.limit}
              </span>
            </div>
          </div>
        </div>
      )}
    </header>
  )
}
