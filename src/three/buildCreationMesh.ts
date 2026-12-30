import * as THREE from 'three'
import type {
  CreationItem,
  LiveMotionState,
  MaterialPreset,
  MotionFrame,
  PresetId,
  StrokePath,
} from '../types'

export interface AnimatedRig {
  group: THREE.Group
  update: (elapsed: number, liveMotion?: LiveMotionState) => void
  dispose: () => void
}

export function getMaterialConfig(preset: MaterialPreset, customColor?: string) {
  switch (preset) {
    case 'amber':
      return {
        color: customColor ?? '#b8a4ff',
        emissive: '#472ca3',
        emissiveIntensity: 0.35,
        metalness: 0.25,
        roughness: 0.26,
      }
    case 'cyber':
      return {
        color: customColor ?? '#9ef0df',
        emissive: '#1e6b62',
        emissiveIntensity: 0.32,
        metalness: 0.28,
        roughness: 0.22,
      }
    case 'chrome':
      return {
        color: customColor ?? '#e5e7f5',
        emissive: '#272640',
        emissiveIntensity: 0.22,
        metalness: 0.92,
        roughness: 0.1,
      }
    case 'plasma':
      return {
        color: customColor ?? '#e879f9',
        emissive: '#6b1d7a',
        emissiveIntensity: 0.42,
        metalness: 0.4,
        roughness: 0.22,
      }
    case 'obsidian':
    default:
      return {
        color: customColor ?? '#1b1826',
        emissive: '#3e2d78',
        emissiveIntensity: 0.25,
        metalness: 0.78,
        roughness: 0.18,
      }
  }
}

export function makeMaterial(
  preset: MaterialPreset,
  overrideColor?: string,
  wireframe = false,
): THREE.MeshStandardMaterial {
  const cfg = getMaterialConfig(preset, overrideColor)
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(cfg.color),
    emissive: new THREE.Color(overrideColor ?? cfg.emissive),
    emissiveIntensity: overrideColor ? 0.35 : cfg.emissiveIntensity,
    metalness: cfg.metalness,
    roughness: cfg.roughness,
    wireframe,
  })
}

function disposeGroup(group: THREE.Group) {
  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh
    if (mesh.geometry) mesh.geometry.dispose()
    if (mesh.material) {
      if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose())
      else mesh.material.dispose()
    }
  })
}

