import React, { useEffect, useMemo, useState } from 'react';
import Navbar from './components/Navbar';
import Footer from './components/Footer';

// Subviews
import HomeView from './components/HomeView';
import ShopView from './components/ShopView';
import ProductView from './components/ProductView';
import CartView from './components/CartView';
import CheckoutView from './components/CheckoutView';
import AccountView from './components/AccountView';
import WishlistView from './components/WishlistView';
import TrackingView from './components/TrackingView';
import SupportView from './components/SupportView';
import AuthView from './components/AuthView';
import CollectionsView from './components/CollectionsView';
import StaticPagesView from './components/StaticPagesView';

// Modals & Overlays
import AiSizeRecommendationModal from './components/AiSizeRecommendationModal';
import BundleBuilderModal from './components/BundleBuilderModal';
import ProductComparisonModal from './components/ProductComparisonModal';
import SearchOverlay from './components/SearchOverlay';
import SlideCartDrawer from './components/SlideCartDrawer';
import LiveChatWidget from './components/LiveChatWidget';
import CookieBanner from './components/CookieBanner';
import NewsletterPopup from './components/NewsletterPopup';

// Assets
import heroAthlete from './assets/hero_athlete.png';
import ridersClub from './assets/riders_club.png';
import liftersClub from './assets/lifters_club.png';
import rebelsClub from './assets/rebels_club.png';
import slythOriginal from './assets/slyth_original.png';

const initialProducts = [
  {
    id: 1,
    name: 'Snakeprint Oversized Tee',
    price: 1899,
    compareAt: 2299,
    category: 'Tees',
    collection: 'Drop 01',
    color: 'Black',
    sizes: ['S', 'M', 'L', 'XL'],
    badge: 'New Arrival',
    stock: 'In stock',
    image: slythOriginal,
    rating: 4.9,
    description: 'Heavy cotton oversized tee with a washed finish and bold front print.',
    bestSeller: true,
    trending: true,
  },
  {
    id: 2,
    name: 'Iron Club Heavy Hoodie',
    price: 3499,
    compareAt: 3899,
    category: 'Hoodies',
    collection: 'Limited Edition',
    color: 'Charcoal',
    sizes: ['M', 'L', 'XL'],
    badge: 'Limited Drop',
    stock: 'In stock',
    image: liftersClub,
    rating: 5,
    description: 'Premium fleece hoodie built for cold sessions and post-training comfort.',
    bestSeller: true,
    trending: false,
  },
  {
    id: 3,
    name: 'Riders Club Relaxed Tee',
    price: 1699,
    compareAt: 1999,
    category: 'Tees',
    collection: 'Drop 02',
    color: 'Stone',
    sizes: ['S', 'M', 'L', 'XL'],
    badge: 'Trending',
    stock: 'Low stock',
    image: ridersClub,
    rating: 4.8,
    description: 'Relaxed fit tee with a lived-in feel and a high-contrast rider print.',
    bestSeller: false,
    trending: true,
  },
  {
    id: 4,
    name: 'Rebels Utility Cap',
    price: 899,
    compareAt: 1199,
    category: 'Accessories',
    collection: 'Sale Collection',
    color: 'Black',
    sizes: ['One size'],
    badge: 'Sale',
    stock: 'In stock',
    image: rebelsClub,
    rating: 4.7,
    description: 'Structured utility cap with a matte finish and embroidered insignia.',
    bestSeller: false,
    trending: true,
  },
  {
    id: 5,
    name: 'Core Performance Oversized Hoodie',
    price: 3799,
    compareAt: 4299,
    category: 'Oversized',
    collection: 'Summer Collection',
    color: 'Ash',
    sizes: ['M', 'L', 'XL'],
    badge: 'Best Seller',
    stock: 'In stock',
    image: heroAthlete,
    rating: 5,
    description: 'Oversized heavyweight hoodie with a soft brushed interior.',
    bestSeller: true,
    trending: false,
  },
  {
    id: 6,
    name: 'Training Tote Bag',
    price: 1299,
    compareAt: 1499,
    category: 'Accessories',
    collection: 'Drop 01',
    color: 'Black',
    sizes: ['One size'],
    badge: 'New Arrival',
    stock: 'In stock',
    image: slythOriginal,
    rating: 4.6,
    description: 'Durable carry bag with roomy compartments for daily training essentials.',
    bestSeller: false,
    trending: false,
  },
  {
    id: 7,
    name: 'Rebel Crop Tee',
    price: 1599,
    compareAt: 1799,
    category: 'Tees',
    collection: 'Limited Edition',
    color: 'Black',
    sizes: ['XS', 'S', 'M'],
    badge: 'Limited',
    stock: 'In stock',
    image: rebelsClub,
    rating: 4.8,
    description: 'Cropped silhouette with a boxy fit and soft brushed cotton.',
    bestSeller: false,
    trending: true,
  },
  {
    id: 8,
    name: 'Lifter Zip Jacket',
    price: 3199,
    compareAt: 3599,
    category: 'Hoodies',
    collection: 'Drop 02',
    color: 'Olive',
    sizes: ['M', 'L', 'XL'],
    badge: 'Trending',
    stock: 'Low stock',
    image: liftersClub,
    rating: 4.9,
    description: 'Zip jacket with a structured collar and premium training fabric.',
    bestSeller: true,
    trending: true,
  },
  {
    id: 9,
    name: 'Rider Bucket Hat',
    price: 999,
    compareAt: 1299,
    category: 'Accessories',
    collection: 'Sale Collection',
    color: 'Black',
    sizes: ['One size'],
    badge: 'Sale',
    stock: 'In stock',
    image: ridersClub,
    rating: 4.5,
    description: 'Lightweight bucket hat with a structured brim and subtle logo hit.',
    bestSeller: false,
    trending: false,
  },
];

