import React from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import Categories from './components/Categories';
import Mindset from './components/Mindset';
import Community from './components/Community';
import WhySlyth from './components/WhySlyth';
import Testimonials from './components/Testimonials';
import Footer from './components/Footer';

function App() {
  return (
    <div className="relative min-h-screen bg-black text-zinc-100 font-sans selection:bg-red-600 selection:text-white">
      {/* Navigation */}
      <Navbar />

      {/* Hero Section */}
      <Hero />

      {/* Categories Grid (Riders | Lifters | Rebels) */}
      <Categories />

      {/* The Mindset Section */}
      <Mindset />

      {/* Community Instagram Grid */}
      <Community />

      {/* Why Shop With Slyth */}
      <WhySlyth />

      {/* Testimonials Review Slider */}
      <Testimonials />

      {/* Footer */}
      <Footer />
    </div>
  );
}

export default App;
