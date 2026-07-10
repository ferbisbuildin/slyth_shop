import StaticPagesView from '@/components/StaticPagesView';

/** Mirrors the slugify() in Footer.jsx. */
const TABS = {
  'about-us': 'About us',
  careers: 'Careers',
  press: 'Press',
  faqs: 'FAQs',
  'shipping-policy': 'Shipping Policy',
  'refund-policy': 'Refund Policy',
  'privacy-policy': 'Privacy Policy',
  'terms-of-service': 'Terms of Service',
  'care-instructions': 'Care Instructions',
};

export function generateStaticParams() {
  return Object.keys(TABS).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const tab = TABS[slug] ?? 'About us';
  return { title: `${tab} | Slyth` };
}

export default async function StaticPage({ params }) {
  const { slug } = await params;
  return <StaticPagesView initialTab={TABS[slug] ?? 'About us'} />;
}
