# Google Analytics (GA4) Setup

Web traffic tracking is **not wired into the site yet**. This is a step-by-step guide to
turn it on when you're ready — you'll need to create a free Google Analytics account first.

## 1. Create the GA4 property

1. Go to [analytics.google.com](https://analytics.google.com) and sign in with the Google
   account you want to own this data (`michaelborden308@gmail.com` or a dedicated business
   account — your choice).
2. Click **Start measuring** (or **Admin → Create Property** if you already have an account).
3. **Account setup**: name it "Michael Borden Photography". Leave the default data-sharing
   settings or adjust to your preference.
4. **Property setup**: name "michaelbordenphotography.com", reporting time zone
   **United States → (GMT-06:00) Central Time**, currency **USD**.
5. **Business details**: industry category "Arts & Entertainment" (or "Photography" if
   listed), business size "Small".
6. **Business objectives**: check "Get baseline reports" and "Understand web traffic"
   at minimum.
7. **Data collection → Web**: enter your site URL `https://michaelbordenphotography.com`
   and a stream name ("Main site"). Click **Create stream**.
8. Copy the **Measurement ID** shown — it looks like `G-XXXXXXXXXX`. You'll paste this
   into `_config.yml` in the next step.

## 2. Wire it into the site

This is the exact code to add when you're ready to activate tracking:

**`_config.yml`** — add near the other site settings:
```yaml
google_analytics: "G-XXXXXXXXXX"   # paste your real measurement ID
```

**New file `_includes/analytics.html`**:
```liquid
{% raw %}{% if jekyll.environment == "production" and site.google_analytics %}
<script async src="https://www.googletagmanager.com/gtag/js?id={{ site.google_analytics }}"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', '{{ site.google_analytics }}');
</script>
{% endif %}{% endraw %}
```

**`_layouts/default.html`** — add just before `</head>`:
```liquid
{% raw %}{% include analytics.html %}{% endraw %}
```

Why the `jekyll.environment == "production"` guard matters: GitHub Pages always builds with
`JEKYLL_ENV=production`, but `bundle exec jekyll serve` on your machine defaults to
`development`. This guard means your own local testing and preview builds never pollute
your real analytics data.

## 3. Custom events for a photography site

GA4's automatic "enhanced measurement" already tracks page views, scroll depth, and outbound
link clicks for free. On top of that, these custom events are worth adding once you're
comfortable editing the JS — each call is guarded so nothing breaks if analytics is disabled:

**Gallery view** — add near the top of `_layouts/gallery.html` (inline `<script>`, since it
needs the Liquid-rendered gallery name):
```liquid
{% raw %}<script>
  if (typeof gtag === 'function') {
    gtag('event', 'gallery_view', { gallery_name: '{{ page.gallery_title }}' });
  }
</script>{% endraw %}
```

**Lightbox open / image view** — in `assets/js/lightbox.js`, inside `window.openLightbox`
(after `currentIndex = index;`) and inside `showImage()` respectively:
```js
if (typeof gtag === 'function') {
  gtag('event', 'lightbox_open', { image_index: index, gallery_slug: gallerySlug });
}
```
```js
if (typeof gtag === 'function') {
  gtag('event', 'lightbox_image_view', { image_file: img.src });
}
```

**Social click** — add to the footer/contact social links (`_includes/footer.html`,
`pages/contact.html`) as an `onclick` handler:
```html
onclick="if (typeof gtag === 'function') gtag('event', 'social_click', { platform: 'instagram', location: 'footer' });"
```

**Future ecommerce events** (once a sales path from `.local/ecommerce-roadmap.md` is live):
`view_item` when a print page loads, `select_item` when a "Buy Prints" link is clicked,
`begin_checkout` if you ever host checkout on-site. These are GA4's standard ecommerce
event names, so they plug into GA4's built-in ecommerce reports automatically.

## 4. Google Search Console (free, do this too)

1. Go to [search.google.com/search-console](https://search.google.com/search-console).
2. Add property → **Domain** → `michaelbordenphotography.com` → verify via the DNS TXT
   record method (add the TXT record at your domain registrar, same place CNAME/A records
   for GitHub Pages live).
3. Once verified, link it to your GA4 property under **GA4 Admin → Product Links → Search
   Console Links**.
4. Submit your sitemap: **Search Console → Sitemaps → Add a new sitemap** →
   `sitemap.xml` (generated automatically by the `jekyll-sitemap` plugin already in
   `_config.yml`).

## 5. Privacy

- Consider adding a short `/privacy/` page (a paragraph is enough) once GA is live,
  linked from the footer, disclosing that you use Google Analytics.
- GA4 does not require a cookie consent banner for most US-only traffic, but if you get
  meaningful EEA/UK traffic, look into a lightweight consent banner (e.g. CookieYes free
  tier) paired with GA4's **Consent Mode**. Not needed to launch — revisit if Search
  Console/GA shows notable international traffic.

## Appendix: Formspree contact form activation

The contact page (`pages/contact.html`) already ships a styled form that's disabled by
default (it falls back to a `mailto:` link). To turn it on:

1. Create a free account at [formspree.io](https://formspree.io) (50 submissions/month
   free tier).
2. Create a new form, point it at nothing special — Formspree just needs a form ID.
3. Copy the form ID (the part after `/f/` in the endpoint they give you).
4. In `_config.yml`, set:
   ```yaml
   formspree_id: "your-form-id"
   ```
5. Rebuild/deploy — the contact page automatically switches from the mailto link to the
   live form (see the `{% raw %}{% if site.formspree_id %}{% endraw %}` check in
   `pages/contact.html`).
