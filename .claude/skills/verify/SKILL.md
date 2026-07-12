---
name: verify
description: Visually verify site changes by serving the Jekyll site locally and screenshotting key pages with Playwright at mobile and desktop widths. Use after any change to layouts, includes, SCSS, JS, or gallery templates.
---

# Verify — Michael Borden Photography

This site has no tests or linters; verification means looking at the rendered site.
Photos are the hero — a regression here is almost always visual (broken grid, missing
images, horizontal scroll, dead lightbox).

## 1. Serve the site

Start the dev server in the background and wait until it responds:

```
bundle exec jekyll serve
```

Poll `http://localhost:4000` until it returns 200 (usually < 15s). Note: development
builds intentionally omit the Google Analytics snippet (`jekyll.environment` guard in
`_includes/analytics.html`) — its absence locally is correct, not a bug.

## 2. Capture the key states (Playwright MCP tools)

At **desktop** (1280×900 via `browser_resize`), then **mobile** (375×812):

1. **Homepage** `http://localhost:4000/` — hero renders, gallery cover grid populated.
2. **Gallery page** `http://localhost:4000/boundary-waters/` — grid of photos, captions,
   lazy-loading attributes on below-fold images.
3. **Lightbox open** — click the first `.gallery-item`; confirm the overlay activates,
   image loads, counter shows "1 / N", close button focused.
4. **Mobile nav** — at 375px, open the hamburger menu and confirm gallery links render
   (nav is generated from `site.data.galleries`).

Take a screenshot of each state.

## 3. Assertions

Run via `browser_evaluate` / console inspection:

- **No horizontal scroll**: `document.documentElement.scrollWidth <= window.innerWidth`
  on every page at both widths.
- **No console errors**: check `browser_console_messages` after each navigation.
- **Images resolve**: no broken-image icons; spot-check one `img.naturalWidth > 0`.
- **Footer/social**: icons render only when real URLs are configured in `_config.yml`.

## 4. Clean up

Stop the background Jekyll server when done. Report what was checked, with screenshots,
and call out anything that looks off rather than silently passing it.
