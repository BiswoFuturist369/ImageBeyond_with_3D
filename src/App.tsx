import { useState } from 'react'
import { ArrowUpRight, ChevronDown } from 'lucide-react'
import { Navbar } from './components/Navbar'
import { HeroScene3D } from './components/HeroScene3D'
import { CosmicVideoReel } from './components/CosmicVideoReel'
import { WorkSection } from './components/WorkSection'
import { AboutContactSections } from './components/AboutContactSections'
import { StudioPage } from './components/StudioPage'
import { TutorialModal } from './components/TutorialModal'
import { INITIAL_PRESETS } from './data/presets'
import {
  deleteUserCreation,
  getDailyQuota,
  incrementDailyQuota,
  loadUserCreations,
  saveUserCreation,
} from './store/useForgeStore'
import type { CreationItem, DailyQuota } from './types'

export function App() {
  const [view, setView] = useState<'home' | 'studio'>('home')
  const [showTutorial, setShowTutorial] = useState(false)
  const [quota, setQuota] = useState<DailyQuota>(() => getDailyQuota())
  const [userCreations, setUserCreations] = useState<CreationItem[]>(() => loadUserCreations())

  const handleOpenStudio = () => {
    setQuota(getDailyQuota())
    setView('studio')
    window.scrollTo({ top: 0 })
  }

  const handleBackHome = () => {
    setQuota(getDailyQuota())
    setView('home')
    window.scrollTo({ top: 0 })
  }

  const handleNavigateSection = (id: string) => {
    if (view !== 'home') {
      setView('home')
      window.setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
      }, 60)
      return
    }
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
  }

  const handleSaveCreation = (item: CreationItem): boolean => {
    const current = getDailyQuota()
    if (current.count >= current.limit) {
      setQuota(current)
      return false
    }
    const updatedCreations = saveUserCreation(item)
    const updatedQuota = incrementDailyQuota()
    setUserCreations(updatedCreations)
    setQuota(updatedQuota)
    return true
  }

  const handleDeleteCreation = (id: string) => {
    const updated = deleteUserCreation(id)
    setUserCreations(updated)
  }

  if (view === 'studio') {
    return (
      <StudioPage
        quota={quota}
        onBackHome={handleBackHome}
        onSaveCreation={handleSaveCreation}
      />
    )
  }

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#05040d] text-[#f4f3fb]">
      {/* Persistent Midnight Indigo 3D World */}
      <HeroScene3D />

      {/* Navigation */}
      <Navbar
        quota={quota}
        onOpenStudio={handleOpenStudio}
        onNavigateSection={handleNavigateSection}
        onOpenTutorial={() => setShowTutorial(true)}
      />

      {/* HERO SECTION */}
      <main
        id="home"
        className="relative z-10 flex min-h-screen flex-col items-center justify-center px-4 pt-28 pb-16 text-center sm:px-6"
      >
        <div className="futurax-pill mb-7">
          <span className="h-1.5 w-1.5 rounded-full bg-[#9ef0df]" />
          Futurax · Real-Time 3D, CAD &amp; Voice AI Studio
        </div>

        {/* Clean, bold neo-grotesque floating 3D title */}
        <h1 className="hero-3d-text font-display max-w-4xl text-4xl leading-[1.03] font-bold text-[#f7f6fc] sm:text-6xl md:text-7xl lg:text-[5.25rem]">
          Bring your imagination
          <br />
          <span className="bg-gradient-to-r from-[#d8ceff] via-white to-[#a5f3e2] bg-clip-text text-transparent">
            into reality
          </span>
        </h1>

        <p className="mt-6 max-w-xl text-sm leading-relaxed text-[#a6a0bf] sm:text-base md:text-lg">
          Draw anything on the left, talk to the Futurax AI agent, and view it live in solid 3D,
          2D, or AutoCAD mode on the right. Export models and videos anytime.
        </p>

        {/* FLOATING "LET'S FLY" BUTTON */}
        <div className="float-slow mt-10 flex flex-col items-center">
          <button
            onClick={handleOpenStudio}
            className="btn-fly-glow group inline-flex items-center gap-2.5 rounded-full border border-white/25 bg-white px-8 py-3.5 text-sm font-semibold text-[#0a0814] transition duration-300 hover:scale-105 hover:bg-[#ebe5ff]"
          >
            Let&apos;s fly
            <ArrowUpRight className="h-4 w-4 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </button>
          <div className="mt-3 text-xs text-[#8f89aa]">
            {quota.limit - quota.count} of {quota.limit} creations remaining today
          </div>
        </div>

        {/* ANIMATED COSMIC VIDEO REEL */}
        <div className="mt-14 w-full max-w-4xl">
          <CosmicVideoReel />
        </div>

        {/* Scroll cue */}
        <button
          onClick={() => handleNavigateSection('work')}
          className="mt-12 inline-flex flex-col items-center gap-1 text-xs font-medium text-[#8d87a8] transition hover:text-white"
        >
          <span>Explore 10 floating 3D works</span>
          <ChevronDown className="h-4 w-4 animate-bounce text-[#b8a4ff]" />
        </button>
      </main>

      {/* WORK SECTION — 10 Floating Animated 3D Designs + User Vault */}
      <WorkSection
        presets={INITIAL_PRESETS}
        userCreations={userCreations}
        onDeleteCreation={handleDeleteCreation}
        onOpenStudio={handleOpenStudio}
      />

      {/* ABOUT & CONTACT SECTIONS */}
      <AboutContactSections />

      {showTutorial && (
        <TutorialModal
          onClose={() => setShowTutorial(false)}
          onStartStudio={handleOpenStudio}
        />
      )}
    </div>
  )
}

export default App
