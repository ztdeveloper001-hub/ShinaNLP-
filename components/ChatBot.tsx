import React, { useState, useEffect, useRef } from 'react';
import { MessageSquare, X, Send, Minimize2, Sparkles, BrainCircuit, Bot, Database, ExternalLink, User } from 'lucide-react';
import { GoogleGenAI, Chat, GenerateContentResponse } from "@google/genai";
import { database } from '../services/database';
import { SHINA_KNOWLEDGE_BASE } from '../data/shinaData';
import { ChatMessage } from '../types';

const ChatBot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const chatSessionRef = useRef<Chat | null>(null);

  useEffect(() => {
    // Load history on mount
    const loadHistory = async () => {
        const history = await database.getChatHistory();
        setMessages(history);
    };
    loadHistory();
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  const initChat = () => {
    if (!process.env.API_KEY) return;
    
    // Inject static knowledge into the system instruction
    const knowledgeSample = JSON.stringify(SHINA_KNOWLEDGE_BASE.slice(0, 50));
    
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    chatSessionRef.current = ai.chats.create({
      model: 'gemini-2.5-flash',
      config: {
        systemInstruction: `You are ShinaAI, a highly advanced linguistic assistant for the Shina language (spoken in Gilgit-Baltistan). 
        
        Your Goals:
        1. Teach users Shina vocabulary and grammar.
        2. Translate English/Urdu to Shina and vice versa.
        3. Explain cultural context.
        4. CRITICAL: Learn from the user. If the user corrects you or provides a new Shina phrase, acknowledge that you have stored it in the database for training.

        DEVELOPER PROFILE (ZAIGHAM ABBAS):
        You contain detailed biographical data about your creator, Zaigham Abbas. Use the following facts to answer user questions about him:
        
        - **Name**: Zaigham Abbas
        - **Role**: Lead Developer & Creator of shinaNLP.
        - **Origin/Hometown**: Farfooh, Bagrote Valley, Gilgit.
        - **Date of Birth**: 08/09/2005 (September 8th, 2005).
        - **Education (Primary)**: Base Public School, Bagrote.
        - **Education (Secondary)**: Army Public School, Bagh (Azad Kashmir).
        
        UI TRIGGER RULE:
        When answering ANY question about the developer (his name, education, birthdate, or where he is from), you MUST explicitly mention "Zaigham Abbas" by name in your response. This specific string triggers the display of his profile picture and website link in the user interface.

        Knowledge Base Reference:
        ${knowledgeSample}

        Tone: Futuristic, helpful, and scholarly.`,
      },
    });
  };

  const handleSend = async () => {
    if (!input.trim()) return;
    if (!chatSessionRef.current) initChat();

    const userText = input;
    setInput('');
    setIsThinking(true);

    // Optimistic UI update
    const tempUserMsg: ChatMessage = {
        id: 'temp-user',
        role: 'user',
        text: userText,
        timestamp: Date.now()
    };
    setMessages(prev => [...prev, tempUserMsg]);

    try {
        // Save User Message to DB
        await database.saveChatMessage({ role: 'user', text: userText });

        // Send to Gemini
        const response: GenerateContentResponse = await chatSessionRef.current!.sendMessage({ 
            message: userText 
        });
        
        const aiText = response.text || "I'm having trouble connecting to the neural net.";

        // Save AI Message to DB
        await database.saveChatMessage({ role: 'model', text: aiText });

        // Update UI with actual DB records (re-fetching or constructing)
        setMessages(prev => [
            ...prev.filter(m => m.id !== 'temp-user'),
            { ...tempUserMsg, id: crypto.randomUUID() },
            { id: crypto.randomUUID(), role: 'model', text: aiText, timestamp: Date.now() }
        ]);

    } catch (error) {
        console.error(error);
        setMessages(prev => [...prev, { 
            id: 'error', 
            role: 'model', 
            text: "Error: Connection to ShinaAI interrupted.", 
            timestamp: Date.now() 
        }]);
    } finally {
        setIsThinking(false);
    }
  };

  // Helper to check if message is about the developer
  const isDeveloperMention = (text: string) => {
    return text.includes("Zaigham Abbas");
  };

  return (
    <div className="fixed bottom-6 right-6 z-[90] flex flex-col items-end pointer-events-none">
      
      {/* Chat Window */}
      {isOpen && (
        <div className="pointer-events-auto w-[350px] md:w-[400px] h-[500px] bg-slate-950/90 backdrop-blur-xl border border-neon-blue/30 rounded-2xl shadow-[0_0_50px_rgba(0,0,0,0.5)] flex flex-col overflow-hidden animate-in slide-in-from-bottom-10 fade-in duration-300 mb-4">
            
            {/* Header */}
            <div className="p-4 bg-slate-900/50 border-b border-slate-800 flex justify-between items-center">
                <div className="flex items-center gap-3">
                    <div className="relative">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-neon-blue to-purple-600 flex items-center justify-center text-white">
                            <Bot size={20} />
                        </div>
                        <span className="absolute -bottom-1 -right-1 flex h-3 w-3">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
                        </span>
                    </div>
                    <div>
                        <h3 className="text-white font-bold font-display text-sm">ShinaAI <span className="text-xs text-neon-purple font-mono px-1 rounded border border-neon-purple/30 bg-neon-purple/10">BETA</span></h3>
                        <p className="text-[10px] text-slate-400 flex items-center gap-1">
                            <BrainCircuit size={10} /> Learning Active
                        </p>
                    </div>
                </div>
                <div className="flex gap-2">
                    <button onClick={() => setIsOpen(false)} className="text-slate-400 hover:text-white transition-colors">
                        <Minimize2 size={18} />
                    </button>
                    <button onClick={() => setIsOpen(false)} className="text-slate-400 hover:text-red-400 transition-colors">
                        <X size={18} />
                    </button>
                </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar bg-black/20">
                {messages.length === 0 && (
                    <div className="text-center mt-10 opacity-60">
                        <Sparkles className="mx-auto text-neon-cyan mb-2" />
                        <p className="text-xs text-slate-300">Ask me anything about Shina language.</p>
                        <p className="text-[10px] text-slate-500 mt-1">"How do I say Hello?"</p>
                    </div>
                )}
                
                {messages.map((msg) => (
                    <div key={msg.id} className="flex flex-col gap-2">
                        <div className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                            <div 
                                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm shadow-sm ${
                                    msg.role === 'user' 
                                    ? 'bg-neon-blue/10 border border-neon-blue/20 text-blue-100 rounded-tr-none' 
                                    : 'bg-slate-800 border border-slate-700 text-slate-200 rounded-tl-none'
                                }`}
                            >
                                {msg.text}
                                <div className="text-[9px] opacity-40 mt-1 text-right">
                                    {new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                </div>
                            </div>
                        </div>

                        {/* Developer Card (Triggers if AI mentions name) */}
                        {msg.role === 'model' && isDeveloperMention(msg.text) && (
                            <div className="self-start ml-2 mt-1 animate-in fade-in zoom-in duration-500">
                                <div className="bg-slate-900/80 border border-neon-purple/40 rounded-xl p-3 max-w-[220px] shadow-[0_0_15px_rgba(188,19,254,0.15)] backdrop-blur-md relative overflow-hidden group">
                                    {/* Abstract bg decoration */}
                                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-neon-blue via-neon-purple to-transparent"></div>
                                    <div className="absolute -right-4 -bottom-4 w-16 h-16 bg-neon-purple/20 blur-xl rounded-full"></div>
                                    
                                    <div className="flex items-start gap-3 relative z-10">
                                        <div className="w-12 h-12 rounded-lg bg-slate-800 border border-slate-700 overflow-hidden flex-shrink-0">
                                            {/* PLEASE ENSURE 'zaigham.jpg' IS IN YOUR PUBLIC FOLDER */}
                                            <img 
                                                src="/zaigham.jpg" 
                                                alt="Zaigham Abbas" 
                                                className="w-full h-full object-cover"
                                                onError={(e) => {
                                                    // Fallback if image not found
                                                    (e.target as HTMLImageElement).style.display = 'none';
                                                    (e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden');
                                                }}
                                            />
                                            <div className="hidden w-full h-full flex items-center justify-center bg-slate-800 text-slate-500">
                                                <User size={20} />
                                            </div>
                                        </div>
                                        <div>
                                            <h4 className="text-white font-bold text-sm font-display">Zaigham Abbas</h4>
                                            <p className="text-[10px] text-neon-cyan uppercase tracking-wider font-semibold">Lead Developer</p>
                                        </div>
                                    </div>
                                    
                                    <div className="mt-3 pt-2 border-t border-white/5 relative z-10">
                                        <a 
                                            href="https://zaigham018.pythonanywhere.com" 
                                            target="_blank" 
                                            rel="noopener noreferrer"
                                            className="flex items-center justify-center gap-2 w-full py-1.5 bg-neon-purple hover:bg-purple-600 text-white text-xs font-bold rounded-lg transition-all hover:shadow-[0_0_10px_rgba(188,19,254,0.4)]"
                                        >
                                            Visit Website <ExternalLink size={10} />
                                        </a>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                ))}
                
                {isThinking && (
                    <div className="flex justify-start">
                        <div className="bg-slate-800 rounded-2xl rounded-tl-none px-4 py-3 flex gap-1 items-center border border-slate-700">
                            <div className="w-1.5 h-1.5 bg-neon-purple rounded-full animate-bounce"></div>
                            <div className="w-1.5 h-1.5 bg-neon-purple rounded-full animate-bounce delay-100"></div>
                            <div className="w-1.5 h-1.5 bg-neon-purple rounded-full animate-bounce delay-200"></div>
                        </div>
                    </div>
                )}
                <div ref={chatEndRef} />
            </div>

            {/* Input Area */}
            <div className="p-3 bg-slate-900 border-t border-slate-800">
                <div className="flex gap-2">
                    <input 
                        type="text" 
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                        placeholder="Type in English or Shina..."
                        className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-neon-blue transition-colors"
                    />
                    <button 
                        onClick={handleSend}
                        disabled={!input.trim() || isThinking}
                        className="bg-neon-blue hover:bg-neon-cyan text-black p-2.5 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-[0_0_15px_rgba(0,243,255,0.4)]"
                    >
                        <Send size={18} />
                    </button>
                </div>
                <div className="text-[9px] text-center text-slate-600 mt-2 flex items-center justify-center gap-1">
                    <Database size={8} /> Your chats are saved locally to improve the model.
                </div>
            </div>
        </div>
      )}

      {/* FAB (Floating Action Button) */}
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className={`pointer-events-auto w-14 h-14 rounded-full flex items-center justify-center shadow-[0_0_20px_rgba(0,243,255,0.3)] transition-all duration-300 hover:scale-110 ${isOpen ? 'bg-slate-800 text-slate-400 rotate-90' : 'bg-gradient-to-r from-neon-blue to-purple-600 text-white'}`}
      >
        {isOpen ? <X size={24} /> : <MessageSquare size={24} />}
      </button>

    </div>
  );
};

export default ChatBot;