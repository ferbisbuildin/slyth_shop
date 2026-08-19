import CartClient from '@/components/CartClient';

export const metadata = {
  title: 'Your Shopping Cart | Slyth',
  description: 'Review your selected apparel items, apply coupons, and calculate shipping before checkout.',
};

export default function CartPage() {
  return <CartClient />;
}
