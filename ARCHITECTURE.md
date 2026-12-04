# ARCHITECTURE.md — ClosetKeeper

## 1. Executive Summary & Tech Stack

**ClosetKeeper** is a mobile-first, installable PWA for digitizing a personal wardrobe, tracking laundry status, organizing extras (jewelry, bags, footwear), and generating occasion- and season-aware outfit suggestions.

### Tech Stack Overview
* **Framework:** Next.js 16 (App Router), React 19, TypeScript
* **Styling:** Tailwind CSS 4 (mobile-first responsive UI with safe-area support)
* **PWA:** Web App Manifest (`src/app/manifest.ts`), iOS & Android icons, minimal Service Worker (`public/sw.js`)
* **State Management:** React Context API (`AuthContext`, `WardrobeContext`)
* **Backend & Database:** Supabase (PostgreSQL, Email Auth, Storage bucket for item photos)
  * Includes a browser `localStorage` fallback when Supabase env vars are not configured
* **AI Services:** Google Gemini via Next.js API routes (auto-tagging photos & outfit recommendations), with local heuristic fallbacks
* **Image Processing:** Client-side HTML5 Canvas (`cropDataUrl`, `compressDataUrl`, `detectDominantColor`)
* **Hosting & Scheduled Jobs:** Vercel (GitHub auto-deploy + Vercel Cron keep-awake ping)

---

## 2. High-Level System Architecture

```text
+-------------------------------------------------------------------------+
|                       CLIENT (Browser / Installed PWA)                  |
|                                                                         |
|  Next.js App Router UI (Home, Wardrobe, Add Item, Outfits, Extras, You) |
|  Context Layer: AuthContext + WardrobeContext                           |
|  Client Utilities: Canvas Crop/Compress, Friendly Errors, OfflineBanner |
+-------------------+---------------------------------+-------------------+
                    |                                 |
                    v                                 v
+-----------------------------------+   +---------------------------------+
|   NEXT.JS API ROUTES (Vercel)     |   |     SUPABASE (Cloud Backend)    |
|                                   |   |                                 |
|  • POST /api/auto-tag             |   |  • Auth (Email / Password)      |
|  • POST /api/suggest-outfits      |   |  • PostgreSQL:                  |
|  • GET  /api/cron/keep-awake      |   |      clothing_items             |
|      (Vercel Cron every 3 days)   |   |      saved_outfits              |
+-------------------+---------------+   |      capsules                   |
                    |                   |      misc_cards                 |
                    v                   |  • Storage (clothing images)    |
+-----------------------------------+   +---------------------------------+
|       GOOGLE GEMINI API           |
|  (Vision tagging + Outfit ideas)  |
+-----------------------------------+
```

---

## 3. Directory Structure