export function buildPresetRig(
  presetId: PresetId,
  materialPreset: MaterialPreset,
  wireframe = false,
): AnimatedRig {
  const group = new THREE.Group()
  const primaryMat = makeMaterial(materialPreset, undefined, wireframe)
  const accentMat = new THREE.MeshStandardMaterial({
    color: materialPreset === 'cyber' ? '#b8a4ff' : '#9ef0df',
    emissive: materialPreset === 'cyber' ? '#6d4aff' : '#2a8f82',
    emissiveIntensity: 0.6,
    metalness: 0.3,
    roughness: 0.22,
    wireframe,
  })

  const refs: THREE.Object3D[] = []

  switch (presetId) {
    case 'twisted-tesseract': {
      const outer = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.75, 1.75), makeMaterial(materialPreset, undefined, true))
      const mid = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.15, 1.15), primaryMat)
      const inner = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), accentMat)
      group.add(outer, mid, inner)
      refs.push(outer, mid, inner)
      break
    }
    case 'nebula-ribbon': {
      const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(0.88, 0.24, 150, 20, 3, 5), primaryMat)
      const halo = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.03, 12, 96), accentMat)
      halo.rotation.x = Math.PI / 2.6
      group.add(knot, halo)
      refs.push(knot, halo)
      break
    }
    case 'cyber-spire': {
      for (let i = 0; i < 6; i++) {
        const w = 1.4 - i * 0.19
        const h = 0.42
        const tier = new THREE.Mesh(
          new THREE.BoxGeometry(w, h, w),
          i % 2 === 0 ? primaryMat : makeMaterial('obsidian', undefined, wireframe),
        )
        tier.position.y = -1.0 + i * 0.39
        tier.rotation.y = i * 0.18
        group.add(tier)
        refs.push(tier)
      }
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.08, 2.8, 12), accentMat)
      beam.position.y = 0.3
      group.add(beam)
      refs.push(beam)
      break
    }
    case 'void-lotus': {
      const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.38, 1), accentMat)
      group.add(core)
      refs.push(core)
      const petalCount = 8
      for (let i = 0; i < petalCount; i++) {
        const angle = (i / petalCount) * Math.PI * 2
        const petal = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.08, 12, 48, Math.PI * 1.15), primaryMat)
        petal.rotation.z = angle
        petal.rotation.y = 0.55
        petal.position.set(Math.cos(angle) * 0.42, 0, Math.sin(angle) * 0.42)
        group.add(petal)
        refs.push(petal)
      }
      break
    }
    case 'chrono-ring': {
      const r1 = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.06, 16, 80), primaryMat)
      const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.05, 16, 64), accentMat)
      const r3 = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.04, 16, 48), primaryMat)
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 24), accentMat)
      group.add(r1, r2, r3, core)
      refs.push(r1, r2, r3, core)
      break
    }
    case 'obsidian-crown': {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.07, 12, 64), accentMat)
      ring.rotation.x = Math.PI / 2
      ring.position.y = -0.3
      group.add(ring)
      const shards = 10
      for (let i = 0; i < shards; i++) {
        const a = (i / shards) * Math.PI * 2
        const h = i % 2 === 0 ? 1.15 : 0.72
        const shard = new THREE.Mesh(new THREE.ConeGeometry(0.18, h, 4), primaryMat)
        shard.position.set(Math.cos(a) * 0.95, h * 0.25 - 0.1, Math.sin(a) * 0.95)
        shard.rotation.z = Math.cos(a) * 0.22
        shard.rotation.x = -Math.sin(a) * 0.22
        group.add(shard)
        refs.push(shard)
      }
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), accentMat)
      gem.position.y = 0.25
      group.add(gem)
      refs.push(gem)
      break
    }
    case 'astral-helix': {
      const steps = 18
      for (let i = 0; i < steps; i++) {
        const t = i / (steps - 1)
        const angle = t * Math.PI * 4
        const y = (t - 0.5) * 2.4
        const n1 = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), primaryMat)
        const n2 = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), accentMat)
        n1.position.set(Math.cos(angle) * 0.68, y, Math.sin(angle) * 0.68)
        n2.position.set(Math.cos(angle + Math.PI) * 0.68, y, Math.sin(angle + Math.PI) * 0.68)
        const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.36, 8), makeMaterial('chrome', undefined, wireframe))
        bar.position.y = y
        bar.rotation.z = Math.PI / 2
        bar.rotation.y = -angle
        group.add(n1, n2, bar)
      }
      break
    }
    case 'prism-monolith': {
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), primaryMat)
      crystal.scale.set(0.72, 1.35, 0.72)
      const frame = new THREE.Mesh(new THREE.IcosahedronGeometry(1.22, 0), makeMaterial(materialPreset, undefined, true))
      const orb1 = new THREE.Mesh(new THREE.TetrahedronGeometry(0.18, 0), accentMat)
      const orb2 = new THREE.Mesh(new THREE.TetrahedronGeometry(0.16, 0), accentMat)
      orb1.position.set(1.2, 0.4, 0)
      orb2.position.set(-1.1, -0.45, 0.2)
      group.add(crystal, frame, orb1, orb2)
      refs.push(crystal, frame, orb1, orb2)
      break
    }
    case 'gravity-well': {
      const rings = 9
      for (let i = 0; i < rings; i++) {
        const t = i / (rings - 1)
        const radius = 0.28 + t * t * 1.25
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(radius, 0.035 + (1 - t) * 0.02, 12, 64),
          i % 2 === 0 ? primaryMat : accentMat,
        )
        ring.rotation.x = Math.PI / 2
        ring.position.y = t * 1.9 - 1.0
        group.add(ring)
        refs.push(ring)
      }
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 24), accentMat)
      core.position.y = -0.95
      group.add(core)
      refs.push(core)
      break
    }
    case 'forged-relic':
    default: {
      const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(0.82, 0.28, 128, 16, 2, 3), primaryMat)
      const core = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 0), accentMat)
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.04, 12, 80), accentMat)
      ring.rotation.x = Math.PI / 3
      group.add(knot, core, ring)
      refs.push(knot, core, ring)
      break
    }
  }

  return {
    group,
    update: (elapsed: number) => {
      group.rotation.y = elapsed * 0.42
      group.position.y = Math.sin(elapsed * 1.2) * 0.1
      if (presetId === 'twisted-tesseract' && refs.length >= 3) {
        refs[0].rotation.x = elapsed * 0.35
        refs[0].rotation.z = elapsed * 0.2
        refs[1].rotation.x = -elapsed * 0.55
        refs[1].rotation.y = elapsed * 0.45
        refs[2].rotation.y = -elapsed * 1.1
      } else if (presetId === 'chrono-ring' && refs.length >= 3) {
        refs[0].rotation.x = elapsed * 0.65
        refs[1].rotation.y = elapsed * 1.0
        refs[1].rotation.z = elapsed * 0.4
        refs[2].rotation.x = -elapsed * 1.2
      } else if (presetId === 'void-lotus' && refs.length > 1) {
        refs[0].scale.setScalar(1 + Math.sin(elapsed * 2.2) * 0.1)
        group.rotation.x = Math.sin(elapsed * 0.55) * 0.2
      } else if (presetId === 'gravity-well') {
        refs.forEach((r, idx) => {
          r.rotation.z = elapsed * (0.28 + idx * 0.07)
          const pulse = 1 + Math.sin(elapsed * 2.0 - idx * 0.4) * 0.05
          r.scale.set(pulse, pulse, 1)
        })
      } else {
        group.rotation.x = Math.sin(elapsed * 0.38) * 0.2
      }
    },
    dispose: () => disposeGroup(group),
  }
}

