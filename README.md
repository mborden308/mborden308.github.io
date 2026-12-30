# Tech Stack

This website is a static photography portfolio built around a small, intentional stack:

- **Jekyll** for site generation and page/layout composition
- **GitHub Pages** for hosting and deployment
- **SCSS** partials in `_sass/`, compiled from `assets/css/main.scss`
- **Vanilla JavaScript** for navigation and the lightbox, with no front-end framework
- **Node.js** scripts in `scripts/` for Lightroom sync and gallery data generation
- **GitHub Actions** for automated Lightroom album syncing

## Build And Content Flow

The site is organized as data-driven static pages. Gallery content lives in `_data/galleries.yml` and the gallery templates loop over that data. The Lightroom sync scripts pull images from Adobe Lightroom CC and keep the gallery folders updated.

## Key Files

- `_config.yml` - Jekyll configuration and build settings
- `_layouts/` - Shared page and gallery layouts
- `_includes/` - Header, footer, and lightbox partials
- `_sass/` - Site styles broken into reusable partials
- `assets/js/` - Front-end behavior for navigation and the lightbox
- `scripts/` - Lightroom API helpers and gallery sync scripts

## Notes

- The site is designed to stay lightweight and dependency-free on the front end.
- Photos remain the primary focus, so the stack supports minimal UI and simple maintenance.
## Run Locally

```
bundle install
bundle exec jekyll serve   # http://localhost:4000
```

## Adding A Gallery

1. Create the Lightroom album (up to 100 photos) and add it to `scripts/lightroom-config.json`. Optionally create `{Album} Highlights` with the 10 best; otherwise the first 10 are featured.
2. Add two stub pages, `pages/galleries/{slug}.html` and `{slug}-all.html` (copy the `minneapolis` pair and update the names, slug, descriptions and `permalink`).
3. Run the sync workflow — it regenerates `_data/galleries.yml`; the nav and homepage update automatically.
