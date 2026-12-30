import * as THREE from 'three'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1500)
}

export async function exportObjectToGLB(
  object: THREE.Object3D,
  filename = 'forged-2049-model.glb',
): Promise<void> {
  return new Promise((resolve, reject) => {
    const exporter = new GLTFExporter()
    exporter.parse(
      object,
      (result) => {
        if (result instanceof ArrayBuffer) {
          const blob = new Blob([result], { type: 'model/gltf-binary' })
          downloadBlob(blob, filename.endsWith('.glb') ? filename : `${filename}.glb`)
          resolve()
        } else {
          const json = JSON.stringify(result, null, 2)
          const blob = new Blob([json], { type: 'application/json' })
          downloadBlob(blob, filename.replace(/\.glb$/, '.gltf'))
          resolve()
        }
      },
      (err) => reject(err),
      { binary: true },
    )
  })
}

export function recordCanvasToWebM(
  canvas: HTMLCanvasElement,
  durationMs = 4000,
  onProgress?: (progress: number) => void,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    try {
      const stream = canvas.captureStream(30)
      const mimeTypes = [
        'video/webm;codecs=vp9',
        'video/webm;codecs=vp8',
        'video/webm',
      ]
      const mimeType = mimeTypes.find((m) => MediaRecorder.isTypeSupported(m)) ?? ''
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 4_500_000 })
        : new MediaRecorder(stream)

      const chunks: BlobPart[] = []
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data)
      }
      recorder.onerror = (e) => reject(e)
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: mimeType || 'video/webm' })
        onProgress?.(1)
        resolve(blob)
      }

      recorder.start(100)
      const start = performance.now()
      const interval = window.setInterval(() => {
        const elapsed = performance.now() - start
        const pct = Math.min(0.99, elapsed / durationMs)
        onProgress?.(pct)
        if (elapsed >= durationMs) {
          window.clearInterval(interval)
          if (recorder.state !== 'inactive') recorder.stop()
        }
      }, 100)
    } catch (err) {
      reject(err)
    }
  })
}
