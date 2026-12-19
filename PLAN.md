# Perfect Diary — Product Spec, Architecture & Build Plan

> **Goal:** Build a whimsical, SCRL-inspired local diary web app that feels like an aesthetic physical notebook—combining freeform photo & text layouts, live voice-to-text with optional audio archiving, a mood-tracked calendar, privacy lock, and effortless dual storage (local + Google Drive 5 TB)—packaged cleanly as a GitHub repo so friends can run their own private version too.

---

## 1. Finalized Feature Set

### 📖 Notebook & SCRL-Inspired Aesthetic Canvas
- **Tactile Notebook + Seamless Horizontal Flow:** Navigate horizontally across diary pages/spreads.
- **Toggleable Page Transitions:** Switch freely between **Physical Page-Turn** (book curl animation) and **Seamless Horizontal Slide** (SCRL-style panoramic scroll).
- **SCRL-Inspired Freeform Layout:** Freely drag, resize, layer, and position **text blocks**, **photos**, and **minimal aesthetic icons** anywhere on the page (no animated/moving clutter stickers).
- **Editorial Photo Borders & Authentic Film Frames:** Style full-resolution photos with authentic analog film borders (inspired by real 35mm & 120 negative scans):
  - **35mm Sprocket Frame (Horizontal):** Black film rebate with top & bottom sprocket holes, warm amber frame numbers (`23A`, `24A`), and optional subtle light-leak edge.
  - **35mm Film Strip:** Multi-frame or wide perforated strip look.
  - **120 Medium-Format Border:** Crisp thin black negative edge with side amber exposure ticks & triangles.
  - **Vertical Film Gate:** Portrait black border with optical edge notches, amber barcode ticks, and softly rounded aperture corners.
  - **Darkroom Negative Rebate:** Subtle distressed thin black scan border with light analog grain.
  - **Plus Classic Frames:** Polaroid, Soft Matte, and Clean Borderless—with optional captions.
- **Full-Resolution Photos Only (No Video):** Keep photos at 100% original resolution with zero forced compression (leveraging 5 TB Google Drive storage), while keeping the app light and snappy by excluding heavy video embeds.

### 🎨 Whimsical & Inclusive Per-Page Customization
- **Per-Page Themes & Smooth Gradients:** Every individual diary page can have its own unique style, color, or multi-color gradient transition!
- **8 Built-In Theme Presets:**
  1. **Buttercream Whimsy** (warm cream dot-grid, espresso ink, Hobonichi vibe)
  2. **35mm Analog Film** (tactile warm stone grid + darkroom film feel)
  3. **Botanical Watercolor** (dreamy peach/sage/buttercup watercolor washes)
  4. **Café Notebook** (classic lined warm ivory + plum-espresso ink)
  5. **Lavender Dream (Purple)** (soft lilac-to-periwinkle/plum dreamy gradient & violet ink)
  6. **Blackpink** (editorial matte black with rose-pink accents & subtle blush-to-obsidian gradient)
  7. **Minimal Editorial** (clean gallery white, neutral typography — great for friends)
  8. **Midnight Ink** (cozy starlit dark navy + cream ink — gender-neutral)
- **Custom Gradient & Paper Picker:** In addition to the 8 presets, freely pick custom smooth color gradients (switching from Color A to Color B), solid colors, or paper textures (dot, grid, lined, plain) on any page.
- **Versatile Font Library:** Mix of whimsical/pretty/handwritten fonts and crisp, editorial, gender-neutral fonts so both you and your friend can style the journal to match your own taste.
- **Rich Color Palette:** Wide palette of curated ink/text colors, subtle highlight swatches, and a full custom color picker.

### 📅 Calendar View & Mood Tracking
- **Monthly Calendar Overview:** Visually highlights every day you wrote a diary entry so you can track streaks and revisit memories instantly.
- **Simple 4-Level Daily Mood Icons:** Tag each day with one of four clean, expressive mood icons—**Really Sad**, **A Little Bit Sad**, **A Little Bit Happy**, or **Really Happy**—displayed right on the calendar grid so you can see emotional patterns at a glance.

