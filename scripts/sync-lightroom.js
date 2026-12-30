#!/usr/bin/env node

/**
 * Adobe Lightroom → Jekyll Gallery Sync Script
 *
 * Fetches albums from Adobe Lightroom CC via the API, downloads both
 * the full-size (config.renditionSize) and thumbnail (config.thumbnailSize)
 * renditions, records real image dimensions, and generates
 * _data/galleries.yml for the Jekyll site.
 *
 * This is the sole source of truth for gallery photos and galleries.yml.
 * Do not hand-edit galleries.yml or populate it from local files.
 *
 * Environment variables required:
 *   LIGHTROOM_API_KEY       - Adobe Developer Console Client ID
 *   LIGHTROOM_CLIENT_SECRET - Adobe Developer Console Client Secret
 *   LIGHTROOM_REFRESH_TOKEN - OAuth refresh token (from auth-helper.js)
 *
 * Usage:
 *   node scripts/sync-lightroom.js
 */

const https = require('https');
const fs = require('fs');
const path = require('path');
const { getImageDimensions } = require('./image-dimensions');

// ======================
// Configuration
// ======================
const config = JSON.parse(
    fs.readFileSync(path.join(__dirname, 'lightroom-config.json'), 'utf8')
);

const API_KEY = process.env.LIGHTROOM_API_KEY;
const CLIENT_SECRET = process.env.LIGHTROOM_CLIENT_SECRET;
const REFRESH_TOKEN = process.env.LIGHTROOM_REFRESH_TOKEN;
const LR_BASE = 'https://lr.adobe.io/v2';
const IMS_BASE = 'https://ims-na1.adobelogin.com';

const GALLERY_DIR = path.join(__dirname, '..', 'assets', 'images', 'gallery');
const DATA_DIR = path.join(__dirname, '..', '_data');

// ======================
// Helpers
// ======================

/** Strip Adobe's while(1){} prefix from JSON responses */
function parseAdobeJson(text) {
    const cleaned = text.replace(/^while\s*\(\s*1\s*\)\s*\{\s*\}\s*/, '');
    return JSON.parse(cleaned);
}

/** Make an HTTPS request, return a Promise<{statusCode, body}> */
function request(url, options, postData) {
    return new Promise((resolve, reject) => {
        const req = https.request(url, options, (res) => {
            const chunks = [];
            res.on('data', (chunk) => chunks.push(chunk));
            res.on('end', () => {
                const body = Buffer.concat(chunks);
                resolve({ statusCode: res.statusCode, body, headers: res.headers });
            });
        });
        req.on('error', reject);
        if (postData) req.write(postData);
        req.end();
    });
}

/** Make an authenticated GET to the Lightroom API */
async function lrGet(endpoint, accessToken) {
    const url = new URL(endpoint, LR_BASE);
    const res = await request(url.toString(), {
        method: 'GET',
        headers: {
            'X-API-Key': API_KEY,
            'Authorization': `Bearer ${accessToken}`,
            'Accept': 'application/json',
        },
    });

    if (res.statusCode !== 200) {
        throw new Error(`Lightroom API ${endpoint} returned ${res.statusCode}: ${res.body.toString()}`);
    }

    return parseAdobeJson(res.body.toString('utf8'));
}

/** GET every page of a Lightroom list (the API returns long lists in parts) */
async function lrGetAll(endpoint, accessToken) {
    const resources = [];
    const seen = new Set();
    let next = new URL(endpoint, LR_BASE).toString();
    while (next && !seen.has(next)) {
        seen.add(next);
        const page = await lrGet(next, accessToken);
        resources.push(...(page.resources || []));
        const href = page.links && page.links.next && page.links.next.href;
        next = href ? new URL(href, page.base || next).toString() : null;
        if (next && new URL(next).origin !== new URL(LR_BASE).origin) {
            throw new Error('Lightroom returned a next-page link on an unexpected host.');
        }
    }
    return resources;
}

/** The Lightroom ID of an album entry's photo */
function assetIdOf(entry) {
    return entry.asset && entry.asset.id || entry.id;
}

/**
 * Put album entries in the album's custom order. Adobe lists them by capture date and stores the
 * custom position in payload.order; entries without one keep their place at the end.
 */
