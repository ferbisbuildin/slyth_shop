'use client';
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ChevronRight, ArrowDown, Plus, Heart, MessageCircle, Star, ChevronLeft, Droplets, Skull, RefreshCw, Shield } from 'lucide-react';
const heroAthlete = '/images/hero_athlete.webp';
const ridersClub = '/images/riders_club.webp';
const liftersClub = '/images/lifters_club.webp';
const rebelsClub = '/images/rebels_club.webp';
const slythOriginal = '/images/slyth_original.webp';
const userAvatar = '/images/user_avatar.webp';
const WhySlyth1 = '/images/Why_Slyth_1.webp';
const WhySlyth2 = '/images/Why_Slyth_2.webp';
const WhySlyth3 = '/images/Why_Slyth_3.webp';
const Unusuals1 = '/images/unusuals_1.webp';
const Unusuals2 = '/images/unusuals_2.webp';
const Unusuals3 = '/images/unusuals_3.webp';
const Unusuals4 = '/images/unusuals_4.webp';
const Mind1 = '/images/m_1.webp';
const Mind2 = '/images/m_2.webp';
const Mind3 = '/images/m_3.webp';
const Mind4 = '/images/m_4.webp';

export default function HomeView({
  onNavigate,
  onOpenProduct,
  products,
  onAddToCart,
  wishlistIds,
  onToggleWishlist,
  onOpenBundleBuilder,
}) {
  // Slides data
  const slides = [
    {
      id: 0,
      badge: "SLYTH ORIGINAL",
      titleLine1: "Built in Silence.",
      titleLine2: "Respected Forever.",
      description: "Slyth is forged for the unusuals. For the lifters, the riders, and the rebels who work in the shadows, let actions speak, and leave a legacy that stands eternal.",
      image: heroAthlete,
      align: "left"
    },
    {
      id: 1,
      badge: "RIDERS CLUB",
      titleLine1: "Ride the Storm.",
      titleLine2: "Conquer the Road.",
      description: "Built for the asphalt warriors, the high-speed dreamers, and those who chase the sunset. Wind in your face, fire in your soul.",
      image: ridersClub,
      align: "right"
    },
    {
      id: 2,
      badge: "LIFTERS CLUB",
      titleLine1: "Forged in Iron.",
      titleLine2: "Built for Power.",
      description: "Dedicated to the chalk dust, heavy loads, and early mornings. Every rep is a statement of strength, every drop of sweat is an investment.",
      image: liftersClub,
      align: "left"
    },
    {
      id: 3,
      badge: "REBELS CLUB",
      titleLine1: "Defy the Norm.",
      titleLine2: "Rule the Shadows.",
      description: "Apparel for those who break the mold, defy conventions, and wear their independence like armor. Unapologetic style for the fearless.",
      image: rebelsClub,
      align: "right"
    }
  ];

  // Hero slide state
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [slides.length]);

  // Categories card definitions
  const categoriesCards = [
    {
      id: 'rdc',
      tag: 'RDC',
      title: 'RIDERS CLUB',
      subtitle: 'Engineered for high speed, wind, and open roads.',
      image: Unusuals1,
    },
    {
      id: 'lft',
      tag: 'LFT',
      title: 'LIFTERS CLUB',
      subtitle: 'Forged for heavy iron, chalk, and raw power.',
      image: Unusuals2,
    },
    {
      id: 'rbl',
      tag: 'RBL',
      title: 'REBELS CLUB',
      subtitle: 'Apparel for those who break rules and challenge limits.',
      image: Unusuals3,
    },
    {
      id: 'slyth',
      tag: 'SLYTH',
      title: 'SLYTH ORIGINAL',
      subtitle: 'The signature lifestyle cuts for daily grind.',
      image: Unusuals4,
    },
  ];

  const handleCategoryClick = (id) => {
    if (id === 'rdc') onNavigate('shop', { category: 'Tees' });
    else if (id === 'lft') onNavigate('shop', { category: 'Hoodies' });
    else if (id === 'rbl') onNavigate('shop', { category: 'Accessories' });
    else onNavigate('shop', { collection: 'Drop 01' });
  };

  // Mindset definitions
  const mindsets = [
    {
      id: 1,
      title: 'GRIND',
      description: 'The work done in the dark when no one is watching. The extra rep, the late hour, the sweat.',
      image: Mind1,
      offset: false,
    },
    {
      id: 2,
      title: 'DISCIPLINE',
      description: 'Choosing what you want most over what you want now. The iron will that never bends.',
      image: Mind2,
      offset: true,
    },
    {
      id: 3,
      title: 'FOCUS',
      description: 'Block out the noise. Lock onto the objective. Hyper-concentration on execution.',
      image: Mind3,
      offset: false,
    },
    {
      id: 4,
      title: 'RESPECT',
      description: 'Earned, not given. Revering the process, the community, and the iron that shapes us.',
      image: Mind4,
      offset: true,
    },
  ];

  // Official Instagram Dispatches
  const instaPosts = [
    {
      id: 1,
      image: '/images/insta/1.webp',
      link: 'https://www.instagram.com/slyth.shop/p/DadVVKVSIeg/',
      alt: 'Slyth Archive Post 1',
    },
    {
      id: 2,
      image: '/images/insta/2.webp',
      link: 'https://www.instagram.com/p/DZw0vqRy3Sa/',
      alt: 'Slyth Archive Post 2',
    },
    {
      id: 3,
      image: '/images/insta/3.webp',
      link: 'https://www.instagram.com/p/Da9nnstEmDE/?img_index=1',
      alt: 'Slyth Archive Post 3',
    },
    {
      id: 4,
      image: '/images/insta/4.webp',
      link: 'https://www.instagram.com/p/DcLycadKbqG/',
      alt: 'Slyth Archive Post 4',
    },
  ];

  // Benefits definitions
  const benefits = [
    {
      icon: <RefreshCw className="w-5 h-5 text-red-500" />,
      title: 'The Snake',
      description: 'Symbolizes shedding your old skin. Every workout is a rebirth; leave your past weakness on the floor.',
    },
    {
      icon: <Skull className="w-5 h-5 text-red-500" />,
      title: 'The Skull & Death',
      description: 'The ultimate reminder that time is running out. Stop wasting sets. Kill your excuses before they kill your progress.',
    },
    {
      icon: <Droplets className="w-5 h-5 text-red-500" />,
      title: 'The Blood',
      description: 'Dedicated to the literal sweat, tears, and sacrifice it takes to build a legendary physique. No fluid, no glory.',
    },
    {
      icon: <Shield className="w-5 h-5 text-red-500" />,
      title: 'Engineered for the Brutal',
      description: "We don't compromise on quality. SLYTH combines premium, ultra-durable fabrics with high-definition, crack-resistant prints that look lethal rep after rep.",
    },
  ];

  // Testimonials Review definitions
  const testimonials = [
    {
      id: 1,
      name: 'HIMANSHU',
      rating: 5,
      avatar: userAvatar,
      text: "The quality of these t-shirts is insane. Built to last through the toughest workouts. The fit accentuates the shoulders and chest perfectly, and the gothic designs are unmatched.",
    },
    {
      id: 2,
      name: 'ARJUN K.',
      rating: 5,
      avatar: userAvatar,
      text: "Excellent gear for riders. The fabric keeps the wind off, and the prints haven't faded or cracked even after dozens of washes. Slyth is my absolute go-to brand now.",
    },
    {
      id: 3,
      name: 'MARCUS R.',
      rating: 5,
      avatar: userAvatar,
      text: "Uncompromising fit and premium thick-cotton texture. It feels heavy, sturdy, and raw. Truly designed for those who grind in silence. I highly recommend it.",
    },
  ];

  const [curr, setCurr] = useState(0);

  const prev = () => setCurr((current) => (current === 0 ? testimonials.length - 1 : current - 1));
  const next = () => setCurr((current) => (current === testimonials.length - 1 ? 0 : current + 1));

  return (
    <div className="space-y-0">
      {/* Hero Section */}
      <section id="home" className="relative min-h-[90vh] flex items-center bg-black overflow-hidden pt-8">
        {/* Background Image and Gradient Overlay */}
        {slides.map((slide, idx) => {
          const isActive = activeSlide === idx;
          const isLeft = slide.align === 'left';
          return (
            <div
              key={slide.id}
              className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                isActive ? 'opacity-100 z-0' : 'opacity-0 z-[-1] pointer-events-none'
              } flex ${isLeft ? 'justify-end' : 'justify-start'}`}
            >
              <div className="w-full lg:w-2/3 h-full relative overflow-hidden">
                <img
                  src={slide.image}
                  alt={slide.badge}
                  fetchPriority={idx === 0 ? 'high' : 'auto'}
                  loading={idx === 0 ? 'eager' : 'lazy'}
                  decoding="async"
                  className={`w-full h-full object-cover opacity-75 lg:opacity-85 object-center transition-all duration-1000 ${
                    isActive ? 'scale-105' : 'scale-100'
                  }`}
                />
                {/* 15% darker gradient overlay for perfect contrast & legibility */}
                {isLeft ? (
                  <>
                    <div className="absolute inset-0 bg-[linear-gradient(to_right,#000000_0%,rgba(0,0,0,0.80)_30%,rgba(0,0,0,0.15)_85%)] pointer-events-none"></div>
                    <div className="absolute inset-0 bg-[linear-gradient(to_top,#000000_0%,transparent_35%,transparent_75%,rgba(0,0,0,0.65)_100%)] pointer-events-none"></div>
                  </>
                ) : (
                  <>
                    <div className="absolute inset-0 bg-[linear-gradient(to_left,#000000_0%,rgba(0,0,0,0.80)_30%,rgba(0,0,0,0.15)_85%)] pointer-events-none"></div>
                    <div className="absolute inset-0 bg-[linear-gradient(to_top,#000000_0%,transparent_35%,transparent_75%,rgba(0,0,0,0.65)_100%)] pointer-events-none"></div>
                  </>
                )}
              </div>
            </div>
          );
        })}

        {/* Hero Content */}
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full py-16 lg:py-24">
          <div className="relative w-full">
            {slides.map((slide, idx) => {
              const isActive = activeSlide === idx;
              const isLeft = slide.align === 'left';
              return (
                <div
                  key={slide.id}
                  className={`w-full transition-all duration-1000 ease-in-out ${
                    isActive
                      ? 'opacity-100 translate-y-0 relative z-10'
                      : 'opacity-0 translate-y-10 absolute inset-x-0 top-0 pointer-events-none z-0'
                  }`}
                >
                  <div className={`max-w-3xl w-full ${isLeft ? 'lg:mr-auto text-left' : 'lg:ml-auto text-left lg:text-right'}`}>
                    {/* Tagline */}
                    <h1 className="font-gothic text-4xl md:text-6xl lg:text-7xl tracking-tight text-white mb-6 uppercase leading-none text-shadow-gothic">
                      {slide.titleLine1}<br />
                      <span className="text-red-500 filter drop-shadow-[0_0_15px_rgba(239,68,68,0.5)]">
                        {slide.titleLine2}
                      </span>
                    </h1>

                    {/* Subtext */}
                    <p className={`font-sans text-lg text-zinc-400 mb-8 max-w-lg leading-relaxed ${isLeft ? '' : 'lg:ml-auto'}`}>
                      {slide.description}
                    </p>

                    {/* Action Button */}
                    <div className={`flex flex-wrap gap-4 items-center ${isLeft ? 'justify-start' : 'justify-start lg:justify-end'}`}>
                      <Link
                        href="/shop"
                        prefetch={true}
                        className="inline-flex items-center justify-center min-h-[44px] gap-2 bg-red-700 hover:bg-red-800 text-white font-semibold font-cinzel tracking-widest text-sm px-8 py-4 rounded-sm transition-all duration-300 transform hover:-translate-y-0.5 hover:shadow-[0_0_25px_rgba(239,68,68,0.5)] uppercase cursor-pointer focus-ring"
                      >
                        Shop Collection
                        <ChevronRight className="w-4 h-4" aria-hidden="true" />
                      </Link>
                      <a
                        href="#about"
                        className="inline-flex items-center justify-center min-h-[44px] gap-2 border border-zinc-700 hover:border-white bg-black/60 hover:bg-zinc-900/80 text-white font-semibold font-cinzel tracking-widest text-sm px-8 py-4 rounded-sm transition-all duration-300 uppercase cursor-pointer focus-ring"
                      >
                        Our Philosophy
                      </a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Slider Indicators / Progress Dots */}
        <div className="absolute bottom-10 left-1/2 transform -translate-x-1/2 z-10 flex items-center gap-3">
          {slides.map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setActiveSlide(idx)}
              aria-label={`Go to hero slide ${idx + 1}`}
              className="p-2 min-h-[24px] min-w-[24px] flex items-center justify-center cursor-pointer focus-ring rounded-full"
            >
              <span
                className={`h-1.5 transition-all duration-500 rounded-full ${
                  activeSlide === idx ? 'w-8 bg-red-500' : 'w-2 bg-zinc-600 hover:bg-zinc-400'
                }`}
              />
            </button>
          ))}
        </div>

        {/* Scroll Down Indicator */}
        <button
          type="button"
          onClick={() => window.scrollTo({ top: window.innerHeight * 0.85, behavior: 'smooth' })}
          aria-label="Scroll down to explore page"
          className="absolute bottom-10 right-10 z-20 hidden lg:flex flex-col items-center gap-3 text-zinc-400 hover:text-white transition-colors duration-300 cursor-pointer focus-ring rounded-lg p-2"
        >
          <span className="font-cinzel text-[10px] uppercase tracking-[0.3em] [writing-mode:vertical-rl] select-none">
            SCROLL DOWN
          </span>
          <ArrowDown className="w-4 h-4 animate-bounce text-zinc-400" aria-hidden="true" />
        </button>
      </section>

      {/* Interactive Categories Bar */}
      <section className="bg-black py-8 sm:py-12 md:py-16 border-t border-zinc-950 relative z-20 overflow-hidden">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-center gap-3 sm:gap-8 md:gap-12 lg:gap-16 text-center max-w-full">
            {/* RIDERS */}
            <Link
              href="/shop?category=Tees"
              prefetch={true}
              className="font-gothic text-2xl sm:text-4xl md:text-5xl lg:text-6xl text-red-500 hover:text-white transition-all duration-300 tracking-wider hover:scale-105 filter drop-shadow-[0_0_8px_rgba(239,68,68,0.3)] hover:drop-shadow-[0_0_15px_rgba(255,255,255,0.6)] cursor-pointer shrink-0"
            >
              RIDERS
            </Link>

            {/* Glowing Divider */}
            <div className="h-6 sm:h-10 md:h-14 w-[1px] bg-gradient-to-b from-transparent via-white/20 to-transparent relative shrink-0">
              <div className="absolute inset-0 bg-white/10 blur-[1px]"></div>
            </div>

            {/* LIFTERS */}
            <Link
              href="/shop?category=Hoodies"
              prefetch={true}
              className="font-gothic text-2xl sm:text-4xl md:text-5xl lg:text-6xl text-red-500 hover:text-white transition-all duration-300 tracking-wider hover:scale-105 filter drop-shadow-[0_0_8px_rgba(239,68,68,0.3)] hover:drop-shadow-[0_0_15px_rgba(255,255,255,0.6)] cursor-pointer shrink-0"
            >
              LIFTERS
            </Link>

            {/* Glowing Divider */}
            <div className="h-6 sm:h-10 md:h-14 w-[1px] bg-gradient-to-b from-transparent via-white/20 to-transparent relative shrink-0">
              <div className="absolute inset-0 bg-white/10 blur-[1px]"></div>
            </div>

            {/* REBELS */}
            <Link
              href="/shop?category=Accessories"
              prefetch={true}
              className="font-gothic text-2xl sm:text-4xl md:text-5xl lg:text-6xl text-red-500 hover:text-white transition-all duration-300 tracking-wider hover:scale-105 filter drop-shadow-[0_0_8px_rgba(239,68,68,0.3)] hover:drop-shadow-[0_0_15px_rgba(255,255,255,0.6)] cursor-pointer shrink-0"
            >
              REBELS
            </Link>
          </div>
        </div>
      </section>

      {/* Categories Grid (Riders | Lifters | Rebels) */}
      <section id="collections" className="py-24 bg-black border-t border-zinc-950 relative overflow-hidden">

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          {/* Section Title */}
          <div className="text-left mb-16 border-l-2 border-red-600 pl-4">
            <span className="font-cinzel text-xs text-red-500 tracking-widest block uppercase mb-2">
              BUILT FOR
            </span>
            <h2 className="font-gothic text-4xl md:text-5xl text-white tracking-wide uppercase">
              THE UNUSUALS
            </h2>
            <p className="font-sans text-sm text-zinc-400 mt-2 max-w-md">
              Uncompromising premium apparel designed for those who carve their own path.
            </p>
          </div>

          {/* 2x2 Grid of Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {categoriesCards.map((card) => {
              const cardHref =
                card.id === 'rdc'
                  ? '/shop?category=Tees'
                  : card.id === 'lft'
                    ? '/shop?category=Hoodies'
                    : card.id === 'rbl'
                      ? '/shop?category=Accessories'
                      : '/shop?collection=Drop+01';

              return (
                <Link
                  key={card.id}
                  href={cardHref}
                  prefetch={true}
                  className="group relative h-[380px] lg:h-[420px] rounded-lg overflow-hidden border border-zinc-900 bg-zinc-950 cursor-pointer shadow-lg hover:border-red-950/50 transition-all duration-500"
                >
                  {/* Card Image */}
                  <div className="absolute inset-0 z-0">
                    <img
                      src={card.image}
                      alt={card.title}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover object-center transition-all duration-700 group-hover:scale-105 group-hover:rotate-1 filter grayscale contrast-125 group-hover:filter-none"
                    />
                    {/* Overlay Gradients */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent z-10"></div>
                    <div className="absolute inset-0 bg-black/45 group-hover:bg-black/0 transition-colors duration-500 z-10"></div>
                  </div>

                  {/* Tag (RDC, LFT, etc.) */}
                  <div className="absolute top-6 left-6 z-20">
                    <span className="font-gothic text-lg text-white border-b border-red-500 pb-1 tracking-widest">
                      {card.tag}
                    </span>
                  </div>

                  {/* Card Contents */}
                  <div className="absolute bottom-0 left-0 w-full p-8 z-20 flex justify-between items-end">
                    <div className="max-w-[75%] text-left">
                      <h3 className="font-cinzel text-xl text-white tracking-wider font-bold mb-2 group-hover:text-red-500 transition-colors duration-300">
                        {card.title}
                      </h3>
                      <p className="font-sans text-xs text-zinc-400 leading-relaxed group-hover:text-zinc-300 transition-colors duration-300">
                        {card.subtitle}
                      </p>
                    </div>

                    {/* Circular Action Button */}
                    <div className="w-12 h-12 rounded-full bg-zinc-900 group-hover:bg-red-600 border border-zinc-800 group-hover:border-red-500 flex items-center justify-center text-white transition-all duration-500 transform group-hover:rotate-90 shadow-[0_0_10px_rgba(0,0,0,0.5)]">
                      <Plus className="w-5 h-5" />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* The Mindset Section */}
      <section id="the-mindset" className="py-24 bg-zinc-950/80 border-t border-zinc-900 relative overflow-hidden">
        {/* Background Glow */}
        <div className="absolute top-1/2 left-1/4 -translate-y-1/2 w-[500px] h-[500px] bg-red-900/10 rounded-full blur-[120px] pointer-events-none"></div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Section Header */}
          <div className="text-right mb-24 border-r-2 border-red-600 pr-4">
            <span className="font-cinzel text-xs text-red-500 tracking-widest block uppercase mb-2">
              THE
            </span>
            <h2 className="font-gothic text-4xl md:text-5xl text-white tracking-wide uppercase">
              MINDSET
            </h2>
            <p className="font-sans text-sm text-zinc-400 mt-2 ml-auto max-w-md">
              The values that drive us to push past limits and live as the unusuals.
            </p>
          </div>

          {/* Asymmetric Flex/Grid Layout */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8 lg:pb-16">
            {mindsets.map((item) => (
              <div
                key={item.id}
                className={`group relative h-[450px] rounded-lg overflow-hidden border border-zinc-900 bg-black transition-all duration-700 transform cursor-pointer hover:border-red-950/80 hover:shadow-[0_15px_30px_rgba(239,68,68,0.15)] ${
                  item.offset ? 'lg:translate-y-8' : ''
                }`}
              >
                {/* Background Image */}
                <div className="absolute inset-0 z-0">
                  <img
                    src={item.image}
                    alt={item.title}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover object-center filter grayscale contrast-125 brightness-75 group-hover:scale-105 group-hover:filter-none transition-all duration-700"
                  />
                  {/* Gradient overlays */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent z-10"></div>
                  {/* Red outline hover effect */}
                  <div className="absolute inset-0 border border-transparent group-hover:border-red-500/40 rounded-lg transition-colors duration-500 z-20"></div>
                </div>

                {/* Title Overlay */}
                <div className="absolute top-8 left-8 z-20">
                  <span className="font-gothic text-3xl text-zinc-400 group-hover:text-white transition-colors duration-500 tracking-widest block">
                    {item.title}
                  </span>
                  <span className="w-8 h-[2px] bg-red-600 block mt-2 group-hover:w-16 transition-all duration-500"></span>
                </div>

                {/* Content / Description overlay at bottom */}
                <div className="absolute bottom-0 left-0 w-full p-8 z-20">
                  <p className="font-sans text-sm text-zinc-400 leading-relaxed group-hover:text-zinc-200 transition-colors duration-500 text-left">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Official Instagram Archive Grid */}
      <section id="community" className="py-24 bg-black border-t border-zinc-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Section Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-16 border-l-2 border-red-600 pl-4">
            <div>
              <span className="font-cinzel text-xs text-red-500 tracking-widest block uppercase mb-2">
                OFFICIAL FEED
              </span>
              <h2 className="font-gothic text-4xl md:text-5xl text-white tracking-wide uppercase">
                THE ARCHIVE
              </h2>
              <p className="font-sans text-sm text-zinc-400 mt-2 max-w-lg leading-relaxed">
                Raw dispatches, athlete culture, and unreleased cuts from the shadows. Follow @slyth.shop for real-time drop notifications.
              </p>
            </div>

            <a
              href="https://www.instagram.com/slyth.shop/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-sm border border-zinc-800 bg-zinc-950 px-5 py-3 text-xs font-semibold font-cinzel tracking-widest text-zinc-200 hover:border-red-600 hover:text-white transition shadow-sm self-start md:self-auto shrink-0 uppercase"
            >
              <svg className="w-4 h-4 text-red-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
                <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
              </svg>
              <span>Follow @slyth.shop</span>
            </a>
          </div>

          {/* 4 Column Social Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {instaPosts.map((post) => (
              <a
                key={post.id}
                href={post.link}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative h-[380px] rounded-lg overflow-hidden border border-zinc-900 bg-zinc-950 cursor-pointer block transition-all duration-500 hover:border-red-900/60 hover:shadow-[0_10px_30px_rgba(239,68,68,0.15)]"
              >
                {/* Post Image */}
                <img
                  src={post.image}
                  alt={post.alt}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover object-center filter grayscale contrast-110 brightness-90 group-hover:filter-none group-hover:scale-105 transition-all duration-700"
                />

                {/* Subtle Gradient overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-60 group-hover:opacity-40 transition-opacity duration-300 z-10 pointer-events-none"></div>

                {/* Instagram Icon Badge (Top Right) */}
                <div className="absolute top-4 right-4 z-20 rounded-full bg-black/60 p-2 text-zinc-400 group-hover:bg-red-600 group-hover:text-white transition-all duration-300 backdrop-blur-sm shadow-md">
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
                    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
                  </svg>
                </div>

                {/* Hover overlay with CTA */}
                <div className="absolute inset-0 bg-black/75 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center gap-3 z-20 transition-all duration-300 p-4 text-center">
                  <div className="w-10 h-10 rounded-full bg-red-600/20 border border-red-500/40 flex items-center justify-center text-red-500 shadow-[0_0_15px_rgba(239,68,68,0.3)]">
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
                      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
                      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
                    </svg>
                  </div>
                  <span className="font-cinzel text-xs tracking-widest uppercase text-white font-semibold">
                    View on Instagram
                  </span>
                  <span className="text-[11px] text-zinc-400 font-mono">
                    @slyth.shop
                  </span>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Why Shop With Slyth */}
      <section id="about" className="py-24 bg-zinc-950/40 border-t border-zinc-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            
            {/* Left Side: Images Collage */}
            <div className="grid grid-cols-2 gap-4">
              {/* Large Top Image */}
              <div className="group col-span-2 h-[320px] rounded-lg overflow-hidden border border-zinc-900 shadow-md">
                <img
                  src={WhySlyth1}
                  alt="Gym session"
                  className="w-full h-full object-cover object-center filter grayscale brightness-75 contrast-125 group-hover:scale-105 group-hover:filter-none transition-all duration-700"
                />
              </div>
              {/* Small Bottom Left */}
              <div className="group h-[180px] rounded-lg overflow-hidden border border-zinc-900 shadow-md">
                <img
                  src={WhySlyth2}
                  alt="Product detail"
                  className="w-full h-full object-cover object-center filter grayscale brightness-75 contrast-125 group-hover:scale-105 group-hover:filter-none transition-all duration-700"
                />
              </div>
              {/* Small Bottom Right */}
              <div className="group h-[180px] rounded-lg overflow-hidden border border-zinc-900 shadow-md">
                <img
                  src={WhySlyth3}
                  alt="Apparel on street"
                  className="w-full h-full object-cover object-center filter grayscale brightness-75 contrast-125 group-hover:scale-105 group-hover:filter-none transition-all duration-700"
                />
              </div>
            </div>

            {/* Right Side: Benefits Details */}
            <div className="text-left">
              <span className="font-cinzel text-xs text-red-500 tracking-widest block uppercase mb-2">
                WHY WEAR
              </span>
              <h2 className="font-gothic text-4xl md:text-5xl text-white tracking-wide uppercase mb-6">
                SLYTH?
              </h2>
              <div className="space-y-4 font-sans text-sm text-zinc-400 mb-8 max-w-lg leading-relaxed">
                <p>
                  SLYTH isn’t just activewear. It’s a declaration of war on your limits. Built for those who find peace in the pain of the iron game, SLYTH blends high-performance fabrics with a dark, unapologetic aesthetic.
                </p>
                <p>
                  Our gear is engineered to handle your heaviest sessions while delivering a dark, unapologetic aesthetic that commands respect the second you step onto the gym floor.
                </p>
              </div>

              {/* Benefits List */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                {benefits.map((benefit, idx) => (
                  <div key={idx} className="flex gap-4 items-start">
                    <div className="mt-1 p-2 bg-red-950/20 border border-red-900/50 rounded-sm">
                      {benefit.icon}
                    </div>
                    <div>
                      <h3 className="font-cinzel text-sm text-white font-semibold tracking-wider mb-1">
                        {benefit.title}
                      </h3>
                      <p className="font-sans text-xs text-zinc-300 leading-relaxed">
                        {benefit.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Blockquote Quote tag */}
              <div className="border-l-4 border-red-600 bg-red-950/10 p-4 mb-8 max-w-lg rounded-r-md">
                <p className="font-cinzel text-sm md:text-base text-zinc-300 italic tracking-wide leading-relaxed">
                  "You have to die to who you were to become who you want to be. Bleed for it."
                </p>
              </div>

              {/* CTA Button */}
              <Link
                href="/shop"
                prefetch={true}
                className="inline-flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white font-cinzel tracking-widest text-sm px-10 py-4 rounded-sm transition-all duration-300 transform hover:-translate-y-0.5 hover:shadow-[0_0_20px_rgba(239,68,68,0.4)] uppercase cursor-pointer"
              >
                Shop Slyth Apparel
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials Review Slider */}
      <section className="py-24 bg-black border-t border-zinc-950 relative overflow-hidden">
        {/* Background Decorative Accent */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 select-none pointer-events-none opacity-5 font-gothic text-[25vw] text-zinc-400 leading-none">
          SLYTH
        </div>

        <div className="max-w-4xl mx-auto px-4 sm:px-6 relative z-10">
          {/* Section Header */}
          <div className="text-center mb-16">
            <span className="font-cinzel text-xs text-red-500 tracking-widest block uppercase mb-2">
              WORN BY
            </span>
            <h2 className="font-gothic text-4xl md:text-5xl text-white tracking-wide uppercase">
              THE UNUSUAL
            </h2>
            <div className="w-12 h-[2px] bg-red-600 mx-auto mt-4"></div>
          </div>

          {/* Carousel Container */}
          <div className="relative border border-zinc-900 bg-zinc-950/40 rounded-xl p-8 md:p-12 backdrop-blur-sm max-w-3xl mx-auto shadow-xl">
            {/* Main Review Slide */}
            <div className="flex flex-col items-center text-center">
              {/* User Avatar */}
              <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-red-600/40 mb-6 shadow-md">
                <img
                  src={testimonials[curr].avatar}
                  alt={testimonials[curr].name}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover object-center filter grayscale brightness-95"
                />
              </div>

              {/* User Name */}
              <h3 className="font-cinzel text-lg text-white font-bold tracking-widest mb-2">
                {testimonials[curr].name}
              </h3>

              {/* Stars */}
              <div className="flex gap-1 text-red-500 mb-6">
                {[...Array(testimonials[curr].rating)].map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-current text-red-500 filter drop-shadow-[0_0_4px_rgba(239,68,68,0.4)]" />
                ))}
              </div>

              {/* Review Text */}
              <p className="font-sans text-base md:text-lg text-zinc-300 italic max-w-xl leading-relaxed mb-6">
                "{testimonials[curr].text}"
              </p>
            </div>

            {/* Left Arrow Button */}
            <button
              type="button"
              onClick={prev}
              aria-label="Previous review"
              className="absolute top-1/2 -left-4 md:-left-6 -translate-y-1/2 min-h-[44px] min-w-[44px] w-11 h-11 md:w-12 md:h-12 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 flex items-center justify-center text-zinc-300 hover:text-white transition-all duration-300 cursor-pointer focus-ring"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            {/* Right Arrow Button */}
            <button
              type="button"
              onClick={next}
              aria-label="Next review"
              className="absolute top-1/2 -right-4 md:-right-6 -translate-y-1/2 min-h-[44px] min-w-[44px] w-11 h-11 md:w-12 md:h-12 rounded-full bg-red-600 hover:bg-red-700 border border-red-500 flex items-center justify-center text-white transition-all duration-300 shadow-[0_0_15px_rgba(239,68,68,0.4)] cursor-pointer focus-ring"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          {/* Carousel Indicators / dashes */}
          <div className="flex justify-center items-center gap-2 mt-8">
            {testimonials.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setCurr(idx)}
                aria-label={`Go to review ${idx + 1}`}
                className="p-2 min-h-[24px] min-w-[24px] flex items-center justify-center cursor-pointer focus-ring rounded-full"
              >
                <span
                  className={`h-1 transition-all duration-500 rounded-full ${
                    curr === idx ? 'w-6 bg-red-500' : 'w-2 bg-zinc-600 hover:bg-zinc-400'
                  }`}
                />
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
