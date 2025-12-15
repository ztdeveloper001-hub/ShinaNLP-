import React from 'react';
import { ArrowRight, Code2, Upload } from 'lucide-react';

const Hero = () => {
  return (
    <section className="relative min-h-screen flex items-center justify-center pt-20 overflow-hidden neural-bg">
        {/* Abstract shapes */}
        <div className="absolute top-1/4 -left-20 w-72 h-72 bg-neon-purple/20 rounded-full blur-[100px] animate-pulse-slow pointer-events-none"></div>
        <div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-neon-blue/20 rounded-full blur-[100px] animate-pulse-slow delay-1000 pointer-events-none"></div>

      <div className="relative z-10 py-8 px-4 mx-auto max-w-screen-xl text-center lg:py-16 lg:px-12">
        <a href="#contribute" className="inline-flex justify-between items-center py-1 px-1 pr-4 mb-7 text-sm rounded-full bg-gray-800 text-white hover:bg-gray-700 border border-neon-blue/30 backdrop-blur-sm transition-all hover:scale-105 group" role="alert">
            <span className="text-xs bg-neon-blue/20 text-neon-cyan rounded-full px-4 py-1.5 mr-3 border border-neon-blue/30">New</span> 
            <span className="text-sm font-medium">Dataset Contribution Portal Open</span> 
            <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
        </a>
        
        <h1 className="mb-4 text-5xl font-extrabold tracking-tight leading-none md:text-6xl lg:text-7xl font-display text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-200 to-slate-400 drop-shadow-[0_0_15px_rgba(255,255,255,0.1)]">
          Empowering Shina <br/>
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-neon-blue to-neon-purple animate-pulse">Language with AI</span>
        </h1>
        
        <p className="mb-8 text-lg font-normal text-slate-400 lg:text-xl sm:px-16 xl:px-48 font-sans">
            The first advanced open-source NLP library dedicated to the Shina language. 
            Bridging the gap between ancient dialects and futuristic intelligence.
        </p>
        
        <div className="flex flex-col mb-8 lg:mb-16 space-y-4 sm:flex-row sm:justify-center sm:space-y-0 sm:space-x-4">
            <a href="#usage" className="inline-flex justify-center items-center py-3 px-6 text-base font-medium text-center text-white rounded-lg bg-gradient-to-r from-neon-blue to-blue-600 hover:from-neon-cyan hover:to-blue-500 focus:ring-4 focus:ring-blue-900 transition-all hover:shadow-[0_0_20px_rgba(0,243,255,0.4)]">
                Explore Module
                <Code2 className="ml-2 -mr-1 w-5 h-5" />
            </a>
            <a href="#contribute" className="inline-flex justify-center items-center py-3 px-6 text-base font-medium text-center text-slate-300 rounded-lg border border-slate-700 hover:text-white hover:bg-slate-800 focus:ring-4 focus:ring-gray-700 glass-panel hover:border-neon-purple/50 transition-all">
                Contribute Data
                <Upload className="ml-2 -mr-1 w-5 h-5" />
            </a>
        </div>

        {/* Floating tech element visualization */}
        <div className="mt-12 flex justify-center gap-4 opacity-60">
             <div className="h-1 w-12 bg-neon-blue rounded animate-pulse"></div>
             <div className="h-1 w-8 bg-neon-purple rounded animate-pulse delay-150"></div>
             <div className="h-1 w-16 bg-neon-cyan rounded animate-pulse delay-300"></div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
