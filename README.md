# Touchline Studio

**Mobile-first, offline-first multi-sport set-piece tactics & choreography PWA.**

Design, animate, and share dead-ball routines pitchside — covering 11v11 grass stadiums, 9v9 and youth build-out pitches, commercial 7v7/5v5 rebound turfs, FIFA Futsal courts, and FIBA/NBA/3×3 basketball half-courts.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/wali321/touchline-studio)

---

## Demo

![Touchline Studio Live Demo](./docs/media/demo.gif)

**[Watch / Download Full Demo Video (`demo.webm`)](./docs/media/demo.webm)** — shows the 3-phase `11v11 Near-Post Screen Corner` playback, dotted prior-phase ghost trails, `ZONAL` ↔ `MAN` defense toggle, `5v5 Cage Wall-Bounce Kick-In` (with rebound bank-pass vector), `FIBA Basketball Horns BLOB`, and **Daylight Chalk Mode**.

---

## Screenshots

| Mobile — Broadcast Dark (`390×844`) | Mobile — Daylight Chalk (`390×844`) |
| :---: | :---: |
| <img src="./docs/media/mobile-dark.png" alt="Mobile Broadcast Dark" width="280" /> | <img src="./docs/media/mobile-daylight.png" alt="Mobile Daylight Chalk" width="280" /> |

<p align="center">
  <img src="./docs/media/desktop-dark.png" alt="Desktop Studio Rail Layout" width="860" />
</p>

---

## Features

- **Parametric Multi-Sport Geometry Engine (`src/geometry/pitches.ts`)**: Real-world meter coordinates with bidirectional `metersToCanvas` / `canvasToMeters` transforms and compact `2.0–2.5 m` run-off aprons framed cleanly in `#0E1114` Obsidian.
- **Two-Layer Konva Canvas**: Cached static `PitchLayer` + dynamic interactive `EntityLayer` for smooth 60 fps dragging, with invisible `48×48px` hit targets on every player and ball token.
- **Redundant Team Encoding**: Home players render as Chalk circles (`#F4F5F0`); Opposition renders as Away Coral rounded squares (`#E85D4A`) with tabular `JetBrains Mono` numerals so meaning never relies on color alone.
- **UEFA & Multi-Sport Vector Tools**: Curved/straight Pass (`#5BC0DE`), Dashed Off-Ball Run, Wavy Dribble, T-bar Screen/Block (`#E6AE35`), Rebound Bank-Pass, and Target Delivery Zones with draw-and-hold **QuickShape** snapping.
- **Touch Ergonomics**: Vogel & Baudisch **Shift Finger-Occlusion Loupe** (`56px` reticle offset `40px` above fingertip on touch drags with edge auto-flip), Procreate-style multi-touch chords (2-finger Undo, 3-finger Redo, 4-finger Fullscreen, pinch-zoom), and visible `48×48px` single-tap equivalents for every gesture.
- **Multi-Phase Choreography & Ghost Trails**: Sequential keyframe playback (`requestAnimationFrame` + cubic easing), speed toggle (`0.5× / 1× / 1.5×`), loop mode, dotted prior-phase ghost trails, wrapping coaching cues, and one-tap **Zonal ↔ Man-Marking** defense toggle.
- **7 Built-In Starter Templates**:
  1. 11v11 Near-Post Screen Corner (vs. Zonal)
  2. 11v11 Far-Post Train Overload
  3. 11v11 Edge-of-Box Worked Free Kick
  4. 7v7 Astro-Turf Short-Corner Cutback
  5. 5v5 Cage Wall-Bounce Kick-In
  6. Futsal 4-0 Diagonal Kick-In
  7. FIBA Basketball Horns BLOB
- **Offline-First PWA & Strict Undo Isolation**: Bundled `@fontsource` fonts (`Barlow Condensed`, `Geist`, `JetBrains Mono`) precached via Workbox; `zundo` configured with `partialize` so only tactical document state enters the 100-step undo/redo history.
- **Daylight Chalk Mode**: One-tap high-contrast outdoor toggle (`#F4F5F0` chrome + `#18181B` ink).

---

## Supported Surfaces (11 Presets + Custom Turf)

| Preset | Dimensions | Surface |
| --- | --- | --- |
| `football-11v11-half` / `football-11v11-full` | `68.0 × 52.5 m` / `68.0 × 105.0 m` | Natural grass (IFAB `9.15 m` arc, `±7.3125 m` intersection) |
| `football-9v9` | `46.0 × 73.0 m` | Natural grass |
| `football-7v7-turf` | `30.0 × 50.0 m` | Commercial dark astro-turf + rebound walls |
| `football-7v7-youth` | `36.6 × 54.9 m` | Youth grass + dashed US Soccer build-out lines |
| `football-5v5-cage` | `22.0 × 36.0 m` | Enclosed turf cage + D-arc + active rebound walls |
| `futsal-5v5` | `20.0 × 40.0 m` | Indoor matte court (`6 m` composite arc, `10 m` mark) |
| `basketball-fiba-half` / `basketball-fiba-full` | `15.0 × 14.0 m` / `15.0 × 28.0 m` | Matte hardwood (`6.75 m` 3pt arc, `y = 2.990 m` corner) |
| `basketball-nba-half` | `15.24 × 14.33 m` | Matte hardwood |
| `basketball-fiba-3x3` | `15.0 × 11.0 m` | Matte street/hardwood half-court |
| `custom-turf` | Custom `W × L m` | Dark astro-turf + optional rebound walls toggle |

---

## Tech Stack

- **UI & Build**: Vite + React 19 + TypeScript (strict) + Tailwind CSS v4 + `vite-plugin-pwa`
- **Canvas**: `react-konva` + `konva`
- **State & History**: `zustand` + `zundo` (100-step undo/redo with `partialize`)
- **Icons**: `lucide-react` (`1.75px` stroke, zero emojis)
- **Fonts (Local Offline Bundle)**: `@fontsource/barlow-condensed`, `@fontsource/geist`, `@fontsource/jetbrains-mono`
- **Tests**: Vitest (`npx vitest run`)

---

## Getting Started

```bash
git clone https://github.com/wali321/touchline-studio.git
cd touchline-studio
npm install
npm run dev
```

### Verification Commands

```bash
# Run unit tests (geometry math, QuickShape, choreography interpolation, zundo partialize)
npx vitest run

# Type-check & build production PWA bundle
npm run build
```

---

## Roadmap

- [x] **M1**: Foundation, Design System, Offline `@fontsource` Fonts, Partialized `zundo` Store
- [x] **M2**: Parametric Pitch Geometry Engine (11 presets + Custom Turf Override) & Cached Konva `PitchLayer`
- [x] **M3**: Interactive `EntityLayer`, QuickShape Snapping, Shift Finger-Occlusion Loupe & Multi-Touch Gestures
- [x] **M4**: Multi-Phase Choreography, Ghost Trails, Zonal ↔ Man Toggle & 7 Starter Templates
- [ ] **M5**: IndexedDB Playbook Vault (with soft trash), `#play=` URL Hash Sharing, Player Viewer Mode, 3× DPR Matchday Poster PNG, WebCodecs/MediaRecorder MP4 & `gifenc` GIF export