function App() {
  // Navigation Router states
  const [activePage, setActivePage] = useState('home');
  const [pageParams, setPageParams] = useState({});

  // Global checkout preferences
  const [appliedDiscount, setAppliedDiscount] = useState({ code: '', type: '', value: 0 });
  const [giftWrap, setGiftWrap] = useState(false);
  const [orderNote, setOrderNote] = useState('');

  // Cart and Wishlist items states
  const [cartItems, setCartItems] = useState([
    {
      cartId: '1-M-Black',
      id: 1,
      name: 'Snakeprint Oversized Tee',
      price: 1899,
      image: slythOriginal,
      selectedSize: 'M',
      selectedColor: 'Black',
      qty: 1,
    },
    {
      cartId: '2-L-Charcoal',
      id: 2,
      name: 'Iron Club Heavy Hoodie',
      price: 3499,
      image: liftersClub,
      selectedSize: 'L',
      selectedColor: 'Charcoal',
      qty: 1,
    },
  ]);
  const [wishlistIds, setWishlistIds] = useState([3, 5]);

  // Auth User
  const [user, setUser] = useState(null);

  // Settings
  const [currency, setCurrency] = useState('INR');
  const [selectedProductId, setSelectedProductId] = useState(1);

  // Modals visibility toggles
  const [aiSizeOpen, setAiSizeOpen] = useState(false);
  const [bundleBuilderOpen, setBundleBuilderOpen] = useState(false);
  const [comparisonOpen, setComparisonOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);

  // Scroll to top on page navigation
  const navigate = (page, params = {}) => {
    setActivePage(page);
    setPageParams(params);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenProduct = (productId) => {
    setSelectedProductId(productId);
    navigate('product');
  };

  // Cart operations
  const handleAddToCart = (itemToAdd) => {
    const size = itemToAdd.selectedSize || 'M';
    const color = itemToAdd.selectedColor || 'Black';
    const qty = itemToAdd.qty || 1;
    const compositeId = `${itemToAdd.id}-${size}-${color}`;

    setCartItems((prev) => {
      const existing = prev.find((item) => item.cartId === compositeId);
      if (existing) {
        return prev.map((item) =>
          item.cartId === compositeId ? { ...item, qty: item.qty + qty } : item
        );
      }
      return [
        ...prev,
        {
          ...itemToAdd,
          cartId: compositeId,
          selectedSize: size,
          selectedColor: color,
          qty: qty,
        },
      ];
    });
    setCartDrawerOpen(true);
  };

  const handleUpdateQty = (cartId, newQty) => {
    if (newQty <= 0) {
      handleRemoveItem(cartId);
      return;
    }
    setCartItems((prev) =>
      prev.map((item) => (item.cartId === cartId ? { ...item, qty: newQty } : item))
    );
  };

  const handleRemoveItem = (cartId) => {
    setCartItems((prev) => prev.filter((item) => item.cartId !== cartId));
  };

  const handleReorderItems = (items) => {
    items.forEach((item) => {
      handleAddToCart({
        id: item.id,
        name: item.name,
        price: item.price,
        image: item.image,
        selectedSize: 'M',
        selectedColor: 'Black',
        qty: item.qty || 1,
      });
    });
  };

  const handleAddBundle = (bundleItem) => {
    setCartItems((prev) => [
      ...prev,
      {
        cartId: bundleItem.id,
        id: bundleItem.id,
        name: bundleItem.name,
        price: bundleItem.price,
        image: bundleItem.image,
        selectedSize: 'One size',
        selectedColor: 'Default',
        qty: 1,
        isBundle: true,
        details: bundleItem.details,
      },
    ]);
    setCartDrawerOpen(true);
  };

  // Wishlist operations
  const handleToggleWishlist = (productId) => {
    setWishlistIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  };

  const handleRemoveFromWishlist = (productId) => {
    setWishlistIds((prev) => prev.filter((id) => id !== productId));
  };

  const wishlistProducts = useMemo(() => {
    return initialProducts.filter((p) => wishlistIds.includes(p.id));
  }, [wishlistIds]);

  const cartCount = useMemo(() => {
    return cartItems.reduce((total, item) => total + item.qty, 0);
  }, [cartItems]);

  const handleLoginSuccess = (userData) => {
    setUser(userData);
    navigate('home');
  };

  const handleLogout = () => {
    setUser(null);
    navigate('home');
  };

  const handleSimulateOrder = (trackingNum, details) => {
    // Simulated order success callback
    console.log(`Order registered: ${trackingNum}`, details);
  };

  const renderActiveView = () => {
    switch (activePage) {
      case 'shop':
        return (
          <ShopView
            products={initialProducts}
            onAddToCart={handleAddToCart}
            onOpenProduct={handleOpenProduct}
            wishlistIds={wishlistIds}
            onToggleWishlist={handleToggleWishlist}
            initialFilters={pageParams}
            currency={currency}
          />
        );
      case 'product':
        return (
          <ProductView
            productId={selectedProductId}
            products={initialProducts}
            onAddToCart={handleAddToCart}
            wishlistIds={wishlistIds}
            onToggleWishlist={handleToggleWishlist}
            onOpenAiSize={() => setAiSizeOpen(true)}
            onOpenComparison={() => setComparisonOpen(true)}
            onOpenProduct={handleOpenProduct}
            currency={currency}
          />
        );
      case 'cart':
        return (
          <CartView
            cartItems={cartItems}
            onUpdateQty={handleUpdateQty}
            onRemoveItem={handleRemoveItem}
            onNavigate={navigate}
            onAddToCart={handleAddToCart}
            appliedDiscount={appliedDiscount}
            onApplyCoupon={setAppliedDiscount}
            currency={currency}
          />
        );
      case 'checkout':
        return (
          <CheckoutView
            cartItems={cartItems}
            appliedDiscount={appliedDiscount}
            onApplyCoupon={setAppliedDiscount}
            giftWrap={giftWrap}
            orderNote={orderNote}
            onClearCart={() => setCartItems([])}
            onNavigate={navigate}
            onSimulateOrder={handleSimulateOrder}
            currency={currency}
          />
        );
      case 'account':
        return (
          <AccountView
            onNavigate={navigate}
            onReorderItems={handleReorderItems}
            wishlistCount={wishlistIds.length}
            currency={currency}
          />
        );
      case 'wishlist':
        return (
          <WishlistView
            wishlistProducts={wishlistProducts}
            onAddToCart={handleAddToCart}
            onRemoveFromWishlist={handleRemoveFromWishlist}
            onNavigate={navigate}
            onOpenProduct={handleOpenProduct}
            currency={currency}
          />
        );
      case 'tracking':
        return <TrackingView initialTrackingNum={pageParams.trackingNum || ''} />;
      case 'support':
        return <SupportView />;
      case 'auth':
        return <AuthView onLoginSuccess={handleLoginSuccess} />;
      case 'collections':
        return <CollectionsView onNavigate={navigate} />;
      case 'static':
        return <StaticPagesView initialTab={pageParams.tab || 'About us'} />;
      default:
        return (
          <HomeView
            onNavigate={navigate}
            onOpenProduct={handleOpenProduct}
            products={initialProducts}
            onAddToCart={handleAddToCart}
            wishlistIds={wishlistIds}
            onToggleWishlist={handleToggleWishlist}
            onOpenBundleBuilder={() => setBundleBuilderOpen(true)}
            currency={currency}
          />
        );
    }
  };

  return (
    <div className="min-h-screen bg-[#050507] text-zinc-100 selection:bg-red-500 selection:text-white">
      {/* Global Navbar */}
      <Navbar
        activePage={activePage}
        onNavigate={navigate}
        cartCount={cartCount}
        wishlistCount={wishlistIds.length}
        currency={currency}
        onCurrencyChange={setCurrency}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenCart={() => setCartDrawerOpen(true)}
        user={user}
      />

      {/* Main View Router */}
      <main className="pt-24 min-h-[70vh] pb-8">{renderActiveView()}</main>

      {/* Global Footer */}
      <Footer onNavigate={navigate} />

      {/* Modals & Popups Overlays */}
      <AiSizeRecommendationModal
        isOpen={aiSizeOpen}
        onClose={() => setAiSizeOpen(false)}
        onSelectSize={(size) => console.log(`Applying size from AI advisor: ${size}`)}
      />

      <BundleBuilderModal
        isOpen={bundleBuilderOpen}
        onClose={() => setBundleBuilderOpen(false)}
        onAddBundle={handleAddBundle}
        currency={currency}
      />

      <ProductComparisonModal isOpen={comparisonOpen} onClose={() => setComparisonOpen(false)} currency={currency} />

      <SearchOverlay
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        products={initialProducts}
        onOpenProduct={handleOpenProduct}
        onNavigate={navigate}
        currency={currency}
      />

      <SlideCartDrawer
        isOpen={cartDrawerOpen}
        onClose={() => setCartDrawerOpen(false)}
        cartItems={cartItems}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onNavigate={navigate}
        onAddToCart={handleAddToCart}
        currency={currency}
      />

      {/* Extra floating helper bars */}
      <LiveChatWidget />
      <CookieBanner />
      <NewsletterPopup />
    </div>
  );
}

export default App;
