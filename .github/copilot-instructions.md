# Project Guidelines

Single source of truth for AI assistant instructions in this repo — `CLAUDE.md` at the
repo root imports this file. Edit guidelines here, not there.

## Overview

Landscape photography portfolio for Michael Borden Photography (michaelbordenphotography.com). Jekyll static site deployed on GitHub Pages, with gallery content auto-synced from Adobe Lightroom CC.

## Model roles & delegation

Use the most specific agent for the task: delegate implementation down, escalate judgment up.

| Tier | Role | Where |
|---|---|---|
| Fable | Judgment, taste, architecture calls | main session, or the `oracle` agent |
| Opus | Multi-step reasoning — planning, review, debugging | `code-reviewer`; spawn `Plan` with `model: opus` |
| Sonnet | All implementation/coding | `backend-engineer`, `frontend-engineer`, `database-engineer` |
| Haiku | Mechanical chores | `quick-task` — it self-verifies; the parent still spot-checks its output |

- Route coding work to the matching Sonnet agent rather than implementing inline in an expensive main session — but don't spawn an agent for something the current model can do in 1–2 tool calls.
- Escalation: the parent needn't be the top model. Any session (e.g. an Opus main) sends `oracle` (Fable) one self-contained hard question; the answer returns and work continues at the cheaper tier. One call per hard decision, never routine work.
- Run `code-reviewer` (Opus) on nontrivial changes before considering them done.

## MCP usage

- **Supabase** — inspection/debugging only (`list_tables`, `get_logs`, `get_advisors`, read-only `execute_sql`). Schema changes always go through Alembic in `backend/` — never `apply_migration`, which bypasses Alembic version history.
- **Playwright** — browser/UI verification; prefer the `visual-qa` skill for screenshot QA.
- **Vercel** — status/deploy via the `vercel:*` skills; never deploy unless explicitly asked.

## Commands

```
bundle exec jekyll serve        # Local dev server at localhost:4000
```

There are no tests or linters. Verify changes by running the dev server.

**Lightroom sync** (normally runs via GitHub Actions — weekly cron or manual `workflow_dispatch` on `.github/workflows/sync-lightroom.yml`; commits as `Auto-sync Lightroom galleries [skip ci]`):

```
node scripts/sync-lightroom.js  # Requires LIGHTROOM_API_KEY, LIGHTROOM_CLIENT_SECRET, LIGHTROOM_REFRESH_TOKEN
node scripts/auth-helper.js     # One-time OAuth flow to obtain the refresh token (see docs/lightroom-setup.md)
```

## Architecture

**Data-driven galleries.** `_data/galleries.yml` is the single source of gallery content, and it is *generated* — `scripts/sync-lightroom.js` is the sole source of truth. **Never hand-edit `galleries.yml`** or populate it from local files. (`scripts/generate-gallery-data.js` is a schema-parity fallback for recovering a corrupted data file from images already on disk — not part of the normal workflow.)

**Content flow:** Lightroom albums → sync script (using the album→slug mapping and rendition sizes in `scripts/lightroom-config.json`) → photos in `assets/images/gallery/{slug}/` + thumbnails in `assets/images/gallery/{slug}/thumbs/` → `_data/galleries.yml` → templates loop over `site.data.galleries`.

**Nav and homepage are generated** from `site.data.galleries` (`_includes/header.html`, `index.html`). Adding a gallery does NOT require editing the nav; it requires: (1) a Lightroom album + entry in `scripts/lightroom-config.json`, and (2) a root stub page `{slug}.html` with `layout: gallery` front matter (GitHub Pages can't run custom generators to create these automatically — see `minneapolis.html` for the pattern).

**Gallery data schema** (each entry in `galleries.yml`): `name`, `slug`, `description`, `cover` (filename), `cover_thumb` (thumb-relative path or `""`), and `photos` — each with `filename`, `thumb` (`"thumbs/{filename}"` or `""`), `alt`, and optional `width`/`height`. Templates must degrade gracefully when `thumb`, `width`, or `height` are absent.

**Front end:** SCSS partials in `_sass/` compiled from `assets/css/main.scss`. Vanilla JS only in `assets/js/` — no frameworks, no jQuery, no build tools. `scripts/`, `docs/`, `plan.md`, `agent-instructions.md`, and `Photos/` are excluded from the Jekyll build (`_config.yml`).

## Design System

- **Dark/moody theme:** near-black backgrounds (#0d0d0d), light text (#f0f0f0); accent blue (#6bb5e8) for hover states, links, highlights. Photos are the hero — minimal UI, no competing colors.
- **Typography:** Playfair Display (headings), Lato (body) via Google Fonts. Never add font imports without explicit request.
- **Mobile-first:** styles default to mobile, scale up via min-width media queries. Breakpoints 576/768/1024/1200px in `_sass/_variables.scss`.
- Always use the CSS variables in `_sass/_variables.scss` for colors, spacing, fonts. SCSS uses BEM-lite naming (`.gallery-item`, `.gallery-caption`).
- JavaScript uses IIFEs to avoid polluting global scope (exception: `window.openLightbox`). No inline styles except dynamic "Coming Soon" placeholders.
- Use `loading="lazy"` on gallery/below-fold images and semantic HTML with ARIA labels on interactive elements.

## Hard Constraints

- `CNAME` must stay `michaelbordenphotography.com`.
- Never remove or modify the `Photos/` directory (legacy backup, excluded from build).

## Reference Docs

- `plan.md` — living backlog of future enhancements (excluded from build). Update checkboxes there as items complete; don't delete lines.
- `agent-instructions.md` — original design strategy/philosophy for the site.
- `docs/lightroom-setup.md` — Adobe API credential setup; `docs/google-analytics-setup.md`, `docs/ecommerce-roadmap.md` — guides for backlog items.