/** Build a crisp solid thick 2D Shape along a polyline stroke (for clean architectural ExtrudeGeometry!) */
function buildStrokeExtrudeGeometry(
  points: THREE.Vector2[],
  halfWidth: number,
  extrudeDepth: number,
): THREE.ExtrudeGeometry | null {
  if (points.length < 2) return null

  const left: THREE.Vector2[] = []
  const right: THREE.Vector2[] = []

  for (let i = 0; i < points.length; i++) {
    const prev = points[Math.max(0, i - 1)]
    const next = points[Math.min(points.length - 1, i + 1)]
    const dx = next.x - prev.x
    const dy = next.y - prev.y
    const len = Math.hypot(dx, dy) || 1
    const nx = -dy / len
    const ny = dx / len
    left.push(new THREE.Vector2(points[i].x + nx * halfWidth, points[i].y + ny * halfWidth))
    right.push(new THREE.Vector2(points[i].x - nx * halfWidth, points[i].y - ny * halfWidth))
  }

  const shape = new THREE.Shape()
  shape.moveTo(left[0].x, left[0].y)
  for (let i = 1; i < left.length; i++) {
    shape.lineTo(left[i].x, left[i].y)
  }
  for (let i = right.length - 1; i >= 0; i--) {
    shape.lineTo(right[i].x, right[i].y)
  }
  shape.closePath()

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: extrudeDepth,
    bevelEnabled: true,
    bevelThickness: Math.min(0.055, extrudeDepth * 0.14),
    bevelSize: Math.min(0.028, halfWidth * 0.25),
    bevelSegments: 2,
    curveSegments: 8,
  })
  // Center extrusion cleanly around Z=0 so front & back are symmetric
  geo.translate(0, 0, -extrudeDepth / 2)
  return geo
}

function addCadEdges(mesh: THREE.Mesh, color = '#67e8f9', threshold = 22) {
  const edgeGeo = new THREE.EdgesGeometry(mesh.geometry, threshold)
  const edgeMat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.92 })
  const lines = new THREE.LineSegments(edgeGeo, edgeMat)
  mesh.add(lines)
}

