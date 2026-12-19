# Perfect Diary

A whimsical, SCRL-inspired local diary web app with live voice-to-text, full-resolution photography, authentic analog film borders, a mood-tracked calendar, privacy lock, and effortless dual storage (Local + Google Drive).

Designed to be **personal yet cleanly shareable on GitHub**: your diary entries, full-res photos, voice notes, and settings stay strictly private and gitignored so anyone who clones this repository gets their own fresh, private journal.

---

## Features

- **SCRL-Inspired Freeform Notebook Canvas:** Drag, resize, rotate, and layer text blocks, full-resolution photos, and minimal static icons anywhere on each spread.
- **Toggleable Horizontal Transitions:** Switch between **Physical Notebook Page Turn** and **Seamless SCRL Slide** (`Alt + ←` / `Alt + →` or click the arrows).
- **8 Per-Page Theme Presets + Custom Color Gradients:** Every page can have its own unique style—including *Buttercream Whimsy*, *Botanical Watercolor*, *Lavender Dream (Purple)*, *Blackpink*, *35mm Analog Film*, *Café Notebook*, *Minimal Editorial*, and *Midnight Ink*—plus custom 2-color smooth gradients and paper textures.
- **5 Authentic Film Photo Borders (+ Polaroid, Matte, Borderless):** 35mm Sprocket Horizontal, 35mm Film Strip, Vertical Film Gate, 120 Medium Format, and Darkroom Negative Scan—preserving 100% original full-resolution photos.
- **Live Voice-to-Text + Optional Audio Archive:** Free real-time browser dictation streams directly onto your page, with an optional toggle to archive your original voice clip alongside the entry, plus a **Quick Paste / AI Text** modal (with optional bring-your-own Gemini API polish).
- **Monthly Calendar & 4-Level Mood Tracking:** Track every journaled day with simple, clean mood icons (*Really Sad · A Little Bit Sad · A Little Bit Happy · Really Happy*).
- **Privacy & File Lock:** Passcode lock screen plus optional **AES-256-GCM at-rest file encryption** for entry files.
- **Multi-Device Website Mode (Mac, iPad, iPhone — \$0 Free):** Automatically connects directly to each person's own **Google Drive** via Google Sign-In when deployed to free **GitHub Pages** (see [DEPLOY_FREE_WEBSITE.md](./DEPLOY_FREE_WEBSITE.md)).
- **Dual Local + Google Drive Mode:** When run locally on Mac (`npm run dev`), saves locally *and* mirrors automatically to your **Google Drive for Desktop** folder so everything is safely stored in two places.
- **Crisp 3x PDF Export:** One-click **Save PDF** saves Retina-sharp spreads into `PDFs/<date>.pdf` right in Google Drive for instant iPhone/iPad viewing.

---

## Quick Start (For You & Friends)

### 1. Prerequisites
- [Node.js](https://nodejs.org/) v20+ installed.
- *(Optional, for Google Drive sync)* [Google Drive for Desktop](https://www.google.com/drive/download/) installed and signed in.

### 2. Install & Run Locally
```bash
npm install
npm run dev
```

Then open **http://localhost:5173** in Chrome, Edge, or Safari (Chrome/Edge/Safari provide the best built-in free live voice-to-text!).

### 3. Connect Your Google Drive Mirror Folder
1. Click **Settings** in the top-right corner.
2. Keep your **Primary Local Folder** (defaults to `./diary-data` inside this folder, gitignored).
3. In **Google Drive Sync Folder**, click the auto-detected Google Drive suggestion (or paste your Google Drive folder path, e.g. `~/Library/CloudStorage/GoogleDrive-you@gmail.com/My Drive/Perfect Diary`).
4. Click **Save Settings** — every entry, full-resolution photo, and voice clip is now saved to **both** places automatically!

---

## Folder Layout (Private & Gitignored)

```text
diary-data/
└── entries/
    └── 2026-12-19/
        ├── entry.json          # (or entry.enc when AES-256 encryption is enabled)
        └── media/
            ├── photo-*.jpg     # Full original resolution
            └── voice-*.webm    # Optional saved voice recordings
```
