# Project Guidelines

Single source of truth for AI assistant instructions in this repo — `CLAUDE.md` at the
repo root imports this file. Edit guidelines here, not there.

## Overview

Landscape photography portfolio for Michael Borden Photography (michaelbordenphotography.com). Jekyll static site deployed on GitHub Pages, with gallery content auto-synced from Adobe Lightroom CC.

## Model roles & delegation

This is a solo static-site repo — no custom `backend-engineer`/`database-engineer`-style
agents exist here. Delegation means picking the right built-in agent/skill and, where it
supports a `model` override, pinning it to the tier below. Don't deviate from this table.

| Tier | Role | Where |
|---|---|---|
| Fable | Advisor only — judgment, taste, architecture calls | One self-contained question via `Agent` (`model: fable`) from the main session. Never for implementation, review, or routine work — ask once, get the answer, hand execution back to Sonnet. |
| Opus | Multi-step reasoning — planning, review | Spawn `Plan` with `model: opus` for implementation plans; run the `code-review` skill (defaults to Opus-grade effort at `high`/`max`/`ultra`) before calling nontrivial changes done. |
| Sonnet | All implementation/coding | The default model for this main session, and for `Explore`/`general-purpose` agent spawns doing search, multi-step execution, or coding. |
| Haiku | Mechanical, bulk chores | No dedicated agent exists here — spawn `general-purpose` with an explicit `model: haiku` override (e.g. renames, repetitive formatting sweeps), and spot-check its output before trusting it. |

- Fable is advisor-only: never spawn it to write code, run the dev server, or do
  anything reversible — it answers one hard question and steps back.
- Don't spawn an agent (at any tier) for something the current model can do in 1–2 tool
  calls — that's overhead, not delegation.
- Run the `code-review` skill on nontrivial changes before considering them done.

## MCP usage

- **Playwright** — browser/UI verification against the local Jekyll dev server; prefer the `verify` skill for mobile/desktop screenshot QA over calling Playwright tools ad hoc.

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

**Content flow:** Lightroom albums → sync script (using the album→slug mapping and rendition sizes in `scripts/lightroom-config.json`) → photos in `assets/images/gallery/{slug}/` + thumbnails in `assets/images/gallery/{slug}/thumbs/` → `_data/galleries.yml` → templates loop over `site.data.galleries` (ordered/grouped via `_data/gallery_meta.yml`).

**Highlights and full collection.** Every gallery has two pages: `/{slug}/` (`layout: gallery`, up to 10 highlights) and `/{slug}/all/` (`layout: gallery-all`, up to 100 square previews that use thumbnails only; the large file loads in the lightbox). The "See the full collection" button appears only when there are more photos than highlights. In Lightroom, the album `Montana` holds the collection and the optional `Montana Highlights` picks the highlights; without it, the first 10 photos are used. The sync writes highlights first in `photos`, and the split logic lives once in `_includes/gallery-limit.html`; the grid is `gallery-photos.html`. Limits are in `scripts/lightroom-config.json` (the templates also default to 10 and 100). Empty galleries, and full pages with nothing extra to show, are marked `noindex`.

**Presentation metadata.** `_data/gallery_meta.yml` is a small *hand-maintained* ordered list (`slug`, `category` = `landscape`/`study`/`portrait`, optional `cover` filename). It sets display order, grouping (landscape = large cards first, studies = small cards second) and cover overrides for Home, Portfolio, the nav and "Next gallery". Photos, names and alt text still come only from the sync. A gallery missing from the file is still shown, after the listed ones, as landscape. **Galleries with no photos are hidden everywhere** (no "Coming Soon" cards, no nav badges). The ordering/grouping logic lives once in `_includes/gallery-order.html`; cover cards are `gallery-card.html` (cover resolution in `gallery-cover.html`).

