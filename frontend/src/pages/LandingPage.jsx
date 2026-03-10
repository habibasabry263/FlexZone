import React from 'react';
import { Link } from 'react-router-dom';
import { Zap, Dumbbell, ShoppingBag, MapPin } from 'lucide-react';
import FindNearestGym from '../components/map/FindNearestGym.jsx';

const LandingPage = () => {
  return (
    <div className="min-h-screen bg-fz-bg text-white font-sans">
      {/* Navigation */}
      <nav className="flex justify-between items-center p-6 border-b border-fz-border">
        <div className="text-2xl font-bold tracking-tighter">
          <span className="text-fz-primary">FLEX</span>
          <span className="text-white">ZONE</span>
        </div>
        <div className="hidden md:flex items-center gap-8 text-sm font-medium text-zinc-300">
          <a href="#features" className="hover:text-fz-primary transition flex items-center gap-2">
            <Zap className="w-4 h-4" /> Features
          </a>
          <a href="#coaches" className="hover:text-fz-primary transition flex items-center gap-2">
            <Dumbbell className="w-4 h-4" /> Coaches
          </a>
          <a href="#shop" className="hover:text-fz-primary transition flex items-center gap-2">
            <ShoppingBag className="w-4 h-4" /> Shop
          </a>
          <a href="#find-gym" className="hover:text-fz-primary transition flex items-center gap-2">
            <MapPin className="w-4 h-4" /> Find Gym
          </a>
          <Link to="/privacy" className="hover:text-fz-primary transition">Privacy</Link>
        </div>
        <Link
            to="/login"
            className="bg-fz-primary hover:bg-fz-primary/90 px-6 py-2.5 rounded-full text-sm font-bold transition inline-block"
          >
            Get Started
          </Link>
      </nav>

      {/* Hero Section */}
      <header className="flex flex-col items-center justify-center text-center py-24 px-4">
        <h1 className="text-5xl md:text-7xl font-extrabold mb-6 leading-tight tracking-tight">
          AI-Powered <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-500 to-fz-purple">
            Personal Training
          </span>
        </h1>
        <p className="text-fz-muted text-lg md:text-xl max-w-2xl mb-10">
          FlexZone is an all-in-one fitness ecosystem connecting clients, coaches, and gyms using intelligent technology.
        </p>
        <div className="flex flex-col sm:flex-row gap-4">
          <Link
            to="/login"
            className="bg-white text-fz-bg px-8 py-4 rounded-2xl font-bold text-lg hover:bg-zinc-200 transition text-center inline-block"
          >
            Start Your Plan
          </Link>
          <Link
            to="/shop"
            className="border border-fz-border px-8 py-4 rounded-2xl font-bold text-lg hover:bg-fz-surface transition text-white text-center inline-block"
          >
            View Marketplace
          </Link>
          <a
            href="#find-gym"
            className="border border-fz-primary/50 text-fz-primary px-8 py-4 rounded-2xl font-bold text-lg hover:bg-fz-primary/10 transition text-center inline-block"
          >
            Find Nearest Gym
          </a>
        </div>
      </header>

      {/* Features — يظهر عند الضغط على Features في الـ nav */}
      <section id="features" className="py-20 px-4 scroll-mt-20">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl md:text-4xl font-bold mb-10 text-center">
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-500 to-fz-purple">Features</span>
          </h2>
          <ul className="space-y-4 text-fz-muted text-lg">
            <li className="flex items-start gap-3">
              <span className="text-fz-primary mt-1">•</span>
              <span><strong className="text-white">Customized workout and nutrition plans</strong> with real-time feedback.</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="text-fz-primary mt-1">•</span>
              <span><strong className="text-white">Activity tracking</strong>, progress visualization, and AI recommendations.</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="text-fz-primary mt-1">•</span>
              <span><strong className="text-white">Simplified client management tools</strong> for coaches.</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="text-fz-primary mt-1">•</span>
              <span><strong className="text-white">Privacy & Security:</strong> Secure and protected user data.</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="text-fz-primary mt-1">•</span>
              <span><strong className="text-white">Ecosystem integration:</strong> Connects the entire fitness ecosystem — clients, trainers, gyms, and fitness shops.</span>
            </li>
            <li className="flex items-start gap-3 pt-4 border-t border-fz-border">
              <span className="text-fz-primary mt-1">▸</span>
              <span><strong className="text-white">Goal:</strong> Create an organized, interactive, data-driven, and privacy-conscious fitness experience that supports long-term success.</span>
            </li>
          </ul>
        </div>
      </section>

      {/* Find nearest gym — يظهر لأي مستخدم في الويلكم */}
      <FindNearestGym />
    </div>
  );
};

export default LandingPage;
