import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Star } from 'lucide-react';
import userAvatar from '../assets/user_avatar.png';

export default function Testimonials() {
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
      avatar: userAvatar, // We can reuse the same avatar or styling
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

  const prev = () => setCurr((curr) => (curr === 0 ? testimonials.length - 1 : curr - 1));
  const next = () => setCurr((curr) => (curr === testimonials.length - 1 ? 0 : curr + 1));

  return (
    <section className="py-24 bg-black border-t border-zinc-950 relative overflow-hidden">
      {/* Background Decorative Accent */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 select-none pointer-events-none opacity-5 font-gothic text-[25vw] text-zinc-600 leading-none">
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
            onClick={prev}
            className="absolute top-1/2 -left-4 md:-left-6 -translate-y-1/2 w-10 h-10 md:w-12 md:h-12 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 flex items-center justify-center text-zinc-400 hover:text-white transition-all duration-300 cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          {/* Right Arrow Button (Highlighted in Red in Figma) */}
          <button
            onClick={next}
            className="absolute top-1/2 -right-4 md:-right-6 -translate-y-1/2 w-10 h-10 md:w-12 md:h-12 rounded-full bg-red-600 hover:bg-red-700 border border-red-500 flex items-center justify-center text-white transition-all duration-300 shadow-[0_0_15px_rgba(239,68,68,0.4)] cursor-pointer"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Carousel Indicators / dashes */}
        <div className="flex justify-center items-center gap-3 mt-8">
          {testimonials.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setCurr(idx)}
              className={`h-1 transition-all duration-500 rounded-full cursor-pointer ${
                curr === idx ? 'w-6 bg-red-500' : 'w-2 bg-zinc-800 hover:bg-zinc-600'
              }`}
            ></button>
          ))}
        </div>

      </div>
    </section>
  );
}
