import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { isPhone, scrollLength } from '../core/scroll.js';
import { asset, list } from '../core/dom.js';

const LAP_START = -25;
const CAPTIONS = [
  { title: 'New chassis', note: 'Lighter, smaller, better' },
  { title: 'New suspension', note: 'Rocker bogie, for a 4 wheel independent drive system' },
  { title: 'Differential suspension system', note: 'Built to fight through any terrain with courage' },
  { title: 'Custom 3D printed wheels', note: 'In house, built to persevere' },
];
const VIEWS = [
  { key: 'front', label: 'Front', width: 1930, height: 976 },
  { key: 'side', label: 'Side', width: 2086, height: 976 },
  { key: 'back', label: 'Rear', width: 1930, height: 976 },
  { key: 'top', label: 'Top', width: 1081, height: 1000 },
];

const sideSet = (copy) => `
        <div class="ares-set"${copy ? ' aria-hidden="true"' : ''}>
          <figure class="ares-glow ares-side">
            <img src="${asset('images/ares/ares-view-side.webp')}" alt="${copy ? '' : 'ARES from the side'}" width="2086" height="976" />
            <figcaption class="ares-side-caption"><span class="comp-kicker">Front</span><span class="comp-kicker">Rear</span></figcaption>
          </figure>
        </div>`;

const viewTemplate = ({ key, label, width, height }) => `
      <figure class="ares-glow ares-view ares-view--${key}">
        <img src="${asset(`images/ares/ares-view-${key}.webp`)}" alt="ARES, ${label.toLowerCase()} view" width="${width}" height="${height}" loading="lazy" />
        <figcaption><span class="comp-kicker">${label}</span></figcaption>
      </figure>`;

export const aresTemplate = () => `
  <section class="ares-rover" id="ares-rover" aria-label="ARES">
    <div class="ares-runway">
      <div class="ares-band">
        <div class="ares-track">${list([false, true], sideSet)}
        </div>
      </div>
    </div>
    <div class="ares-orbit" id="ares-orbit">
      <div class="ares-orbit-glow" aria-hidden="true"></div>
      <canvas class="ares-orbit-canvas" id="ares-orbit-canvas" aria-label="ARES 3D model turning as you scroll"></canvas>
      <p class="comp-kicker ares-orbit-label" id="ares-orbit-label">Front</p>
      <p class="ares-orbit-caption ares-orbit-title" id="ares-orbit-title">Mark VII<small>ARES</small></p>${list(CAPTIONS, ({ title, note }, i) => `
      <p class="ares-orbit-caption" data-caption="${i}">${title}${note ? `<small>${note}</small>` : ''}</p>`)}
    </div>
    <div class="ares-views">${list(VIEWS, viewTemplate)}
    </div>
  </section>`;

function animateSideBand() {
  const reveal = gsap.timeline({ paused: true, defaults: { ease: 'power2.out' } })
    .fromTo('.ares-side', { '--glow': 0 }, { '--glow': 1, duration: 1 }, 0)
    .fromTo('.ares-side img', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 1 }, 0)
    .fromTo('.ares-side-caption', { opacity: 0 }, { opacity: 1, duration: 0.5 }, 0.5);

  const wrap = gsap.utils.wrap(-50, 0);
  gsap.set('.ares-track', { xPercent: LAP_START });

  // No pin (a pin stops the page dead, which reads as a snap). The band rides inside a tall runway
  // and we place it on screen ourselves: it comes up at the page's own scroll speed, eases to a stop
  // in the middle, holds while it slides sideways, then eases back up to page speed and leaves. Each
  // join is a cubic Hermite curve whose speed matches on both sides, so there is no jolt anywhere.
  // The sideways slide runs across the whole runway, so it is already moving while the band rises.
  const runway = document.querySelector('.ares-runway');
  const band = runway.querySelector('.ares-band');
  const EASE_IN = 0.32;
  const EASE_OUT = 0.68;
  const hermite = (t, p0, p1, v0, v1) => {
    const t2 = t * t;
    const t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * p0 + (t3 - 2 * t2 + t) * v0 + (-2 * t3 + 3 * t2) * p1 + (t3 - t2) * v1;
  };

  const place = (progress) => {
    const view = window.innerHeight;
    const travel = runway.offsetHeight + view;
    const runwayTop = view - progress * travel;
    const h = band.offsetHeight;
    const parked = (view - h) / 2;
    let top;
    if (progress < EASE_IN) {
      const t = progress / EASE_IN;
      top = hermite(t, view, parked, -travel * EASE_IN, 0);
    } else if (progress > EASE_OUT) {
      const t = (progress - EASE_OUT) / (1 - EASE_OUT);
      top = hermite(t, parked, -h, 0, -travel * (1 - EASE_OUT));
    } else {
      top = parked;
    }
    // On phones the band is held by CSS sticky (scrolling there is native and a script-set position
    // lags the finger, which jitters); only the sideways drift is driven from here.
    if (!isPhone) gsap.set(band, { y: top - runwayTop });
    gsap.set('.ares-track', { xPercent: wrap(LAP_START + gsap.parseEase('sine.inOut')(progress) * 50) });
    reveal.progress(gsap.utils.clamp(0, 1, progress / (EASE_IN * 0.9)));
  };

  // Lenis already smooths the scroll itself, so the band follows the real scroll position exactly.
  ScrollTrigger.create({
    trigger: runway,
    start: 'top bottom',
    end: 'bottom top',
    onUpdate: (self) => place(self.progress),
    onRefresh: (self) => place(self.progress),
  });
}

