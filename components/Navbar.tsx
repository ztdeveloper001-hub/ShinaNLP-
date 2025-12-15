import React, { useState } from 'react';
import { Menu, X, Terminal, Globe } from 'lucide-react';

const Navbar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [lang, setLang] = useState<'EN' | 'SH'>('EN');

  const navLinks = [
    { name: 'About', href: '#about' },
    { name: 'Usage', href: '#usage' },
    { name: 'Contribute', href: '#contribute' },
    { name: 'Contact', href: '#contact' },
  ];

  const toggleLang = () => {
    setLang(prev => prev === 'EN' ? 'SH' : 'EN');
  };

  return (
    <nav className="fixed w-full z-50 top-0 start-0 glass-panel border-b border-white/10">
      <div className="max-w-screen-xl flex flex-wrap items-center justify-between mx-auto p-4">
        <a href="#" className="flex items-center space-x-3 rtl:space-x-reverse group">
          <div className="p-2 rounded-full bg-neon-blue/10 group-hover:bg-neon-blue/20 transition-colors border border-neon-blue/30">
            <Terminal className="w-6 h-6 text-neon-blue" />
          </div>
          <span className="self-center text-2xl font-display font-semibold whitespace-nowrap text-white tracking-widest group-hover:text-neon-cyan transition-colors">
            shina<span className="text-neon-purple">NLP</span>
          </span>
        </a>
        
        <div className="flex md:order-2 space-x-3 md:space-x-4 rtl:space-x-reverse">
            <button 
                onClick={toggleLang}
                className="flex items-center gap-2 text-sm font-medium text-slate-300 hover:text-neon-cyan transition-colors"
            >
                <Globe size={16} />
                <span>{lang}</span>
            </button>
            <a 
                href="#usage"
                className="hidden sm:inline-flex items-center justify-center p-0.5 mb-2 me-2 overflow-hidden text-sm font-medium rounded-lg group bg-gradient-to-br from-purple-600 to-blue-500 group-hover:from-purple-600 group-hover:to-blue-500 hover:text-white text-white focus:ring-4 focus:outline-none focus:ring-blue-800"
            >
                <span className="relative px-5 py-2 transition-all ease-in duration-75 bg-gray-900 rounded-md group-hover:bg-opacity-0">
                    Get Started
                </span>
            </a>
          <button
            onClick={() => setIsOpen(!isOpen)}
            type="button"
            className="inline-flex items-center p-2 w-10 h-10 justify-center text-sm text-gray-400 rounded-lg md:hidden hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-gray-600"
          >
            <span className="sr-only">Open main menu</span>
            {isOpen ? <X /> : <Menu />}
          </button>
        </div>

        <div className={`${isOpen ? 'block' : 'hidden'} items-center justify-between w-full md:flex md:w-auto md:order-1`}>
          <ul className="flex flex-col p-4 md:p-0 mt-4 font-medium border border-gray-800 rounded-lg bg-gray-900/50 md:space-x-8 rtl:space-x-reverse md:flex-row md:mt-0 md:border-0 md:bg-transparent">
            {navLinks.map((link) => (
              <li key={link.name}>
                <a
                  href={link.href}
                  onClick={() => setIsOpen(false)}
                  className="block py-2 px-3 text-slate-300 rounded hover:bg-gray-800 md:hover:bg-transparent md:hover:text-neon-cyan md:p-0 transition-all font-sans tracking-wide uppercase text-sm"
                >
                  {link.name}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
