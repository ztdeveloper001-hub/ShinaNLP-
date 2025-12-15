import React, { useState } from 'react';
import { CODE_SNIPPETS, FAQS } from '../constants';
import { Copy, Check, ChevronDown, ChevronUp, Search, Sparkles, Loader2, Volume2, BookOpen, Code } from 'lucide-react';
import { GoogleGenAI, Modality } from "@google/genai";
import { useToast } from './ToastProvider';
import { SHINA_ALPHABET } from '../data/shinaData';

// --- Audio Helper Functions for TTS ---
function decodeRawPCM(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function createAudioBufferFromPCM(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number = 24000,
  numChannels: number = 1,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

const UsageGuide = () => {
  const { showToast } = useToast();
  
  // Tabs for Left Column
  const [guideMode, setGuideMode] = useState<'code' | 'alphabet'>('code');
  
  // Code Snippet State
  const [activeTab, setActiveTab] = useState(0);
  const [copied, setCopied] = useState(false);
  
  // Alphabet State
  const [playingIndex, setPlayingIndex] = useState<number | null>(null);

  // FAQ & AI State
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [aiResponse, setAiResponse] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);

  const handleCopy = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    showToast("Code snippet copied to clipboard", 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  const toggleFaq = (index: number) => {
    setOpenFaq(openFaq === index ? null : index);
  };

  const playPhoneme = async (index: number, letter: typeof SHINA_ALPHABET[0]) => {
    if (playingIndex !== null) return;
    setPlayingIndex(index);
    
    try {
        if (!process.env.API_KEY) throw new Error("API Key missing");

        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        // Requesting the model to pronounce the letter cleanly
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash-preview-tts",
            contents: [{ parts: [{ text: `Pronounce the Shina letter ${letter.urdu}` }] }],
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                    voiceConfig: {
                        prebuiltVoiceConfig: { voiceName: 'Kore' },
                    },
                },
            },
        });

        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (base64Audio) {
            const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
            const audioCtx = new AudioContextClass({ sampleRate: 24000 });
            const pcmBytes = decodeRawPCM(base64Audio);
            const audioBuffer = await createAudioBufferFromPCM(pcmBytes, audioCtx);
            
            const source = audioCtx.createBufferSource();
            source.buffer = audioBuffer;
            source.connect(audioCtx.destination);
            source.start(0);
            
            source.onended = () => setPlayingIndex(null);
        } else {
             setPlayingIndex(null);
        }
    } catch (error) {
        console.error(error);
        showToast("TTS Failed. Model busy.", "error");
        setPlayingIndex(null);
    }
  };

  // Filter existing FAQs
  const filteredFaqs = FAQS.filter(faq => 
    faq.question.toLowerCase().includes(searchQuery.toLowerCase()) || 
    faq.answer.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const askAiAssistant = async () => {
    if (!searchQuery.trim()) {
      showToast("Please enter a question first.", 'info');
      return;
    }
    
    setIsAiLoading(true);
    setAiResponse('');
    
    try {
      if (!process.env.API_KEY) throw new Error("API Key missing");

      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const prompt = `
        You are an expert AI assistant for the "shinaNLP" Python library.
        The user has a question that might not be in the static FAQ: "${searchQuery}".
        
        Provide a helpful, technical answer assuming the context of this specific NLP library. 
        If it's a general python question, answer it but relate it back to shinaNLP if possible.
        Keep it concise (under 3 sentences if possible).
      `;
      
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt
      });
      
      setAiResponse(response.text || "I couldn't generate an answer at this time.");
      showToast("Answer generated by AI", 'success');
    } catch (error) {
      setAiResponse("Error connecting to AI knowledge base.");
      showToast("Failed to connect to AI service.", 'error');
    } finally {
      setIsAiLoading(false);
    }
  };

  return (
    <section id="usage" className="py-24 bg-black relative overflow-hidden">
        {/* Decorative Grid */}
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20"></div>

      <div className="max-w-screen-xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        <div className="grid lg:grid-cols-2 gap-16 items-start">
            {/* Left Col: Tutorials & Alphabet */}
            <div>
                <h2 className="text-3xl font-display font-bold text-white mb-2">
                    Developer Guide
                </h2>
                <p className="text-slate-400 mb-6">
                    Resources for integrating shinaNLP and mastering the script.
                </p>

                {/* Mode Switcher */}
                <div className="flex bg-slate-900/50 p-1 rounded-lg border border-slate-800 mb-6 w-fit">
                    <button
                        onClick={() => setGuideMode('code')}
                        className={`flex items-center gap-2 px-4 py-2 text-xs font-bold uppercase rounded-md transition-all ${
                            guideMode === 'code' 
                            ? 'bg-slate-800 text-white shadow-sm' 
                            : 'text-slate-500 hover:text-slate-300'
                        }`}
                    >
                        <Code size={14} /> Code Examples
                    </button>
                    <button
                        onClick={() => setGuideMode('alphabet')}
                        className={`flex items-center gap-2 px-4 py-2 text-xs font-bold uppercase rounded-md transition-all ${
                            guideMode === 'alphabet' 
                            ? 'bg-slate-800 text-neon-purple shadow-sm' 
                            : 'text-slate-500 hover:text-slate-300'
                        }`}
                    >
                        <BookOpen size={14} /> Pronunciation
                    </button>
                </div>

                {guideMode === 'code' && (
                    <div className="animate-in fade-in slide-in-from-left-4">
                        {/* Tabs */}
                        <div className="flex space-x-2 mb-6 border-b border-slate-800 pb-1 overflow-x-auto">
                            {CODE_SNIPPETS.map((snippet, idx) => (
                                <button
                                    key={idx}
                                    onClick={() => setActiveTab(idx)}
                                    className={`px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                                        activeTab === idx 
                                        ? 'text-neon-cyan border-b-2 border-neon-cyan' 
                                        : 'text-slate-500 hover:text-slate-300'
                                    }`}
                                >
                                    {snippet.label}
                                </button>
                            ))}
                        </div>

                        {/* Code Block */}
                        <div className="relative group rounded-xl overflow-hidden bg-slate-900 border border-slate-800">
                            <div className="flex justify-between items-center px-4 py-2 bg-slate-950 border-b border-slate-800">
                                <span className="text-xs text-slate-500 font-mono">{CODE_SNIPPETS[activeTab].language}</span>
                                <button 
                                    onClick={() => handleCopy(CODE_SNIPPETS[activeTab].code)}
                                    className="text-slate-500 hover:text-white transition-colors"
                                >
                                    {copied ? <Check size={16} /> : <Copy size={16} />}
                                </button>
                            </div>
                            <pre className="p-4 overflow-x-auto text-sm font-mono text-slate-300 leading-relaxed">
                                <code>{CODE_SNIPPETS[activeTab].code}</code>
                            </pre>
                        </div>
                    </div>
                )}

                {guideMode === 'alphabet' && (
                    <div className="animate-in fade-in slide-in-from-right-4">
                        <p className="text-sm text-slate-500 mb-4">
                            Click on any letter to hear its pronunciation via AI. The mapping includes special characters for Shina phonetics.
                        </p>
                        <div className="grid grid-cols-5 sm:grid-cols-6 gap-3 max-h-[500px] overflow-y-auto custom-scrollbar p-1">
                            {SHINA_ALPHABET.map((char, idx) => (
                                <button
                                    key={idx}
                                    onClick={() => playPhoneme(idx, char)}
                                    disabled={playingIndex !== null}
                                    className={`relative group flex flex-col items-center justify-center aspect-square rounded-xl border transition-all ${
                                        playingIndex === idx 
                                        ? 'bg-neon-purple/20 border-neon-purple text-white scale-105' 
                                        : 'bg-slate-900/50 border-slate-800 text-slate-300 hover:bg-slate-800 hover:border-neon-cyan/50 hover:text-white'
                                    }`}
                                >
                                    <span className="text-2xl font-sans mb-1">{char.urdu}</span>
                                    <span className="text-[10px] font-mono opacity-60 group-hover:opacity-100 group-hover:text-neon-cyan">{char.roman}</span>
                                    
                                    {/* Play Icon Overlay */}
                                    <div className={`absolute inset-0 flex items-center justify-center bg-black/50 rounded-xl transition-opacity ${
                                        playingIndex === idx ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                                    }`}>
                                        {playingIndex === idx ? (
                                            <div className="flex space-x-0.5 h-3 items-end">
                                                <div className="w-1 bg-neon-purple animate-[bounce_0.5s_infinite] h-full"></div>
                                                <div className="w-1 bg-neon-purple animate-[bounce_0.5s_infinite_0.1s] h-2/3"></div>
                                                <div className="w-1 bg-neon-purple animate-[bounce_0.5s_infinite_0.2s] h-full"></div>
                                            </div>
                                        ) : (
                                            <Volume2 size={16} className="text-white" />
                                        )}
                                    </div>
                                    
                                    {char.note && (
                                        <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-slate-950 text-xs px-2 py-1 rounded border border-slate-700 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-10">
                                            {char.note}
                                        </div>
                                    )}
                                </button>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* Right Col: FAQ & AI */}
            <div>
                <h2 className="text-3xl font-display font-bold text-white mb-6">
                    Knowledge Base
                </h2>

                {/* Search & Filter */}
                <div className="relative mb-6">
                  <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                    <Search className="w-5 h-5 text-slate-500" />
                  </div>
                  <input 
                    type="text" 
                    className="block w-full p-4 pl-10 text-sm text-white border border-slate-700 rounded-lg bg-slate-900/50 focus:ring-neon-purple focus:border-neon-purple outline-none placeholder-slate-500" 
                    placeholder="Search documentation or ask a question..." 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && askAiAssistant()}
                  />
                  <button 
                    onClick={askAiAssistant}
                    disabled={!searchQuery || isAiLoading}
                    className="absolute right-2.5 bottom-2.5 bg-neon-purple hover:bg-purple-600 focus:ring-4 focus:outline-none focus:ring-purple-900 font-medium rounded-lg text-sm px-4 py-2 text-white disabled:opacity-50 transition-colors flex items-center gap-2"
                  >
                    {isAiLoading ? <Loader2 className="animate-spin w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
                    Ask AI
                  </button>
                </div>

                {/* AI Response Card */}
                {aiResponse && (
                  <div className="mb-6 p-4 rounded-lg bg-gradient-to-br from-purple-900/30 to-slate-900 border border-neon-purple/30 animate-in fade-in slide-in-from-top-2">
                    <h4 className="flex items-center gap-2 text-neon-cyan font-bold text-sm mb-2">
                      <Sparkles size={14} /> AI Generated Answer
                    </h4>
                    <p className="text-slate-300 text-sm leading-relaxed">{aiResponse}</p>
                  </div>
                )}

                {/* FAQ List */}
                <div className="space-y-4">
                    {filteredFaqs.length > 0 ? (
                      filteredFaqs.map((faq, idx) => (
                        <div key={idx} className="border border-slate-800 rounded-lg bg-slate-900/50 overflow-hidden">
                            <button
                                onClick={() => toggleFaq(idx)}
                                className="w-full flex justify-between items-center p-4 text-left focus:outline-none hover:bg-slate-800/50 transition-colors"
                            >
                                <span className="text-slate-200 font-medium font-sans pr-4">{faq.question}</span>
                                {openFaq === idx ? <ChevronUp className="text-neon-purple min-w-[20px]" size={20} /> : <ChevronDown className="text-slate-500 min-w-[20px]" size={20} />}
                            </button>
                            <div 
                                className={`px-4 text-slate-400 text-sm transition-all duration-300 overflow-hidden ${
                                    openFaq === idx ? 'max-h-40 pb-4 opacity-100' : 'max-h-0 opacity-0'
                                }`}
                            >
                                {faq.answer}
                            </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-8 text-slate-500">
                        <p>No static FAQs found for "{searchQuery}".</p>
                        <button onClick={askAiAssistant} className="text-neon-purple hover:underline mt-2 text-sm">
                          Try asking the AI Assistant &rarr;
                        </button>
                      </div>
                    )}
                </div>
            </div>
        </div>
      </div>
    </section>
  );
};

export default UsageGuide;