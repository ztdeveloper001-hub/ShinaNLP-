import React from 'react';
import { SHINA_ALPHABET } from '../data/shinaData';
import { X, Delete, Space } from 'lucide-react';

interface VirtualKeyboardProps {
  onKeyPress: (char: string) => void;
  onBackspace: () => void;
  onSpace: () => void;
  onClose: () => void;
}

const VirtualKeyboard: React.FC<VirtualKeyboardProps> = ({ onKeyPress, onBackspace, onSpace, onClose }) => {
  return (
    <div className="bg-slate-950/90 border border-neon-blue/30 p-4 rounded-xl mt-4 animate-in fade-in slide-in-from-bottom-4 shadow-[0_0_30px_rgba(0,0,0,0.5)] backdrop-blur-xl">
        <div className="flex justify-between items-center mb-3 px-1 border-b border-slate-800 pb-2">
            <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-neon-purple animate-pulse"></div>
                <span className="text-xs font-bold text-neon-cyan uppercase tracking-widest font-display">Shina Virtual Input</span>
            </div>
            <button 
                onClick={onClose} 
                className="text-slate-500 hover:text-red-400 transition-colors p-1 hover:bg-red-500/10 rounded"
            >
                <X size={16}/>
            </button>
        </div>
        
        <div className="grid grid-cols-8 sm:grid-cols-10 md:grid-cols-12 gap-1.5 sm:gap-2">
            {SHINA_ALPHABET.map((char, idx) => (
                <button
                    key={idx}
                    type="button"
                    onClick={(e) => {
                        e.preventDefault(); // Prevent focus loss
                        onKeyPress(char.urdu);
                    }}
                    className="aspect-square flex flex-col items-center justify-center bg-slate-900 hover:bg-slate-800 active:bg-neon-blue/20 text-slate-200 hover:text-white rounded-lg border border-slate-800 hover:border-neon-blue/50 transition-all relative group shadow-lg"
                    title={`${char.roman} - ${char.note}`}
                >
                    <span className="text-lg sm:text-xl font-medium font-sans mb-1">{char.urdu}</span>
                    <span className="absolute bottom-1 text-[8px] text-slate-600 font-mono group-hover:text-neon-cyan/70">{char.roman}</span>
                </button>
            ))}
        </div>

        {/* Control Row */}
        <div className="flex gap-2 mt-2 pt-2 border-t border-slate-800/50">
            <button
                type="button"
                onClick={(e) => { e.preventDefault(); onSpace(); }}
                className="flex-[4] h-10 flex items-center justify-center bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-600 rounded-lg text-slate-400 hover:text-white transition-all uppercase text-xs font-bold tracking-wider"
            >
                Space
            </button>
            <button
                type="button"
                onClick={(e) => { e.preventDefault(); onBackspace(); }}
                className="flex-[1] h-10 flex items-center justify-center bg-slate-900 hover:bg-red-900/20 border border-slate-800 hover:border-red-500/30 rounded-lg text-slate-400 hover:text-red-400 transition-all"
                title="Backspace"
            >
                <Delete size={18} />
            </button>
        </div>
    </div>
  );
};

export default VirtualKeyboard;