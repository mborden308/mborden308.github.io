# Lightroom API Sync — Setup Guide

Complete instructions for connecting Adobe Lightroom CC to your photography website for automated photo syncing.

---

## Prerequisites

- Node.js installed
- A GitHub repository with Actions enabled
- An Adobe Creative Cloud account with Lightroom

---

## Step 1: Create an Adobe Developer Project

1. Go to [https://console.adobe.io](https://console.adobe.io)
2. Click **Create new project**
3. Click **Add API** → select **Lightroom Services**
4. Choose **OAuth Web App** as the credential type
5. Set the **Redirect URI** to:
   ```
   https://localhost:8888/callback
   ```
6. Save your **Client ID** and **Client Secret** — you'll need both

---

## Step 2: Get Your Refresh Token

Open PowerShell in the project root and run:

```powershell
$env:LIGHTROOM_API_KEY = "your_client_id_here"
$env:LIGHTROOM_CLIENT_SECRET = "your_client_secret_here"
node scripts/auth-helper.js
```

This will:
- Generate a self-signed HTTPS certificate (browser will show a warning)
- Open your browser to Adobe's login page
- Start a local server at `https://localhost:8888/callback`

**In the browser:**
1. Sign in with your Adobe account
2. Grant permission to the app
3. You'll see a security warning — click **Advanced** → **Proceed to localhost**
4. You should see "Success!" in the browser

**In the terminal**, you'll see your refresh token printed. Copy it.

---

## Step 3: Add Secrets to GitHub

Go to: `https://github.com/mborden308/mborden308.github.io/settings/secrets/actions`

Add these **3 repository secrets**:

| Secret Name | Value |
|---|---|
| `LIGHTROOM_API_KEY` | Your Client ID from Adobe Console |
| `LIGHTROOM_CLIENT_SECRET` | Your Client Secret from Adobe Console |
| `LIGHTROOM_REFRESH_TOKEN` | The refresh token from Step 2 |

---

## Step 4: Create Albums in Lightroom

Create albums whose names **exactly** match the `albums` list in `scripts/lightroom-config.json` (for example `Montana`). Each gallery can use two albums:

| Album | What it does |
|---|---|
| `Montana` | The full collection, up to 100 photos |
| `Montana Highlights` | Optional: up to 10 photos featured on the main gallery page |

Without a Highlights album, the first 10 photos in the main album are featured. Photos in both albums appear only once.

### Changing Album Names

To change album names or add new ones, edit the `albums` list in `scripts/lightroom-config.json`. Highlights albums are found by name and don't need an entry.

Format: `"Lightroom Album Name": "gallery-slug"`

If you add a new gallery, you also need to:
1. Create a stub page `pages/galleries/new-gallery.html` with `layout: gallery`, `gallery_title`, the matching `gallery_slug` and a `permalink` (copy an existing stub), plus its `new-gallery-all.html` full collection page
2. Optionally add a line to `_data/gallery_meta.yml` (category, position, cover). The nav and homepage are generated, so `_includes/header.html` needs no edit

---

## Adding a New Gallery (Full Steps)

**Example:** Adding a gallery called "Mountain Views"

### 1. Add the album in Lightroom

Create an album named exactly `Mountain Views` in Lightroom and add your photos.

### 2. Update `scripts/lightroom-config.json`

Add a new entry mapping the album name to a URL slug:

```json
{
  "The Great Outdoors": "the-great-outdoors",
  "Office Space": "office-space",
  "Wolf of Wall Street": "wolf-of-wall-street",
  "Mountain Views": "mountain-views"
}
```

### 3. Create a gallery page

Create `pages/galleries/mountain-views.html`:

```html
---
layout: gallery
title: Mountain Views
gallery_title: Mountain Views
gallery_slug: mountain-views
permalink: /mountain-views/
---
```

And its full collection page, `pages/galleries/mountain-views-all.html`:

```html
---
layout: gallery-all
title: "Mountain Views: Full Collection"
gallery_title: Mountain Views
gallery_slug: mountain-views
permalink: /mountain-views/all/
sitemap: false
---
```

### 4. Optional: set its category and position

The nav and homepage are generated from the synced data, so there is no nav link to add. To choose where it appears (or make it a "study"), add a line to `_data/gallery_meta.yml`:

```yaml
- slug: mountain-views
  category: landscape
```

Without a line it still shows, as landscape, after the listed galleries. Galleries with no photos are hidden until the sync adds some.

### 5. Run the sync

```powershell
$env:LIGHTROOM_API_KEY = "your_client_id"
$env:LIGHTROOM_CLIENT_SECRET = "your_client_secret"
$env:LIGHTROOM_REFRESH_TOKEN = "your_refresh_token"
node scripts/sync-lightroom.js
```

Or trigger the GitHub Action manually (Actions → Sync Lightroom → Run workflow).

### 6. Commit and push

```powershell
git add .
git commit -m "Add Mountain Views gallery"
git push
```

---

## Renaming a Gallery (Full Steps)

**Example:** Renaming "Office Space" to "City Life"

### 1. Rename the album in Lightroom

Rename the album from `Office Space` to `City Life`.

### 2. Update `scripts/lightroom-config.json`

Remove the old entry and add the new one. You can keep the same slug or change it:

```json
{
  "The Great Outdoors": "the-great-outdoors",
  "City Life": "city-life",
  "Wolf of Wall Street": "wolf-of-wall-street"
}
```

### 3. Rename or create the gallery page

If changing the slug, rename the page file in `pages/galleries/` and update frontmatter:

```powershell
# Delete old page
Remove-Item pages/galleries/office-space.html, pages/galleries/office-space-all.html

# Create both new pages (pages/galleries/city-life.html, plus city-life-all.html as in "Adding a New Gallery"):
```

```html
---
layout: gallery
title: City Life
gallery_title: City Life
gallery_slug: city-life
permalink: /city-life/
---
```

If keeping the same slug, just update `title` and `gallery_title` in the existing file.

### 4. Update `_data/gallery_meta.yml` (only if you changed the slug)

Change the `slug` on that gallery's line, if it has one. The nav and homepage pick up the new name automatically after the sync.

### 5. Clean up old images (optional)

If you changed the slug, remove the old image folder:

```powershell
Remove-Item -Recurse assets/images/gallery/office-space
```

### 6. Run the sync

```powershell
$env:LIGHTROOM_API_KEY = "your_client_id"
$env:LIGHTROOM_CLIENT_SECRET = "your_client_secret"
$env:LIGHTROOM_REFRESH_TOKEN = "your_refresh_token"
node scripts/sync-lightroom.js
```

### 7. Commit and push

```powershell
git add .
git commit -m "Rename Office Space gallery to City Life"
git push
```

---

## Removing a Gallery

### 1. Delete the album in Lightroom (or just remove from config)

### 2. Remove the entry from `scripts/lightroom-config.json`

### 3. Delete the gallery page file

```powershell
Remove-Item pages/galleries/office-space.html, pages/galleries/office-space-all.html
```

### 4. Remove its line from `_data/gallery_meta.yml` (if it has one)

The nav and homepage are generated, so there is nothing to remove in `_includes/header.html`.

### 5. Delete the image folder

```powershell
Remove-Item -Recurse assets/images/gallery/office-space
```

### 6. Run the sync to update `_data/galleries.yml`

```powershell
node scripts/sync-lightroom.js
```

Or use the manual fallback if you don't want to hit the API:

```powershell
node scripts/generate-gallery-data.js
```

### 7. Commit and push

```powershell
git add .
git commit -m "Remove Office Space gallery"
git push
```

---

## Step 5: Test the Sync

### Option A: Run Locally

```powershell
$env:LIGHTROOM_API_KEY = "your_client_id"
$env:LIGHTROOM_CLIENT_SECRET = "your_client_secret"
$env:LIGHTROOM_REFRESH_TOKEN = "your_refresh_token"
node scripts/sync-lightroom.js
```

This will:
- Refresh your access token
- Fetch albums and photos from Lightroom
- Download 2048px renditions to `assets/images/gallery/{slug}/`
- Download 640px thumbnails to `assets/images/gallery/{slug}/thumbs/`
- Download 1280px copies of the highlights to `assets/images/gallery/{slug}/medium/`
- Update `_data/galleries.yml`
- Remove photos that were deleted from Lightroom

### Option B: Run via GitHub Actions (Manual)

1. Go to your repo on GitHub
2. Click **Actions** tab
3. Select **Sync Lightroom** workflow on the left
4. Click **Run workflow** → **Run workflow**

### Option C: Automatic (Default)

The workflow runs every **Sunday at midnight UTC**, as long as the Adobe login is current (see [Renewing the Adobe login](#renewing-the-adobe-login)). GitHub also turns the schedule off after 60 days without repository activity; re-enable it from the workflow's page in the Actions tab.

---

## Troubleshooting

### Renewing the Adobe login

Adobe refresh tokens expire 14 days after you sign in, by default. Running the sync does not reliably extend this; Adobe has to enable renewal for your Client ID. After it expires, the workflow fails with `access_denied` and nothing on the site changes.

1. Re-run Step 2 to get a new refresh token
2. Update the `LIGHTROOM_REFRESH_TOKEN` secret in GitHub (Step 3)
3. Run the workflow manually (Step 5, Option B)

Never paste the token into a file, commit, issue or chat. This repo and its Actions logs are public.

### "offline_access" error during auth

Make sure the scopes in `scripts/auth-helper.js` include `offline_access`:
```javascript
const SCOPES = 'openid,lr_partner_apis,lr_partner_rendition_apis,offline_access';
```

### OpenSSL not found (Windows)

The auth helper uses PowerShell's `New-SelfSignedCertificate` on Windows. No OpenSSL needed. If PowerShell cert generation fails, make sure you're running a recent version of Windows 10/11.

### Photos not appearing on site

1. Check that album names in Lightroom **exactly** match `scripts/lightroom-config.json`
2. Verify `_data/galleries.yml` was updated after sync
3. Run `bundle exec jekyll serve` locally to preview

### Sync didn't commit changes

The GitHub Action only commits if there are actual file changes. Check the workflow run logs in the Actions tab.

---

## Environment Variables Reference

| Variable | Description |
|---|---|
| `LIGHTROOM_API_KEY` | Adobe OAuth Client ID |
| `LIGHTROOM_CLIENT_SECRET` | Adobe OAuth Client Secret |
| `LIGHTROOM_REFRESH_TOKEN` | OAuth refresh token (from auth-helper.js) |

---

## File Reference

| File | Purpose |
|---|---|
| `scripts/auth-helper.js` | One-time OAuth flow to get refresh token |
| `scripts/sync-lightroom.js` | Syncs photos from Lightroom → local gallery |
| `scripts/lightroom-config.json` | Maps album names to gallery slugs |
| `scripts/generate-gallery-data.js` | Manual fallback: generates galleries.yml from local image folders |
| `.github/workflows/sync-lightroom.yml` | GitHub Actions workflow (weekly cron + manual) |
| `_data/galleries.yml` | Generated gallery data consumed by Jekyll templates |
