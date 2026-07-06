# Project Guidelines

## Overview
This is a landscape photography portfolio website for Michael Borden Photography (michaelbordenphotography.com). Built with Jekyll and deployed on GitHub Pages.

## Architecture
- **Framework:** Jekyll static site generator with GitHub Pages
- **Styling:** SCSS partials in `_sass/`, compiled from `assets/css/main.scss`
- **JavaScript:** Vanilla JS only — no frameworks, no jQuery, no build tools
- **Galleries:** Data-driven via `_data/galleries.yml` — templates loop over this file
- **Lightroom Sync:** Node.js scripts in `scripts/` fetch photos from Adobe Lightroom CC API
- **GitHub Actions:** `.github/workflows/sync-lightroom.yml` auto-syncs Lightroom albums weekly

## Design Principles
- **Dark/moody theme** — near-black backgrounds (#0d0d0d), light text (#f0f0f0)
- **Accent color:** Blue (#6bb5e8) — used for hover states, links, highlights
- **Photos are the hero** — minimal UI, generous whitespace, no competing colors
- **Mobile-first** — styles default to mobile, scale up via min-width media queries
- **Breakpoints:** 576px, 768px, 1024px, 1200px (defined in `_sass/_variables.scss`)

## Typography
- **Headings:** Playfair Display (serif) via Google Fonts
- **Body:** Lato (sans-serif) via Google Fonts
- **Never** add additional font imports without explicit request

## Code Style
- SCSS uses BEM-lite naming (`.gallery-item`, `.gallery-caption`)
- CSS variables defined in `_sass/_variables.scss` — always use variables for colors, spacing, fonts
- JavaScript uses IIFEs to avoid polluting global scope (except `window.openLightbox`)
- No inline styles unless needed for dynamic "Coming Soon" placeholders
- Use `loading="lazy"` on all gallery/below-fold images
- Use semantic HTML with ARIA labels for interactive elements

## Build and Test
```
bundle exec jekyll serve        # Local dev server at localhost:4000
```
`scripts/sync-lightroom.js` (run via the GitHub Actions workflow, or manually with Adobe API
credentials) is the **sole source of truth** for gallery photos and `_data/galleries.yml`.
Never hand-edit `galleries.yml` or populate it from local files.
`scripts/generate-gallery-data.js` is a schema-parity fallback only (e.g. recovering a
corrupted data file from images already on disk) — it is not part of the normal workflow.

## Gallery Data Schema
Each gallery in `_data/galleries.yml`: `name`, `slug`, `description`, `cover` (filename),
`cover_thumb` (thumb-relative path or `""`), `photos` — each photo has `filename`, `thumb`
(`"thumbs/{filename}"` or `""` if no thumbnail rendition exists), `alt`, and optional `width`/`height`
(omitted if dimensions couldn't be read). Templates must degrade gracefully when `thumb`,
`width`, or `height` are absent.

## Conventions
- Gallery photos live in `assets/images/gallery/{slug}/`, thumbnails in `assets/images/gallery/{slug}/thumbs/`
- Nav (`_includes/header.html`) and the homepage are generated from `site.data.galleries` —
  adding a gallery does NOT require editing the nav. It requires: (1) a Lightroom album +
  entry in `scripts/lightroom-config.json`, and (2) a root stub page `{slug}.html` with
  `layout: gallery` front matter (GitHub Pages can't run custom generators to create this automatically)
- The `scripts/lightroom-config.json` maps Lightroom album names → gallery slugs, and sets
  `renditionSize` (full) / `thumbnailSize` (grid thumb)
- CNAME must stay as `michaelbordenphotography.com`
- Never remove or modify the `Photos/` directory (legacy backup, excluded from build)
