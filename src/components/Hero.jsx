import React, { useState, useEffect } from 'react';
import { ChevronRight, ArrowDown } from 'lucide-react';
import heroAthlete from '../assets/hero_athlete.png';

export default function Hero() {
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % 3);
    }, 6000);
    return () => clearInterval(timer);
  }, []);

  return (
    <section id="home" className="relative min-h-screen flex items-center bg-black overflow-hidden pt-20">
      {/* Background Image and Gradient Overlay */}
      <div className="absolute inset-0 z-0 flex justify-end">
        <div className="w-full lg:w-2/3 h-full relative">
          <img
            src={heroAthlete}
            alt="Slyth Athlete"
            className="w-full h-full object-cover opacity-60 lg:opacity-75 object-center transition-all duration-1000 scale-105"
          />
          {/* Gradients to fade the image into black background */}
          <div className="absolute inset-0 bg-gradient-to-r from-black via-black/80 to-transparent"></div>
          <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black"></div>
        </div>
      </div>

      {/* Hero Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full py-20 lg:py-32">
        <div className="max-w-2xl text-left">
          {/* Brand Logo Detail */}
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-red-950 bg-red-950/20 mb-6 animate-pulse">
            <span className="w-2 h-2 rounded-full bg-red-500"></span>
            <span className="font-cinzel text-xs tracking-widest text-red-400">SLYTH ORIGINAL</span>
          </div>

          {/* Tagline */}
          <h1 className="font-gothic text-5xl md:text-7xl lg:text-8xl tracking-tight text-white mb-6 uppercase leading-none text-shadow-gothic">
            Built in Silence.<br />
            <span className="text-red-500 filter drop-shadow-[0_0_15px_rgba(239,68,68,0.5)]">
              Respected Forever.
            </span>
          </h1>

          {/* Subtext */}
          <p className="font-sans text-lg text-zinc-400 mb-8 max-w-lg leading-relaxed">
            Slyth is forged for the unusuals. For the lifters, the riders, and the rebels who work in the shadows, let actions speak, and leave a legacy that stands eternal.
          </p>

          {/* Action Button */}
          <div className="flex flex-wrap gap-4 items-center">
            <a
              href="#collections"
              className="inline-flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white font-cinzel tracking-widest text-sm px-8 py-4 rounded-sm transition-all duration-300 transform hover:-translate-y-0.5 hover:shadow-[0_0_25px_rgba(239,68,68,0.5)] uppercase cursor-pointer"
            >
              Shop Collection
              <ChevronRight className="w-4 h-4" />
            </a>
            <a
              href="#about"
              className="inline-flex items-center gap-2 border border-zinc-800 hover:border-zinc-500 hover:bg-zinc-950/50 text-zinc-300 font-cinzel tracking-widest text-sm px-8 py-4 rounded-sm transition-all duration-300 uppercase cursor-pointer"
            >
              Our Philosophy
            </a>
          </div>
        </div>
      </div>

      {/* Slider Indicators / Progress Dots */}
      <div className="absolute bottom-10 left-1/2 transform -translate-x-1/2 z-10 flex items-center gap-4">
        {[0, 1, 2].map((idx) => (
          <button
            key={idx}
            onClick={() => setActiveSlide(idx)}
            className={`h-1.5 transition-all duration-500 rounded-full cursor-pointer ${
              activeSlide === idx ? 'w-8 bg-red-500' : 'w-2 bg-zinc-800 hover:bg-zinc-600'
            }`}
          ></button>
        ))}
      </div>

      {/* Scroll Down Indicator */}
      <div className="absolute bottom-10 right-10 z-10 hidden lg:flex flex-col items-center gap-2 text-zinc-500 hover:text-white transition-colors duration-300">
        <span className="font-cinzel text-xs tracking-widest vertical-text transform rotate-90 mb-4 select-none">
          SCROLL DOWN
        </span>
        <ArrowDown className="w-4 h-4 animate-bounce" />
      </div>
    </section>
  );
}
