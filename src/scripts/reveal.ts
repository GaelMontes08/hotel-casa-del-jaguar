/**
 * Single reveal-on-scroll initialiser for every `[data-reveal]` element.
 *
 * Content is visible by default (see global.css). The CSS only hides
 * `[data-reveal]` when `html.js` is present *and* the user has not requested
 * reduced motion, so anything that goes wrong here degrades to visible content.
 */
const REVEAL_SELECTOR = '[data-reveal]';

function initReveal(): void {
  const targets = document.querySelectorAll<HTMLElement>(REVEAL_SELECTOR);
  if (targets.length === 0) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || typeof IntersectionObserver === 'undefined') {
    targets.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.12, rootMargin: '0px 0px -5% 0px' },
  );

  targets.forEach((el) => observer.observe(el));
}

initReveal();
