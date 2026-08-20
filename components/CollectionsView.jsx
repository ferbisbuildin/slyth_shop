'use client';
import React from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
const heroAthlete = '/images/hero_athlete.webp';
const ridersClub = '/images/riders_club.webp';
const liftersClub = '/images/lifters_club.webp';
const rebelsClub = '/images/rebels_club.webp';
const slythOriginal = '/images/slyth_original.webp';

const collections = [
  {
    name: 'Drop 01',
    description: 'Heavy fleece hoodie drop and training tees. Engineered for maximum physical output and post-gym streets.',
    image: slythOriginal,
    count: '3 items',
  },
  {
    name: 'Drop 02',
    description: 'Relaxed structure shirts, light jackets, and utility straps. Built in silence for riders and lifters.',
    image: ridersClub,
    count: '2 items',
  },
  {
    name: 'Summer Collection',
    description: 'High-breathability meshes, lightweight jerseys, and dynamic colors designed for high temperature conditions.',
    image: heroAthlete,
    count: '1 item',
  },
  {
    name: 'Limited Edition',
    description: 'VIP releases. High-profile custom graphic cuts. Uncompromising activewear that never returns once sold out.',
    image: liftersClub,
    count: '2 items',
  },
  {
    name: 'Sale Collection',
    description: 'Archive drop items, caps, and training accessories. Final markdowns on key seasonal items.',
    image: rebelsClub,
    count: '2 items',
  },
];

export default function CollectionsView({ onNavigate }) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 bg-[#050507]">
      {/* Header */}
      <div className="mb-10 text-left">
        <span className="font-cinzel text-label tracking-[0.3em] text-red-400 uppercase font-bold block mb-1">
          Catalog Drops
        </span>
        <h2 className="font-gothic text-3xl md:text-5xl uppercase tracking-wide text-white">Collections</h2>
        <p className="mt-2 text-sm text-zinc-400 max-w-xl">
          Browse seasonal drops, limited releases, and final archive sales curated by SLYTH design labs.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {collections.map((coll) => (
          <Link
            key={coll.name}
            href={`/shop?collection=${encodeURIComponent(coll.name)}`}
            prefetch={true}
            className="group relative overflow-hidden rounded-modal border border-white/8 bg-[#09090c] p-6 text-left hover:border-red-500/40 transition hover:-translate-y-1 duration-300 flex flex-col justify-between h-[380px] shadow-lg"
          >
            {/* Background Image Panel */}
            <div className="absolute inset-0 z-0">
              <img
                src={coll.image}
                alt={coll.name}
                className="h-full w-full object-cover opacity-35 group-hover:scale-105 transition duration-700 object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#09090c] via-[#09090c]/70 to-transparent" />
            </div>

            {/* Counts */}
            <span className="relative z-10 rounded-full border border-white/10 bg-black/80 px-3 py-1 text-micro uppercase tracking-widest text-zinc-300 w-fit self-end">
              {coll.count}
            </span>

            {/* Info details */}
            <div className="relative z-10 mt-auto space-y-2">
              <span className="font-cinzel text-micro tracking-[0.3em] text-red-400 uppercase font-bold block">
                SLYTH COLLECTION
              </span>
              <h3 className="text-2xl font-semibold text-white uppercase tracking-wider leading-none">
                {coll.name}
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed max-w-xs">
                {coll.description}
              </p>
              <span className="inline-flex items-center gap-1.5 text-xs text-red-400 font-bold pt-2 group-hover:text-white transition">
                Enter Collection <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
