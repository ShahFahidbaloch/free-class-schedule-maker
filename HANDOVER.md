# FreeClassSchedule.com — Complete A-to-Z Project Handover

> **Purpose of this file:** Give this single document to any AI engineer/agent so it understands the entire codebase, architecture, state contracts, completed fixes, SEO/AEO setup, and deployment/verification workflow **without** wasting context tokens re-reading thousands of lines of code.

---

## 1. Project Identity & Tech Stack

- **Live Production URL:** `https://freeclassschedule.com`
- **GitHub Repo:** `https://github.com/ShahFahidbaloch/free-class-schedule-maker` (`main` branch)
- **Workspace Directory:** `class-schedule-optimizer/`
- **Founder / Owner:** **Shah Fahid** (`Full Stack AI Engineer`), `hello@freeclassschedule.com`
- **Stack (`package.json`):**
  - `astro` `^7.4.4` (`output: "static"`, `dist/`)
  - `react` / `react-dom` `^19.3.1` (`@astrojs/react` `^7.1.2`)
  - `tailwindcss` `^4.3.3` (`@tailwindcss/vite` `^4.3.3`)
  - `@astrojs/sitemap` `^3.7.4`
  - `lucide-react` `^1.64.0`, `html-to-image` `^1.11.13`, `canvas-confetti` `^1.9.4`
  - `wrangler` `^4.156.0` (Cloudflare Pages deployment)
  - `puppeteer-core` `^25.16.0` (uses local MS Edge at `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe` for live production QA)
- **Latest Verified Commit:** `3b660f6` (54 built static pages, 49 sitemap URLs, 0 broken images, 0 non-canonical internal links, all live production tests passing).

---

## 2. Build & Production Deploy Workflow (Critical!)

> **IMPORTANT:** `git push origin main` does **NOT** automatically deploy to `https://freeclassschedule.com`. Production is hosted on **Cloudflare Pages** and must be deployed with `wrangler`.

```powershell
# 1. Build (runs image existence + XML audit -> astro build -> 54-page HTML image crawl)
cd class-schedule-optimizer
npm run build

# 2. Audit internal canonical links & sitemap (must report Total issues: 0)
node scripts/audit_canonical_links.cjs

# 3. Deploy dist/ to Cloudflare Pages
npx wrangler pages deploy dist --project-name=class-schedule-optimizer --branch=master
```

- **Shell Note (Windows PowerShell 5.1):** Do not use `&&` or `||`; use `;` and `if ($?) { ... }`.

---

## 3. Architecture & Complete File Map

### Core Layout & Tool Components
- `src/layouts/Layout.astro`:
  - Shared `<head>`, canonical URL, hreflang alternates (`en`, `es`, `tl`, `ja`, `fr`, `de`, `pt`, `ko`), dark-mode inline script, navbar, responsive stacked footer (`Product / Company / Legal`), and site-wide JSON-LD `@graph` (`Organization` → `Person` Shah Fahid → `WebSite` → `SoftwareApplication`).
  - Constant `FOUNDER_SAMEAS` in `Layout.astro` holds owner social URLs (leave empty unless owner provides real URLs).
- `src/components/AcademicStudioApp.tsx` (~4,400 lines):
  - The entire interactive Schedule Studio (`/app/` and `/[lang]/app/`).
  - Wrapped in a React `ErrorBoundary` so field exceptions show a recoverable inline message instead of a white screen.
  - Key subsystems inside `AcademicStudioApp.tsx`:
    - **Time Utilities & Native Time Inputs:** `parseFlexibleTime`, `formatTime12`, `formatClassTimeRange`, `minutesToTime12`, `time24To12`, `time12To24`. Uses native `<input type="time" step="900">` in Add/Edit modals (never re-introduce a custom text combobox).
    - **Responsive Grid (`renderDayColumn`) & `AutoFitTime`:**
      - `AutoFitTime` (`inline-block whitespace-nowrap leading-none`, `useLayoutEffect` + `ResizeObserver`) auto-shrinks font size (`9.5px` → `6.5px`, or `scaleX` down to `0.45` for 3-lane overlaps) in split-lane blocks so times **never** truncate with `…` or clip. (`inline-block` is required because `display: inline` returns `scrollWidth === 0` in Chrome.)
      - Short blocks (`heightPx < 85`, i.e., `< 75 min`) use a compact 2-line layout (no room line).
      - Dynamic grid hours (`DEFAULT_GRID_START_HOUR = 6` AM to `DEFAULT_GRID_END_HOUR = 22` / 10 PM) cover early nursing clinicals (`06:30 AM`) and teacher bus duty (`07:35 AM`).
      - Mobile (`< 768px` / `≤ 480px`): single-day segmented tabs (`Mon–Fri` or `Mon–Sun` in 7D), bottom nav (`Day, Tasks, +, Optimize, Export`), `pb` clearance above fixed nav, sticky modal submit footer, compact 1-line sample hint banner.
    - **No 1-Click Block Delete:** Clicking any grid block opens the Edit modal. Deletion happens **only** inside the Edit modal via `confirmDeleteInModal` (`Delete Class` → `Confirm Delete` / `Keep`).
    - **Honest Gap Optimizer (`handleOptimizeGaps`):**
      - Wrapped in `try/catch`, uses `calculateScheduleIdleGaps` (with `c.sections.find(...) || c.sections[0]` fallback), computes `realMoves` strictly as the exact diff between original and candidate courses (`from !== to`), and guarantees `Before - After = Saved` arithmetic matches.
      - If no move reduces total idle wait, shows honest toast `"Your schedule is already compact — no change reduces your idle gaps."` (no confetti).
    - **Toast System (`showToast` / `bannerTimeoutRef`):** Cancels prior toast timers before setting a new toast so back-to-back actions (like loading a preset then clicking Optimize) never wipe out the new toast.
    - **Exports & Sharing:** PNG (`html-to-image`, full untruncated titles + `"Made with FreeClassSchedule.com"` footer + toast), Print/PDF (with branding + toast), `.ICS` calendar export (toast), Share URL (`#plan=...&name=...`), and Embed code (`/embed/`).
