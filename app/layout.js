import './globals.css';

import Providers from '@/components/providers';
import { siteUrl as getSiteUrl } from '@/lib/site-url';

/**
 * Unified with lib/site-url.js: an explicit localhost URL is ignored when a
 * Vercel production/preview host exists. Two copies of this logic previously
 * drifted — the metadata pointed at localhost while PhonePe's redirectUrl
 * pointed at the preview host, or vice versa.
 */
const siteUrl = getSiteUrl();

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  viewportFit: 'cover',
  themeColor: '#000000',
};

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
              image: `${siteUrl}/images/hero_athlete.webp`,
              '@id': `${siteUrl}/#store`,
              url: siteUrl,
              telephone: '+918439252717',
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
