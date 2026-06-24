import React from 'react';
import ridersClub from '../assets/riders_club.png';
import liftersClub from '../assets/lifters_club.png';
import rebelsClub from '../assets/rebels_club.png';
import slythOriginal from '../assets/slyth_original.png';

export default function Mindset() {
  const mindsets = [
    {
      id: 1,
      title: 'GRIND',
      description: 'The work done in the dark when no one is watching. The extra rep, the late hour, the sweat.',
      image: liftersClub,
      offset: false,
    },
    {
      id: 2,
      title: 'DISCIPLINE',
      description: 'Choosing what you want most over what you want now. The iron will that never bends.',
      image: slythOriginal,
      offset: true,
    },
    {
      id: 3,
      title: 'FOCUS',
      description: 'Block out the noise. Lock onto the objective. Hyper-concentration on execution.',
      image: ridersClub,
      offset: false,
    },
    {
      id: 4,
      title: 'RESPECT',
      description: 'Earned, not given. Revering the process, the community, and the iron that shapes us.',
      image: rebelsClub,
      offset: true,
    },
  ];

  return (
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
          <p className="font-sans text-sm text-zinc-500 mt-2 ml-auto max-w-md">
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
                  className="w-full h-full object-cover object-center filter grayscale contrast-125 brightness-75 group-hover:scale-105 group-hover:filter-none transition-all duration-700"
                />
                {/* Gradient overlays */}
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent z-10"></div>
                {/* Red outline hover effect */}
                <div className="absolute inset-0 border border-transparent group-hover:border-red-500/30 rounded-lg transition-colors duration-500 z-20"></div>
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
  );
}
