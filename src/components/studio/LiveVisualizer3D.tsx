import React, { useEffect, useImperativeHandle, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RotateCw, Grid3x3, Box, Square, Compass } from 'lucide-react'
import type { LiveMotionState, MaterialPreset, MotionFrame, StrokePath, ViewMode } from '../../types'
import {
  buildDrawingRig,
  buildMotionAvatarRig,
  type AnimatedRig,
} from '../../three/buildCreationMesh'
import { exportObjectToGLB, recordCanvasToWebM } from '../../three/exportUtils'

export interface LiveVisualizerHandle {
  exportGLB: (filename: string) => Promise<void>
  recordVideo: (durationMs: number, onProgress?: (p: number) => void) => Promise<Blob>
}

interface LiveVisualizer3DProps {
  mode: 'draw' | 'camera'
  strokes: StrokePath[]
  recordedFrames?: MotionFrame[]
  liveMotionRef: React.MutableRefObject<LiveMotionState>
  material: MaterialPreset
  depth: number
}

export const LiveVisualizer3D = React.forwardRef<LiveVisualizerHandle, LiveVisualizer3DProps>(
  ({ mode, strokes, recordedFrames, liveMotionRef, material, depth }, ref) => {
    const containerRef = useRef<HTMLDivElement>(null)
    const sceneRef = useRef<THREE.Scene | null>(null)
    const rendererRef = useRef<THREE.WebGLRenderer | null>(null)
    const perspCamRef = useRef<THREE.PerspectiveCamera | null>(null)
    const orthoCamRef = useRef<THREE.OrthographicCamera | null>(null)
    const controlsRef = useRef<OrbitControls | null>(null)
    const gridRef = useRef<THREE.GridHelper | null>(null)
    const cadExtrasRef = useRef<THREE.Group | null>(null)
    const bboxHelperRef = useRef<THREE.BoxHelper | null>(null)
    const rigRef = useRef<AnimatedRig | null>(null)
    const autoRotateRef = useRef(false)
    const viewModeRef = useRef<ViewMode>('3d')

    const [viewMode, setViewMode] = useState<ViewMode>('3d')
    const [autoRotate, setAutoRotate] = useState(false)
    const [wireframe, setWireframe] = useState(false)
    const [dims, setDims] = useState<{ w: string; h: string; d: string } | null>(null)

    useEffect(() => {
      autoRotateRef.current = autoRotate
    }, [autoRotate])

    useEffect(() => {
      viewModeRef.current = viewMode
    }, [viewMode])

    useImperativeHandle(ref, () => ({
      exportGLB: async (filename: string) => {
        if (!rigRef.current) throw new Error('No 3D mesh active')
        await exportObjectToGLB(rigRef.current.group, filename)
      },
      recordVideo: async (durationMs: number, onProgress?: (p: number) => void) => {
        const canvas = rendererRef.current?.domElement
        if (!canvas) throw new Error('3D canvas unavailable')
        return recordCanvasToWebM(canvas, durationMs, onProgress)
      },
    }))

    // Initialize Three.js scene once
    useEffect(() => {
      const container = containerRef.current
      if (!container) return

      const scene = new THREE.Scene()
      scene.background = new THREE.Color('#070514')
      scene.fog = new THREE.FogExp2('#100a26', 0.045)
      sceneRef.current = scene

      const w = Math.max(1, container.clientWidth)
      const h = Math.max(1, container.clientHeight)
      const aspect = w / h

      const perspCam = new THREE.PerspectiveCamera(44, aspect, 0.1, 100)
      perspCam.position.set(0.9, 0.7, 5.6)
      perspCamRef.current = perspCam

      const frustum = 4.6
      const orthoCam = new THREE.OrthographicCamera(
        (-frustum * aspect) / 2,
        (frustum * aspect) / 2,
        frustum / 2,
        -frustum / 2,
        0.1,
        100,
      )
      orthoCam.position.set(0, 0, 10)
      orthoCam.lookAt(0, 0, 0)
      orthoCamRef.current = orthoCam

      let renderer: THREE.WebGLRenderer | null = null
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
      } catch (err) {
        console.warn('LiveVisualizer3D WebGL unavailable:', err)
        return
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75))
      renderer.setSize(w, h)
      renderer.toneMapping = THREE.ACESFilmicToneMapping
      renderer.toneMappingExposure = 1.15
      container.appendChild(renderer.domElement)
      rendererRef.current = renderer

      const controls = new OrbitControls(perspCam, renderer.domElement)
      controls.enableDamping = true
      controls.dampingFactor = 0.07
      controls.autoRotate = false
      controls.autoRotateSpeed = 1.1
      controlsRef.current = controls

      scene.add(new THREE.AmbientLight('#7a70a8', 1.45))
      const key = new THREE.DirectionalLight('#ffffff', 2.8)
      key.position.set(4, 7, 8)
      scene.add(key)
      const fill = new THREE.DirectionalLight('#c4b5fd', 1.4)
      fill.position.set(-6, -2, 6)
      scene.add(fill)
      const rim = new THREE.PointLight('#9ef0df', 22, 26)
      rim.position.set(-4, 3, -5)
      scene.add(rim)

      // Standard studio floor grid
      const grid = new THREE.GridHelper(16, 32, '#5a4999', '#1e1738')
      grid.position.y = -2.2
      scene.add(grid)
      gridRef.current = grid

      // AutoCAD blueprint extras (hidden unless viewMode === 'cad')
      const cadExtras = new THREE.Group()
      cadExtras.visible = false
      const cadWallMajor = new THREE.GridHelper(12, 12, '#38bdf8', '#16354d')
      cadWallMajor.rotation.x = Math.PI / 2
      cadWallMajor.position.z = -1.2
      const cadFloor = new THREE.GridHelper(14, 28, '#22d3ee', '#12293d')
      cadFloor.position.y = -2.2
      const axes = new THREE.AxesHelper(2.2)
      axes.position.set(-2.6, -1.8, 0)
      cadExtras.add(cadWallMajor, cadFloor, axes)
      scene.add(cadExtras)
      cadExtrasRef.current = cadExtras

      const obs = new ResizeObserver(() => {
        if (!container || !renderer) return
        const nw = Math.max(1, container.clientWidth)
        const nh = Math.max(1, container.clientHeight)
        const na = nw / nh
        perspCam.aspect = na
        perspCam.updateProjectionMatrix()
        orthoCam.left = (-frustum * na) / 2
        orthoCam.right = (frustum * na) / 2
        orthoCam.top = frustum / 2
        orthoCam.bottom = -frustum / 2
        orthoCam.updateProjectionMatrix()
        renderer.setSize(nw, nh)
      })
      obs.observe(container)

      let rafId = 0
      const clock = new THREE.Clock()
      const animate = () => {
        if (!renderer) return
        rafId = requestAnimationFrame(animate)
        const t = clock.getElapsedTime()
        const activeView = viewModeRef.current
        if (activeView === '2d') {
          renderer.render(scene, orthoCam)
        } else {
          controls.autoRotate = autoRotateRef.current
          controls.update()
          rigRef.current?.update(t, mode === 'camera' ? liveMotionRef.current : undefined)
          if (bboxHelperRef.current) bboxHelperRef.current.update()
          renderer.render(scene, perspCam)
        }
      }
      animate()

      return () => {
        cancelAnimationFrame(rafId)
        obs.disconnect()
        controls.dispose()
        rigRef.current?.dispose()
        renderer?.dispose()
        sceneRef.current = null
        rendererRef.current = null
        if (renderer && renderer.domElement.parentElement === container) {
          container.removeChild(renderer.domElement)
        }
      }
    }, [mode])

    // Update scene theme when switching 3D / 2D / AutoCAD
    useEffect(() => {
      const scene = sceneRef.current
      const grid = gridRef.current
      const cadExtras = cadExtrasRef.current
      const perspCam = perspCamRef.current
      const controls = controlsRef.current
      if (!scene) return

      if (viewMode === 'cad') {
        scene.background = new THREE.Color('#09131f')
        scene.fog = new THREE.FogExp2('#09131f', 0.025)
        if (grid) grid.visible = false
        if (cadExtras) cadExtras.visible = true
        if (perspCam && controls) {
          perspCam.position.set(2.4, 1.9, 5.2)
          controls.target.set(0, 0, 0)
          controls.update()
        }
      } else if (viewMode === '2d') {
        scene.background = new THREE.Color('#070513')
        scene.fog = null
        if (grid) grid.visible = false
        if (cadExtras) cadExtras.visible = true
      } else {
        scene.background = new THREE.Color('#070514')
        scene.fog = new THREE.FogExp2('#100a26', 0.045)
        if (grid) grid.visible = true
        if (cadExtras) cadExtras.visible = false
      }
    }, [viewMode])

    // Rebuild 3D geometry live whenever strokes/mode/material/depth/wireframe/viewMode change
    useEffect(() => {
      const scene = sceneRef.current
      if (!scene) return

      if (rigRef.current) {
        scene.remove(rigRef.current.group)
        rigRef.current.dispose()
        rigRef.current = null
      }
      if (bboxHelperRef.current) {
        scene.remove(bboxHelperRef.current)
        bboxHelperRef.current.dispose()
        bboxHelperRef.current = null
      }

      const isCad = viewMode === 'cad'
      const nextRig =
        mode === 'camera'
          ? buildMotionAvatarRig(material, recordedFrames, wireframe || (isCad && false))
          : buildDrawingRig(strokes, material, depth, wireframe, isCad)

      scene.add(nextRig.group)
      rigRef.current = nextRig

      // Compute CAD bounding-box measurements
      const box = new THREE.Box3().setFromObject(nextRig.group)
      if (!box.isEmpty()) {
        const size = new THREE.Vector3()
        box.getSize(size)
        setDims({
          w: (size.x * 25).toFixed(1),
          h: (size.y * 25).toFixed(1),
          d: (size.z * 25).toFixed(1),
        })
        if (isCad) {
          const helper = new THREE.BoxHelper(nextRig.group, 0x38bdf8)
          scene.add(helper)
          bboxHelperRef.current = helper
        }
      } else {
        setDims(null)
      }
    }, [mode, strokes, recordedFrames, material, depth, wireframe, viewMode])

    return (
      <div className="relative h-full w-full overflow-hidden bg-[#070514]">
        <div ref={containerRef} className="h-full w-full" />

        {/* Top-left View Mode Switcher: 3D | 2D | CAD */}
        <div className="absolute top-3 left-3 flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-full border border-white/15 bg-black/65 p-0.5 backdrop-blur-md">
            {(
              [
                { id: '3d', label: '3D', icon: Box },
                { id: '2d', label: '2D', icon: Square },
                { id: 'cad', label: 'CAD', icon: Compass },
              ] as { id: ViewMode; label: string; icon: React.ComponentType<{ className?: string }> }[]
            ).map((vm) => {
              const Icon = vm.icon
              return (
                <button
                  key={vm.id}
                  onClick={() => setViewMode(vm.id)}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase transition ${
                    viewMode === vm.id
                      ? vm.id === 'cad'
                        ? 'bg-[#38bdf8] text-[#051824]'
                        : 'bg-[#b8a4ff] text-[#0a0717]'
                      : 'text-[#a5a0c0] hover:text-white'
                  }`}
                >
                  <Icon className="h-3 w-3" />
                  {vm.label}
                </button>
              )
            })}
          </div>
        </div>

        {/* Floating quick toggles */}
        <div className="absolute top-3 right-3 flex items-center gap-1.5">
          {viewMode !== '2d' && (
            <button
              onClick={() => setAutoRotate((a) => !a)}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium backdrop-blur-md transition ${
                autoRotate
                  ? 'border-[#b8a4ff]/55 bg-[#b8a4ff]/20 text-white'
                  : 'border-white/12 bg-black/50 text-[#9c96b5]'
              }`}
              title="Toggle auto-rotate"
            >
              <RotateCw className="h-3 w-3" />
              Orbit
            </button>
          )}
          <button
            onClick={() => setWireframe((w) => !w)}
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium backdrop-blur-md transition ${
              wireframe
                ? 'border-[#9ef0df]/55 bg-[#9ef0df]/20 text-[#9ef0df]'
                : 'border-white/12 bg-black/50 text-[#9c96b5]'
            }`}
            title="Toggle wireframe"
          >
            <Grid3x3 className="h-3 w-3" />
            Wire
          </button>
        </div>

        {/* AutoCAD Blueprint Telemetry Stamp */}
        {viewMode === 'cad' && (
          <div className="pointer-events-none absolute right-3 bottom-3 rounded-lg border border-sky-400/35 bg-[#081523]/85 px-3 py-2 font-mono-tech text-[10px] text-sky-200 backdrop-blur-md">
            <div className="font-semibold tracking-[0.18em] text-sky-400 uppercase">
              AUTOCAD // DRAFT VIEW
            </div>
            {dims && (
              <div className="mt-1 flex gap-3 text-[10px]">
                <span>W: {dims.w} mm</span>
                <span>H: {dims.h} mm</span>
                <span>D: {dims.d} mm</span>
              </div>
            )}
          </div>
        )}

        <div className="pointer-events-none absolute bottom-3 left-3 text-[11px] text-white/45">
          {viewMode === '2d'
            ? 'Orthographic 2D Front Projection (1:1)'
            : viewMode === 'cad'
              ? 'CAD Blueprint Mode · Drag to orbit · Scroll to zoom'
              : 'Solid 3D View · Drag to orbit · Scroll to zoom'}
        </div>
      </div>
    )
  },
)

LiveVisualizer3D.displayName = 'LiveVisualizer3D'
