# FUTURAX — Real-Time 3D, CAD & Voice AI Studio

Created by **BiswoFuturist369** (`biswo3690@gmail.com` · [𝕏 @futurax369](https://x.com/futurax369)).

## Features
- **Draw-to-3D Studio**: Sketch any letter, logo, or shape on the left and watch crisp solid beveled 3D (`ExtrudeGeometry`), Tube, Ribbon, or Crystal geometry appear live on the right.
- **Instant Restyling**: Switch between `Solid`, `Tube`, `Ribbon`, and `Crystal` *after* drawing to transform everything immediately.
- **View Modes (`3D` · `2D` · `CAD`)**: Solid perspective orbit view, flat orthographic 2D projection, and AutoCAD blueprint view with edge outlines and live `W × H × D mm` dimensions.
- **Movable Futurax AI Voice Agent**: Drag anywhere on screen, talk in real time or type, powered by Gemini with automatic model fallback and a secure `/api/gemini` Vercel proxy.
- **Export & Vault**: Resizable split divider, 10 daily creations saved to the animated 3D Work gallery, plus `.GLB` model and `.WEBM` video downloads.

## Deploy on Vercel (Keeping Your API Key Hidden)
1. Import **`BiswoFuturist369/ImageBeyond_with_3D`** into [Vercel](https://vercel.com/new).
2. Under **Environment Variables**, add:
   - Name: `GEMINI_API_KEY`
   - Value: *your Gemini API key* (do **NOT** prefix with `VITE_` — this keeps it hidden server-side inside `/api/gemini`!).
3. Click **Deploy**.
