# FUTURAX — Real-Time 3D, CAD & Voice AI Studio

**Live:** [https://futurax-3d.vercel.app](https://futurax-3d.vercel.app)

Created by **BiswoFuturist369** · [biswo3690@gmail.com](mailto:biswo3690@gmail.com) · [𝕏 @futurax369](https://x.com/futurax369)

## Features
- **Draw-to-3D Studio**: Sketch any letter, logo, or shape on the left and view crisp solid beveled 3D (`ExtrudeGeometry`), Tube, Ribbon, or Crystal geometry live on the right.
- **Instant Restyling**: Switch between `Solid`, `Tube`, `Ribbon`, and `Crystal` *after* drawing to transform existing strokes immediately.
- **Multi-View Viewport (`3D` · `2D` · `CAD`)**: Solid perspective orbit view, flat orthographic 2D projection, and AutoCAD blueprint view with edge outlines and live `W × H × D mm` dimensions.
- **Movable Futurax AI Voice Agent**: Drag anywhere on screen, speak in real time or type instructions to draw, modify, improvise, and control the studio.
- **Gallery & Export**: Resizable split-screen divider, up to 10 saved creations per day in the animated 3D Work gallery, plus `.GLB` model and `.WEBM` video downloads.

## Tech Stack
- React 19 · TypeScript · Vite
- Three.js (`ExtrudeGeometry`, `EdgesGeometry`, `OrbitControls`, `GLTFExporter`)
- Tailwind CSS v4 · Lucide React
- Vercel Serverless Functions (`/api/gemini`)

## Run Locally
```bash
npm install
npm run dev
```
