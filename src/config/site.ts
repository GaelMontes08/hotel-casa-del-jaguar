/**
 * Single source of truth for business contact details and external URLs.
 * Only information that already appeared in the repository (or was supplied
 * by the owner) belongs here — do not add unverified data.
 */
import type { Locale } from '@/i18n/utils';

export const SITE_URL = 'https://hotelcasadeljaguar.com';
export const SITE_NAME = 'Hotel Casa del Jaguar';

export const CONTACT = {
  email: 'casadeljaguar454@gmail.com',
  /** E.164 formatted phone used for WhatsApp and structured data. */
  phone: '+51917811803',
  phoneDisplay: '+51 917 811 803',
  whatsapp: 'https://wa.me/51917811803',
  /** Only the locality is verified; the street address needs owner confirmation. */
  address: {
    locality: 'Iquitos',
    region: 'Loreto',
    country: 'PE',
    countryName: 'Perú',
  },
} as const;

export const SOCIAL = {
  facebook: 'https://www.facebook.com/hotelcasadeljaguar',
  instagram: 'https://www.instagram.com/hotelcasadeljaguar',
  googleReviews:
    'https://www.google.com/maps/place/Casa+del+Jaguar+-+Ayahuasca+Iquitos/@-3.7321527,-73.2714277,17z/data=!4m8!3m7!1s0x91ea1bda8aee0307:0xa55096b6dd3fe6eb!8m2!3d-3.7321581!4d-73.2688528!9m1!1b1!16s%2Fg%2F11y1x9q_z0?hl=es-419&entry=ttu&g_ep=EgoyMDI2MDQxMi4wIKXMDSoASAFQAw%3D%3D',
} as const;

/**
 * Sister properties. The ceremonial retreat is Casa del Jaguar Ayahuasca
 * Ceremonies (same owner and Iquitos property, its own site). Spanish pages
 * use the default locale; English pages use /en/.
 */
export const PARTNERS = [
  { name: 'Casa del Jaguar Holistic', url: 'https://casadeljaguar.com', logoLight: '/images/partners/cj-holistic-logo-white.webp' },
  {
    name: 'Casa del Jaguar Ayahuasca Ceremonies',
    url: {
      es: 'https://casadeljaguariquitos.com/',
      en: 'https://casadeljaguariquitos.com/en/',
    },
    logoLight: '/images/partners/cj-ayahuasca-logo-white.webp',
  },
] as const;

/** Resolve a partner href, including destinations that differ by locale. */
export function partnerUrl(partner: (typeof PARTNERS)[number], locale: Locale): string {
  return typeof partner.url === 'string' ? partner.url : partner.url[locale];
}

/**
 * Booking.com property page. The property slug is fixed; only the language
 * segment changes so the listing opens in the visitor's language.
 * (The `.en-gb.html` variant follows Booking.com's URL convention and should be
 * confirmed by the owner — the property destination is identical either way.)
 */
const BOOKING_PROPERTY = 'https://www.booking.com/hotel/pe/casa-del-jaguar-iquitos';
const BOOKING_LANG: Record<Locale, string> = { es: 'es', en: 'en-gb' };

export function bookingUrl(locale: Locale): string {
  return `${BOOKING_PROPERTY}.${BOOKING_LANG[locale]}.html`;
}

/** Section anchors, localized so URLs read naturally in each language. */
export const SECTION_IDS: Record<Locale, Record<SectionKey, string>> = {
  es: {
    rooms: 'habitaciones',
    about: 'nosotros',
    reviews: 'opiniones',
    benefits: 'servicios',
    faq: 'preguntas',
    contact: 'contacto',
  },
  en: {
    rooms: 'rooms',
    about: 'about',
    reviews: 'reviews',
    benefits: 'amenities',
    faq: 'faq',
    contact: 'contact',
  },
};

export type SectionKey = 'rooms' | 'about' | 'reviews' | 'benefits' | 'faq' | 'contact';

export const NAV_SECTIONS: SectionKey[] = ['rooms', 'about', 'reviews', 'benefits', 'faq', 'contact'];