### 🎙️ Multi-Option Voice-to-Text & Audio Archive
- **Option 1 — Free Instant Live Dictation (Built-In):** Uses the browser's built-in Speech Recognition (Web Speech API) to stream words onto the page as you speak—zero setup or API keys required (works best in Chrome/Edge/Safari).
- **Option 2 — Quick Text / Paste Mode:** Type directly or paste text transcribed elsewhere (Apple Dictation, external tools, or refined with an AI agent) straight into a styled text block.
- **Option 3 — Optional AI Transcription & Polish (Bring Your Own Setup):** Optional settings hook for higher-accuracy AI transcription/punctuation cleanup (e.g., Gemini API key or local Whisper) without requiring it for friends who don't have paid AI accounts.
- **Optional Original Audio Recording:** A toggleable "Save original voice recording" option records your voice alongside live dictation and stores the audio clip right in that day's entry folder so you can keep and replay everything if you want.

### 🔒 Privacy & File Lock
- **App Lock Screen:** Passcode/PIN lock when opening the diary, plus one-click manual lock and optional auto-lock timer.
- **File-Level Protection (Optional Encrypted Mode):** Option to encrypt entry files (`entry.json` and optionally media) at rest using AES-256-GCM derived from your passphrase, so raw files synced to disk or Google Drive cannot be casually read without unlocking. *(Can also be toggled off if you prefer plain readable JSON/Markdown for easy AI-agent editing.)*

### ☁️ Dual Storage: Local + Google Drive Sync
- **Local Sync Folder Strategy:** Saves directly to a chosen local folder (e.g., your **Google Drive for Desktop** synced folder) for fast, zero-OAuth syncing of huge full-resolution photo libraries.
- **True Two-Place Backup (Dual-Write Mirror):** Configurable **Primary Folder** + optional **Secondary Mirror Folder**—for example, saving locally inside your Mac's Documents folder *and* mirroring simultaneously to your Google Drive folder so you always have two full copies.
- **Offline-First & Future-Proof:** Works 100% offline; Google Drive Desktop handles background syncing automatically when online.

### 🤝 Shareable GitHub Repository
- **Easy Self-Hosting for Friends:** Clean, well-documented repo so your friend can clone/pull and run their own personal copy in minutes.
- **Strict Code vs. Data Separation:** All personal diary entries, photos, voice clips, lock hashes, and local folder settings are gitignored and stored outside committed code.
- **Inclusive Presets Out of the Box:** Ships with both whimsical/aesthetic and clean/neutral themes & fonts so every user feels at home.

---

## 2. Proposed Tech Stack & Architecture

Designed to be **fast locally**, **easy for a friend to install and run**, and **capable of handling unlimited full-res photos** without browser storage limits:

| Layer | Choice | Why |
| :--- | :--- | :--- |
| **Frontend UI** | **React + TypeScript + Vite + Tailwind CSS** | Crisp, responsive UI; effortless font & theme switching; smooth CSS 3D page-turn & SCRL canvas interactions; fast startup. |
| **Local Storage Server** | **Lightweight Node.js (Express) local API** | Runs automatically alongside the web UI in a single command (`npm run dev`). Reads/writes full-resolution photos, audio files, and entries directly to your chosen Mac & Google Drive folders—bypassing browser storage caps. |
| **Freeform Canvas** | **HTML/CSS Pointer-Driven Canvas** | Native crisp typography, rich film/Polaroid CSS frames, smooth drag/resize/rotate/layering, and clean serialization to JSON. |
| **Voice & Audio** | **Web Speech API + MediaRecorder API** | Live word-by-word preview works free out of the box, while simultaneously recording optional original audio clips. Optional AI transcription adapter hooks cleanly into the saved clip. |
| **Security / Lock** | **Web Crypto / Node `crypto` (AES-256-GCM + PBKDF2/scrypt)** | Industry-standard local passcode lock and optional at-rest file encryption with zero external auth servers. |

