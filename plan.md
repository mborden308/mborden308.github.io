# Future Enhancements Backlog

A living list of recommendations that were **not** implemented in the July 2026 UI/UX
pass, so nothing gets lost. This file is excluded from the Jekyll build (`_config.yml`
`exclude:` list) — it's an internal planning doc, not a site page.

**Status legend:** `[ ]` not started · `[~]` in progress · `[x]` done
**Priority:** P1 = do soon, worth it now · P2 = worth doing, not urgent · P3 = nice to have / speculative
**Effort:** S = under an hour · M = a focused session · L = multi-session project

Update this file as items are completed or re-prioritized — check the box, don't delete
the line, so the history of what's been considered stays visible.

---

## 1. Analytics & measurement
_Guide: `docs/google-analytics-setup.md`_

- [ ] **P1 / S** — Create the GA4 property and paste the measurement ID into `_config.yml`.
      Why it matters: zero visibility into who visits the site or which galleries get
      viewed today. Prerequisite: none — can be done anytime.
- [ ] **P1 / S** — Verify the domain in Google Search Console and submit `sitemap.xml`.
      Why it matters: cheapest lever for organic search visibility. Prerequisite: none.
- [ ] **P2 / S** — Add the custom `gtag()` events (gallery_view, lightbox_open,
      lightbox_image_view, social_click) documented in the GA setup guide.
      Why it matters: page views alone don't show which photos people actually engage
      with. Prerequisite: GA4 property created first.
- [ ] **P2 / S** — Add a short `/privacy/` page disclosing GA4 use, linked from the footer.
      Prerequisite: GA4 live.
- [ ] **P3 / M** — Add a consent banner + GA4 Consent Mode if Search Console/GA shows
      meaningful EEA/UK traffic. Not needed to launch.

## 2. Ecommerce
_Guide: `docs/ecommerce-roadmap.md`_

- [ ] **P1 / M** — Phase 1: pick a POD storefront (Fourthwall or Pictorem), upload 10-15
      bestselling photos, add "Prints Available" links from relevant gallery pages.
      Why it matters: cheapest way to validate whether print sales are viable at all.
      Prerequisite: none.
- [ ] **P2 / M** — Phase 2: Stripe Payment Links + Prodigi fulfillment for signature/
      limited-edition pieces once Phase 1 shows which images sell.
      Prerequisite: Phase 1 running for at least one sales cycle.
- [ ] **P3 / L** — Phase 3: Shopify Starter + Prodigi auto-fulfillment if the catalog and
      order volume outgrow manual Payment Links.
      Prerequisite: Phase 2 volume high enough to justify $5+/mo overhead.
- [ ] **P2 / M** — Print size/material/framing variants with 3-tier price anchoring.
      Prerequisite: a storefront (Phase 1) to attach variants to.
- [ ] **P3 / M** — Limited editions + certificates of authenticity for signature pieces.
- [ ] **P2 / S** — Shipping & returns policy pages.
      Prerequisite: needed before/at Phase 1 launch, most payment processors require it.
- [ ] **P2 / S** — Sales tax review — confirm Minnesota nexus registration before any
      direct (non-POD) checkout goes live (Stripe Payment Links Phase 2 specifically).
- [ ] **P3 / S** — Add GA4 ecommerce events (`view_item`, `select_item`,
      `begin_checkout`) once a sales path is live.

## 3. Content & marketing

- [ ] **P1 / S** — Replace the `"#"` Instagram/Facebook placeholders in `_config.yml`
      `social:` block with real profile URLs. Note: footer/contact icons are already
      guarded to hide automatically while these stay as `"#"` — no broken links ship in
      the meantime, but the site currently shows no social links at all until this is done.
- [ ] **P2 / S** — Email capture / newsletter signup (Buttondown or Mailchimp free tier),
      ideally live before Phase 1 ecommerce launch to have a warm list to announce to.
- [ ] **P3 / M** — Instagram feed section on the homepage (Behold.so or SnapWidget —
      check current free-tier rate limits before committing).
- [ ] **P3 / S** — Testimonials section (client/buyer quotes) once there are 2-3 worth
      featuring.
- [ ] **P2 / S** — Per-gallery SEO descriptions targeting print-intent keywords (e.g.
      "Boundary Waters print", "Minneapolis skyline wall art") rather than generic
      landscape-photography phrasing.
- [ ] **P3 / L** — Optional blog / "stories behind the shot" section, if there's an
      appetite for regular writing — mainly useful for SEO freshness signals.

## 4. Site features

- [ ] **P1 / S** — Activate the contact form: create a free Formspree account, paste the
      form ID into `_config.yml` `formspree_id`. The styled form + fallback mailto link
      already ship in `pages/contact.html` — this is a config-only activation. See the
      appendix in `docs/google-analytics-setup.md`.
- [ ] **P3 / M** — Client proofing galleries (Pixieset or Pic-Time) as a separate service
      line for people who hired you for a shoot — distinct from the print-sales roadmap.
- [ ] **P3 / L** — Password-protected client galleries (flagged as a possible future
      feature in `agent-instructions.md`; GitHub Pages has no auth layer, so this would
      need a third-party gate or a move off static hosting for that route).
- [ ] **P3 / L** — Per-photo detail/print pages (individual URLs per image with metadata),
      useful once ecommerce Phase 2/3 wants deep-linkable product pages.

## 5. Technical / infrastructure

- [ ] **P3 / M** — Proper multi-size favicon set (favicon.ico, apple-touch-icon 180px,
      192/512 PNGs). **Current state:** the site now ships a *working* favicon/manifest
      using the existing `assets/images/logo.png` directly (no fabricated fake-resolution
      files were created — there's no image-resizing tool in this environment, and the
      source logo is non-square at 820×679). To finish this properly: crop/design a clean
      square icon and run it through realfavicongenerator.net (or ImageMagick if
      installed), then drop the generated files in and update the `<link>` tags in
      `_layouts/default.html` + `site.webmanifest` to point at the sized files.
- [ ] **P3 / M** — WebP/AVIF renditions if the Lightroom API or a future build step
      supports generating them — would shrink grid/thumbnail payloads further beyond the
      JPEG thumbs added in this pass.
- [ ] **P3 / M** — Image CDN (e.g. Cloudflare in front of GitHub Pages) if traffic grows
      enough that GitHub Pages' bandwidth becomes a bottleneck.
- [ ] **P3 / M** — Sync script hardening: retry/backoff on transient Adobe API errors;
      capture real EXIF captions (not just `dc:title`) into `galleries.yml` if useful
      caption data exists in Lightroom.
- [ ] **P2 / S** — Refresh the outdated example album names in `docs/lightroom-setup.md`
      (still references "The Great Outdoors", "Office Space", "Wolf of Wall Street" instead
      of the current 6 configured albums).
- [ ] **P2 / S** — Add a README.md (currently excluded/absent) with a quick project
      overview and links to `docs/`.
- [ ] **P3 / S** — Resolve the `Gemfile.lock` inconsistency — it's committed but also
      listed in `.gitignore`; pick one and be consistent.
