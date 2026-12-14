/**
 * Admin-editable storefront text and shipping rates. Shared by server and
 * client: defaults live here, overrides come from site_settings (lib/settings).
 *
 * Long fields are plain text; a blank line starts a new paragraph. FAQs are
 * "Q: ..." / "A: ..." pairs.
 */
import { FREE_SHIPPING_THRESHOLD_PAISE, SHIPPING_FEE_PAISE } from './shipping';

export const DEFAULT_SHIPPING = {
  thresholdPaise: FREE_SHIPPING_THRESHOLD_PAISE,
  feePaise: SHIPPING_FEE_PAISE,
};

/** [key, admin label, default, multiline?] -- the admin form is built from this. */
export const CONTENT_FIELDS = [
  ['heroSlides', 'Home hero slides (one per paragraph: Line 1 | Line 2 | Description)', 'Built in Silence. | Respected Forever. | Slyth is forged for the unusuals. For the lifters, the riders, and the rebels who work in the shadows, let actions speak, and leave a legacy that stands eternal.\n\nRide the Storm. | Conquer the Road. | Built for the asphalt warriors, the high-speed dreamers, and those who chase the sunset. Wind in your face, fire in your soul.\n\nForged in Iron. | Built for Power. | Dedicated to the chalk dust, heavy loads, and early mornings. Every rep is a statement of strength, every drop of sweat is an investment.\n\nDefy the Norm. | Rule the Shadows. | Apparel for those who break the mold, defy conventions, and wear their independence like armor. Unapologetic style for the fearless.', true],
  ['homeUnusualsIntro', 'Home: "The Unusuals" intro', 'Uncompromising premium apparel designed for those who carve their own path.', true],
  ['homeMindsetIntro', 'Home: "Mindset" intro', 'The values that drive us to push past limits and live as the unusuals.', true],
  ['homeArchiveIntro', 'Home: "The Archive" intro', 'Raw dispatches, athlete culture, and unreleased cuts from the shadows. Follow @slyth.shop for real-time drop notifications.', true],
  ['homeWhySlyth', 'Home: "Why Slyth?" text', 'SLYTH isn’t just activewear. It’s a declaration of war on your limits. Built for those who find peace in the pain of the iron game, SLYTH blends high-performance fabrics with a dark, unapologetic aesthetic.\n\nOur gear is engineered to handle your heaviest sessions while delivering a dark, unapologetic aesthetic that commands respect the second you step onto the gym floor.', true],
  ['testimonials', 'Home testimonials (one per paragraph: Name | Review). Use real customer reviews only; empty hides the section.', 'HIMANSHU | The quality of these t-shirts is insane. Built to last through the toughest workouts. The fit accentuates the shoulders and chest perfectly, and the gothic designs are unmatched.\n\nARJUN K. | Excellent gear for riders. The fabric keeps the wind off, and the prints haven\'t faded or cracked even after dozens of washes. Slyth is my absolute go-to brand now.\n\nMARCUS R. | Uncompromising fit and premium thick-cotton texture. It feels heavy, sturdy, and raw. Truly designed for those who grind in silence. I highly recommend it.', true],
  ['contactEmail', 'Contact email', 'slyth2024@gmail.com'],
  ['contactPhone', 'Contact phone (with country code)', '+91 84392 52717'],
  ['footerTagline', 'Footer tagline', 'Slyth is forged for the unusuals. For the lifters, the riders, and the rebels who work in the shadows, let actions speak, and leave a legacy that stands eternal.', true],
  ['aboutUs', 'About us', 'Slyth was founded on the gym floor in 2026. Designed for athletes, riders, and rebels who train in the shadows, let performance write history, and respect speak for itself.\n\nWe do not compromise. Our fabrics are custom sourced at 240+ GSM for tees and 380+ GSM for hoodies to supply structure, breathability, and heavy aesthetics.\n\nEvery product drops in finite volumes. We do not participate in mass production.', true],
  ['faqs', 'FAQs (Q: / A: lines)', 'Q: How long do deliveries take?\nA: Orders ship within 1-2 business days and usually arrive in 3-7 business days. You get a courier tracking number as soon as your order ships.\n\nQ: What is your refund and return policy?\nA: We accept unwashed, unworn merchandise with original tags intact for return or exchange within 7 days of delivery. Contact us from the Support page.\n\nQ: How should I wash my clothes?\nA: Wash inside-out in cold water. Do not tumble dry or bleach. See Care Instructions for details.\n\nQ: Will sold-out drops restock?\nA: Drops are made in limited numbers and rarely restock. Follow our Collections page for the next drop.', true],
  ['sizeGuideIntro', 'Size guide intro', 'Slyth cuts feature an oversized shoulder silhouette. If you prefer a regular fit, consider scaling down one size.', true],
  ['careInstructions', 'Care instructions', 'Machine wash cold (30°C or below) on a gentle cycle.\n\nAlways turn graphics inside out before washing.\n\nHang dry in shade. Do not tumble dry.\n\nNever iron directly onto prints.', true],
  ['shippingPolicy', 'Shipping policy', 'We ship across India through trusted local couriers and India Post. Orders are packed within 1-2 business days.\n\nDelivery usually takes 3-7 business days depending on your location. Once shipped, your courier name, tracking number and tracking link appear in your account and on the Track Order page.', true],
  ['refundPolicy', 'Refund policy', 'We offer a 7-day return/exchange window from delivery. Items must be unworn, unwashed, with tags attached and in original packaging.\n\nTo start a return, contact us from the Support page. Once the item is inspected, refunds are issued to the original payment method within 5-7 business days.', true],
  ['privacyPolicy', 'Privacy policy', 'We collect only what we need to process and deliver your order: your name, contact details and shipping address. We never sell or rent your personal data.\n\nPayments are handled by our payment partner; we do not store card or UPI details.', true],
  ['termsOfService', 'Terms of service', 'By placing an order you agree to these terms. Prices and availability may change without notice. We may cancel orders placed by automated means or in quantities that prevent fair distribution of limited drops.', true],
  ['orderSuccessMessage', 'Order confirmation message', 'Thank you for your order! We will email you as soon as it ships.', true],
];

export const DEFAULT_CONTENT = Object.fromEntries(CONTENT_FIELDS.map(([k, , v]) => [k, v]));

/** Split long text into paragraphs on blank lines. */
export function paragraphs(text) {
  return String(text ?? '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
}

/** Parse "Q: ...\nA: ..." blocks. */
export function parseFaqs(text) {
  return paragraphs(text)
    .map((block) => {
      const q = block.match(/^Q:\s*([\s\S]*?)(?:\nA:|$)/)?.[1]?.trim();
      const a = block.match(/\nA:\s*([\s\S]*)$/)?.[1]?.trim();
      return q && a ? { q, a } : null;
    })
    .filter(Boolean);
}

/** "+91 84392 52717" -> "918439252717", for tel:/wa.me links. */
export function phoneDigits(phone) {
  return String(phone ?? '').replace(/\D/g, '');
}

/** "Line 1 | Line 2 | Description" paragraphs -> hero slide text. */
export function parseHeroSlides(text) {
  return paragraphs(text).map((p) => {
    const [titleLine1 = '', titleLine2 = '', ...rest] = p.split('|').map((x) => x.trim());
    return { titleLine1, titleLine2, description: rest.join(' | ') };
  });
}
