import './globals.css';

import { Outfit, Cinzel, Cinzel_Decorative, Metal_Mania } from 'next/font/google';
import Providers from '@/components/providers';
import { siteUrl as getSiteUrl } from '@/lib/site-url';

const outfit = Outfit({
  subsets: ['latin'],
  weight: ['300', '400', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

const cinzel = Cinzel({
  subsets: ['latin'],
  weight: ['400', '700', '900'],
  variable: '--font-cinzel',
  display: 'swap',
});

const cinzelDecorative = Cinzel_Decorative({
  subsets: ['latin'],
  weight: ['400', '700', '900'],
  variable: '--font-cinzel-decorative',
  display: 'swap',
});

const metalMania = Metal_Mania({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-metal-mania',
  display: 'swap',
});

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
      { url: '/favicon.png', type: 'image/png' },
      { url: '/favicon.ico' },
    ],
    shortcut: '/favicon.ico',
    apple: '/apple-touch-icon.png',
  },
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${outfit.variable} ${cinzel.variable} ${cinzelDecorative.variable} ${metalMania.variable}`}
    >
      <head>
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="icon" href="/favicon.png" type="image/png" sizes="32x32" />
        <link rel="shortcut icon" href="/favicon.ico" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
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
