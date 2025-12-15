import React from 'react';
import { FEATURES, TIMELINE } from '../constants';
import * as Icons from 'lucide-react';

const Features = () => {
  return (
    <section id="about" className="py-24 bg-slate-950 relative">
      <div className="max-w-screen-xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-display font-bold text-white mb-4">
            Inside <span className="text-neon-purple">shinaNLP</span>
          </h2>
          <p className="text-slate-400 max-w-2xl mx-auto">
            A robust toolkit designed to process, understand, and generate Shina language text using state-of-the-art computational linguistics.
          </p>
        </div>

        {/* Feature Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-24">
          {FEATURES.map((feature, index) => {
            // Dynamically get icon
            const IconComponent = (Icons as any)[feature.icon] || Icons.HelpCircle;
            
            return (
              <div 
                key={index}
                className="group p-6 rounded-2xl glass-panel border border-slate-800 hover:border-neon-blue/50 transition-all duration-300 hover:-translate-y-2 hover:shadow-[0_0_30px_rgba(0,243,255,0.1)]"
              >
                <div className="w-12 h-12 rounded-lg bg-slate-900 flex items-center justify-center mb-4 text-neon-cyan group-hover:scale-110 transition-transform">
                  <IconComponent size={24} />
                </div>
                <h3 className="text-xl font-display font-semibold text-white mb-2">{feature.title}</h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  {feature.description}
                </p>
              </div>
            )
          })}
        </div>

        {/* Timeline */}
        <div className="relative border-l border-slate-800 ml-4 md:ml-auto md:mr-auto md:w-2/3 pl-8 md:pl-0">
          <h3 className="text-2xl font-display font-bold text-white mb-8 md:text-center md:-ml-8">Project Timeline</h3>
          
          <div className="space-y-12">
            {TIMELINE.map((event, idx) => (
              <div key={idx} className="relative flex flex-col md:flex-row items-start md:items-center">
                 {/* Dot */}
                <div className="absolute -left-[37px] md:left-1/2 md:-ml-[5px] w-2.5 h-2.5 bg-neon-purple rounded-full ring-4 ring-slate-950 shadow-[0_0_10px_#bc13fe]"></div>
                
                {/* Content - alternating logic for desktop */}
                <div className={`w-full md:w-1/2 ${idx % 2 === 0 ? 'md:pr-12 md:text-right' : 'md:pl-12 md:ml-auto'}`}>
                  <span className="inline-block py-1 px-3 rounded-full bg-slate-900 border border-slate-700 text-neon-blue text-xs font-mono mb-2">
                    {event.year}
                  </span>
                  <h4 className="text-lg font-bold text-white mb-1 font-display">{event.title}</h4>
                  <p className="text-slate-400 text-sm">{event.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </section>
  );
};

export default Features;
