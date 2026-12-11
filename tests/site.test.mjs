/**
 * Structural tests run against the production build in `dist/`.
 * Run `npm run build` first (or `npm run validate`).
 */
import { test, describe, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'node-html-parser';

const DIST = join(process.cwd(), 'dist');
const SITE_URL = 'https://hotelcasadeljaguar.com';

const PAGES = [
  { locale: 'es', path: '/', file: 'index.html', other: '/en/', otherLocale: 'en' },
  { locale: 'en', path: '/en/', file: 'en/index.html', other: '/', otherLocale: 'es' },
];

const docs = new Map();

before(() => {
  assert.ok(existsSync(DIST), 'dist/ is missing — run `npm run build` first');
  for (const page of PAGES) {
    const html = readFileSync(join(DIST, page.file), 'utf8');
    docs.set(page.locale, { html, root: parse(html) });
  }
});

/** Resolve a site-relative asset path to a file inside dist. */
const distFile = (url) => {
  const clean = decodeURIComponent(url.replace(SITE_URL, '').split('?')[0].split('#')[0]);
  return join(DIST, clean.endsWith('/') ? `${clean}index.html` : clean);
};

for (const page of PAGES) {
  describe(`page ${page.path}`, () => {
    test('has the correct lang attribute', () => {
      const { root } = docs.get(page.locale);
      assert.equal(root.querySelector('html')?.getAttribute('lang'), page.locale);
    });

    test('has a skip link targeting the main landmark', () => {
      const { root } = docs.get(page.locale);
      const skip = root.querySelector('a.skip-link');
      assert.ok(skip, 'skip link missing');
      assert.equal(skip.getAttribute('href'), '#main');
      assert.ok(root.querySelector('main#main'), 'main#main missing');
    });

    test('every in-page anchor points to an existing id', () => {
      const { root } = docs.get(page.locale);
      const ids = new Set(root.querySelectorAll('[id]').map((el) => el.getAttribute('id')));
      const anchors = root.querySelectorAll('a[href^="#"], a[href^="/#"], a[href^="/en/#"]');
      assert.ok(anchors.length >= 6, 'expected section navigation links');
      for (const a of anchors) {
        const target = a.getAttribute('href').split('#')[1];
        assert.ok(ids.has(target), `anchor #${target} has no matching id`);
      }
    });

    test('primary and mobile navigation link to the same-locale home', () => {
      const { root } = docs.get(page.locale);
      const links = root.querySelectorAll('#nav-pill a, #nav-mobile-menu .nav-mobile-link');
      assert.ok(links.length >= 12, 'expected desktop + mobile section links');
      for (const a of links) {
        const href = a.getAttribute('href');
        assert.ok(href.startsWith(`${page.path}#`), `unexpected nav href ${href}`);
      }
    });

    test('language switcher points to the other locale and is present in both nav layers', () => {
      const { root } = docs.get(page.locale);
      const switches = root.querySelectorAll(`a[hreflang="${page.otherLocale}"]`);
      assert.ok(switches.length >= 2, 'expected header + mobile menu language switch');
      for (const a of switches) {
        assert.equal(a.getAttribute('href'), page.other);
        const name = a.getAttribute('aria-label') || a.text.trim();
        assert.ok(name.length > 0, 'language switch needs an accessible name');
        assert.equal(a.getAttribute('lang'), page.otherLocale);
      }
    });

    test('hamburger button is wired to the mobile menu', () => {
      const { root } = docs.get(page.locale);
      const btn = root.querySelector('#nav-menu-btn');
      assert.ok(btn);
      assert.equal(btn.getAttribute('aria-expanded'), 'false');
      assert.equal(btn.getAttribute('aria-controls'), 'nav-mobile-menu');
      assert.ok(root.querySelector('#nav-mobile-menu'));
    });

    test('FAQ uses native details/summary with 7 items in an exclusive group', () => {
      const { root } = docs.get(page.locale);
      const items = root.querySelectorAll('details.faq-item');
      assert.equal(items.length, 7);
      for (const d of items) {
        assert.equal(d.getAttribute('name'), 'faq');
        assert.ok(d.querySelector('summary')?.text.trim().length > 0);
      }
    });

    test('canonical and hreflang alternates are reciprocal', () => {
      const { root } = docs.get(page.locale);
      const canonical = root.querySelector('link[rel="canonical"]')?.getAttribute('href');
      assert.equal(canonical, `${SITE_URL}${page.path}`);
      const alternates = Object.fromEntries(
        root.querySelectorAll('link[rel="alternate"][hreflang]').map((l) => [l.getAttribute('hreflang'), l.getAttribute('href')]),
      );
      assert.equal(alternates.es, `${SITE_URL}/`);
      assert.equal(alternates.en, `${SITE_URL}/en/`);
      assert.equal(alternates['x-default'], `${SITE_URL}/`);
    });

    test('social share image resolves to a built file', () => {
      const { root } = docs.get(page.locale);
      const og = root.querySelector('meta[property="og:image"]')?.getAttribute('content');
      assert.ok(og?.startsWith(SITE_URL), 'og:image must be absolute');
      assert.ok(existsSync(distFile(og)), `og:image ${og} not found in dist`);
      assert.equal(root.querySelector('meta[property="og:image:width"]')?.getAttribute('content'), '1200');
      assert.equal(root.querySelector('meta[property="og:image:height"]')?.getAttribute('content'), '630');
    });

    test('title and description include the hotel name and location', () => {
      const { root } = docs.get(page.locale);
      const title = root.querySelector('title')?.text ?? '';
      const desc = root.querySelector('meta[name="description"]')?.getAttribute('content') ?? '';
      assert.match(title, /Casa del Jaguar/);
      assert.match(title, /Iquitos/);
      assert.match(desc, /Iquitos/);
    });

    test('all local asset references resolve inside dist', () => {
      const { root } = docs.get(page.locale);
      const refs = new Set();
      for (const el of root.querySelectorAll('[src], [href], [srcset]')) {
        for (const attr of ['src', 'href']) {
          const v = el.getAttribute(attr);
          if (v && v.startsWith('/') && !v.startsWith('//')) refs.add(v);
        }
        const srcset = el.getAttribute('srcset');
        if (srcset) {
          for (const part of srcset.split(',')) {
            const url = part.trim().split(/\s+/)[0];
            if (url.startsWith('/')) refs.add(url);
          }
        }
      }
      assert.ok(refs.size > 20, 'expected many local asset references');
      for (const ref of refs) {
        if (ref.includes('#') && ref.split('#')[0] === page.path) continue;
        assert.ok(existsSync(distFile(ref)), `missing asset ${ref}`);
      }
    });

    test('hero image is eager/high-priority and below-the-fold images are lazy', () => {
      const { root } = docs.get(page.locale);
      const hero = root.querySelector('#hero-bg img');
      assert.ok(hero);
      assert.equal(hero.getAttribute('loading'), 'eager');
      assert.equal(hero.getAttribute('fetchpriority'), 'high');
      assert.ok(hero.getAttribute('srcset')?.includes('1920w'));
      for (const img of root.querySelectorAll('main img')) {
        assert.ok(img.getAttribute('width') && img.getAttribute('height'), 'images need intrinsic dimensions to avoid CLS');
        if (img === hero) continue;
        assert.equal(img.getAttribute('loading'), 'lazy', `image ${img.getAttribute('src')} should be lazy`);
      }
    });

    test('no oversized originals are served from public/', () => {
      const { html } = docs.get(page.locale);
      assert.doesNotMatch(html, /\/images\/HD\//);
    });

    test('ayahuasca partner links to Casa del Jaguar Ayahuasca Ceremonies in the page language', () => {
      const { html, root } = docs.get(page.locale);
      assert.doesNotMatch(html, /ayahuascaiquitos\.(com|net)/i);
      const expected =
        page.locale === 'en' ? 'https://casadeljaguariquitos.com/en/' : 'https://casadeljaguariquitos.com/';
      if (page.locale === 'es') {
        assert.doesNotMatch(html, /casadeljaguariquitos\.com\/en\//);
      }
      const link = root.querySelector(`a[href="${expected}"]`);
      assert.ok(link, `expected partner link ${expected}`);
      assert.equal(link.querySelector('img')?.getAttribute('alt'), 'Casa del Jaguar Ayahuasca Ceremonies');
      assert.match(link.getAttribute('rel') ?? '', /noopener/);
    });

    test('booking links target the property on Booking.com in the page language', () => {
      const { root } = docs.get(page.locale);
      const links = root.querySelectorAll('a[href*="booking.com"]');
      assert.ok(links.length >= 3);
      const expected = page.locale === 'es' ? '.es.html' : '.en-gb.html';
      for (const a of links) {
        assert.match(a.getAttribute('href'), /casa-del-jaguar-iquitos/);
        assert.ok(a.getAttribute('href').endsWith(expected), `booking link should end with ${expected}`);
        assert.match(a.getAttribute('rel') ?? '', /noopener/);
      }
    });

    test('"view rooms" CTA leads to the rooms section, not the booking site', () => {
      const { root } = docs.get(page.locale);
      const roomsId = page.locale === 'es' ? 'habitaciones' : 'rooms';
      const cta = root.querySelector(`#hero a[href="#${roomsId}"]`);
      assert.ok(cta, 'hero should link to the rooms section');
      assert.ok(root.querySelector(`section#${roomsId} img`), 'rooms section should show photographs');
    });

    test('structured data is a Hotel with only verified fields', () => {
      const { root } = docs.get(page.locale);
      const script = root.querySelector('script[type="application/ld+json"]');
      assert.ok(script);
      const data = JSON.parse(script.text);
      assert.equal(data['@type'], 'Hotel');
      assert.equal(data.name, 'Hotel Casa del Jaguar');
      assert.equal(data.address?.addressLocality, 'Iquitos');
      for (const forbidden of ['aggregateRating', 'priceRange', 'checkinTime', 'checkoutTime', 'starRating']) {
        assert.equal(data[forbidden], undefined, `${forbidden} must not be present without owner confirmation`);
      }
      assert.equal(data.address.streetAddress, undefined);
    });

    test('no unsupported promotional claims or known typos remain', () => {
      const { root } = docs.get(page.locale);
      const text = root.querySelector('body').text;
      assert.doesNotMatch(text, /Amon[ií]a/);
      assert.doesNotMatch(text, /100\s?%/);
      assert.doesNotMatch(text, /2008|2009/);
      assert.doesNotMatch(text, /verified guest|hu[ée]sped verificado/i);
    });

    test('reveal animation attributes never hide content without JS', () => {
      const { html, root } = docs.get(page.locale);
      assert.ok(root.querySelectorAll('[data-reveal]').length > 10);
      // The class that enables the animations is added by an inline script, not in the static markup.
      assert.doesNotMatch(html, /<html[^>]*class="[^"]*\bjs\b/);
      assert.match(html, /documentElement\.classList\.add\(['"]js['"]\)/);
    });
  });
}

describe('sitemap', () => {
  test('index and urlset include both locales', () => {
    const index = readFileSync(join(DIST, 'sitemap-index.xml'), 'utf8');
    assert.match(index, /sitemap-0\.xml/);
    const urlset = readFileSync(join(DIST, 'sitemap-0.xml'), 'utf8');
    assert.match(urlset, new RegExp(`<loc>${SITE_URL}/</loc>`));
    assert.match(urlset, new RegExp(`<loc>${SITE_URL}/en/</loc>`));
    assert.match(urlset, /hreflang="es-PE"/);
    assert.match(urlset, /hreflang="en"/);
  });

  test('robots.txt advertises the sitemap', () => {
    const robots = readFileSync(join(DIST, 'robots.txt'), 'utf8');
    assert.match(robots, new RegExp(`Sitemap: ${SITE_URL}/sitemap-index\\.xml`));
  });
});
