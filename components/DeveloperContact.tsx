import React, { useState } from 'react';
import { SOCIAL_LINKS } from '../constants';
import * as Icons from 'lucide-react';
import { GoogleGenAI } from "@google/genai";
import { Send, Loader2, Bot } from 'lucide-react';
import { useToast } from './ToastProvider';

const DeveloperContact = () => {
  const { showToast } = useToast();
  const [message, setMessage] = useState('');
  const [response, setResponse] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSend = async () => {
    if (!message.trim()) {
      showToast("Please enter a message.", 'info');
      return;
    }
    
    setIsLoading(true);
    setResponse('');

    try {
        if (!process.env.API_KEY) throw new Error("API Key missing");

        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const result = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: `You are the automated support agent for shinaNLP. 
            The user is asking: "${message}".
            Answer briefly, professionally, and helpfully as if you are the maintainer of the open source library.
            If the question is unrelated to coding/Shina language, politely redirect them.`
        });
        setResponse(result.text || "No response received.");
        showToast("Agent responded.", 'success');
    } catch (error) {
        setResponse("Error connecting to support agent. Please try again later.");
        showToast("Connection to agent failed.", 'error');
    } finally {
        setIsLoading(false);
    }
  };

  return (
    <section id="contact" className="py-20 bg-black border-t border-slate-900">
      <div className="max-w-screen-xl mx-auto px-4 text-center">
        <h2 className="text-2xl md:text-3xl font-display font-bold text-white mb-2">
          Connect with the Developer
        </h2>
        <p className="text-slate-500 mb-12">Building the future of linguistic technology.</p>

        <div className="flex flex-wrap justify-center gap-6 md:gap-8">
          {SOCIAL_LINKS.map((link, idx) => {
            const IconComponent = (Icons as any)[link.iconName] || Icons.Link;
            
            // Determine hover colors based on platform
            const hoverColor = 
                link.platform === 'Facebook' ? 'hover:text-blue-500 hover:drop-shadow-[0_0_8px_rgba(59,130,246,0.8)]' :
                link.platform === 'Instagram' ? 'hover:text-pink-500 hover:drop-shadow-[0_0_8px_rgba(236,72,153,0.8)]' :
                link.platform === 'LinkedIn' ? 'hover:text-blue-400 hover:drop-shadow-[0_0_8px_rgba(96,165,250,0.8)]' :
                link.platform === 'GitHub' ? 'hover:text-white hover:drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]' :
                'hover:text-neon-cyan hover:drop-shadow-[0_0_8px_rgba(10,255,240,0.8)]';

            return (
              <a 
                key={idx}
                href={link.url}
                className={`group flex flex-col items-center justify-center w-24 h-24 rounded-2xl bg-slate-900/40 border border-slate-800 transition-all duration-300 hover:-translate-y-2 hover:bg-slate-900 ${hoverColor}`}
              >
                <IconComponent size={28} className="mb-2 text-slate-400 transition-colors group-hover:text-inherit" />
                <span className="text-xs text-slate-500 font-medium group-hover:text-inherit">{link.platform}</span>
              </a>
            );
          })}
        </div>

        {/* Newsletter / Contact Form Hybrid */}
        <div className="mt-20 max-w-2xl mx-auto glass-panel p-6 rounded-xl border border-slate-800/60 text-left">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <Bot className="text-neon-purple" />
                shinaNLP Support Agent
            </h3>
            
            {response && (
                <div className="mb-6 p-4 rounded-lg bg-slate-900/80 border border-slate-700 text-slate-300 text-sm leading-relaxed animate-in fade-in slide-in-from-bottom-2">
                    <span className="text-neon-cyan font-bold block mb-1">Agent:</span>
                    {response}
                </div>
            )}

            <div className="flex gap-2">
                <input 
                    type="text" 
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                    placeholder="Ask a question about the library..." 
                    className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-4 py-3 text-sm text-white focus:border-neon-purple outline-none transition-colors"
                />
                <button 
                    onClick={handleSend}
                    disabled={isLoading}
                    className="px-6 py-2 bg-slate-800 hover:bg-neon-purple hover:text-white text-slate-300 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 flex items-center justify-center min-w-[100px]"
                >
                    {isLoading ? <Loader2 className="animate-spin" size={18} /> : 'Send'}
                </button>
            </div>
            <p className="mt-2 text-xs text-slate-600 pl-1">* Powered by AI. Responses may vary.</p>
        </div>
      </div>
    </section>
  );
};

export default DeveloperContact;
