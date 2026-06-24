import React from 'react';
import { Skull, Droplets, RefreshCw, Shield, ChevronRight } from 'lucide-react';
import liftersClub from '../assets/lifters_club.png';
import slythOriginal from '../assets/slyth_original.png';
import ridersClub from '../assets/riders_club.png';

export default function WhySlyth() {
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

  return (
    <section className="py-24 bg-zinc-950/40 border-t border-zinc-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          
          {/* Left Side: Images Collage */}
          <div className="grid grid-cols-2 gap-4">
            {/* Large Top Image */}
            <div className="col-span-2 h-[320px] rounded-lg overflow-hidden border border-zinc-900 shadow-md">
              <img
                src={liftersClub}
                alt="Gym session"
                className="w-full h-full object-cover object-center filter grayscale brightness-75 contrast-125 hover:scale-102 transition-transform duration-500"
              />
            </div>
            {/* Small Bottom Left */}
            <div className="h-[180px] rounded-lg overflow-hidden border border-zinc-900 shadow-md">
              <img
                src={slythOriginal}
                alt="Product detail"
                className="w-full h-full object-cover object-center filter grayscale brightness-75 contrast-125 hover:scale-102 transition-transform duration-500"
              />
            </div>
            {/* Small Bottom Right */}
            <div className="h-[180px] rounded-lg overflow-hidden border border-zinc-900 shadow-md">
              <img
                src={ridersClub}
                alt="Apparel on street"
                className="w-full h-full object-cover object-center filter grayscale brightness-75 contrast-125 hover:scale-102 transition-transform duration-500"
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
                    <p className="font-sans text-xs text-zinc-500 leading-relaxed">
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
            <a
              href="#collections"
              className="inline-flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white font-cinzel tracking-widest text-sm px-10 py-4 rounded-sm transition-all duration-300 transform hover:-translate-y-0.5 hover:shadow-[0_0_20px_rgba(239,68,68,0.4)] uppercase cursor-pointer"
            >
              Shop Slyth Apparel
            </a>
          </div>

        </div>
      </div>
    </section>
  );
}
