import React from 'react';
import { Github, BookOpen } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="bg-slate-950 border-t border-slate-900 py-12">
      <div className="max-w-screen-xl mx-auto px-4 flex flex-col md:flex-row justify-between items-center">
        
        <div className="mb-6 md:mb-0 text-center md:text-left">
          <span className="text-xl font-display font-semibold text-white tracking-widest">
            shina<span className="text-neon-purple">NLP</span>
          </span>
          <p className="text-slate-500 text-sm mt-2">
            © {new Date().getFullYear()} shinaNLP Module. Open Source License (MIT).
          </p>
        </div>

        <div className="flex space-x-6">
            <a href="#" className="text-slate-400 hover:text-neon-cyan transition-colors flex items-center gap-2">
                <BookOpen size={16} /> Documentation
            </a>
            <a href="#" className="text-slate-400 hover:text-white transition-colors flex items-center gap-2">
                <Github size={16} /> Repository
            </a>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
