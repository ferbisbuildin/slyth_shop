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
  'size-guide': 'Size Guide',
};

export function generateStaticParams() {
  return Object.keys(TABS).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const tab = TABS[slug] ?? 'About us';
  return {
    title: `${tab} | Slyth`,
    description: `Read about ${tab} on Slyth. Information on apparel, policies, fitting guides, and store details.`,
  };
}

export default async function StaticPage({ params }) {
  const { slug } = await params;
  return <StaticPagesView initialTab={TABS[slug] ?? 'About us'} />;
}