**Nav, Home and Portfolio are generated** from `site.data.galleries` + `gallery_meta.yml` (`_includes/header.html`, `index.html`, `pages/portfolio.html`). Adding a gallery does NOT require editing the nav; it requires: (1) a Lightroom album + entry in `scripts/lightroom-config.json`, (2) two stub pages, `pages/galleries/{slug}.html` (`layout: gallery`) and `pages/galleries/{slug}-all.html` (`layout: gallery-all`) (GitHub Pages can't run custom generators to create these automatically — see `minneapolis.html` and `minneapolis-all.html` for the pattern), and (3) optionally a line in `_data/gallery_meta.yml` for its category/position/cover (unlisted galleries default to landscape, after the listed ones).

**Static pages** in `pages/`: `portfolio`, `prints` (Prints & Licensing), `services`, `about`, `contact`, `privacy`. Prints/Services/Contact are email-only (`mailto:` from `site.social.email`; the Formspree block in `contact.html` stays dormant behind `site.formspree_id`). Never invent facts in copy (prices, paper, sizes, turnaround, service area).

**Gallery data schema** (each entry in `galleries.yml`): `name`, `slug`, `description`, `cover` (filename), `cover_thumb` (thumb-relative path or `""`), optional `highlight_count` (only when a Highlights album exists), and `photos` — each with `filename`, `thumb` (`"thumbs/{filename}"` or `""`), `alt`, and optional `medium` (`"medium/{filename}"`, 1280px, highlights only) and `width`/`height`. Templates must degrade gracefully when `thumb`, `medium`, `width`, or `height` are absent.

**Front end:** SCSS partials in `_sass/` compiled from `assets/css/main.scss`. Vanilla JS only in `assets/js/` — no frameworks, no jQuery, no build tools. `scripts/`, `docs/`, `README.md`, and `Photos/` (plus the git-ignored `.local/`) are excluded from the Jekyll build (`_config.yml`).

**No third-party libraries:** do not add JS or CSS libraries, frameworks, or font imports without explicit owner approval. The homepage hero is a static image with no JS dependency.

## Design System

- **Dark/moody theme:** near-black backgrounds (#0d0d0d), light text (#f0f0f0); accent blue (#6bb5e8) for hover states, links, highlights. Photos are the hero — minimal UI, no competing colors.
- **Typography:** Playfair Display (headings), Lato (body) via Google Fonts. Never add font imports without explicit request.
- **Mobile-first:** styles default to mobile, scale up via min-width media queries. Breakpoints 576/768/1024/1200px in `_sass/_variables.scss`.
- Always use the CSS variables in `_sass/_variables.scss` for colors, spacing, fonts. SCSS uses BEM-lite naming (`.gallery-item`, `.gallery-caption`).
- JavaScript uses IIFEs to avoid polluting global scope (no globals). No inline styles except Liquid-driven custom properties (`--reveal-i` stagger).
- Use `loading="lazy"` on gallery/below-fold images and semantic HTML with ARIA labels on interactive elements.

## Hard Constraints

- `CNAME` must stay `michaelbordenphotography.com`.
- Never remove or modify the `Photos/` directory (legacy backup, excluded from build).

## Reference Docs

Tracked in git:
- `README.md` — tech stack overview.
- `docs/lightroom-setup.md` — Adobe API credential setup; `docs/google-analytics-setup.md` — GA4 guide.

Local-only in `.local/` (git-ignored, not in the repo — may be absent on a fresh clone):
- `.local/plan.md` — living backlog of future enhancements. Update checkboxes there as items complete; don't delete lines.
- `.local/agent-instructions.md` — original design strategy/philosophy for the site.
- `.local/ecommerce-roadmap.md` — guide for the ecommerce backlog item.
- `.local/image-pipeline.md` — step-by-step guide for adding `sharp` to the sync pipeline (WebP renditions + a proper multi-size favicon set); closes two plan.md §5 items.
- `.local/hosting-migration.md` — runbook for moving off GitHub Pages to Cloudflare Pages (triggers, DNS cutover, rollback) if/when the plan.md §5 CDN item fires.