export function buildDrawingRig(
  strokes: StrokePath[],
  materialPreset: MaterialPreset,
  depth = 1.0,
  wireframe = false,
  cadMode = false,
): AnimatedRig {
  const group = new THREE.Group()

  if (!strokes.length) {
    const placeholder = new THREE.Mesh(
      new THREE.TorusKnotGeometry(0.65, 0.09, 96, 12, 2, 3),
      cadMode
        ? new THREE.MeshBasicMaterial({ color: '#0e2236', wireframe: false, transparent: true, opacity: 0.5 })
        : makeMaterial(materialPreset, undefined, true),
    )
    if (cadMode) addCadEdges(placeholder, '#38bdf8', 15)
    group.add(placeholder)
    return {
      group,
      update: (elapsed) => {
        placeholder.rotation.y = elapsed * 0.42
        placeholder.rotation.x = elapsed * 0.2
        placeholder.scale.setScalar(0.95 + Math.sin(elapsed * 1.8) * 0.03)
      },
      dispose: () => disposeGroup(group),
    }
  }

  const extrudeDepth = Math.max(0.18, Math.min(1.6, 0.42 * depth))

  strokes.forEach((stroke) => {
    if (stroke.points.length < 2) return

    // Clean deduplication / decimation so points are evenly spaced & never self-overlap
    const clean2D: THREE.Vector2[] = []
    for (let i = 0; i < stroke.points.length; i++) {
      const x = (stroke.points[i].x - 0.5) * 4.4
      const y = -(stroke.points[i].y - 0.5) * 3.3
      const p = new THREE.Vector2(x, y)
      if (clean2D.length === 0 || p.distanceTo(clean2D[clean2D.length - 1]) > 0.045) {
        clean2D.push(p)
      }
    }
    if (clean2D.length < 2) return

    const halfWidth = Math.max(0.055, Math.min(0.24, stroke.width / 82))
    const mat = cadMode
      ? new THREE.MeshStandardMaterial({
          color: '#10243a',
          emissive: '#0c3554',
          emissiveIntensity: 0.35,
          metalness: 0.2,
          roughness: 0.55,
          wireframe,
        })
      : makeMaterial(materialPreset, stroke.color, wireframe)

    // Choose geometry cleanly on a FLAT Z=0 plane (ZERO spaghetti Z-wave!)
    if (stroke.style === 'solid' || stroke.style === 'ribbon') {
      const slabDepth = stroke.style === 'ribbon' ? Math.max(0.08, extrudeDepth * 0.28) : extrudeDepth
      const extrudeGeo = buildStrokeExtrudeGeometry(clean2D, halfWidth, slabDepth)
      if (extrudeGeo) {
        const mesh = new THREE.Mesh(extrudeGeo, mat)
        if (cadMode) addCadEdges(mesh, '#67e8f9', 18)
        group.add(mesh)
      }
      // Round joint caps at endpoints so strokes like "A" join seamlessly
      const capGeo = new THREE.CylinderGeometry(halfWidth, halfWidth, slabDepth, 16)
      capGeo.rotateX(Math.PI / 2)
      const capStart = new THREE.Mesh(capGeo, mat)
      capStart.position.set(clean2D[0].x, clean2D[0].y, 0)
      const capEnd = new THREE.Mesh(capGeo, mat)
      capEnd.position.set(clean2D[clean2D.length - 1].x, clean2D[clean2D.length - 1].y, 0)
      if (cadMode) {
        addCadEdges(capStart, '#67e8f9', 26)
        addCadEdges(capEnd, '#67e8f9', 26)
      }
      group.add(capStart, capEnd)
    } else if (stroke.style === 'crystal') {
      const pts3D = clean2D.map((p) => new THREE.Vector3(p.x, p.y, 0))
      const curve = new THREE.CatmullRomCurve3(pts3D)
      const nodeCount = Math.min(26, Math.max(4, clean2D.length))
      for (let i = 0; i < nodeCount; i++) {
        const u = i / Math.max(1, nodeCount - 1)
        const pos = curve.getPointAt(u)
        const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(halfWidth * 1.15, 0), mat)
        mesh.position.copy(pos)
        mesh.rotation.set(i * 0.35, i * 0.55, 0)
        if (cadMode) addCadEdges(mesh, '#67e8f9', 15)
        group.add(mesh)
      }
      const coreTube = new THREE.TubeGeometry(curve, Math.max(16, clean2D.length * 2), halfWidth * 0.45, 8, false)
      const coreMesh = new THREE.Mesh(coreTube, mat)
      if (cadMode) addCadEdges(coreMesh, '#67e8f9', 25)
      group.add(coreMesh)
    } else {
      // Clean straight-Z solid Tube
      const pts3D = clean2D.map((p) => new THREE.Vector3(p.x, p.y, 0))
      const curve = new THREE.CatmullRomCurve3(pts3D)
      const tubeGeo = new THREE.TubeGeometry(curve, Math.max(20, clean2D.length * 3), halfWidth, 16, false)
      const mesh = new THREE.Mesh(tubeGeo, mat)
      if (cadMode) addCadEdges(mesh, '#67e8f9', 24)
      group.add(mesh)

      const capGeo = new THREE.SphereGeometry(halfWidth, 12, 12)
      const c1 = new THREE.Mesh(capGeo, mat)
      c1.position.copy(pts3D[0])
      const c2 = new THREE.Mesh(capGeo, mat)
      c2.position.copy(pts3D[pts3D.length - 1])
      group.add(c1, c2)
    }
  })

  return {
    group,
    update: () => {
      // Keep drawn shapes rock-steady & readable (OrbitControls handles rotation)
    },
    dispose: () => disposeGroup(group),
  }
}

