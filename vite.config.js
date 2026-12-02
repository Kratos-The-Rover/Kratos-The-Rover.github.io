import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

const GALLERY_DIR = resolve('public/images/gallery');
const GALLERY_META = resolve('src/data/gallery.json');
const VIRTUAL_ID = 'virtual:gallery';
const IMAGE = /\.(jpe?g|png|webp|avif|gif)$/i;

// Reads width/height from an image file's header (JPEG, PNG, WebP, GIF), without extra dependencies.
function imageSize(file) {
  const b = readFileSync(file);
  if (b[0] === 0x89 && b.toString('ascii', 1, 4) === 'PNG') return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  if (b.toString('ascii', 0, 3) === 'GIF') return { w: b.readUInt16LE(6), h: b.readUInt16LE(8) };
  if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') {
    const chunk = b.toString('ascii', 12, 16);
    if (chunk === 'VP8X') return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
    if (chunk === 'VP8L') {
      const bits = b.readUInt32LE(21);
      return { w: 1 + (bits & 0x3fff), h: 1 + ((bits >> 14) & 0x3fff) };
    }
    return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
  }
  for (let i = 2; i < b.length;) {
    if (b[i] !== 0xff) return null;
    const marker = b[i + 1];
    const length = b.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) };
    }
    i += 2 + length;
  }
  return null;
}

// The gallery is every image in public/images/gallery, in filename order. Captions come from
// src/data/gallery.json when a file is listed there; anything else just gets a default caption.
function galleryPlugin() {
  const load = () => {
    const meta = existsSync(GALLERY_META) ? JSON.parse(readFileSync(GALLERY_META, 'utf8')) : [];
    const alts = new Map(meta.map(({ src, alt }) => [src, alt]));
    return readdirSync(GALLERY_DIR)
      .filter((name) => IMAGE.test(name))
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
      .map((name) => {
        const src = `images/gallery/${name}`;
        const size = imageSize(resolve(GALLERY_DIR, name)) ?? { w: 1600, h: 1200 };
        return { src, alt: alts.get(src) ?? 'Project Kratos', ...size };
      });
  };

  return {
    name: 'kratos-gallery',
    resolveId: (id) => (id === VIRTUAL_ID ? `\0${VIRTUAL_ID}` : null),
    load: (id) => (id === `\0${VIRTUAL_ID}` ? `export default ${JSON.stringify(load())};` : null),
    configureServer(server) {
      server.watcher.add([GALLERY_DIR, GALLERY_META]);
      const refresh = (file) => {
        if (!file.startsWith(GALLERY_DIR) && file !== GALLERY_META) return;
        const module = server.moduleGraph.getModuleById(`\0${VIRTUAL_ID}`);
        if (module) server.moduleGraph.invalidateModule(module);
        server.ws.send({ type: 'full-reload' });
      };
      ['add', 'unlink', 'change'].forEach((event) => server.watcher.on(event, refresh));
    },
  };
}

export default defineConfig({
  plugins: [galleryPlugin()],
  build: {
    chunkSizeWarningLimit: 700,
  },
});
