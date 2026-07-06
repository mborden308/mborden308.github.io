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