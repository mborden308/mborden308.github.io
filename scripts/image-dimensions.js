#!/usr/bin/env node

/**
 * Zero-dependency image dimension reader (JPEG + PNG).
 * Used by the Lightroom sync scripts to record real width/height
 * for correct masonry layout without extra API calls or npm deps.
 *
 * Usage:
 *   const { getImageDimensions } = require('./image-dimensions');
 *   const dims = getImageDimensions('/path/to/photo.jpg'); // { width, height } | null
 */

const fs = require('fs');

const SOF_MARKERS = new Set([
    0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7,
    0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf,
]);

function readJpegDimensions(buf) {
    if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return null;

    let offset = 2;
    while (offset + 4 <= buf.length) {
        if (buf[offset] !== 0xff) {
            offset++;
            continue;
        }

        const marker = buf[offset + 1];

        // Standalone markers (no length field follow them)
        if (marker === 0xd8 || marker === 0xd9 || marker === 0x01 ||
            (marker >= 0xd0 && marker <= 0xd7)) {
            offset += 2;
            continue;
        }

        const segmentLength = buf.readUInt16BE(offset + 2);

        if (SOF_MARKERS.has(marker)) {
            if (offset + 9 > buf.length) return null;
            const height = buf.readUInt16BE(offset + 5);
            const width = buf.readUInt16BE(offset + 7);
            return { width, height };
        }

        offset += 2 + segmentLength;
    }

    return null;
}

function readPngDimensions(buf) {
    const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    if (buf.length < 24 || !buf.subarray(0, 8).equals(PNG_SIGNATURE)) return null;
    if (buf.toString('ascii', 12, 16) !== 'IHDR') return null;

    const width = buf.readUInt32BE(16);
    const height = buf.readUInt32BE(20);
    return { width, height };
}

/**
 * Read image dimensions from disk. Returns { width, height } or null
 * if the file isn't a recognized JPEG/PNG or parsing fails.
 */
function getImageDimensions(filePath) {
    try {
        const buf = fs.readFileSync(filePath);

        if (buf[0] === 0xff && buf[1] === 0xd8) {
            return readJpegDimensions(buf);
        }
        if (buf[0] === 0x89 && buf[1] === 0x50) {
            return readPngDimensions(buf);
        }

        return null;
    } catch (_) {
        return null;
    }
}

module.exports = { getImageDimensions };
