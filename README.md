# Technited Minds — Official Website

Source code for **[technitedminds.com](https://technitedminds.com/)** — the interactive 3D studio showcase for **Technited Minds** (founded by [Adarsh Sahu](https://github.com/sahuadarsh0)).

## Architecture

One page on an interactive All-Dark Void sea of 3D keycaps rendered with Three.js. Words are plain semantic HTML; the instanced WebGL keycap sea, wave physics, and standing product screens run behind them with graceful fallback when WebGL is unavailable.

### Key Files
- [`src/content.ts`](src/content.ts) — Single-file config for studio identity, flagship products, "More work" entries, and interactive hints.
- [`src/keys/KeyboardPage.tsx`](src/keys/KeyboardPage.tsx) — Page layout, lazy 3D scene mount, jump navigation, and modal integration.
- [`src/keys/scene.ts`](src/keys/scene.ts) — Three.js instanced keycap mesh, CPU height-field ripple simulation, real-time screen reflections, stealth glass shield, and swipe-per-stop scroll engine.
- [`src/keys/canvases.ts`](src/keys/canvases.ts) — Live procedural high-DPI Canvas screens for **Audio Amigos**, **CardVault**, and **Prompt Optimizer**.
- [`src/keys/timeline.ts`](src/keys/timeline.ts) — Nine scroll stops and easing curves across Hero, products, More work, and Contact.
- [`src/keys/shaders.ts`](src/keys/shaders.ts) — Shared GLSL vertex/fragment shaders for keycap geometry, legend atlas, and screen reflections.
- [`src/components/ContactModal.tsx`](src/components/ContactModal.tsx) — Frosted inquiry modal with EmailJS delivery, WhatsApp handoff, direct call, and auto-prefilled product early access.
- [`src/components/LegalModal.tsx`](src/components/LegalModal.tsx) — Hash-routed `#privacy-policy` and `#terms` modals.

## Featured Products

1. **Calibre** — Real-time AI mock interview studio with Gemini Live Voice, browser gaze tracking, and verbatim filler forensics.
2. **Audio Amigos** — Live web studio turning text prompts into structured audio scripts and voice-ready narration ([audiosamigos.technitedminds.com](https://audiosamigos.technitedminds.com)).
3. **Adrish** — Native Rust & Tauri stealth interview co-pilot (`NSWindowSharingNone`) with local Metal GPU voice and live coding workbench.
4. **CardVault** — 100% offline Android card wallet with AES-256-GCM Tink encryption, CameraX OCR, NFC EMV reading, and gyroscopic 3D cards.

### More Work
- **Prompt Optimizer** ([promptoptimizer.technitedminds.com](https://promptoptimizer.technitedminds.com))
- **WifiCam Studio** ([sahuadarsh0/wificam](https://github.com/sahuadarsh0/wificam))
- **WaterBud** ([sahuadarsh0/WaterBud](https://github.com/sahuadarsh0/WaterBud))
- **HasdeoApp** ([TechnitedMinds/HasdeoApp](https://github.com/TechnitedMinds/HasdeoApp))
- **Adarsh Sahu** — Founder · Android Engineer @ Lenskart

## Development

```bash
npm install
npm run dev       # http://localhost:5173
npm run typecheck # strict TypeScript check
npm run build     # tsc -b && vite build -> dist/
npm run preview   # preview production build locally
```

## Deployment

Pushing to `main` triggers [`.github/workflows/static.yml`](.github/workflows/static.yml), which installs dependencies, runs `npm run build`, and deploys `dist/` (including preserved `public/` routes for `PromptOptimizer`, `AudiosAmigos`, and `admin/permissions/mma`) to GitHub Pages.
