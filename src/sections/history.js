import { gsap } from 'gsap';
import { poem } from '../data/site.js';
import { scrollLength } from '../core/scroll.js';
import { list } from '../core/dom.js';

export const historyTemplate = () => `
  <section class="history-section" id="history">
    <div class="history-phase" id="history-phase-1">
      <div class="history-poem">
        ${list(poem, (line) => `<div class="poem-line">${line}</div>`)}
      </div>
    </div>
    <div class="history-phase" id="history-phase-2">
      <p class="history-transition">meet the upgrade.</p>
    </div>
    <div class="history-phase" id="history-phase-3">
      <p class="history-title-small">Project Kratos</p>
      <h2 class="history-title-large">ARES</h2>
      <p class="history-coming">for IRC 2027, ARCH 2027</p>
    </div>
  </section>`;

const hold = (duration) => [{}, { duration }];

export function initHistory() {
  const [first, second, third] = document.querySelectorAll('.poem-line');
  const lineIn = { opacity: 1, y: 0, ease: 'power2.out' };

  // Paced like a film title sequence: the first two lines land close together, the third waits and
  // arrives slowly; "meet the upgrade" lingers, and the ARES title holds a long time before a slow fade.
  gsap.timeline({
    scrollTrigger: { trigger: '#history', start: 'top top', end: scrollLength(1700), pin: true, scrub: 1.5 },
  })
    .set('#history-phase-1', { opacity: 1 })
    .set([first, second, third], { opacity: 0, y: 15 })
    .to(first, { ...lineIn, duration: 2 })
    .to(second, { ...lineIn, duration: 2 }, '+=0.6')
    .to(...hold(3))
    .to(third, { ...lineIn, duration: 4.5, ease: 'power1.inOut' })
    .to(...hold(5))
    .to('#history-phase-1', { opacity: 0, y: -40, duration: 3, ease: 'power2.in' })
    .to('#history-phase-2', { opacity: 1, y: -20, duration: 2.5, ease: 'power2.out' }, '+=0.8')
    .to(...hold(7))
    .to('#history-phase-2', { opacity: 0, y: -40, duration: 2.5, ease: 'power2.in' })
    .to('#history-phase-3', { opacity: 1, y: -20, duration: 2.5, ease: 'power3.out' }, '+=0.8')
    .to(...hold(8))
    .to('#history', { opacity: 0, duration: 4, ease: 'power1.inOut' });
}
