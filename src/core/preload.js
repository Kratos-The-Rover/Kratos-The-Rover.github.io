import haasLight from '../assets/fonts/NeueHaasGrotDisp-45Light-Trial.woff2?url';
import haasRoman from '../assets/fonts/NeueHaasGrotDisp-55Roman-Trial.woff2?url';
import haasMedium from '../assets/fonts/NeueHaasGrotDisp-65Medium-Trial.woff2?url';
import haasBold from '../assets/fonts/NeueHaasGrotDisp-75Bold-Trial.woff2?url';
import stretch from '../assets/fonts/StretchPro.woff2?url';
import akira from '../assets/fonts/AkiraExpanded.woff2?url';

const HAAS = 'Neue Haas Grotesk Display';
const FONTS = [
  { family: HAAS, weight: '300', url: haasLight },
  { family: HAAS, weight: '400', url: haasRoman },
  { family: HAAS, weight: '500', url: haasMedium },
  { family: HAAS, weight: '700', url: haasBold },
  { family: 'Stretch Pro', weight: '400', url: stretch },
  { family: 'Akira Expanded', weight: '400', url: akira },
];
const ATTEMPTS = 4;
const MAX_WAIT = 12000;

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const fontSpec = ({ family, weight }) => `${weight} 1em "${family}"`;

async function loadFont(font) {
  try {
    await document.fonts.load(fontSpec(font));
    if (document.fonts.check(fontSpec(font))) return;
  } catch {
    // fall through to the manual retries below
  }
  for (let attempt = 1; attempt < ATTEMPTS; attempt++) {
    await pause(300 * attempt);
    try {
      const face = new FontFace(font.family, `url(${font.url}?retry=${attempt})`, { weight: font.weight, display: 'swap' });
      document.fonts.add(await face.load());
      return;
    } catch {
      // try again
    }
  }
}

async function loadImage(img) {
  const original = img.getAttribute('src');
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    try {
      if (attempt > 0) {
        await pause(300 * attempt);
        img.src = `${original}?retry=${attempt}`;
      }
      await img.decode();
      return;
    } catch {
      // try again
    }
  }
}

let fontsStarted = null;

export function preloadFonts() {
  fontsStarted ??= document.fonts ? Promise.all(FONTS.map(loadFont)) : Promise.resolve();
  return fontsStarted;
}

export function whenReady(images) {
  const ready = Promise.all([preloadFonts(), ...images.map(loadImage)]);
  return Promise.race([ready, pause(MAX_WAIT)]);
}
