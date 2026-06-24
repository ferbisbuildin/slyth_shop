import React from 'react';
import { Heart, MessageCircle } from 'lucide-react';
import ridersClub from '../assets/riders_club.png';
import liftersClub from '../assets/lifters_club.png';
import rebelsClub from '../assets/rebels_club.png';
import slythOriginal from '../assets/slyth_original.png';

export default function Community() {
  const posts = [
    {
      id: 1,
      username: '@slyth.rider',
      likes: '1,240',
      comments: '42',
      image: ridersClub,
    },
    {
      id: 2,
      username: '@iron_rebel',
      likes: '2,510',
      comments: '88',
      image: liftersClub,
    },
    {
      id: 3,
      username: '@unusual_lift',
      likes: '980',
      comments: '24',
      image: rebelsClub,
    },
    {
      id: 4,
      username: '@slyth_official',
      likes: '4,820',
      comments: '156',
      image: slythOriginal,
    },
  ];

  return (
    <section id="community" className="py-24 bg-black border-t border-zinc-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-left mb-16 border-l-2 border-red-600 pl-4">
          <span className="font-cinzel text-xs text-red-500 tracking-widest block uppercase mb-2">
            THE
          </span>
          <h2 className="font-gothic text-4xl md:text-5xl text-white tracking-wide uppercase">
            COMMUNITY
          </h2>
          <p className="font-sans text-sm text-zinc-500 mt-2 max-w-md">
            Join the Slyth Army. Share your journey in silence, wear your respect forever.
          </p>
        </div>

        {/* 4 Column Social Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {posts.map((post) => (
            <div
              key={post.id}
              className="group relative h-[320px] rounded-lg overflow-hidden border border-zinc-900 bg-zinc-950 cursor-pointer"
            >
              {/* Post Image */}
              <img
                src={post.image}
                alt={post.username}
                className="w-full h-full object-cover object-center filter grayscale group-hover:filter-none group-hover:scale-105 transition-all duration-500"
              />

              {/* Gradient overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-black via-black/30 to-transparent opacity-80 group-hover:opacity-90 transition-opacity duration-300 z-10"></div>

              {/* Instagram Icon (Top Right) */}
              <div className="absolute top-4 right-4 z-20 text-zinc-400 group-hover:text-red-500 transition-colors duration-300">
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect>
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path>
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line>
                </svg>
              </div>

              {/* Hover overlay stats */}
              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-6 z-20 transition-all duration-300">
                <div className="flex items-center gap-2 text-white">
                  <Heart className="w-5 h-5 fill-red-500 text-red-500" />
                  <span className="font-bold text-sm">{post.likes}</span>
                </div>
                <div className="flex items-center gap-2 text-white">
                  <MessageCircle className="w-5 h-5 fill-white text-white" />
                  <span className="font-bold text-sm">{post.comments}</span>
                </div>
              </div>

              {/* Username at bottom */}
              <div className="absolute bottom-4 left-4 z-20 text-left">
                <span className="font-cinzel text-xs text-white tracking-widest block font-semibold hover:text-red-500 transition-colors duration-300">
                  {post.username}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* CTA Button */}
        <div className="text-center mt-12">
          <a
            href="https://instagram.com"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 bg-transparent hover:bg-red-600/10 border border-red-600/60 hover:border-red-500 text-red-500 font-cinzel tracking-widest text-sm px-10 py-4 rounded-sm transition-all duration-300 uppercase cursor-pointer"
          >
            Join the Army
          </a>
        </div>
      </div>
    </section>
  );
}
