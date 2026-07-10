import CheckoutClient from '@/components/CheckoutClient';

export const metadata = {
  title: 'Checkout | Slyth',
  // A checkout page has nothing to gain from being indexed and everything to
  // lose from a crawler walking it.
  robots: { index: false, follow: false },
};

export default function CheckoutPage() {
  return <CheckoutClient />;
}
