"use client";

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { 
  Flame, 
  ArrowRight,
  Globe,
  Brain,
  Navigation,
  ShieldCheck
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import FloatingLines from '@/components/FloatingLines';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#050506] text-white selection:bg-red-500/30 overflow-x-hidden flex flex-col">
      {/* Background Ambience */}
      <div className="fixed inset-0 z-0 opacity-50">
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

      <div className="fixed inset-0 z-0 bg-[linear-gradient(to_right,#80808008_1px,transparent_1px),linear-gradient(to_bottom,#80808008_1px,transparent_1px)] bg-[size:60px_60px]" />
      
      {/* Dynamic Glows */}
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[1200px] h-[600px] bg-red-600/10 blur-[150px] rounded-full pointer-events-none z-0 opacity-40" />

      {/* Navigation */}
      <nav className="relative z-10 max-w-7xl mx-auto px-6 h-24 w-full flex items-center justify-between">
        <div className="flex items-center gap-4 group cursor-pointer">
          <div className="bg-red-600 p-2.5 rounded-2xl shadow-[0_0_30px_rgba(220,38,38,0.4)] transition-transform group-hover:scale-110">
            <Flame className="w-6 h-6" />
          </div>
          <span className="text-2xl font-black tracking-tighter uppercase font-headline">FIREMIND</span>
        </div>
        
        <Link href="/dashboard">
          <Button variant="ghost" className="rounded-full glass-bubble border-white/10 hover:bg-white/10 text-[10px] font-black uppercase px-8 py-6 tracking-[0.2em] shadow-xl">
            Login to Command
          </Button>
        </Link>
      </nav>

      {/* Hero Section */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center text-center px-6 pt-12">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="mb-10"
        >
          <span className="glass-bubble border-red-500/20 text-red-500 text-[10px] font-black uppercase px-6 py-3 rounded-full tracking-[0.4em] shadow-[0_0_20px_rgba(220,38,38,0.1)]">
            Autonomous Wildfire Defense
          </span>
        </motion.div>
        
        <motion.h1 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="text-7xl md:text-9xl lg:text-[10rem] font-black tracking-tighter uppercase leading-[0.85] mb-10"
        >
          Predict. <br />
          <span className="text-transparent bg-clip-text bg-[linear-gradient(135deg,#ff4d4d,#ff0000)] drop-shadow-[0_0_30px_rgba(220,38,38,0.3)]">Defend.</span>
        </motion.h1>

        <motion.p 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="max-w-2xl text-lg md:text-2xl text-white/50 mb-14 font-medium leading-relaxed"
        >
          FIREMIND leverages NASA Satellite telemetry and tactical AI to protect communities from thermal catastrophes in real-time.
        </motion.p>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.6 }}
          className="flex flex-col sm:flex-row gap-6"
        >
          <Link href="/dashboard">
            <Button className="h-20 px-12 rounded-[2rem] bg-white text-black hover:bg-white/90 text-[12px] font-black uppercase tracking-widest group shadow-[0_10px_40px_rgba(255,255,255,0.2)]">
              Launch Mission Control
              <ArrowRight className="ml-3 w-6 h-6 group-hover:translate-x-2 transition-transform" />
            </Button>
          </Link>
        </motion.div>

        {/* Tactical Features Overlay */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mt-32 max-w-6xl w-full px-6">
          {[
            { icon: Globe, label: "3D GIS Intel" },
            { icon: Brain, label: "Explainable AI" },
            { icon: Navigation, label: "Tactical Routing" },
            { icon: ShieldCheck, label: "Safety Protocols" }
          ].map((feature, i) => (
            <motion.div 
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8 + (i * 0.1) }}
              className="glass-bubble p-8 rounded-[2.5rem] flex flex-col items-center gap-4 border-white/5 group hover:bg-white/10 transition-colors"
            >
              <feature.icon className="w-8 h-8 text-red-500 group-hover:scale-110 transition-transform" />
              <span className="text-[10px] font-black uppercase tracking-[0.3em] text-white/60">{feature.label}</span>
            </motion.div>
          ))}
        </div>
      </main>

      <footer className="relative z-10 py-16 mt-20 border-t border-white/5">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-10 opacity-40">
          <div className="flex items-center gap-4">
            <Flame className="w-6 h-6 text-red-600" />
            <span className="text-[11px] font-black uppercase tracking-[0.3em]">FIREMIND GLOBAL © 2026</span>
          </div>
          <div className="text-[10px] font-mono uppercase tracking-widest bg-white/5 px-6 py-2 rounded-full border border-white/5">
            Tactical Resilience Engine v4.5.0-ALPHA
          </div>
        </div>
      </footer>
    </div>
  );
}