function inAlbumOrder(entries) {
    const key = (entry) => entry.payload && entry.payload.order;
    const placed = entries.filter(key);
    const unplaced = entries.filter((entry) => !key(entry));
    placed.sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0));
    return [...placed, ...unplaced];
}

/** Delete files in a folder that the gallery no longer uses (files only, never directories) */
function removeUnused(dir, expected, label) {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.isFile() && !expected.has(entry.name)) {
            console.log(`  Removing ${label}: ${entry.name} (no longer used)`);
            fs.unlinkSync(path.join(dir, entry.name));
        }
    }
}

/** Download a binary rendition and save to disk */
async function downloadRendition(endpoint, accessToken, destPath) {
    const url = new URL(endpoint, LR_BASE);
    const res = await request(url.toString(), {
        method: 'GET',
        headers: {
            'X-API-Key': API_KEY,
            'Authorization': `Bearer ${accessToken}`,
        },
    });

    if (res.statusCode !== 200) {
        console.warn(`  Warning: Could not download rendition (${res.statusCode}).`);
        // 404 = Lightroom has no such rendition (a video, say). Anything else may be temporary.
        if (res.statusCode === 404) return false;
        throw new Error(`Lightroom returned ${res.statusCode} for a photo download. Try the sync again later.`);
    }

    fs.mkdirSync(path.dirname(destPath), { recursive: true });
    fs.writeFileSync(destPath, res.body);
    return true;
}

// ======================
// OAuth Token Refresh
// ======================
async function refreshAccessToken() {
    const postData = new URLSearchParams({
        grant_type: 'refresh_token',
        client_id: API_KEY,
        client_secret: CLIENT_SECRET,
        refresh_token: REFRESH_TOKEN,
    }).toString();

    const res = await request(`${IMS_BASE}/ims/token/v3`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'Content-Length': Buffer.byteLength(postData),
        },
    }, postData);

    if (res.statusCode !== 200) {
        const body = res.body.toString('utf8');
        let parsedErrorBody = null;

        try {
            parsedErrorBody = JSON.parse(body);
        } catch (parseError) {
            console.warn(`Failed to parse token refresh error response as JSON: ${parseError.message}. Falling back to string matching.`);
        }

        if (
            res.statusCode === 400 &&
            (parsedErrorBody?.error === 'access_denied' || body.includes('access_denied'))
        ) {
            throw new Error(
                'Adobe refused the saved login (access_denied). It has probably expired. ' +
                'Run "node scripts/auth-helper.js" and update the LIGHTROOM_REFRESH_TOKEN secret. ' +
                'See "Renewing the Adobe login" in docs/lightroom-setup.md.'
            );
        }

        throw new Error(`Token refresh failed (${res.statusCode}): ${body}`);
    }

    const data = JSON.parse(res.body.toString('utf8'));
    console.log('Access token refreshed successfully.');

    // Never print token values: this repo is public, so its Actions logs are too.
    if (data.refresh_token && data.refresh_token !== REFRESH_TOKEN) {
        console.log('NOTE: Adobe issued a replacement refresh token. It was not saved, so the login in use will still expire.');
    }

    return data.access_token;
}

