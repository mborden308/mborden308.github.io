# Ecommerce Roadmap

The site sells nothing today — this is a roadmap for turning the portfolio into a print
shop, written for a solo photographer running a static GitHub Pages site (no server, no
ability to store secrets client-side). Nothing here is wired into the site; it's a
decision framework plus a recommended path.

## Constraints that shape every option

- **No backend.** GitHub Pages serves static files only — anything involving payment
  processing has to be either a link-out to a third party, or a client-side embed/widget
  from a provider that hosts the actual transaction.
- **Solo operator.** Time spent packing boxes and filing sales tax is real cost, even if
  a tool is "free."
- **Unvalidated demand.** You don't yet know if/how much people will pay for prints from
  this portfolio. The cheapest way to find out should come before the most automated way
  to fulfill it.

## Options compared

| Option | Monthly cost | Per-sale fee | Fulfillment | Sales tax | Effort | Brand control |
|---|---|---|---|---|---|---|
| Link-out POD storefront (Fourthwall, Pictorem, Fine Art America) | $0 | Built into their markup (~30-50% margin retained by you) | Automatic — they print/ship | Handled by them | Very low — upload photos, paste a link | Low — buyer leaves your site |
| Stripe Payment Links | $0 | ~2.9% + $0.30/txn | You — order prints yourself, pack, ship | **You** — track nexus, file returns | Low — one link per product | High — stays on your site |
| Snipcart | ~2% (min ~$10/mo effective) | included in the 2% | You | You | Medium — JS cart integration | High |
| Shopify Buy Button or Starter ($5/mo) + Printful/Prodigi | $5+/mo | Printful/Prodigi per-item cost + Shopify processing (~2.9%+30¢) | Automatic — POD prints/ships per order | Shopify can auto-calculate/collect (Starter has limits — check current plan tax features) | Medium-high — theme integration | High |
| Ecwid (free tier) | $0 (limited SKUs) | Stripe/PayPal processing only | You, unless paired with a POD app | You | Low-medium, but clunky to restyle for a dark custom theme | Medium |

## Recommended path (phased)

**Phase 1 — Validate demand with a link-out POD storefront.**
Set up a free storefront on Fourthwall or Pictorem, upload 10-15 of your strongest shots
across a few galleries, and add a "Prints Available →" button/link on those gallery pages
pointing to the storefront. Zero code beyond a link, zero shipping/tax burden — the POD
service handles printing, packing, shipping, and (for US sales) tax calculation. This
answers "does anyone actually want to buy prints of my photos" before you invest further.

**Phase 2 — Add Stripe Payment Links for signature pieces.**
Once you see which images sell, offer your best sellers (or new limited editions) via a
direct Stripe Payment Link, fulfilled yourself through a quality lab like Prodigi print-
on-demand API or a local fine-art printer. This gets you full margin and full control on
the pieces worth the extra hands-on effort, while the POD storefront keeps handling
everything else on autopilot.

**Phase 3 — Shopify Starter + Prodigi auto-fulfillment, if the catalog grows.**
Only worth the $5+/mo once you have enough SKUs/variants (sizes, materials, framing) that
managing individual Payment Links becomes tedious, and enough order volume that Shopify's
tax/reporting tools save more time than they cost.

**Why this order:** the bottleneck for a solo photographer is never "which checkout button
to use" — it's packing/shipping labor and sales-tax compliance. Every phase transition
should be triggered by *actual sales volume*, not by wanting nicer tech.

## Recommended features for a photography ecommerce site

- **Print variants with 3-tier price anchoring** — offer 3 sizes (e.g. 11×14 / 16×20 /
  24×36) with the middle tier priced to look like the obvious choice next to the smallest
  and largest.
- **Watermarking strategy — don't watermark the portfolio.** Watermarks read as
  distrustful on a portfolio site and hurt the visual "pop" this redesign is going for.
  Serving images at ≤2048px (as this site already does) is a reasonable deterrent on its
  own. Be honest with yourself: right-click-disabling scripts are trivially bypassed
  (screenshot, dev tools, "view source") and mostly signal insecurity rather than
  preventing anything — skip them.
- **Limited editions + certificates of authenticity** — numbering prints (e.g. "3/50")
  and issuing a simple PDF certificate materially raises perceived value and price
  tolerance for signature pieces.
- **Client proofing galleries** — a separate revenue line from print sales: password-
  protected galleries for people who hired you for a shoot, via Pixieset or Pic-Time
  (both handle proofing + their own print sales/commission if you want it). This was
  already flagged as a possible future feature in `agent-instructions.md`.
- **Email capture before you launch anything** — a simple "Get notified when prints are
  available" signup (Buttondown or Mailchimp free tier) costs nothing and gives you a
  warm list to announce Phase 1 to.
- **Testimonials** — even 2-3 short quotes from past clients/buyers build trust for
  first-time print buyers.
- **SEO for print-intent keywords** — gallery descriptions and page titles that include
  phrases like "Boundary Waters print" or "Minneapolis skyline wall art" capture buyer-
  intent search traffic differently than generic "landscape photography" terms.
- **Instagram feed integration** — a lightweight embed (Behold.so or SnapWidget) on the
  homepage keeps content fresh without touching the Jekyll build; both have free tiers
  with API rate limits worth checking before committing.
- **Shipping & returns policy pages** — required by most payment processors' terms of
  service and by consumer expectation; a simple one-pager each is enough at this stage.
- **Sales tax reality check** — Minnesota (your home state) creates nexus by default.
  POD storefronts and Shopify handle calculation/remittance for you; raw Stripe Payment
  Links do not — if you go the Stripe route in Phase 2, budget time to register with the
  Minnesota Department of Revenue and track economic nexus thresholds in other states if
  sales grow there.
