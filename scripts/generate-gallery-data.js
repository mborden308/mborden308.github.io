#!/usr/bin/env node

/**
 * Gallery Data Generator (Manual Fallback — NOT part of the normal workflow)
 *
 * scripts/sync-lightroom.js is the sole source of truth for gallery photos
 * and _data/galleries.yml. This script exists only to keep the galleries.yml
 * schema consistent if someone ever needs to rebuild it from files already
 * on disk (e.g. recovering from a corrupted data file) — it is not run as
 * part of normal site updates and does not fetch or replace real Lightroom
 * assets. It lists photos by filename, so highlight order is lost until the next sync.
 *
 * Usage:
 *   node scripts/generate-gallery-data.js
 */

const fs = require('fs');
const path = require('path');
const { getImageDimensions } = require('./image-dimensions');

const config = JSON.parse(
    fs.readFileSync(path.join(__dirname, 'lightroom-config.json'), 'utf8')
);

const GALLERY_DIR = path.join(__dirname, '..', 'assets', 'images', 'gallery');
const DATA_FILE = path.join(__dirname, '..', '_data', 'galleries.yml');

const IMAGE_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif']);

// Read existing galleries.yml if present (to preserve descriptions/covers)
let existingData = {};
if (fs.existsSync(DATA_FILE)) {
    try {
        const content = fs.readFileSync(DATA_FILE, 'utf8');
        // Simple YAML parsing for our known structure
        const galleries = content.split(/^- /m).filter(Boolean);
        for (const g of galleries) {
            const nameMatch = g.match(/name:\s*"(.+?)"/);
            const descMatch = g.match(/description:\s*"(.*?)"/);
            const coverMatch = g.match(/cover:\s*"(.*?)"/);
            if (nameMatch) {
                existingData[nameMatch[1]] = {
                    description: descMatch ? descMatch[1] : '',
                    cover: coverMatch ? coverMatch[1] : '',
                };
            }
        }
    } catch (_) {
        // Ignore parse errors, we'll regenerate
    }
}

console.log('Scanning gallery folders...\n');

let yaml = '';

for (const [albumName, gallerySlug] of Object.entries(config.albums)) {
    const galleryDir = path.join(GALLERY_DIR, gallerySlug);

    const existing = existingData[albumName] || {};
    const description = existing.description || '';

    let photos = [];
    if (fs.existsSync(galleryDir)) {
        const thumbsDir = path.join(galleryDir, 'thumbs');
        const files = fs.readdirSync(galleryDir, { withFileTypes: true })
            .filter((entry) => entry.isFile() && IMAGE_EXTENSIONS.has(path.extname(entry.name).toLowerCase()))
            .map((entry) => entry.name)
            .sort();

        photos = files.map((filename) => {
            const thumbPath = path.join(thumbsDir, filename);
            const dims = getImageDimensions(path.join(galleryDir, filename));
            return {
                filename,
                thumb: fs.existsSync(thumbPath) ? `thumbs/${filename}` : '',
                medium: fs.existsSync(path.join(galleryDir, 'medium', filename)) ? `medium/${filename}` : '',
                alt: filenameToAlt(filename, albumName),
                width: dims ? dims.width : null,
                height: dims ? dims.height : null,
            };
        });
    }

    const cover = existing.cover || (photos.length > 0 ? photos[0].filename : '');
    const coverPhoto = photos.find((p) => p.filename === cover) || null;
    const coverThumb = coverPhoto && coverPhoto.thumb ? coverPhoto.thumb : '';

    console.log(`${albumName} (${gallerySlug}): ${photos.length} photos`);

    yaml += `- name: "${albumName}"\n`;
    yaml += `  slug: "${gallerySlug}"\n`;
    yaml += `  description: "${description}"\n`;
    yaml += `  cover: "${cover}"\n`;
    yaml += `  cover_thumb: "${coverThumb}"\n`;
    if (photos.length === 0) {
        yaml += '  photos: []\n';
    } else {
        yaml += '  photos:\n';
        for (const photo of photos) {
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

fs.writeFileSync(DATA_FILE, yaml, 'utf8');
console.log(`\nWrote ${DATA_FILE}`);
console.log('Done!');

/**
 * Convert a filename into a reasonable alt text.
 * E.g. "boundary-waters-sunset.jpg" → "Boundary waters sunset"
 */
function filenameToAlt(filename, fallback) {
    const name = path.basename(filename, path.extname(filename));

    // Lightroom asset-ID filenames are opaque hex hashes — no words to extract
    if (/^[0-9a-f]{16,}$/i.test(name)) {
        return fallback + ' photograph';
    }

    const words = name
        .replace(/[_-]+/g, ' ')
        .replace(/([a-z])([A-Z])/g, '$1 $2')
        .replace(/\d+/g, '')
        .trim();

    if (!words) return fallback + ' photograph';

    return words.charAt(0).toUpperCase() + words.slice(1);
}