### Clean On-Disk Data Structure
Every day is stored in a tidy, human-readable folder (mirrored to both your local folder and Google Drive folder if dual-backup is enabled):

```text
<Diary-Data-Folder>/
├── settings.json               # Active theme, default fonts, lock config, sync folders
└── entries/
    └── 2026-12-19/
        ├── entry.json          # Mood, background, text blocks, photo frames/positions, icons
        └── media/
            ├── photo-01.jpg    # Full original resolution
            ├── photo-02.png    # Full original resolution
            └── voice-01.webm   # Optional saved voice recording
```

*(When file encryption is enabled, `entry.json` is stored encrypted as `entry.enc` and decrypted only in memory after unlocking.)*

---

## 3. How Live Dictation + Optional AI Polish Works Together

1. Click **Record** on any diary page (with an optional toggle: *"Save audio recording"*).
2. **Live Preview:** Browser Speech Recognition streams your words onto the page in real time as you speak, while `MediaRecorder` captures clean audio in the background (if enabled).
3. **Stop & Choose:**
   - **Keep Live Text:** Instantly done—100% free, no API needed.
   - **Save Audio:** Keeps an inline minimalist audio player on the page and saves the original file in `media/`.
   - **Optional AI Polish / Re-Transcribe:** If you configured an optional Gemini API key or local Whisper server (or want to copy/paste text from an AI agent), you can polish punctuation/formatting with one click—completely optional for other users.

---

## 4. Development Roadmap

### Phase 1 — Core Local App & Dual-Folder Storage
- Initialize Vite + React + TypeScript + Tailwind + local Node storage server (`npm run dev` starts everything).
- Add first-run setup / Settings panel to choose **Primary Diary Folder** and optional **Google Drive Mirror Folder**.
- Build the horizontal notebook spread shell with toggleable **Physical Page-Turn** and **SCRL Seamless Slide** transitions.

### Phase 2 — SCRL-Inspired Freeform Canvas & Aesthetics
- Build draggable, resizable, rotatable **Text Blocks**, **Full-Res Photo Blocks**, and **Minimal Icons** on each page spread.
- Add **SCRL-style Photo Frames** (35mm film strip border, Polaroid, matte border, soft rounded, caption toggle).
- Build the **Aesthetic Studio toolbar**: paper backgrounds, whimsical + neutral font picker, rich text & highlight color palette, and preset themes.

### Phase 3 — Calendar View & Mood Tracking
- Build the **Monthly Calendar View** with entry indicators and daily **Mood Icons**.
- Add quick mood selector on each diary page and one-click jump from calendar dates to spreads.

### Phase 4 — Voice-to-Text, Audio Archive & Quick Paste
- Implement **Live Browser Voice-to-Text** streaming directly into an active text block.
- Add **Optional Audio Recording** save + subtle inline playback bar.
- Add **Quick Paste / AI Import** button and optional AI transcription/cleanup settings hook (Gemini / Whisper).

### Phase 5 — Privacy Lock & GitHub Polish
- Implement **Passcode Lock Screen**, manual lock / auto-lock, and optional **AES-256-GCM at-rest file encryption**.
- Finalize `.gitignore`, clean `README.md` with step-by-step setup & Google Drive sync instructions so your friend can clone and run their own diary immediately.

---

## 5. Ready to Build?

Before writing the first line of code, confirm if you'd like any tweaks to:
1. **Default aesthetic presets** you'd love included on day one (e.g., *Cozy Cream Paper*, *Soft Botanical*, *Analog Film Dark*, *Minimalist Editorial*).
2. **Encryption mode default:** Start with **PIN/Passcode App Lock + Optional Encrypted Files toggle** (recommended so you can still easily let AI agents read/write entries when you want, or flip encryption ON for full file-level privacy)?
3. **Ready to start Phase 1?** Once you give the green light, I'll scaffold the project right here in `Perfect Diary/`!
