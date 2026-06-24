import React, { useState } from 'react';
import { ShoppingBag, Search, User, Menu, X } from 'lucide-react';
import logoImg from '../assets/logo png.png';

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <nav className="fixed top-0 left-0 w-full z-50 bg-black/60 backdrop-blur-md border-b border-zinc-900 transition-all duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo Section */}
          <div className="flex items-center gap-2 cursor-pointer group">
            <img src={logoImg} alt="Slyth Logo" className="h-10 md:h-12 w-auto object-contain group-hover:scale-105 transition-transform duration-300 filter drop-shadow-[0_0_8px_rgba(239,68,68,0.5)]" />
          </div>

          {/* Desktop Navigation Links */}
          <div className="hidden md:flex items-center space-x-8">
            {['HOME', 'COLLECTIONS', 'THE MINDSET', 'COMMUNITY', 'ABOUT'].map((link) => (
              <a
                key={link}
                href={`#${link.toLowerCase().replace(' ', '-')}`}
                className="font-cinzel text-sm text-zinc-400 hover:text-white tracking-widest hover:text-shadow-red transition-all duration-300"
              >
                {link}
              </a>
            ))}
          </div>

          {/* Icons Section */}
          <div className="hidden md:flex items-center space-x-6 text-zinc-400">
            <button className="hover:text-white hover:scale-105 transition-all duration-300 cursor-pointer">
              <Search className="w-5 h-5" />
            </button>
            <button className="hover:text-white hover:scale-105 transition-all duration-300 cursor-pointer">
              <User className="w-5 h-5" />
            </button>
            <button className="relative hover:text-white hover:scale-105 transition-all duration-300 cursor-pointer">
              <ShoppingBag className="w-5 h-5" />
              <span className="absolute -top-1.5 -right-2 bg-red-600 text-white text-[10px] w-4.5 h-4.5 rounded-full flex items-center justify-center font-bold">
                0
              </span>
            </button>
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden flex items-center">
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="text-zinc-400 hover:text-white transition-colors duration-300 cursor-pointer"
            >
              {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {isOpen && (
        <div className="md:hidden bg-black/95 border-b border-zinc-900 px-4 pt-2 pb-6 space-y-3">
          {['HOME', 'COLLECTIONS', 'THE MINDSET', 'COMMUNITY', 'ABOUT'].map((link) => (
            <a
              key={link}
              href={`#${link.toLowerCase().replace(' ', '-')}`}
              onClick={() => setIsOpen(false)}
              className="block font-cinzel text-lg text-zinc-400 hover:text-white tracking-widest hover:text-shadow-red transition-all duration-300 py-2"
            >
              {link}
            </a>
          ))}
          <div className="flex items-center space-x-6 pt-4 border-t border-zinc-900">
            <button className="text-zinc-400 hover:text-white">
              <Search className="w-5 h-5" />
            </button>
            <button className="text-zinc-400 hover:text-white">
              <User className="w-5 h-5" />
            </button>
            <button className="relative text-zinc-400 hover:text-white">
              <ShoppingBag className="w-5 h-5" />
              <span className="absolute -top-1.5 -right-2 bg-red-600 text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center font-bold">
                0
              </span>
            </button>
          </div>
        </div>
      )}
    </nav>
  );
}
