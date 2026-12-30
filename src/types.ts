export interface Point2D {
  x: number // normalized 0..1
  y: number // normalized 0..1
}

export type StrokeStyle = 'solid' | 'tube' | 'ribbon' | 'crystal'

export type ViewMode = '3d' | '2d' | 'cad'

export interface StrokePath {
  id: string
  points: Point2D[]
  color: string
  width: number // 2..28
  style: StrokeStyle
}

export interface MotionFrame {
  t: number // ms relative to recording start
  cx: number // -1..1 horizontal center of motion
  cy: number // -1..1 vertical center of motion
  spread: number // 0..1 spread/width of motion
  energy: number // 0..1 overall energy
  left: number // 0..1
  right: number // 0..1
  top: number // 0..1
  bottom: number // 0..1
}

export type MaterialPreset = 'obsidian' | 'amber' | 'cyber' | 'chrome' | 'plasma'

export type PresetId =
  | 'twisted-tesseract'
  | 'nebula-ribbon'
  | 'cyber-spire'
  | 'void-lotus'
  | 'chrono-ring'
  | 'obsidian-crown'
  | 'astral-helix'
  | 'prism-monolith'
  | 'gravity-well'
  | 'forged-relic'

export interface CreationItem {
  id: string
  title: string
  subtitle: string
  category: string
  kind: 'preset' | 'drawing' | 'motion'
  presetId?: PresetId
  strokes?: StrokePath[]
  motionFrames?: MotionFrame[]
  material: MaterialPreset
  accentColor: string
  depth?: number
  createdAt: string
}

export interface DailyQuota {
  date: string
  count: number
  limit: number
}

export type LiveMotionState = {
  cx: number
  cy: number
  spread: number
  energy: number
  left: number
  right: number
  top: number
  bottom: number
  active: boolean
}
