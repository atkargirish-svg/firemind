
"use client";

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { 
  Flame, 
  ArrowRight,
  Globe,
  Brain,
  Navigation
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import FloatingLines from '@/components/FloatingLines';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#050506] text-white selection:bg-red-500/30 overflow-x-hidden flex flex-col">
      {/* Dynamic Background with Floating Lines */}
      <div className="fixed inset-0 z-0 opacity-40">
        <FloatingLines 
          linesGradient={['#ff4d4d', '#ff0000', '#8b0000']}
          enabledWaves={['top', 'middle', 'bottom']}
          lineCount={[10, 15, 20]}
          lineDistance={[8, 6, 4]}
          bendRadius={5.0}
          bendStrength={-0.5}
          interactive={true}
          parallax={true}
        />
      </div>

      <div className="fixed inset-0 z-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]" />
      
      {/* Animated Glows */}
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[600px] bg-red-600/10 blur-[120px] rounded-full pointer-events-none z-0 opacity-50" />

      {/* Navigation */}
      <nav className="relative z-10 max-w-7xl mx-auto px-6 h-20 w-full flex items-center justify-between">
        <div className="flex items-center gap-3 group cursor-pointer">
          <div className="bg-red-600 p-2 rounded-xl shadow-[0_0_20px_rgba(220,38,38,0.3)] transition-transform group-hover:scale-110">
            <Flame className="w-5 h-5" />
          </div>
          <span className="text-xl font-black tracking-tighter uppercase font-headline">FIREMIND</span>
        </div>
        
        <Link href="/dashboard">
          <Button variant="outline" className="rounded-full border-white/10 hover:bg-white/5 text-[10px] font-black uppercase px-6 tracking-widest">
            Login to Command
          </Button>
        </Link>
      </nav>

      {/* Hero Section */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center text-center px-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="mb-8"
        >
          <span className="bg-red-600/10 border border-red-500/20 text-red-500 text-[10px] font-black uppercase px-4 py-2 rounded-full tracking-[0.3em]">
            Autonomous Wildfire Defense
          </span>
        </motion.div>
        
        <motion.h1 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="text-6xl md:text-8xl lg:text-9xl font-black tracking-tighter uppercase leading-[0.9] mb-8"
        >
          Predict. <br />
          <span className="text-transparent bg-clip-text bg-[linear-gradient(135deg,#ff4d4d,#ff0000)]">Defend.</span>
        </motion.h1>

        <motion.p 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="max-w-2xl text-lg md:text-xl text-white/60 mb-12 font-medium"
        >
          FIREMIND leverages NASA Satellite telemetry and tactical AI to protect communities from thermal catastrophes in real-time.
        </motion.p>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.6 }}
        >
          <Link href="/dashboard">
            <Button className="h-16 px-10 rounded-2xl bg-white text-black hover:bg-white/90 text-[12px] font-black uppercase tracking-widest group shadow-[0_0_40px_rgba(255,255,255,0.2)]">
              Launch Mission Control
              <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Button>
          </Link>
        </motion.div>

        {/* Minimal Feature List */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-12 mt-32 max-w-4xl opacity-50">
          <div className="flex flex-col items-center gap-2">
            <Globe className="w-5 h-5 text-red-500" />
            <span className="text-[10px] font-black uppercase tracking-widest">3D GIS Intel</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <Brain className="w-5 h-5 text-red-500" />
            <span className="text-[10px] font-black uppercase tracking-widest">Explainable AI</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <Navigation className="w-5 h-5 text-red-500" />
            <span className="text-[10px] font-black uppercase tracking-widest">Tactical Routing</span>
          </div>
        </div>
      </main>

      <footer className="relative z-10 py-10 border-t border-white/5 mt-auto">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-6 opacity-30">
          <div className="flex items-center gap-3">
            <Flame className="w-4 h-4" />
            <span className="text-[10px] font-black uppercase tracking-widest">FireMind 2026</span>
          </div>
          <div className="text-[10px] font-mono uppercase">
            Global Resilience Unit v4.2.0
          </div>
        </div>
      </footer>
    </div>
  );
}
