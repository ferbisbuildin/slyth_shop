import './globals.css';

import Providers from '@/components/providers';

export const metadata = {
  title: 'Slyth | Built in Silence. Respected Forever.',
  description:
    'Slyth - Uncompromising premium apparel for riders, lifters, and rebels. Built in silence, respected forever. Explore our high-quality fitness and lifestyle gear.',
  keywords:
    'activewear, streetwear, fitness apparel, oversized hoodies, training tees, riders club, lifters club, slyth',
  metadataBase: new URL('https://slyth.fit'),
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    url: 'https://slyth.fit',
    title: 'Slyth | Built in Silence. Respected Forever.',
    description:
      'Slyth - Uncompromising premium apparel for riders, lifters, and rebels. Built in silence, respected forever.',
    images: ['/images/hero_athlete.png'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Slyth | Built in Silence. Respected Forever.',
    description:
      'Slyth - Uncompromising premium apparel for riders, lifters, and rebels. Built in silence, respected forever.',
    images: ['/images/hero_athlete.png'],
  },
  icons: {
    icon: '/favicon.svg',
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        {/* Structured Data (JSON-LD) */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'Store',
              name: 'Slyth',
              image: 'https://slyth.fit/images/hero_athlete.png',
              '@id': 'https://slyth.fit/#store',
              url: 'https://slyth.fit',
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
            }),
          }}
        />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