```text
closet-keeper/
├── ARCHITECTURE.md
├── PRD.md
├── vercel.json                        # Vercel Cron schedule (/api/cron/keep-awake)
├── public/
│   ├── sw.js                          # Minimal service worker for PWA installability
│   └── icons/                         # 192x192 and 512x512 PWA icons
├── supabase/
│   ├── SETUP.md                       # Step-by-step Supabase setup guide
│   ├── schema.sql                     # Full schema + storage policies
│   ├── schema-outfits-capsules.sql
│   ├── schema-misc.sql
│   └── schema-wear-count.sql
└── src/
    ├── app/
    │   ├── layout.tsx                 # Root layout, fonts, PWA/viewport metadata
    │   ├── manifest.ts                # Dynamic /manifest.webmanifest
    │   ├── apple-icon.png             # 180x180 iOS Home Screen icon
    │   ├── page.tsx                   # Home / Morning Ritual Dashboard
    │   ├── auth/page.tsx              # Sign in, Sign up, Password reset
    │   ├── wardrobe/page.tsx          # Wardrobe grid, search, filters
    │   ├── add-item/page.tsx          # Single & bulk item upload
    │   ├── generator/page.tsx         # Outfit builder & AI suggestions
    │   ├── misc/page.tsx              # Extras (jewelry, bags, sandals, etc.)
    │   ├── capsule/page.tsx           # Capsule wardrobe planner
    │   ├── pack/page.tsx              # Trip packing helper
    │   ├── profile/page.tsx           # Account, preferences, sign out
    │   └── api/
    │       ├── auto-tag/route.ts      # Gemini vision auto-tagging endpoint
    │       ├── suggest-outfits/route.ts # Gemini outfit suggestion endpoint
    │       └── cron/keep-awake/route.ts # Secured DB ping for free-tier Supabase
    ├── components/
    │   ├── AppShell.tsx               # Header, OfflineBanner, AuthGate, BottomNav
    │   ├── common/                    # Header, BottomNav, WeatherChip, OfflineBanner, PwaRegister
    │   ├── home/                      # HomeDashboard
    │   ├── wardrobe/                  # WardrobeGrid, ItemCard, FilterBar, EditItemSheet
    │   ├── add-item/                  # ImageUploader, ImageCropper, TaggingForm, BulkImport
    │   ├── generator/                 # OutfitBuilder, OutfitSuggestions, OutfitCard
    │   └── misc/                      # MiscCardTile, MiscCardSheet, MiscPhotoPicker
    ├── context/
    │   ├── AuthContext.tsx            # Supabase session & user gender profile
    │   └── WardrobeContext.tsx        # Items, outfits, capsules, extras state + sync
    ├── lib/
    │   ├── supabase/                  # client.ts, config.ts, auth.ts
    │   ├── *Repository.ts             # Supabase CRUD + Storage upload helpers
    │   ├── local*.ts                  # LocalStorage fallback helpers
    │   ├── imageProcess.ts            # Canvas crop, compress, dominant color
    │   ├── autoTag.ts                 # Client caller for /api/auto-tag + local fallback
    │   ├── matchingEngine.ts          # Rule-based outfit pairing engine
    │   ├── friendlyError.ts           # Human-friendly network/offline error mapping
    │   └── constants.ts               # Categories, colors, occasions, seasons, sizes
    └── types/
        └── index.ts                   # Shared TypeScript models
```

---

## 4. Core Data Flows

### Flow 1: Adding an Item (Photo → Crop → Auto-Tag → Save)
1. User selects a photo via camera or gallery in `ImageUploader` (or `MiscPhotoPicker` in Extras).
2. `ImageCropper` opens so the user can crop (or skip crop).
3. `imageProcess.ts` crops and compresses the photo on HTML5 Canvas (`< 200KB`).
4. `autoTag.ts` sends a downscaled image to `POST /api/auto-tag` (Google Gemini) and refines color using local dominant-color detection. If the API is unavailable, it falls back to local heuristics.
5. On Save, `itemsRepository.ts` uploads the image to Supabase Storage and inserts the row into `clothing_items`.

### Flow 2: Outfit Suggestions
1. User selects an occasion, season, and clean-only filter in `/generator`.
2. `POST /api/suggest-outfits` asks Google Gemini to build coordinated outfits from the user's catalog.
3. If Gemini is unavailable or unconfigured, `matchingEngine.ts` generates rule-based combinations locally (Top + Bottom or One-Piece, prioritized by least recently worn).

### Flow 3: Keeping Free-Tier Supabase Awake
1. `vercel.json` schedules `GET /api/cron/keep-awake` every 3 days (`0 0 */3 * *`).
2. The route validates `Authorization: Bearer <CRON_SECRET>` and runs a lightweight `SELECT id FROM capsules LIMIT 1` query against Supabase so the free-tier database stays active.

---

## 5. Environment Variables

| Variable | Scope | Purpose |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Client & Server | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Client & Server | Supabase public anon key |
| `GEMINI_API_KEY` | Server only | Google Gemini API key for auto-tag & outfit suggestions |
| `CRON_SECRET` | Server only (Production) | Bearer token authenticating Vercel Cron calls to `/api/cron/keep-awake` |
