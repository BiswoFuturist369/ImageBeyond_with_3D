import React, { useEffect, useRef } from 'react'
import * as THREE from 'three'

export const HeroScene3D: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#080514')
    scene.fog = new THREE.FogExp2('#120a29', 0.032)

    const camera = new THREE.PerspectiveCamera(
      48,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      140,
    )
    camera.position.set(0, 2.2, 13.5)

    let renderer: THREE.WebGLRenderer | null = null
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    } catch (err) {
      console.warn('HeroScene3D WebGL unavailable, using CSS backdrop:', err)
      return
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
    renderer.setSize(container.clientWidth, container.clientHeight)
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.08
    container.appendChild(renderer.domElement)

    // Soft studio lighting inspired by the 3D reference scene
    scene.add(new THREE.AmbientLight('#4f427d', 1.35))

    const keyLight = new THREE.DirectionalLight('#f4f1ff', 2.4)
    keyLight.position.set(8, 12, 10)
    scene.add(keyLight)

    const lavenderGlow = new THREE.PointLight('#b8a4ff', 60, 50, 1.4)
    lavenderGlow.position.set(-7, 5, 5)
    scene.add(lavenderGlow)

    const mintGlow = new THREE.PointLight('#9ef0df', 52, 46, 1.4)
    mintGlow.position.set(7, -1, 6)
    scene.add(mintGlow)

    const horizonGlow = new THREE.PointLight('#5b21b6', 85, 80, 1.5)
    horizonGlow.position.set(0, 4, -22)
    scene.add(horizonGlow)

    // Signature midnight violet perspective grid floor
    const grid = new THREE.GridHelper(110, 48, '#5a4999', '#231a45')
    grid.position.y = -3.8
    scene.add(grid)

    // Fast satin sculptural materials (great visuals at a fraction of PhysicalMaterial cost)
    const lavenderMat = new THREE.MeshStandardMaterial({
      color: '#c2b0ff',
      emissive: '#382275',
      emissiveIntensity: 0.25,
      metalness: 0.2,
      roughness: 0.24,
    })

    const mintMat = new THREE.MeshStandardMaterial({
      color: '#b4f5e7',
      emissive: '#1e5e57',
      emissiveIntensity: 0.18,
      metalness: 0.18,
      roughness: 0.22,
    })

    const obsidianMat = new THREE.MeshStandardMaterial({
      color: '#191622',
      emissive: '#1b1433',
      emissiveIntensity: 0.22,
      metalness: 0.78,
      roughness: 0.18,
    })

    // Left floating mint pearl sphere
    const mintSphere = new THREE.Mesh(new THREE.SphereGeometry(2.35, 32, 32), mintMat)
    mintSphere.position.set(-7.8, -1.6, -2.5)
    scene.add(mintSphere)

    // Right floating obsidian knot & rounded cube
    const darkKnot = new THREE.Mesh(new THREE.TorusKnotGeometry(0.95, 0.28, 64, 12, 2, 3), obsidianMat)
    darkKnot.position.set(7.2, 2.8, -2.0)
    scene.add(darkKnot)

    const darkCube = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.0, 2.0), obsidianMat)
    darkCube.position.set(8.2, -1.2, -1.2)
    scene.add(darkCube)

    // Subtle central floating lavender torus sculpture
    const centerRing = new THREE.Mesh(
      new THREE.TorusKnotGeometry(3.1, 0.42, 96, 16, 3, 4),
      lavenderMat,
    )
    centerRing.position.set(0, 1.4, -7.2)
    scene.add(centerRing)

    // Floating soft white/lavender dust stars
    const starCount = 240
    const starPos = new Float32Array(starCount * 3)
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 65
      starPos[i * 3 + 1] = Math.random() * 26 - 4
      starPos[i * 3 + 2] = (Math.random() - 0.5) * 55 - 8
    }
    const starGeo = new THREE.BufferGeometry()
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3))
    const starMat = new THREE.PointsMaterial({
      color: '#dcd4ff',
      size: 0.11,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const stars = new THREE.Points(starGeo, starMat)
    scene.add(stars)

    // Pointer parallax
    const mouse = { x: 0, y: 0 }
    const onPointerMove = (e: PointerEvent) => {
      mouse.x = (e.clientX / window.innerWidth) * 2 - 1
      mouse.y = -(e.clientY / window.innerHeight) * 2 + 1
    }
    window.addEventListener('pointermove', onPointerMove, { passive: true })

    const onResize = () => {
      if (!container || !renderer) return
      const w = container.clientWidth
      const h = Math.max(1, container.clientHeight)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    }
    window.addEventListener('resize', onResize)

    let rafId = 0
    const clock = new THREE.Clock()

    const animate = () => {
      if (!renderer) return
      rafId = requestAnimationFrame(animate)
      if (document.hidden || window.scrollY > window.innerHeight * 1.25) return
      const t = clock.getElapsedTime()

      centerRing.rotation.x = t * 0.16
      centerRing.rotation.y = t * 0.22
      centerRing.position.y = 1.4 + Math.sin(t * 0.7) * 0.35

      mintSphere.position.y = -1.6 + Math.sin(t * 0.85 + 1.2) * 0.38
      darkKnot.rotation.x = t * 0.4
      darkKnot.rotation.y = -t * 0.35
      darkKnot.position.y = 2.8 + Math.sin(t * 1.1) * 0.28

      darkCube.rotation.x = t * 0.22
      darkCube.rotation.y = t * 0.3
      darkCube.position.y = -1.2 + Math.cos(t * 0.9) * 0.32

      stars.rotation.y = t * 0.015

      camera.position.x = THREE.MathUtils.lerp(camera.position.x, mouse.x * 2.2, 0.04)
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, 2.2 + mouse.y * 1.1, 0.04)
      camera.lookAt(0, 0.6, -6)

      try {
        renderer.render(scene, camera)
      } catch {
        cancelAnimationFrame(rafId)
      }
    }
    animate()

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('resize', onResize)
      starGeo.dispose()
      starMat.dispose()
      if (renderer) {
        if (renderer.domElement.parentElement === container) {
          container.removeChild(renderer.domElement)
        }
        renderer.dispose()
        renderer = null
      }
    }
  }, [])

  return (
    <div
      ref={containerRef}
      className="pointer-events-none fixed inset-0 -z-10 h-full w-full"
      aria-hidden="true"
    />
  )
}