// ======================
// Main Sync Logic
// ======================
async function main() {
    // Validate environment
    if (!API_KEY || !CLIENT_SECRET || !REFRESH_TOKEN) {
        console.error('Error: Missing required environment variables.');
        console.error('Set LIGHTROOM_API_KEY, LIGHTROOM_CLIENT_SECRET, and LIGHTROOM_REFRESH_TOKEN.');
        process.exit(1);
    }

    console.log('Starting Lightroom sync...');

    // 1. Get access token
    const accessToken = await refreshAccessToken();
    if (!accessToken) {
        throw new Error('Adobe did not return an access token.');
    }

    // 2. Get catalog ID
    const catalog = await lrGet('/v2/catalog', accessToken);
    const catalogId = catalog.id;
    console.log(`Catalog ID: ${catalogId}`);

    // 3. Fetch all albums
    const albums = await lrGetAll(`/v2/catalogs/${catalogId}/albums`, accessToken);
    console.log(`Found ${albums.length} albums in Lightroom.`);

    // 4. Build album name → ID map
    const albumMap = {};
    for (const album of albums) {
        const name = album.payload && album.payload.name;
        if (name) {
            albumMap[name] = album.id;
        }
    }

    // 5. Process each configured album
    const galleriesData = [];

    for (const [albumName, gallerySlug] of Object.entries(config.albums)) {
        console.log(`\nProcessing gallery: "${albumName}" → ${gallerySlug}`);

        // "Montana" holds the full collection; the optional "Montana Highlights" picks and orders
        // the highlights. Without it, the first photos of the main album are the highlights.
        const albumId = albumMap[albumName];
        const highlightsId = albumMap[albumName + config.highlightsSuffix];
        if (!albumId && highlightsId) {
            // Probably renamed or mistyped. Carrying on would delete the rest of the collection.
            throw new Error(`Found "${albumName}${config.highlightsSuffix}" but not its main album "${albumName}".`);
        }
        if (!albumId) {
            console.log(`  Album "${albumName}" not found in Lightroom. Creating empty gallery.`);
            galleriesData.push({
                name: albumName,
                slug: gallerySlug,
                description: '',
                cover: '',
                cover_thumb: '',
                photos: [],
            });
            continue;
        }

        // Fetch album assets
        const albumAssets = async (id) => id
            ? inAlbumOrder(await lrGetAll(`/v2/catalogs/${catalogId}/albums/${id}/assets`, accessToken))
            : [];
        const allHighlights = await albumAssets(highlightsId);
        const highlights = allHighlights.slice(0, config.maxHighlights);
        const collection = await albumAssets(albumId);
        console.log(`  Found ${collection.length} assets in album, ${allHighlights.length} in highlights album.`);
        if (allHighlights.length > highlights.length) {
            console.warn(`  Warning: only the first ${config.maxHighlights} highlights are featured; the rest join the full collection.`);
        }

        // Highlights first, then the rest, each photo once. The templates rely on this order.
        const unique = new Map();
        for (const entry of [...highlights, ...collection, ...allHighlights]) {
            if (!unique.has(assetIdOf(entry))) unique.set(assetIdOf(entry), entry);
        }
        const assets = [...unique.values()].slice(0, config.maxPhotos);
        if (unique.size > assets.length) {
            console.warn(`  Warning: ${unique.size - assets.length} photo(s) left out; galleries are capped at ${config.maxPhotos}.`);
        }
        const highlightLimit = highlights.length || config.maxHighlights;
        let highlightCount = 0;

        const galleryDir = path.join(GALLERY_DIR, gallerySlug);
        const thumbsDir = path.join(galleryDir, 'thumbs');
        const mediumDir = path.join(galleryDir, 'medium');
        fs.mkdirSync(galleryDir, { recursive: true });

        // Track which files should exist (for cleanup)
        const expectedFiles = new Set();
        const expectedThumbs = new Set();
        const expectedMedium = new Set();
        const photos = [];

        for (let i = 0; i < assets.length; i++) {
            const asset = assets[i];
            const assetId = assetIdOf(asset);

            // Build filename from import source or asset ID
            let filename;
            if (asset.asset && asset.asset.payload && asset.asset.payload.importSource) {
                filename = asset.asset.payload.importSource.fileName || `${assetId}.jpg`;
            } else {
                filename = `${assetId}.jpg`;
            }

            // Sanitize filename
            filename = filename.replace(/[^a-zA-Z0-9._-]/g, '_');
            expectedFiles.add(filename);

            const destPath = path.join(galleryDir, filename);
            const thumbPath = path.join(thumbsDir, filename);

            // Extract caption/alt text
            let alt = '';
            if (asset.asset && asset.asset.payload && asset.asset.payload.xmp) {
                alt = asset.asset.payload.xmp['dc:title'] || '';
            }
            if (!alt) {
                alt = albumName + ' photograph';
            }

            // Download full rendition if not already present
            if (!fs.existsSync(destPath)) {
                console.log(`  Downloading: ${filename}`);
                const renditionEndpoint = `/v2/catalogs/${catalogId}/assets/${assetId}/renditions/${config.renditionSize}`;
                const downloaded = await downloadRendition(renditionEndpoint, accessToken, destPath);
                if (!downloaded) {
                    console.warn(`  Warning: leaving out ${filename}; Lightroom has no web version of it (it may be a video).`);
                    continue;
                }
            } else {
                console.log(`  Exists: ${filename}`);
            }

            // Download thumbnail rendition if not already present (independent of full)
            let hasThumb = fs.existsSync(thumbPath);
            if (!hasThumb) {
                console.log(`  Downloading thumb: ${filename}`);
                const thumbEndpoint = `/v2/catalogs/${catalogId}/assets/${assetId}/renditions/${config.thumbnailSize}`;
                hasThumb = await downloadRendition(thumbEndpoint, accessToken, thumbPath);
                if (!hasThumb) {
                    console.warn(`  Warning: thumbnail download failed for ${filename}; falling back to full size in templates.`);
                }
            }
            if (hasThumb) expectedThumbs.add(filename);

            // Medium size for sharp screens. Only highlights use it, so only they get one.
            let hasMedium = false;
            if (i < highlightLimit) {
                highlightCount++;
                const mediumPath = path.join(mediumDir, filename);
                hasMedium = fs.existsSync(mediumPath);
                if (!hasMedium) {
                    const mediumEndpoint = `/v2/catalogs/${catalogId}/assets/${assetId}/renditions/${config.mediumSize}`;
                    hasMedium = await downloadRendition(mediumEndpoint, accessToken, mediumPath);
                }
                if (hasMedium) expectedMedium.add(filename);
            }

            // Dimensions come from the downloaded full-size file (no extra API calls)
            const dims = fs.existsSync(destPath) ? getImageDimensions(destPath) : null;

            photos.push({
                filename,
                thumb: hasThumb ? `thumbs/${filename}` : '',
                medium: hasMedium ? `medium/${filename}` : '',
                alt,
                width: dims ? dims.width : null,
                height: dims ? dims.height : null,
            });
        }

        // Remove files for photos no longer in the album
        removeUnused(galleryDir, expectedFiles, 'photo');
        removeUnused(thumbsDir, expectedThumbs, 'thumb');
        removeUnused(mediumDir, expectedMedium, 'medium');

        const coverPhoto = photos.length > 0 ? photos[0] : null;

        galleriesData.push({
            name: albumName,
            slug: gallerySlug,
            description: '',
            cover: coverPhoto ? coverPhoto.filename : '',
            cover_thumb: coverPhoto && coverPhoto.thumb ? coverPhoto.thumb : '',
            highlightCount: highlights.length ? highlightCount : 0,
            photos,
        });
    }

    // 6. Write _data/galleries.yml
    let yaml = '';
    for (const gallery of galleriesData) {
        yaml += `- name: "${gallery.name}"\n`;
        yaml += `  slug: "${gallery.slug}"\n`;
        yaml += `  description: "${gallery.description}"\n`;
        yaml += `  cover: "${gallery.cover}"\n`;
        yaml += `  cover_thumb: "${gallery.cover_thumb}"\n`;
        if (gallery.highlightCount) {
            yaml += `  highlight_count: ${gallery.highlightCount}\n`;
        }
        if (gallery.photos.length === 0) {
            yaml += '  photos: []\n';
        } else {
            yaml += '  photos:\n';
            for (const photo of gallery.photos) {
                yaml += `    - filename: "${photo.filename}"\n`;
                yaml += `      thumb: "${photo.thumb}"\n`;
                if (photo.medium) {
                    yaml += `      medium: "${photo.medium}"\n`;
                }
                yaml += `      alt: "${photo.alt}"\n`;
                if (photo.width && photo.height) {
                    yaml += `      width: ${photo.width}\n`;
                    yaml += `      height: ${photo.height}\n`;
                }
            }
        }
        yaml += '\n';
    }

    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(path.join(DATA_DIR, 'galleries.yml'), yaml, 'utf8');
    console.log('\n_data/galleries.yml updated successfully.');
    console.log('Sync complete!');
}

main().catch((err) => {
    console.error('Sync failed:', err.message);
    process.exit(1);
});
