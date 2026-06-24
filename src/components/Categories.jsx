import React from 'react';
import { Plus } from 'lucide-react';
import ridersClub from '../assets/riders_club.png';
import liftersClub from '../assets/lifters_club.png';
import rebelsClub from '../assets/rebels_club.png';
import slythOriginal from '../assets/slyth_original.png';

export default function Categories() {
  const cards = [
    {
      id: 'rdc',
      tag: 'RDC',
      title: 'RIDERS CLUB',
      subtitle: 'Engineered for high speed, wind, and open roads.',
      image: ridersClub,
    },
    {
      id: 'lft',
      tag: 'LFT',
      title: 'LIFTERS CLUB',
      subtitle: 'Forged for heavy iron, chalk, and raw power.',
      image: liftersClub,
    },
    {
      id: 'rbl',
      tag: 'RBL',
      title: 'REBELS CLUB',
      subtitle: 'Apparel for those who break rules and challenge limits.',
      image: rebelsClub,
    },
    {
      id: 'slyth',
      tag: 'SLYTH',
      title: 'SLYTH ORIGINAL',
      subtitle: 'The signature lifestyle cuts for daily grind.',
      image: slythOriginal,
    },
  ];

  return (
    <section id="collections" className="py-24 bg-black border-t border-zinc-950 relative overflow-hidden">
      {/* Massive Typographic Background Accent */}
      <div className="absolute top-10 left-0 w-full select-none pointer-events-none opacity-10 text-center overflow-hidden whitespace-nowrap">
        <span className="font-gothic text-[8vw] tracking-[2rem] text-red-700 leading-none">
          RIDERS LIFTERS REBELS
        </span>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Title */}
        <div className="text-left mb-16 border-l-2 border-red-600 pl-4">
          <span className="font-cinzel text-xs text-red-500 tracking-widest block uppercase mb-2">
            BUILT FOR
          </span>
          <h2 className="font-gothic text-4xl md:text-5xl text-white tracking-wide uppercase">
            THE UNUSUALS
          </h2>
          <p className="font-sans text-sm text-zinc-500 mt-2 max-w-md">
            Uncompromising premium apparel designed for those who carve their own path.
          </p>
        </div>

        {/* 2x2 Grid of Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {cards.map((card) => (
            <div
              key={card.id}
              className="group relative h-[380px] lg:h-[420px] rounded-lg overflow-hidden border border-zinc-900 bg-zinc-950 cursor-pointer shadow-lg hover:border-red-950/50 transition-all duration-500"
            >
              {/* Card Image */}
              <div className="absolute inset-0 z-0">
                <img
                  src={card.image}
                  alt={card.title}
                  className="w-full h-full object-cover object-center transition-all duration-700 group-hover:scale-105 group-hover:rotate-1 filter grayscale contrast-125"
                />
                {/* Overlay Gradients */}
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent z-10"></div>
                <div className="absolute inset-0 bg-black/20 group-hover:bg-black/0 transition-colors duration-500 z-10"></div>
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
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
