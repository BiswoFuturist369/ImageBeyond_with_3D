import React, { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { X, Download, Video, Grid3x3, Trash2, Loader2 } from 'lucide-react'
import type { CreationItem, MaterialPreset } from '../types'
import { buildCreationRig } from '../three/buildCreationMesh'
import { downloadBlob, exportObjectToGLB, recordCanvasToWebM } from '../three/exportUtils'

interface CreationInspectorModalProps {
  item: CreationItem
  onClose: () => void
  onDelete?: (id: string) => void
}

const MATERIALS: { id: MaterialPreset; label: string; color: string }[] = [
  { id: 'amber', label: 'Lavender', color: '#b8a4ff' },
  { id: 'cyber', label: 'Mint', color: '#9ef0df' },
  { id: 'obsidian', label: 'Obsidian', color: '#2b2540' },
  { id: 'chrome', label: 'Chrome', color: '#e5e7f5' },
  { id: 'plasma', label: 'Orchid', color: '#e879f9' },
]

export const CreationInspectorModal: React.FC<CreationInspectorModalProps> = ({
  item,
  onClose,
  onDelete,
}) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null)
  const activeGroupRef = useRef<THREE.Group | null>(null)

  const [wireframe, setWireframe] = useState(false)
  const [material, setMaterial] = useState<MaterialPreset>(item.material)
  const [exporting, setExporting] = useState(false)
  const [recordingPct, setRecordingPct] = useState<number | null>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#070514')
    scene.fog = new THREE.FogExp2('#100a24', 0.06)

    const camera = new THREE.PerspectiveCamera(
      45,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      100,
    )
    camera.position.set(0, 1.3, 5.2)

    let renderer: THREE.WebGLRenderer | null = null
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
    } catch (err) {
      console.warn('Inspector WebGL unavailable:', err)
      return
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(container.clientWidth, container.clientHeight)
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    container.appendChild(renderer.domElement)
    rendererRef.current = renderer

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.06

    scene.add(new THREE.AmbientLight('#5e528f', 1.4))
    const key = new THREE.DirectionalLight('#f4f1ff', 2.9)
    key.position.set(5, 8, 6)
    scene.add(key)
    const rim = new THREE.PointLight('#9ef0df', 24, 24)
    rim.position.set(-5, 2, -4)
    scene.add(rim)
    const violet = new THREE.PointLight('#7c5cff', 18, 18)
    violet.position.set(0, -3.5, 3)
    scene.add(violet)

    const grid = new THREE.GridHelper(12, 24, '#5a4999', '#1e1738')
    grid.position.y = -2.1
    scene.add(grid)

    const rig = buildCreationRig({ ...item, material }, wireframe)
    scene.add(rig.group)
    activeGroupRef.current = rig.group

    const onResize = () => {
      if (!container) return
      camera.aspect = container.clientWidth / Math.max(1, container.clientHeight)
      camera.updateProjectionMatrix()
      renderer.setSize(container.clientWidth, container.clientHeight)
    }
    window.addEventListener('resize', onResize)

    let rafId = 0
    const clock = new THREE.Clock()
    const tick = () => {
      rafId = requestAnimationFrame(tick)
      rig.update(clock.getElapsedTime())
      controls.update()
      renderer.render(scene, camera)
    }
    tick()

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', onResize)
      controls.dispose()
      rig.dispose()
      renderer.dispose()
      rendererRef.current = null
      activeGroupRef.current = null
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [item, material, wireframe])

  const handleExportGLB = async () => {
    if (!activeGroupRef.current) return
    setExporting(true)
    try {
      const slug = item.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')
      await exportObjectToGLB(activeGroupRef.current, `futurax-${slug}.glb`)
    } finally {
      setExporting(false)
    }
  }

  const handleRecordVideo = async () => {
    const canvas = rendererRef.current?.domElement
    if (!canvas || recordingPct !== null) return
    setRecordingPct(0)
    try {
      const blob = await recordCanvasToWebM(canvas, 4000, (p) => setRecordingPct(p))
      const slug = item.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')
      downloadBlob(blob, `futurax-${slug}.webm`)
    } finally {
      setRecordingPct(null)
    }
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-3 backdrop-blur-md sm:p-6">
      <div className="relative flex w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#b8a4ff]/25 bg-[#080614] shadow-[0_30px_100px_rgba(0,0,0,0.9)]">
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
          <div>
            <div className="text-[11px] font-medium text-[#b8a4ff]">
              {item.kind === 'preset' ? 'Featured' : item.kind === 'motion' ? 'Motion moment' : 'User creation'} · {item.category}
            </div>
            <h3 className="font-display text-xl font-bold text-white sm:text-2xl">{item.title}</h3>
          </div>
          <button
            onClick={onClose}
            className="rounded-full border border-white/12 bg-white/5 p-2 text-white transition hover:border-[#b8a4ff]/60"
            aria-label="Close inspector"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="relative h-[52vh] min-h-[320px] w-full bg-[#070514]" ref={containerRef}>
          <div className="pointer-events-none absolute top-3 left-4 rounded-full border border-white/10 bg-black/50 px-3 py-1 text-[11px] text-[#cfc8ee]">
            Drag to orbit · Scroll to zoom
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.08] bg-[#0b081b] px-5 py-4">
          <div className="flex flex-wrap items-center gap-2">
            {MATERIALS.map((m) => (
              <button
                key={m.id}
                onClick={() => setMaterial(m.id)}
                className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium transition ${
                  material === m.id
                    ? 'border-[#b8a4ff]/60 bg-[#b8a4ff]/20 text-white'
                    : 'border-white/10 bg-black/35 text-[#9893b0] hover:border-white/25'
                }`}
              >
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: m.color }} />
                {m.label}
              </button>
            ))}
            <button
              onClick={() => setWireframe((w) => !w)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-medium transition ${
                wireframe
                  ? 'border-[#9ef0df]/60 bg-[#9ef0df]/20 text-[#9ef0df]'
                  : 'border-white/10 bg-black/35 text-[#b4aecb] hover:border-white/25'
              }`}
            >
              <Grid3x3 className="h-3.5 w-3.5" />
              Wireframe
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {item.kind !== 'preset' && onDelete && (
              <button
                onClick={() => {
                  onDelete(item.id)
                  onClose()
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/35 bg-rose-500/10 px-3.5 py-2 text-xs font-medium text-rose-300 transition hover:bg-rose-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            )}
            <button
              onClick={handleExportGLB}
              disabled={exporting}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#b8a4ff]/45 bg-[#b8a4ff]/15 px-4 py-2 text-xs font-semibold text-[#dfd6ff] transition hover:bg-[#b8a4ff]/25 disabled:opacity-50"
            >
              {exporting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
              Download .GLB
            </button>
            <button
              onClick={handleRecordVideo}
              disabled={recordingPct !== null}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#9ef0df] px-4 py-2 text-xs font-semibold text-[#06211e] transition hover:brightness-105 disabled:opacity-70"
            >
              {recordingPct !== null ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Recording {Math.round(recordingPct * 100)}%
                </>
              ) : (
                <>
                  <Video className="h-3.5 w-3.5" />
                  Download Video
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