export function buildMotionAvatarRig(
  materialPreset: MaterialPreset,
  recordedFrames?: MotionFrame[],
  wireframe = false,
): AnimatedRig {
  const group = new THREE.Group()
  const bodyMat = makeMaterial(materialPreset, undefined, wireframe)
  const jointMat = new THREE.MeshStandardMaterial({
    color: '#9ef0df',
    emissive: '#227a6f',
    emissiveIntensity: 0.75,
    metalness: 0.3,
    roughness: 0.2,
    wireframe,
  })
  const accentMat = new THREE.MeshStandardMaterial({
    color: '#b8a4ff',
    emissive: '#5939c7',
    emissiveIntensity: 0.65,
    metalness: 0.35,
    roughness: 0.2,
    wireframe,
  })

  const torso = new THREE.Group()
  const chest = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 1), bodyMat)
  chest.scale.set(0.95, 1.35, 0.55)
  const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.08, 1.2, 8), accentMat)
  spine.position.y = -0.35
  const coreLight = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 16), jointMat)
  coreLight.position.set(0, 0.15, 0.28)
  torso.add(chest, spine, coreLight)
  group.add(torso)

  const head = new THREE.Group()
  head.position.set(0, 1.05, 0)
  const skull = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 1), bodyMat)
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.24), jointMat)
  visor.position.set(0, 0.02, 0.2)
  head.add(skull, visor)
  torso.add(head)

  const makeArm = (side: -1 | 1) => {
    const pivot = new THREE.Group()
    pivot.position.set(side * 0.65, 0.42, 0)
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 14), accentMat)
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.58, 6, 12), bodyMat)
    upper.position.set(side * 0.12, -0.36, 0)
    upper.rotation.z = side * 0.22
    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.52, 6, 12), bodyMat)
    forearm.position.set(side * 0.26, -0.88, 0.12)
    forearm.rotation.x = -0.35
    const hand = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), jointMat)
    hand.position.set(side * 0.28, -1.22, 0.24)
    pivot.add(shoulder, upper, forearm, hand)
    return pivot
  }

  const leftArm = makeArm(-1)
  const rightArm = makeArm(1)
  torso.add(leftArm, rightArm)

  const makeLeg = (side: -1 | 1) => {
    const pivot = new THREE.Group()
    pivot.position.set(side * 0.26, -0.78, 0)
    const limb = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.85, 6, 12), bodyMat)
    limb.position.y = -0.45
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.36), accentMat)
    foot.position.set(0, -0.92, 0.08)
    pivot.add(limb, foot)
    return pivot
  }
  const leftLeg = makeLeg(-1)
  const rightLeg = makeLeg(1)
  group.add(leftLeg, rightLeg)

  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.025, 10, 72), jointMat)
  ring1.rotation.x = Math.PI / 2
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.02, 10, 72), accentMat)
  ring2.rotation.x = Math.PI / 3
  group.add(ring1, ring2)

  const orbs: THREE.Mesh[] = []
  for (let i = 0; i < 10; i++) {
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), i % 2 === 0 ? jointMat : accentMat)
    group.add(orb)
    orbs.push(orb)
  }

  const totalDur =
    recordedFrames && recordedFrames.length > 1
      ? Math.max(1000, recordedFrames[recordedFrames.length - 1].t)
      : 0

  return {
    group,
    update: (elapsed: number, liveMotion?: LiveMotionState) => {
      let state: LiveMotionState = liveMotion ?? {
        cx: Math.sin(elapsed * 1.1) * 0.25,
        cy: Math.sin(elapsed * 2.1) * 0.18,
        spread: 0.45 + Math.sin(elapsed * 1.6) * 0.2,
        energy: 0.45 + Math.abs(Math.sin(elapsed * 1.8)) * 0.35,
        left: 0.35 + Math.sin(elapsed * 2.2) * 0.3,
        right: 0.35 + Math.cos(elapsed * 2.2) * 0.3,
        top: 0.4 + Math.sin(elapsed * 1.9) * 0.25,
        bottom: 0.3 + Math.cos(elapsed * 1.7) * 0.2,
        active: true,
      }

      if (recordedFrames && recordedFrames.length > 1 && totalDur > 0 && !liveMotion) {
        const playT = (elapsed * 1000) % totalDur
        const f = recordedFrames.find((fr) => fr.t >= playT) ?? recordedFrames[recordedFrames.length - 1]
        state = { ...f, active: true }
      }

      const energyBoost = 0.2 + state.energy * 1.2
      group.position.x = THREE.MathUtils.lerp(group.position.x, state.cx * 0.85, 0.12)
      group.position.y = THREE.MathUtils.lerp(group.position.y, -state.cy * 0.45 + Math.sin(elapsed * 2.5) * 0.08, 0.12)
      torso.rotation.y = THREE.MathUtils.lerp(torso.rotation.y, state.cx * 0.75 + Math.sin(elapsed * 1.2) * 0.18, 0.12)
      torso.rotation.z = THREE.MathUtils.lerp(torso.rotation.z, -state.cx * 0.25, 0.12)
      head.rotation.x = THREE.MathUtils.lerp(head.rotation.x, state.cy * 0.45, 0.14)
      head.rotation.y = THREE.MathUtils.lerp(head.rotation.y, state.cx * 0.65, 0.14)

      const lRaise = Math.min(2.6, 0.25 + state.left * 1.9 + state.top * 0.7)
      const rRaise = Math.min(2.6, 0.25 + state.right * 1.9 + state.top * 0.7)
      leftArm.rotation.z = THREE.MathUtils.lerp(leftArm.rotation.z, -lRaise, 0.15)
      rightArm.rotation.z = THREE.MathUtils.lerp(rightArm.rotation.z, rRaise, 0.15)
      leftArm.rotation.x = THREE.MathUtils.lerp(leftArm.rotation.x, Math.sin(elapsed * 3.5) * 0.45 * energyBoost, 0.12)
      rightArm.rotation.x = THREE.MathUtils.lerp(rightArm.rotation.x, -Math.sin(elapsed * 3.5) * 0.45 * energyBoost, 0.12)

      leftLeg.rotation.x = Math.sin(elapsed * 3.2) * 0.32 * (0.3 + state.bottom)
      rightLeg.rotation.x = -Math.sin(elapsed * 3.2) * 0.32 * (0.3 + state.bottom)

      const ringScale = 0.85 + state.spread * 0.55 + Math.sin(elapsed * 3) * 0.04
      ring1.scale.setScalar(ringScale)
      ring1.rotation.z = elapsed * (0.8 + state.energy * 2.2)
      ring2.scale.setScalar(ringScale * 1.05)
      ring2.rotation.y = -elapsed * (0.6 + state.energy * 1.8)

      orbs.forEach((orb, idx) => {
        const a = elapsed * (1.1 + idx * 0.12) + (idx / orbs.length) * Math.PI * 2
        const r = 1.2 + state.spread * 0.8 + Math.sin(elapsed * 2 + idx) * 0.22
        orb.position.set(Math.cos(a) * r, Math.sin(a * 1.4 + idx) * (0.8 + state.top * 0.7), Math.sin(a) * r)
        orb.rotation.x = elapsed * 2
        orb.rotation.y = elapsed * 2.5
      })
    },
    dispose: () => disposeGroup(group),
  }
}

export function buildCreationRig(item: CreationItem, wireframe = false): AnimatedRig {
  if (item.kind === 'drawing') {
    return buildDrawingRig(item.strokes ?? [], item.material, item.depth ?? 1, wireframe)
  }
  if (item.kind === 'motion') {
    return buildMotionAvatarRig(item.material, item.motionFrames, wireframe)
  }
  return buildPresetRig(item.presetId ?? 'twisted-tesseract', item.material, wireframe)
}