- `src/components/EmbedScheduleView.tsx`: Read-only schedule widget for `/embed/` with `"Powered by FreeClassSchedule.com"` followable `<a>` link and `noindex` on embed/share views.
- `src/data/schedulePresets.ts`: 5 major presets (`Nursing Student`, `Computer Science`, `Engineering`, `Pre-Med`, `Business`) + shared `DEFAULT_SAMPLE_COURSES` constant used identically by Studio, homepage hero preview, and `/embed/` fallback.
- `src/data/i18nData.ts`: Translations/locales for `en`, `es`, `tl`, `ja`, `fr`, `de`, `pt`, `ko`.

### Pages (`src/pages/`) — 54 Built Static HTML Pages, 49 Sitemap URLs
- **Core App & Utility:**
  - `index.astro` (`/`), `app.astro` (`/app/`), `embed.astro` (`/embed/` — noindex), `editor.astro` (redirects to `/app/`), `templates.astro` (redirects to `/class-schedule-template/`, excluded from sitemap)
  - `[lang]/index.astro` & `[lang]/app.astro` (`/ja/`, `/es/`, `/it/`, `/fr/`, `/pt/`, `/ko/`, `/de/`, `/tl/` — **22/43 GSC clicks come from language homepages; do not break them**)
- **Company / Legal:** `about.astro` (Founder: Shah Fahid, `SF` monogram), `contact.astro`, `privacy-policy.astro` (**contains required AdSense disclosure — do not alter**), `terms-of-service.astro`, `404.astro`, `500.astro`
- **Landing Pages:**
  - `college-schedule-maker.astro` (15-credit balanced blueprint fixed so rows & total agree)
  - `school-schedule-maker.astro`
  - `study-schedule-maker.astro`
  - `class-schedule-template.astro`
  - `block-schedule-maker.astro`
  - `weekly-schedule-maker.astro`
  - `pcc-class-schedule.astro` (Updated S1: `"PCC Class Schedule & Schedule of Classes Guide — Build Your Timetable"`, covers Pasadena LancerPoint & Portland MyPCC, fictional CRN table)
  - `uf-class-schedule.astro` (Updated S3: `"UF Class Schedule & ONE.UF Planner — Avoid Conflicts During Drop/Add"`, 4-step checklist + 11-period conversion chart)
  - `nursing-school-schedule-maker.astro` (matches Nursing preset byte-for-byte, `06:30–18:45` clinical)
  - `homeschool-schedule-maker.astro`
  - `teacher-schedule-maker.astro`
  - `work-and-class-schedule-maker.astro`
  - `timetable-maker.astro` (Updated S4: includes both `"timetable maker"` and `"time table maker"`, school + college examples)

### Blog Collection (`src/content/blog/` + `src/pages/blog/`)
- `src/content.config.ts`: Zod schema for `blog` collection (`author` defaults to `'Academic Productivity Lab'`, overridden to `'Shah Fahid'`).
- `src/pages/blog/index.astro`: Lists all 13 posts sorted newest-first with canonical trailing-slash links.
- `src/pages/blog/[...slug].astro`: Renders `Shah Fahid` (`Full Stack AI Engineer`) byline, `BlogPosting` JSON-LD, and `/images/studio-preview.png` hero screenshot.
- **13 Blog Posts (`.md`):**
  1. `pcc-schedule-of-classes-crn-guide.md` (**B1**, Nov 28, ~1,401 words)
  2. `nursing-school-schedule-clinical-rotations.md` (**B2**, Nov 28, ~1,364 words)
  3. `how-to-make-a-timetable-for-school-and-college.md` (**B3**, Nov 28, ~1,281 words)
  4. `how-to-read-course-catalog-and-crn.md` (**S2**, quick-answer box + CRN table + common mistakes)
  5. `mwf-vs-tth-classes-guide.md` (**S5**, quick verdict table + Choose MWF/TTh bullets)
  6. `how-many-credits-per-semester.md` (links to `/nursing-school-schedule-maker/`)
  7. `how-to-add-class-schedule-to-google-calendar.md`
  8. `how-to-optimize-college-schedule.md`
  9. `engineering-majors-guide-to-conflict-free-timetables.md`
  10. `ab-block-schedule-explained.md`
  11. `first-semester-freshman-schedule-guide.md`
  12. `how-to-make-an-exam-study-timetable.md`
  13. `how-student-feedback-shapes-free-class-schedule-maker.md`