function viewName({ az, el, spin }) {
  if (el > 65) return 'Top';
  const corner = az < -15;
  if (spin < 90) return corner ? 'Front · right corner' : 'Front';
  return corner ? 'Rear · left corner' : 'Rear';
}

function animateOrbit() {
  const camera = { az: 0, el: 22, spin: 0, dolly: 1.9, focus: 0, rock: 0, roll: 0 };
  const label = document.getElementById('ares-orbit-label');
  const container = document.getElementById('ares-orbit');
  const captions = gsap.utils.toArray('[data-caption]', container);
  let orbit = null;

  const timeline = gsap.timeline({
    defaults: { ease: 'sine.inOut' },
    onUpdate: () => {
      orbit?.render(camera);
      const name = viewName(camera);
      if (label.textContent !== name) label.textContent = name;
    },
  });

  // A callout fades up as the camera slows into a beat and fades out as it moves on. Opacity only:
  // moving text while it fades made it shimmer.
  const show = (target, at, hold) => timeline
    .fromTo(target, { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.2, ease: 'power1.inOut' }, at)
    .to(target, { autoAlpha: 0, duration: 1.2, ease: 'power1.inOut' }, at + 1.2 + hold);

  // 1 New chassis: the rover rolls in, camera a touch high.
  timeline
    .fromTo('.ares-orbit-canvas', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.8, ease: 'power2.out' }, 0)
    .fromTo('.ares-orbit-glow', { opacity: 0, scale: 0.8 }, { opacity: 1, scale: 1, duration: 0.8, ease: 'power2.out' }, 0)
    .to(camera, { dolly: 1, duration: 6, ease: 'power1.out' }, 0);
  show(captions[0], 2.4, 5.5);

  // 2 New suspension: drift round to the front-right corner and ease in on the bogies.
  timeline
    .to(camera, { az: -40, el: 20, duration: 5 }, 5.6)
    .to(camera, { dolly: 0.82, duration: 4.4 }, 6.8)
    .to(camera, { dolly: 0.78, duration: 2.6, ease: 'none' }, 11.2)
    .to(camera, { dolly: 1, duration: 3.6 }, 13.8);
  show(captions[1], 10.6, 5.4);

  // 3 Differential suspension system: rise over the top and rock the bogies against each other.
  timeline
    .to(camera, { el: 90, duration: 5 }, 14.2)
    .to(camera, { rock: 1, duration: 1.6 }, 18.8)
    .to(camera, { rock: -1, duration: 2.4 }, 20.4)
    .to(camera, { rock: 0.6, duration: 2 }, 22.8)
    .to(camera, { rock: 0, duration: 1.6 }, 24.8);
  show(captions[2], 18.6, 9.4);

  // 4 Custom wheels: round to the rear corner, sink low and ease in on the near wheel.
  timeline
    .to(camera, { spin: 180, duration: 6.4 }, 24.8)
    .to(camera, { el: 14, duration: 5 }, 27.2)
    .to(camera, { focus: 1, dolly: 0.5, duration: 4.4 }, 30.8)
    .to(camera, { dolly: 0.47, duration: 2.8, ease: 'none' }, 35.2);
  show(captions[3], 34.4, 5.2);

  // The wheels turn with the scroll for the whole wheel beat.
  timeline.to(camera, { roll: -Math.PI * 4, duration: 10, ease: 'none' }, 30.8);

  // Pull back out to the closing view, then sign off top right.
  timeline
    .to(camera, { focus: 0, dolly: 1, duration: 4.4 }, 38)
    .to(camera, { az: 0, duration: 4.8 }, 37.6)
    .to(camera, { el: 0, duration: 4.6 }, 37.8)
    .fromTo('#ares-orbit-title', { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.6, ease: 'power1.inOut' }, 41.8)
    .to({}, { duration: 2 });

  ScrollTrigger.create({ animation: timeline, trigger: container, start: 'top top', end: scrollLength(1900), pin: true, scrub: isPhone ? 1 : 2 });

  new IntersectionObserver((entries, observer) => {
    if (!entries[0].isIntersecting) return;
    observer.disconnect();
    import('../three/ares-orbit.js')
      .then(({ mountAresOrbit }) => {
        orbit = mountAresOrbit(document.getElementById('ares-orbit-canvas'), asset('athena-rover6.glb'));
        orbit.render(camera);
      })
      .catch(() => container.classList.add('is-unavailable'));
  }, { rootMargin: '150% 0px' }).observe(container);
}

function animateViews() {
  gsap.utils.toArray('.ares-view').forEach((view, i) => {
    const offset = i * 0.15;
    gsap.timeline({
      defaults: { ease: 'power2.out' },
      scrollTrigger: { trigger: '.ares-views', start: 'top 90%', end: 'top 40%', scrub: true },
    })
      .fromTo(view, { '--glow': 0 }, { '--glow': 1, duration: 1 }, offset)
      .fromTo(view.querySelector('img'), { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: 1 }, offset)
      .fromTo(view.querySelector('figcaption'), { opacity: 0 }, { opacity: 1, duration: 0.5 }, 0.5 + offset);
  });
}

export function initAres() {
  animateSideBand();
  animateOrbit();
  ScrollTrigger.sort();
  animateViews();
}
