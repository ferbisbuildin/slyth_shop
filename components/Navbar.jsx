'use client';

import { useSite } from '@/components/providers/SiteProvider';
import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ShoppingBag, Search, User, Menu, X, Heart, Sparkles, ChevronDown, Home } from 'lucide-react';

import CountdownTimer from './CountdownTimer';
import Price from './ui/Price';
import { useCart, useUI, useWishlist } from './providers';


const logoImg = '/images/logo.webp';

const SHOP_CATEGORIES = ['Tees', 'Hoodies', 'Jackets', 'Oversized'];

const MOBILE_LINKS = [
  ['/', 'Home'],
  ['/shop', 'Shop Catalog'],
  ['/collections', 'New Drop'],
  ['/track', 'Track Order'],
  ['/support', 'Support Helpdesk'],
  ['/pages/about-us', 'Policies & FAQs'],
  ['/wishlist', 'Your Wishlist'],
  ['/account', 'Account / Sign In'],
];

const DESKTOP_LINKS = [
  ['/', 'Home'],
  ['/collections', 'New Drop'],
  ['/support', 'Support desk'],
];

export default function Navbar({ banner, categories = [] }) {
  const { shipping: shippingRates } = useSite();
  const pathname = usePathname();
  const cart = useCart();
  const wishlist = useWishlist();
  const { openSearch, openCartDrawer } = useUI();

  // If the server layout provides categories, use them directly (do not inject deleted categories)
  const activeCategories = Array.isArray(categories) && categories.length > 0
    ? categories
    : (Array.isArray(categories) ? categories : SHOP_CATEGORIES);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [shopDropdownOpen, setShopDropdownOpen] = useState(false);
  const [showBanner, setShowBanner] = useState(true);
  const dropdownTimeoutRef = useRef(null);

  // Auto-close mobile menu on navigation
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  // Handle escape key and scroll locking when mobile menu is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
      const handleKeyDown = (e) => {
        if (e.key === 'Escape') setMobileMenuOpen(false);
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => {
        document.body.style.overflow = '';
        window.removeEventListener('keydown', handleKeyDown);
      };
    }
  }, [mobileMenuOpen]);

  const handleMouseEnter = () => {
    if (dropdownTimeoutRef.current) clearTimeout(dropdownTimeoutRef.current);
    setShopDropdownOpen(true);
  };

  const handleMouseLeave = () => {
    dropdownTimeoutRef.current = setTimeout(() => {
      setShopDropdownOpen(false);
    }, 150);
  };

  const isActive = (href) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

  const linkClass = (href) =>
    [
      'focus-ring rounded-full px-1 py-2 font-sans text-xs font-bold uppercase tracking-[0.2em]',
      'transition duration-300 motion-reduce:transition-none hover:text-red-500',
      isActive(href) ? 'text-red-500' : 'text-zinc-400',
    ].join(' ');

  const iconButtonClass =
    'focus-ring relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5 text-white transition duration-300 hover:border-red-500/40 motion-reduce:transition-none';

  const badge = (n) =>
    n > 0 && (
      <span className="absolute -right-1 -top-1 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-red-600 text-micro font-bold text-white">
        {n}
      </span>
    );

  return (
    <>
      {/* A keyboard user should not have to tab through the entire navigation on
          every page to reach the content. This was absent before. */}
      <a
        href="#main"
        className="focus-ring sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-60 focus:rounded-full focus:bg-red-600 focus:px-5 focus:py-2.5 focus:text-xs focus:font-semibold focus:uppercase focus:tracking-wider focus:text-white"
      >
        Skip to content
      </a>

      <nav className="fixed left-0 top-0 z-50 w-full border-b border-white/8 bg-canvas/90 backdrop-blur-xl">
        {showBanner && (banner?.enabled ?? true) && (
          <div className="relative flex flex-col items-center justify-center gap-3 border-b border-white/8 bg-[linear-gradient(90deg,rgba(239,68,68,0.25),rgba(0,0,0,0.8),rgba(239,68,68,0.25))] px-8 py-3 font-sans text-xs uppercase tracking-[0.25em] text-red-100 sm:flex-row sm:gap-6 shadow-inner">
            <Link
              href={banner?.link || '/shop?collection=Drop+01'}
              className="flex items-center gap-2 font-bold tracking-widest text-red-300 hover:text-white transition group text-center"
            >
              <Sparkles className="h-3.5 w-3.5 animate-pulse text-red-400 group-hover:text-red-300 motion-reduce:animate-none" aria-hidden="true" />
              <span>{banner?.text || 'Limited Drop 01 Live Now'}</span>
            </Link>
            <CountdownTimer targetDate={banner?.targetDate || '2026-12-31T23:59:59'} />
            <span className="hidden md:inline font-semibold text-zinc-300">
              · {banner?.highlight || <>Free Shipping Over <Price paise={shippingRates.thresholdPaise} /></>}
            </span>
            <button
              type="button"
              onClick={() => setShowBanner(false)}
              className="focus-ring absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-zinc-400 transition hover:bg-white/10 hover:text-white motion-reduce:transition-none"
              aria-label="Close announcement banner"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-20 items-center justify-between">
            <Link href="/" prefetch={true} className="focus-ring group flex items-center gap-2 rounded-full" aria-label="Slyth home">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={logoImg}
                alt="Slyth"
                className="h-9 w-auto object-contain drop-shadow-[0_0_8px_rgba(239,68,68,0.5)] transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none md:h-11"
              />
            </Link>

            <div className="hidden items-center space-x-6 whitespace-nowrap xl:flex">
              <Link href="/" prefetch={true} className={linkClass('/')}>
                Home
              </Link>

              <div
                className="relative"
                onMouseEnter={handleMouseEnter}
                onMouseLeave={handleMouseLeave}
              >
                <Link
                  href="/shop"
                  prefetch={true}
                  onClick={() => setShopDropdownOpen(false)}
                  aria-expanded={shopDropdownOpen}
                  aria-haspopup="true"
                  className={`${linkClass('/shop')} flex items-center gap-1.5`}
                >
                  Shop
                  <ChevronDown
                    className={`h-3 w-3 transition motion-reduce:transition-none ${shopDropdownOpen ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </Link>
                {shopDropdownOpen && (
                  <div
                    className="absolute left-0 top-full pt-2 z-50 w-48"
                    onMouseEnter={handleMouseEnter}
                    onMouseLeave={handleMouseLeave}
                  >
                    <div className="flex flex-col rounded-2xl border border-white/8 bg-[#09090c] p-2 shadow-xl">
                      {activeCategories.map((cat) => (
                        <Link
                          key={cat}
                          href={`/shop?category=${encodeURIComponent(cat)}`}
                          prefetch={true}
                          onClick={() => setShopDropdownOpen(false)}
                          className="focus-ring w-full rounded-xl px-4 py-2 text-left text-xs font-semibold uppercase tracking-wider text-zinc-400 hover:bg-white/5 hover:text-white"
                        >
                          {cat}
                        </Link>
                      ))}
                      <div className="my-1 border-t border-white/5" />
                      <Link
                        href="/shop"
                        prefetch={true}
                        onClick={() => setShopDropdownOpen(false)}
                        className="focus-ring w-full rounded-xl px-4 py-2 text-left text-xs font-semibold uppercase tracking-wider text-zinc-400 hover:bg-white/5 hover:text-white"
                      >
                        All Uniforms
                      </Link>
                      <Link
                        href="/collections"
                        prefetch={true}
                        onClick={() => setShopDropdownOpen(false)}
                        className="focus-ring w-full rounded-xl px-4 py-2 text-left text-xs font-semibold uppercase tracking-wider text-red-400 hover:bg-white/5 hover:text-white"
                      >
                        View Drops
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              {DESKTOP_LINKS.slice(1).map(([href, label]) => (
                <Link key={href} href={href} prefetch={true} className={linkClass(href)}>
                  {label}
                </Link>
              ))}
            </div>

            <div className="hidden items-center space-x-3 text-zinc-400 xl:flex">
              <button type="button" onClick={openSearch} className={iconButtonClass} aria-label="Search products">
                <Search className="h-4.5 w-4.5" aria-hidden="true" />
              </button>

              <Link href="/wishlist" className={iconButtonClass} aria-label={`Wishlist, ${wishlist.count} items`}>
                <Heart className="h-4.5 w-4.5" aria-hidden="true" />
                {badge(wishlist.count)}
              </Link>

              <Link href="/account" className={iconButtonClass} aria-label="Your account">
                <User className="h-4.5 w-4.5" aria-hidden="true" />
              </Link>

              <button
                type="button"
                onClick={openCartDrawer}
                className={iconButtonClass}
                aria-label={`Cart, ${cart.count} items`}
              >
                <ShoppingBag className="h-4.5 w-4.5" aria-hidden="true" />
                {badge(cart.count)}
              </button>
            </div>

            <div className="flex items-center gap-2 xl:hidden">
              <button type="button" onClick={openSearch} className={iconButtonClass} aria-label="Search products">
                <Search className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={openCartDrawer}
                className="focus-ring relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-red-500/40 bg-red-500/10 text-white"
                aria-label={`Cart, ${cart.count} items`}
              >
                <ShoppingBag className="h-4 w-4 text-red-400" aria-hidden="true" />
                {badge(cart.count)}
              </button>
              <button
                type="button"
                onClick={() => setMobileMenuOpen((o) => !o)}
                aria-expanded={mobileMenuOpen}
                aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
                className={iconButtonClass}
              >
                {mobileMenuOpen ? <X className="h-4 w-4" aria-hidden="true" /> : <Menu className="h-4 w-4" aria-hidden="true" />}
              </button>
            </div>
          </div>
        </div>

        {mobileMenuOpen && (
          <>
            <div
              className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs xl:hidden"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="relative z-50 space-y-3 border-b border-white/8 bg-[#09090c]/98 px-4 pb-6 pt-3 shadow-2xl xl:hidden max-h-[85vh] overflow-y-auto">
              {MOBILE_LINKS.map(([href, label]) => (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="focus-ring block w-full rounded-2xl border border-white/5 bg-black/60 px-4 py-3.5 text-left text-xs uppercase tracking-wider text-zinc-300 hover:border-red-500/40 hover:text-white"
                >
                  {label}
                </Link>
              ))}

              {activeCategories.length > 0 && (
                <div className="pt-2 border-t border-white/5">
                  <div className="text-micro font-cinzel uppercase tracking-[0.2em] text-zinc-500 px-1 mb-2 font-bold">
                    Shop Categories
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {activeCategories.map((cat) => (
                      <Link
                        key={cat}
                        href={`/shop?category=${encodeURIComponent(cat)}`}
                        onClick={() => setMobileMenuOpen(false)}
                        className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-micro font-bold uppercase tracking-wider text-zinc-300 hover:border-red-500 hover:text-white"
                      >
                        {cat}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {!pathname.startsWith('/product/') && (
          <div className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around border-t border-white/8 bg-canvas/95 px-4 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-xl xl:hidden">
            {[
              { Icon: Home, label: 'Home', href: '/' },
              { Icon: Search, label: 'Browse', href: '/shop' },
              { Icon: Heart, label: 'Saved', href: '/wishlist' },
              { Icon: User, label: 'Account', href: '/account' },
            ].map(({ Icon, label, href }) => (
              <Link
                key={label}
                href={href}
                className={`focus-ring flex min-h-[44px] min-w-[44px] flex-col items-center justify-center gap-1 rounded-xl px-2 py-1 transition motion-reduce:transition-none ${
                  isActive(href) ? 'text-red-500 font-semibold' : 'text-zinc-400 hover:text-zinc-300'
                }`}
              >
                <Icon className="h-5.5 w-5.5" aria-hidden="true" />
                <span className="text-micro uppercase tracking-widest">{label}</span>
              </Link>
            ))}
          </div>
        )}
      </nav>
    </>
  );
}
