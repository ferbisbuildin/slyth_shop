import './globals.css';

import Providers from '@/components/providers';

/**
 * The public origin, resolved for whatever environment this runs in. Hardcoding
 * https://slyth.fit made every OG image and canonical URL point at a domain the
 * project may not own yet, and broke on Vercel preview URLs. Order of
 * preference: an explicit NEXT_PUBLIC_SITE_URL, then the URL Vercel injects at
 * build time, then localhost for local dev.
 */
const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : 'http://localhost:3000');

export const metadata = {
  title: 'Slyth | Built in Silence. Respected Forever.',
  description:
    'Slyth - Uncompromising premium apparel for riders, lifters, and rebels. Built in silence, respected forever. Explore our high-quality fitness and lifestyle gear.',
  keywords:
    'activewear, streetwear, fitness apparel, oversized hoodies, training tees, riders club, lifters club, slyth',
  metadataBase: new URL(siteUrl),
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    url: siteUrl,
    title: 'Slyth | Built in Silence. Respected Forever.',
    description:
      'Slyth - Uncompromising premium apparel for riders, lifters, and rebels. Built in silence, respected forever.',
    images: ['/images/hero_athlete.webp'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Slyth | Built in Silence. Respected Forever.',
    description:
      'Slyth - Uncompromising premium apparel for riders, lifters, and rebels. Built in silence, respected forever.',
    images: ['/images/hero_athlete.webp'],
  },
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
    ],
    shortcut: '/favicon.svg',
    apple: '/favicon.svg',
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/favicon.svg" />
        {/* Structured Data (JSON-LD) */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            // Escape `<` so a future dynamic value cannot break out of the
            // script tag, same guard as the product page.
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'Store',
              name: 'Slyth',
              image: `${siteUrl}/images/hero_athlete.png`,
              '@id': `${siteUrl}/#store`,
              url: siteUrl,
              telephone: '+919876543210',
              priceRange: '$$',
              address: {
                '@type': 'PostalAddress',
                streetAddress: 'C-24, Sector 62',
                addressLocality: 'Noida',
                addressRegion: 'UP',
                postalCode: '201301',
                addressCountry: 'IN',
              },
              description:
                'Uncompromising premium activewear and streetwear drops.',
            }).replace(/</g, '\\u003c'),
          }}
        />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