### Static Assets (`public/`)
- `public/llms.txt`: Plain-text AEO/LLM directory file, referenced in `public/robots.txt` (`# llms.txt: https://freeclassschedule.com/llms.txt`).
- `public/robots.txt`: Allows AI crawlers, disallows `/cdn-cgi/` (Cloudflare email-protection 404 fix), links sitemap.
- `public/images/studio-preview.png` & `studio-mobile-preview.png`: Real PNG screenshots used across hero sections and blogs (replaced fragile SVGs).
- `public/_redirects` & `public/_headers`: Cloudflare Pages redirect/header rules (no-slash → slash 308, `www` → apex, `/editor` → `/app/`).

---

## 4. LocalStorage & URL State Contracts (Do Not Break!)

- `class_schedule_plans_v3`: Array of up to 3 plans (`Plan A`, `Plan B`, `Plan C`), each with `{ id, name, courses, tasks }`.
- `class_schedule_active_plan_v1`: Active plan ID (`'plan-a' | 'plan-b' | 'plan-c'`).
- `class_schedule_optimizer_state_v2`: Legacy single-plan key — **auto-migrated into Plan A on first load**; never break migration or wipe user data.
- `class_schedule_undo_snapshot_v1`: Persistent 1-level undo snapshot surviving page reloads (written on preset load, reset, start-empty, optimizer apply, delete).
- `class_schedule_include_weekend_v1`: `'true' | 'false'` (5D vs 7D persistence across reloads).
- `theme`: `'dark' | 'light'`.
- **Share URL Hash (`#plan=<encoded>&name=<planName>`):** Imports into matching existing plan name (no duplicate tab creation) or current active plan, saves to `localStorage`, and shows confirmation banner.

---

## 5. Verification & QA Scripts (`scripts/`)

Run these commands directly instead of writing ad-hoc checks:

| Script | Purpose | Command |
| :--- | :--- | :--- |
| **Build-time image & SVG audit** | Fails build if any local image is missing or SVG XML is invalid; crawls all 54 built HTML files | `npm run build` |
| **Canonical internal-link audit** | Scans `dist/**/*.html` and `dist/sitemap-0.xml` for `http://`, `www.`, or missing trailing slashes | `node scripts/audit_canonical_links.cjs` |
| **Live Studio full regression** | Puppeteer against `https://freeclassschedule.com`: F1–F4, time typing, undo across reload, 7D persistence, export toast, dark mode, `/embed/`, images | `node scripts/verify_live_prod.cjs` |
| **Live G1 & G2 check** | Verifies 5D & 7D 3-lane overlap time rendering (`AutoFitTime`) + Nursing Optimize across 2 tabs & hard reload | `node scripts/verify_g1_g2_live.cjs` |
| **Live SEO, B1–B3 & i18n check** | Verifies S1–S7, B1–B3 word counts/links/FAQs, `/blog/` index, live `sitemap-0.xml`, and `/ja/`, `/es/`, `/it/`, `/fr/`, `/pt/`, `/ko/` | `node scripts/verify_seo_b1_b3_live.cjs` |

> **Note for Headless Browser Image Checks:** Some below-the-fold `<img>` tags use `loading="lazy"`. Always check `fetch(img.src)` HTTP status if `!img.complete || img.naturalWidth === 0`, or scroll every `<img>` into view with sufficient wait time.

---

## 6. Non-Negotiable Guardrails for Future Edits

1. **Preserve all canonical URLs & trailing slashes:** All internal links (`<a href>`, markdown links, JSON-LD `@id`/`url`/`item`) must use `https://freeclassschedule.com/.../` (trailing slash). Never link to `http://`, `www.`, or no-slash routes.
2. **Do not touch `privacy-policy.astro` AdSense disclosure.**
3. **Keep black/white design system, real Lucide icons, and real PNG Studio screenshots** (no stock photos, no AI illustrations).
4. **Never invent testimonials, user counts, or `FOUNDER_SAMEAS` URLs.**
5. **Always verify changes on LIVE `https://freeclassschedule.com` after `wrangler pages deploy`**, not just locally.
