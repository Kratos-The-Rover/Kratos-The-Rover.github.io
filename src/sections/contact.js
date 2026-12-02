import { contact } from '../data/site.js';
import team from '../data/team.json';
import { arrowIcon, list } from '../core/dom.js';

export const contactTemplate = () => `
  <section class="contact-section" id="contact">
    <div class="section-head reveal">
      <p class="section-label glitch" data-text="want to know more?">want to know more?</p>
      <h2 class="section-title">CONTACT</h2>
    </div>
    <div class="contact-grid">
      <div class="contact-col reveal">
        <p class="contact-kicker">Write to us</p>
        <a class="contact-email" href="mailto:${contact.email}">${contact.email}</a>
        <ul class="contact-phones">${list(contact.phones, ({ name, role, tel, display }) => `
          <li>
            <span class="contact-person">${name}<em>${role}</em></span>
            <a href="tel:${tel}">${display}</a>
          </li>`)}
        </ul>
      </div>
      <div class="contact-col reveal">
        <p class="contact-kicker">Follow us</p>
        <ul class="contact-socials">${list(contact.socials, ({ name, url }) => `
          <li><a href="${url}" target="_blank" rel="noopener">${name} ${arrowIcon}</a></li>`)}
        </ul>
        <p class="contact-address">${contact.address.join('<br />')}</p>
      </div>
    </div>
  </section>`;

const CREDITS = [
  { label: 'debraj', name: 'Debraj Ghosh', colour: 'pink' },
  { label: 'malviya', name: 'Aditya Malviya', colour: 'purple' },
  { label: 'atharva', name: 'Atharva Agarwala', colour: 'blue' },
];

const linkedinOf = (name) => team.flatMap(({ members }) => members).find((member) => member.name === name)?.linkedin;

const credit = ({ label, name, colour }) => {
  const href = linkedinOf(name);
  return href
    ? `<a class="footer-credit footer-credit--${colour}" href="${href}" target="_blank" rel="noopener">${label}</a>`
    : `<span class="footer-credit footer-credit--${colour}">${label}</span>`;
};

export const footerTemplate = () => `
  <footer class="footer">
    <span class="footer-text">developed with absolutely no love · designed and created by ${credit(CREDITS[0])}, maintained by ${credit(CREDITS[1])} and ${credit(CREDITS[2])} :)</span>
    <span class="footer-brand">KRATOS</span>
  </footer>`;
