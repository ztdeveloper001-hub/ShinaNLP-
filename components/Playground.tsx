import React, { useState, useEffect, useRef } from 'react';
import { Play, Loader2, Terminal, Copy, RefreshCw, History, Trash2, Command, Eye, Code, FileCode, Database, BookOpen, Volume2, Cpu, X, Eraser, Sparkles } from 'lucide-react';
import { GoogleGenAI, Modality } from "@google/genai";
import { NLPTask } from '../types';
import { useToast } from './ToastProvider';
import { SHINA_KNOWLEDGE_BASE, SHINA_ALPHABET } from '../data/shinaData';
import { database } from '../services/database';

interface HistoryItem {
  id: number;
  timestamp: string;
  task: NLPTask;
  input: string;
  output: string;
  dialect: string;
  model: string;
}

const DIALECTS = ['gilgiti', 'kohistani', 'dras', 'gurez'];
const MODELS = [
    { id: 'gemini-2.5-flash', name: 'Gemini 2.5 Flash', label: 'Balanced' },
    { id: 'gemini-2.0-flash-lite-preview-02-05', name: 'Gemini 2.0 Flash Lite', label: 'Speed' },
];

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

// --- ADVANCED PYTHON BACKEND LOGIC (REFACTORED) ---
const generatePythonCode = (staticData: any, alphabetData: any, userDbData: any) => `
import json
import re
import math
from collections import Counter, defaultdict
from js import askGemini

# 1. LOAD DATASETS SAFE LOADER
def safe_load_json(json_str):
    try:
        return json.loads(json_str)
    except Exception as e:
        print(f"JSON Load Error: {e}")
        return []

STATIC_DATA = safe_load_json('''${JSON.stringify(staticData)}''')
ALPHABET_DATA = safe_load_json('''${JSON.stringify(alphabetData)}''')
USER_DB_DATA = safe_load_json('''${JSON.stringify(userDbData)}''')

class OptimizedVectorStore:
    """
    An optimized Inverted Index implementation for faster retrieval 
    on the client side (Pyodide). Uses TF-IDF concepts.
    """
    def __init__(self):
        self.documents = []
        self.inverted_index = defaultdict(list) # term -> list of (doc_id, tf)
        self.doc_norms = {}
        self.num_docs = 0

    def tokenize(self, text):
        # Robust tokenization for mixed English/Urdu scripts
        return re.findall(r'[\\w\\u0600-\\u06FF]+', text.lower())

    def add_documents(self, docs):
        start_id = self.num_docs
        for i, doc in enumerate(docs):
            doc_id = start_id + i
            self.documents.append(doc)
            
            # Index all relevant fields for rich retrieval
            content = f"{doc.get('english', '')} {doc.get('shina', '')} {doc.get('urdu_shina', '')} {doc.get('context', '')}"
            tokens = self.tokenize(content)
            term_counts = Counter(tokens)
            
            norm_sq = 0
            for term, count in term_counts.items():
                self.inverted_index[term].append((doc_id, count))
                norm_sq += count ** 2
            
            self.doc_norms[doc_id] = math.sqrt(norm_sq)
        
        self.num_docs += len(docs)

    def search(self, query, top_k=5):
        tokens = self.tokenize(query)
        query_counts = Counter(tokens)
        
        if not query_counts:
            return []
            
        scores = defaultdict(float)
        query_norm = math.sqrt(sum(c**2 for c in query_counts.values()))
        
        # Sparse traversal via inverted index (O(query_terms * avg_posting_list))
        for term, q_tf in query_counts.items():
            if term in self.inverted_index:
                for doc_id, d_tf in self.inverted_index[term]:
                    scores[doc_id] += q_tf * d_tf

        results = []
        for doc_id, dot_prod in scores.items():
            denom = self.doc_norms.get(doc_id, 0) * query_norm
            if denom > 0:
                similarity = dot_prod / denom
                if similarity > 0.05: # Relevance threshold
                    results.append((similarity, self.documents[doc_id]))
        
        results.sort(key=lambda x: x[0], reverse=True)
        return [r[1] for r in results[:top_k]]

class ShinaNLPBackend:
    def __init__(self):
        self.version = "2.1.0-optimized"
        self.knowledge_base = STATIC_DATA + USER_DB_DATA
        self.alphabet = ALPHABET_DATA
        
        # Initialize Memory with Optimized Store
        self.memory = OptimizedVectorStore()
        self.memory.add_documents(self.knowledge_base)
        
    def log(self, msg):
        print(f"[ShinaNLP-Core v{self.version}]: {msg}")

    def tokenize(self, text, dialect):
        # Display-purpose tokenizer
        tokens = re.findall(r'[\\w\\u0600-\\u06FF]+', text)
        return json.dumps(tokens)

    async def process_advanced(self, text, task, dialect, model_name):
        self.log(f"Processing Task: {task} | Dialect: {dialect} | Model: {model_name}")
        
        # 1. RAG: Retrieve relevant context
        relevant_docs = self.memory.search(text, top_k=5)
        self.log(f"RAG Retrieval: Found {len(relevant_docs)} context matches.")
        
        # 2. Context Construction
        context_block = json.dumps(relevant_docs, ensure_ascii=False)
        alphabet_block = json.dumps(self.alphabet, ensure_ascii=False)
        
        # 3. Dynamic Prompt Construction
        system_instruction = f"""
        You are ShinaNLP, an advanced AI linguistic engine for the Shina language.
        
        [KNOWLEDGE CONTEXT]
        Use these retrieved examples as the GROUND TRUTH for vocabulary, grammar, and script:
        {context_block}
        
        [ALPHABET MAPPING]
        Use strictly these characters for Roman/Urdu Shina mapping:
        {alphabet_block}
        
        [TASK: {task.upper()}]
        Dialect: {dialect}
        Input Text: "{text}"
        """
        
        output_format = ""
        if task == 'pos-tagging':
            output_format = "Return a valid JSON list of objects with keys: 'token', 'tag' (UPOS format), 'confidence' (0.0-1.0)."
        elif task == 'sentiment':
            output_format = "Return a valid JSON object with keys: 'score' (-1.0 to 1.0), 'label' (positive/negative/neutral), 'reasoning'."
        elif task == 'translation':
            output_format = "Return a valid JSON object with keys: 'original', 'translation', 'notes', 'detected_script' (Roman/Urdu)."
        else:
            output_format = "Return a valid JSON object describing the analysis."

        prompt = f"{system_instruction}\\n\\n{output_format}\\n\\nEnsure the response is STRICTLY valid JSON."

        # 4. Neural Inference
        try:
            # Pass model_name to JS bridge
            result = await askGemini(prompt, model_name)
            # Robust JSON extraction
            try:
                parsed = json.loads(result)
                return result
            except:
                # Fallback extraction if model wraps in code blocks
                match = re.search(r'\`\`\`json\\n(.*?)\\n\`\`\`', result, re.DOTALL)
                if match:
                    return match.group(1)
                match_simple = re.search(r'\{.*\}', result, re.DOTALL)
                if match_simple:
                    return match_simple.group(0)
                return result
        except Exception as e:
            return json.dumps({"error": str(e)})

# Initialize Backend
backend = ShinaNLPBackend()
print(f"Backend initialized. Index size: {backend.memory.num_docs} documents.")
`;

const Playground = () => {
  const { showToast } = useToast();
  
  // State
  const [input, setInput] = useState('Tu jack baje aale?');
  const [output, setOutput] = useState<string>('// Result will appear here...');
  const [task, setTask] = useState<NLPTask>('translation');
  const [dialect, setDialect] = useState('gilgiti');
  const [model, setModel] = useState(MODELS[0].id);
  const [loading, setLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [activeTab, setActiveTab] = useState<'editor' | 'history' | 'code'>('editor');
  const [viewMode, setViewMode] = useState<'raw' | 'visual' | 'alphabet'>('visual');
  const [pythonReady, setPythonReady] = useState(false);
  const [dbCount, setDbCount] = useState(0);
  const [fetchedCount, setFetchedCount] = useState(0);
  const [isSpeakingOutput, setIsSpeakingOutput] = useState(false);
  
  // Alphabet Audio State
  const [playingIndex, setPlayingIndex] = useState<number | null>(null);
  
  const pyodideRef = useRef<any>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Initialize Pyodide with DB Data
  useEffect(() => {
    const initPython = async () => {
      try {
        if (!window.loadPyodide) {
           console.warn("Pyodide script not loaded yet.");
           return;
        }

        // 1. Fetch User Data from DB
        const userTrainingData = await database.getTrainingDataset();
        setDbCount(userTrainingData.length);
        
        const pyodide = await window.loadPyodide();
        pyodideRef.current = pyodide;
        
        // Expose Gemini bridge to Python
        window.askGemini = async (prompt: string, modelName: string) => {
             if (!process.env.API_KEY) throw new Error("API Key missing");
             const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
             const response = await ai.models.generateContent({
                model: modelName || 'gemini-2.5-flash',
                contents: prompt,
                config: { responseMimeType: "application/json" }
             });
             return response.text || "{}";
        };

        // 2. Generate Code with Data Injected
        const bootstrapCode = generatePythonCode(SHINA_KNOWLEDGE_BASE, SHINA_ALPHABET, userTrainingData);

        // Run bootstrap
        await pyodide.runPythonAsync(bootstrapCode);
        setPythonReady(true);
        showToast(`Engine trained on ${userTrainingData.length + SHINA_KNOWLEDGE_BASE.length} records`, 'success');
      } catch (err) {
        console.error("Pyodide Init Failed", err);
        showToast("Failed to load Python Kernel", 'error');
      }
    };
    
    // Small delay to ensure script tag is processed
    const t = setTimeout(initPython, 1000);
    return () => clearTimeout(t);
  }, []);

  // Handle Keyboard Shortcut (Ctrl/Cmd + Enter)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        if (!loading) runAnalysis();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [input, task, loading, dialect, pythonReady, model]);

  const extractJSON = (text: string) => {
    try {
      return JSON.parse(text);
    } catch (e) {
      return null;
    }
  };

  const handleFetchData = async () => {
    if (!pythonReady) {
        showToast("Engine not ready yet.", 'info');
        return;
    }
    setIsFetching(true);
    
    // Simulate API call to fetch more Shina data
    await new Promise(r => setTimeout(r, 1200));
    
    const newData = [
        { english: "Sun", shina: "Soori", urdu_shina: "سوری" },
        { english: "Moon", shina: "Yoon", urdu_shina: "یون" },
        { english: "Star", shina: "Taru", urdu_shina: "تارو" },
        { english: "Sky", shina: "Agai", urdu_shina: "آگائی" },
        { english: "River", shina: "Sin", urdu_shina: "سین" },
        { english: "Mountain", shina: "Koj", urdu_shina: "کورج" },
        { english: "Flower", shina: "Goon", urdu_shina: "گون" },
        { english: "Water", shina: "Wei", urdu_shina: "وئی" }
    ];
    
    try {
        const jsonStr = JSON.stringify(newData);
        // Inject into running Python environment
        await pyodideRef.current.runPythonAsync(`
            new_docs = json.loads('${jsonStr}')
            backend.memory.add_documents(new_docs)
            backend.knowledge_base.extend(new_docs)
            print(f"Added {len(new_docs)} new records dynamically.")
        `);
        
        setFetchedCount(prev => prev + newData.length);
        showToast(`Fetched & indexed ${newData.length} new records`, 'success');
    } catch (e) {
        console.error(e);
        showToast("Failed to ingest data into kernel", 'error');
    } finally {
        setIsFetching(false);
    }
  };

  const runAnalysis = async () => {
    if (!input.trim()) {
      showToast("Please enter some text to analyze.", 'info');
      return;
    }
    if (!pythonReady) {
      showToast("Python backend is still booting...", 'info');
      return;
    }

    setLoading(true);
    setActiveTab('editor');
    
    try {
      let resultString = "";

      if (task === 'tokenization') {
         // Run purely in Python
         const code = `backend.tokenize("${input}", "${dialect}")`;
         resultString = await pyodideRef.current.runPythonAsync(code);
      } else {
         // Run hybrid Python -> AI
         // Pass 'model' to Python
         const code = `await backend.process_advanced("${input}", "${task}", "${dialect}", "${model}")`;
         resultString = await pyodideRef.current.runPythonAsync(code);
      }

      const json = extractJSON(resultString);
      const formattedOutput = json ? JSON.stringify(json, null, 2) : resultString;
      
      setOutput(formattedOutput);
      showToast("Processed via Neural Engine", 'success');

      // Add to history
      setHistory(prev => [{
        id: Date.now(),
        timestamp: new Date().toLocaleTimeString(),
        task,
        input,
        output: formattedOutput,
        dialect,
        model: MODELS.find(m => m.id === model)?.name || model
      }, ...prev].slice(0, 50)); // Keep last 50

    } catch (error: any) {
      console.error(error);
      const errorMessage = "Backend Error: " + error.message;
      setOutput(`// ${errorMessage}`);
      showToast("Analysis failed", 'error');
    } finally {
      setLoading(false);
    }
  };

  const deleteHistoryItem = (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    setHistory(prev => prev.filter(item => item.id !== id));
  };

  const loadHistoryItem = (item: HistoryItem) => {
    setInput(item.input);
    setTask(item.task);
    setDialect(item.dialect);
    setOutput(item.output);
    setActiveTab('editor');
    showToast("Loaded from history.", 'info');
  };

  const copyOutput = () => {
    navigator.clipboard.writeText(output);
    showToast("Output copied to clipboard.", 'success');
  };

  const speakText = async (text: string) => {
    try {
        if (!process.env.API_KEY) throw new Error("API Key missing");

        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash-preview-tts",
            contents: [{ parts: [{ text }] }],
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
            
            return new Promise((resolve) => {
                source.onended = resolve;
            });
        }
    } catch (error) {
        console.error(error);
        showToast("TTS Failed", "error");
    }
  };

  const playPhoneme = async (index: number, letter: typeof SHINA_ALPHABET[0]) => {
    if (playingIndex !== null) return;
    setPlayingIndex(index);
    await speakText(`Pronounce the Shina letter ${letter.urdu}`);
    setPlayingIndex(null);
  };

  const handleSpeakOutput = async () => {
      if (isSpeakingOutput) return;
      setIsSpeakingOutput(true);
      
      const data = extractJSON(output);
      let textToSpeak = "";

      // Determine smart text to speak
      if (data) {
          if (task === 'translation' && data.translation) {
              textToSpeak = data.translation;
          } else if (task === 'sentiment' && data.label) {
              textToSpeak = `Sentiment is ${data.label}. ${data.reasoning || ''}`;
          } else if (task === 'pos-tagging' && Array.isArray(data)) {
              textToSpeak = `Analyzed ${data.length} tokens.`;
          } else {
              textToSpeak = "Here is the result.";
          }
      } else {
          textToSpeak = output.substring(0, 200); // Limit length
      }

      await speakText(textToSpeak);
      setIsSpeakingOutput(false);
  };

  const renderAlphabet = () => {
    return (
        <div className="p-8">
            <h3 className="text-white font-bold mb-4 flex items-center gap-2">
                <BookOpen className="text-neon-purple" size={20} />
                Shina Alphabet Reference
            </h3>
            <p className="text-slate-400 text-sm mb-6">
                Click any character to hear its pronunciation using Gemini 2.5 TTS.
            </p>
            <div className="grid grid-cols-5 sm:grid-cols-6 md:grid-cols-8 gap-3">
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
                        <span className="text-xl font-sans mb-1">{char.urdu}</span>
                        <span className="text-[9px] font-mono opacity-60 group-hover:opacity-100 group-hover:text-neon-cyan">{char.roman}</span>
                        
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
                    </button>
                ))}
            </div>
        </div>
    );
  };

  // --- Visualizer Component ---
  const renderVisualizer = () => {
    const data = extractJSON(output);
    if (!data) return <div className="text-slate-500 italic p-4 text-center">Raw text output only. Switch to JSON view.</div>;

    // --- POS TAGGING VISUALIZATION ---
    if (task === 'pos-tagging' && Array.isArray(data)) {
        return (
            <div className="flex flex-col items-center justify-center p-8 min-h-[300px]">
                <div className="flex flex-wrap justify-center gap-8">
                    {data.map((item: any, idx: number) => {
                         // Determine color based on tag
                        const isNoun = ['NOUN', 'PROPN', 'PRON'].includes(item.tag);
                        const isVerb = ['VERB', 'AUX'].includes(item.tag);
                        const isAdj = ['ADJ', 'ADV'].includes(item.tag);
                        
                        const colorClass = isNoun ? 'text-blue-400 border-blue-500/50 shadow-blue-500/20' : 
                                          isVerb ? 'text-green-400 border-green-500/50 shadow-green-500/20' :
                                          isAdj ? 'text-purple-400 border-purple-500/50 shadow-purple-500/20' :
                                          'text-slate-300 border-slate-600 shadow-slate-500/10';
                        
                        const bgClass = isNoun ? 'bg-blue-900/20' : isVerb ? 'bg-green-900/20' : isAdj ? 'bg-purple-900/20' : 'bg-slate-800/50';

                        return (
                            <div key={idx} className="relative group flex flex-col items-center">
                                {/* Connector Line (Visual only) */}
                                {idx < data.length - 1 && (
                                    <div className="absolute top-1/2 -right-8 w-8 h-[1px] bg-slate-800"></div>
                                )}
                                
                                {/* Token Node */}
                                <div className={`relative z-10 w-24 h-24 rounded-full flex flex-col items-center justify-center border-2 ${colorClass} ${bgClass} shadow-[0_0_15px_rgba(0,0,0,0)] transition-all duration-300 hover:scale-110`}>
                                    <span className="font-bold text-lg mb-1">{item.token}</span>
                                    <span className="text-[10px] font-mono opacity-70 px-2 py-0.5 rounded bg-black/40">{item.tag}</span>
                                </div>
                                
                                {/* Confidence Bar below */}
                                {item.confidence && (
                                    <div className="mt-3 w-16 h-1 bg-slate-800 rounded-full overflow-hidden">
                                        <div 
                                            className="h-full bg-current transition-all duration-1000" 
                                            style={{ width: `${item.confidence * 100}%`, color: 'inherit' }} // Use text color via current
                                        ></div>
                                    </div>
                                )}
                            </div>
                        )
                    })}
                </div>
                <div className="mt-12 text-xs text-slate-500 font-mono border-t border-slate-800 pt-4">
                    SENTENCE STRUCTURE ANALYSIS
                </div>
            </div>
        );
    }

    // --- SENTIMENT VISUALIZATION ---
    if (task === 'sentiment' && data.score !== undefined) {
        const percentage = Math.round(data.score * 100);
        const radius = 80;
        const circumference = 2 * Math.PI * radius;
        const strokeDashoffset = circumference - (percentage / 100) * circumference;
        
        const color = data.label === 'positive' ? '#4ade80' : data.label === 'negative' ? '#f87171' : '#60a5fa'; // green-400, red-400, blue-400
        
        return (
            <div className="p-8 flex flex-col items-center justify-center min-h-[350px]">
                 <div className="relative w-64 h-64 flex items-center justify-center">
                     {/* SVG Gauge */}
                     <svg className="transform -rotate-90 w-full h-full">
                        <circle
                            cx="128"
                            cy="128"
                            r={radius}
                            stroke="#1e293b"
                            strokeWidth="12"
                            fill="transparent"
                        />
                        <circle
                            cx="128"
                            cy="128"
                            r={radius}
                            stroke={color}
                            strokeWidth="12"
                            fill="transparent"
                            strokeDasharray={circumference}
                            strokeDashoffset={strokeDashoffset}
                            strokeLinecap="round"
                            className="transition-all duration-1000 ease-out"
                        />
                     </svg>
                     <div className="absolute inset-0 flex flex-col items-center justify-center">
                         <span className="text-5xl font-display font-bold text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.3)]">
                             {percentage}%
                         </span>
                         <span className={`text-lg font-bold uppercase tracking-widest mt-2`} style={{ color }}>
                             {data.label}
                         </span>
                     </div>
                 </div>
                 
                 <div className="mt-8 p-4 bg-slate-900/50 border border-slate-800 rounded-lg max-w-md text-center">
                     <div className="text-xs text-slate-500 uppercase mb-2 font-bold tracking-wider">AI Reasoning</div>
                     <p className="text-slate-300 text-sm italic">"{data.reasoning || 'No reasoning provided.'}"</p>
                 </div>
            </div>
        );
    }
    
    // --- TOKENIZATION VISUALIZATION ---
    if (task === 'tokenization' && Array.isArray(data)) {
         return (
            <div className="p-8">
                <div className="flex flex-wrap gap-3 justify-center">
                    {data.map((token: string, idx: number) => (
                        <div key={idx} className="group relative">
                            <div className="absolute -top-3 left-1/2 -translate-x-1/2 text-[9px] text-slate-600 font-mono opacity-0 group-hover:opacity-100 transition-opacity">
                                idx:{idx}
                            </div>
                            <span className="px-4 py-3 bg-slate-900 border border-slate-700 hover:border-neon-cyan/50 text-neon-cyan font-mono text-lg rounded-lg shadow-lg hover:shadow-[0_0_15px_rgba(10,255,240,0.2)] transition-all cursor-default block">
                                {token}
                            </span>
                        </div>
                    ))}
                </div>
                <div className="mt-8 flex justify-center gap-8 text-xs text-slate-500 font-mono">
                     <div>Tokens: <span className="text-white">{data.length}</span></div>
                     <div>Unique: <span className="text-white">{new Set(data).size}</span></div>
                </div>
            </div>
        )
    }

    // --- TRANSLATION VISUALIZATION ---
    if (task === 'translation') {
        return (
             <div className="p-8 flex flex-col gap-6 relative min-h-[300px] justify-center">
                 {/* Connecting Line BG */}
                 <div className="absolute left-[28px] top-20 bottom-20 w-0.5 bg-gradient-to-b from-slate-700 via-neon-blue to-neon-cyan opacity-30 md:hidden"></div>
                 
                 <div className="grid md:grid-cols-2 gap-8 items-center">
                     {/* Source Card */}
                     <div className="relative group">
                         <div className="absolute -inset-0.5 bg-gradient-to-r from-slate-700 to-slate-800 rounded-xl blur opacity-30 group-hover:opacity-60 transition duration-500"></div>
                         <div className="relative bg-slate-900 p-6 rounded-xl border border-slate-800">
                             <div className="flex justify-between items-center mb-4">
                                 <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Source (Auto)</span>
                                 <div className="h-2 w-2 rounded-full bg-slate-500"></div>
                             </div>
                             <div className="text-xl text-white font-serif leading-relaxed">
                                 {data.original || input}
                             </div>
                         </div>
                     </div>

                     {/* Arrow Desktop */}
                     <div className="hidden md:flex justify-center text-neon-blue animate-pulse">
                         <svg width="40" height="24" viewBox="0 0 40 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                             <path d="M0 12H38M38 12L28 2M38 12L28 22" stroke="currentColor" strokeWidth="2"/>
                         </svg>
                     </div>

                     {/* Target Card */}
                     <div className="relative group">
                         <div className="absolute -inset-0.5 bg-gradient-to-r from-neon-blue to-neon-purple rounded-xl blur opacity-30 group-hover:opacity-70 transition duration-500 animate-pulse-slow"></div>
                         <div className="relative bg-slate-900 p-6 rounded-xl border border-slate-800">
                             <div className="flex justify-between items-center mb-4">
                                 <span className="text-xs font-bold text-neon-blue uppercase tracking-wider">Target (Shina)</span>
                                 <div className="h-2 w-2 rounded-full bg-neon-cyan shadow-[0_0_10px_#0afff0]"></div>
                             </div>
                             <div className="text-2xl text-neon-cyan font-medium leading-relaxed" dir="auto">
                                 {data.translation}
                             </div>
                         </div>
                     </div>
                 </div>

                 {data.notes && (
                     <div className="mt-4 flex items-start gap-3 p-4 bg-blue-900/10 border border-blue-500/20 rounded-lg">
                         <div className="mt-1">
                             <div className="w-4 h-4 rounded-full border border-blue-400 flex items-center justify-center text-[10px] text-blue-400 font-bold">i</div>
                         </div>
                         <p className="text-sm text-blue-200/80 italic">{data.notes}</p>
                     </div>
                 )}
             </div>
        )
    }

    return <pre className="p-4 text-xs text-slate-400 overflow-auto">{JSON.stringify(data, null, 2)}</pre>;
  };

  return (
    <section className="py-20 bg-slate-950 border-y border-slate-900 relative">
       {/* Background Glow */}
       <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[400px] bg-neon-purple/5 blur-[100px] rounded-full pointer-events-none"></div>

      <div className="max-w-screen-xl mx-auto px-4 relative z-10">
        <div className="text-center mb-12">
          <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-mono mb-4 transition-all ${pythonReady ? 'bg-green-500/10 border-green-500/30 text-green-400' : 'bg-yellow-500/10 border-yellow-500/30 text-yellow-400 animate-pulse'}`}>
             <Terminal size={12} />
             <span>{pythonReady ? 'NEURAL ENGINE: ACTIVE' : 'INITIALIZING TRAINING DATA...'}</span>
          </div>
          <h2 className="text-3xl md:text-4xl font-display font-bold text-white mb-4">
            Interactive <span className="text-neon-cyan">Playground</span>
          </h2>
          <p className="text-slate-400 mb-6">
            Advanced NLP engine trained on 
            <span className="text-neon-purple font-bold mx-1">{SHINA_KNOWLEDGE_BASE.length + dbCount + fetchedCount}</span> 
            records (Static + User Contributions + Live Fetch).
          </p>
          
          <button
            onClick={handleFetchData}
            disabled={isFetching || !pythonReady}
            className="inline-flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-xs font-bold uppercase tracking-wider text-neon-cyan hover:text-white transition-all hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 shadow-[0_0_15px_rgba(0,0,0,0.5)]"
          >
            {isFetching ? <Loader2 className="animate-spin" size={14} /> : <Database size={14} />}
            {isFetching ? 'Fetching...' : 'Fetch Shina Data'}
          </button>
        </div>

        <div className="grid lg:grid-cols-2 gap-6 h-[600px] lg:h-[500px]">
            {/* Input Panel */}
            <div className="flex flex-col rounded-xl overflow-hidden border border-slate-700 bg-slate-900/80 shadow-2xl">
                {/* Panel Header */}
                <div className="flex flex-wrap items-center justify-between px-4 py-2 bg-slate-950 border-b border-slate-800 gap-2">
                    <div className="flex space-x-1">
                        <button 
                            onClick={() => setActiveTab('editor')}
                            className={`px-3 py-1.5 text-xs font-medium rounded-t-lg transition-colors ${activeTab === 'editor' ? 'bg-slate-800 text-neon-blue' : 'text-slate-500 hover:text-slate-300'}`}
                        >
                            Editor
                        </button>
                        <button 
                            onClick={() => setActiveTab('history')}
                            className={`px-3 py-1.5 text-xs font-medium rounded-t-lg transition-colors ${activeTab === 'history' ? 'bg-slate-800 text-neon-blue' : 'text-slate-500 hover:text-slate-300'}`}
                        >
                            History
                        </button>
                        <button 
                            onClick={() => setActiveTab('code')}
                            className={`px-3 py-1.5 text-xs font-medium rounded-t-lg transition-colors ${activeTab === 'code' ? 'bg-slate-800 text-neon-blue' : 'text-slate-500 hover:text-slate-300'}`}
                        >
                            Backend Code
                        </button>
                    </div>
                    {activeTab === 'editor' && (
                        <div className="flex gap-2 items-center">
                            {/* Model Switcher */}
                             <div className="relative group/model">
                                <Cpu size={14} className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
                                <select 
                                    value={model}
                                    onChange={(e) => setModel(e.target.value)}
                                    className="bg-slate-900 border border-slate-700 text-xs text-slate-300 rounded pl-7 pr-2 py-1 outline-none focus:border-neon-purple appearance-none cursor-pointer hover:bg-slate-800 min-w-[120px]"
                                >
                                    {MODELS.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}
                                </select>
                             </div>

                             <select 
                                value={dialect}
                                onChange={(e) => setDialect(e.target.value)}
                                className="bg-slate-900 border border-slate-700 text-xs text-slate-300 rounded px-2 py-1 outline-none focus:border-neon-purple capitalize"
                            >
                                {DIALECTS.map(d => <option key={d} value={d}>{d}</option>)}
                            </select>
                            <select 
                                value={task}
                                onChange={(e) => setTask(e.target.value as NLPTask)}
                                className="bg-slate-900 border border-slate-700 text-xs text-slate-300 rounded px-2 py-1 outline-none focus:border-neon-blue"
                            >
                                <option value="translation">Translation</option>
                                <option value="tokenization">Tokenization</option>
                                <option value="pos-tagging">POS Tagging</option>
                                <option value="sentiment">Sentiment</option>
                            </select>
                        </div>
                    )}
                </div>

                {/* Panel Content */}
                <div className="flex-1 relative bg-slate-900/50 flex flex-col">
                    {activeTab === 'editor' && (
                        <>
                            <textarea 
                                ref={inputRef}
                                value={input}
                                onChange={(e) => setInput(e.target.value)}
                                className="w-full flex-1 bg-transparent text-slate-200 font-mono text-sm p-4 resize-none focus:outline-none placeholder-slate-600 focus:bg-slate-900/20 transition-colors"
                                placeholder="Enter Shina text here (e.g., 'Tut jeek bigun?')"
                                spellCheck={false}
                            />
                            {/* Input Footer: Char Count & Clear */}
                            <div className="px-4 py-2 flex justify-between items-center border-t border-slate-800/50">
                                <button 
                                    onClick={() => { setInput(''); inputRef.current?.focus(); }}
                                    className="text-[10px] text-slate-500 hover:text-red-400 flex items-center gap-1 transition-colors"
                                    title="Clear Input"
                                >
                                    <Eraser size={12} /> Clear
                                </button>
                                <span className={`text-[10px] font-mono ${input.length > 500 ? 'text-yellow-500' : 'text-slate-600'}`}>
                                    {input.length} / 1000 chars
                                </span>
                            </div>
                        </>
                    )}
                    
                    {activeTab === 'history' && (
                        <div className="h-full overflow-y-auto custom-scrollbar p-2 space-y-2">
                            {history.length === 0 ? (
                                <div className="h-full flex flex-col items-center justify-center text-slate-500">
                                    <History size={32} className="mb-2 opacity-50"/>
                                    <p className="text-xs">No history yet. Run a query!</p>
                                </div>
                            ) : (
                                history.map(item => (
                                    <div 
                                        key={item.id}
                                        onClick={() => loadHistoryItem(item)}
                                        className="p-3 rounded-lg bg-slate-800/40 border border-slate-800 hover:border-neon-blue/40 hover:bg-slate-800 cursor-pointer group transition-all relative"
                                    >
                                        <div className="flex justify-between items-start mb-1.5">
                                            <div className="flex flex-col">
                                                <span className="text-[10px] uppercase font-bold text-neon-purple tracking-wider flex items-center gap-1">
                                                    {item.task} 
                                                    <span className="text-slate-600 mx-1">•</span> 
                                                    <span className="text-slate-400 font-normal capitalize">{item.dialect}</span>
                                                </span>
                                                <span className="text-[9px] text-slate-600 mt-0.5">Model: {item.model}</span>
                                            </div>
                                            <span className="text-[9px] text-slate-500 font-mono">{item.timestamp}</span>
                                        </div>
                                        <p className="text-xs text-slate-300 truncate font-mono pr-6">{item.input}</p>
                                        
                                        <button 
                                            onClick={(e) => deleteHistoryItem(e, item.id)}
                                            className="absolute right-2 bottom-2 p-1.5 text-slate-600 hover:text-red-400 hover:bg-red-900/10 rounded-full opacity-0 group-hover:opacity-100 transition-all"
                                            title="Delete Item"
                                        >
                                            <Trash2 size={12} />
                                        </button>
                                    </div>
                                ))
                            )}
                        </div>
                    )}

                    {activeTab === 'code' && (
                        <div className="h-full overflow-auto custom-scrollbar bg-slate-950 p-4">
                            <div className="flex items-center gap-2 mb-2 text-slate-500">
                                <FileCode size={14} />
                                <span className="text-xs font-mono">backend/shinaNLP.py</span>
                            </div>
                            <div className="text-xs text-slate-600 mb-2 border-b border-slate-800 pb-2">
                                * This code is running live in your browser (WebAssembly).
                                It connects to the local database and uses Cosine Similarity (TF-IDF) 
                                to retrieve context for the Neural Engine.
                            </div>
                            <pre className="text-xs text-green-400 font-mono whitespace-pre-wrap">
                                {generatePythonCode([], [], []).substring(0, 1000)}... 
                                (Full source loaded in memory)
                            </pre>
                        </div>
                    )}
                </div>

                {/* Panel Footer */}
                <div className="p-4 bg-slate-950/50 border-t border-slate-800 flex justify-between items-center">
                    <div className="text-[10px] text-slate-500 flex items-center gap-1 hidden sm:flex">
                        <Command size={10} /> + Enter to run
                    </div>
                    <button 
                        onClick={runAnalysis}
                        disabled={loading || !pythonReady}
                        className="flex items-center gap-2 px-5 py-2 bg-gradient-to-r from-neon-blue to-blue-600 hover:from-neon-cyan hover:to-blue-500 text-white text-sm font-bold rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_0_15px_rgba(0,243,255,0.3)] ml-auto hover:scale-105 active:scale-95"
                    >
                        {loading ? <Loader2 className="animate-spin" size={16} /> : <Play size={16} />}
                        Run Engine
                    </button>
                </div>
            </div>

            {/* Output Panel */}
            <div className="flex flex-col rounded-xl overflow-hidden border border-slate-700 bg-slate-950 shadow-2xl relative group">
                <div className="flex items-center justify-between px-4 py-3 bg-black border-b border-slate-800">
                     <div className="flex space-x-2">
                        <button 
                            onClick={() => setViewMode('visual')}
                            className={`flex items-center gap-1 text-[10px] font-bold uppercase transition-colors ${viewMode === 'visual' ? 'text-neon-purple' : 'text-slate-500 hover:text-slate-300'}`}
                        >
                            <Eye size={12} /> Visual
                        </button>
                        <button 
                            onClick={() => setViewMode('raw')}
                            className={`flex items-center gap-1 text-[10px] font-bold uppercase transition-colors ${viewMode === 'raw' ? 'text-neon-purple' : 'text-slate-500 hover:text-slate-300'}`}
                        >
                            <Code size={12} /> JSON
                        </button>
                        <button 
                            onClick={() => setViewMode('alphabet')}
                            className={`flex items-center gap-1 text-[10px] font-bold uppercase transition-colors ${viewMode === 'alphabet' ? 'text-neon-purple' : 'text-slate-500 hover:text-slate-300'}`}
                        >
                            <BookOpen size={12} /> Alphabet
                        </button>
                    </div>
                    
                    <div className="flex items-center gap-2">
                         <button 
                            onClick={handleSpeakOutput}
                            disabled={isSpeakingOutput || loading || output.startsWith('//')}
                            className={`text-slate-600 transition-colors p-1 rounded hover:bg-slate-900 ${isSpeakingOutput ? 'text-neon-cyan animate-pulse' : 'hover:text-neon-cyan'}`}
                            title="Speak Output"
                        >
                            {isSpeakingOutput ? <Volume2 size={14} className="animate-bounce" /> : <Volume2 size={14} />}
                        </button>
                        <button 
                            onClick={copyOutput}
                            className="text-slate-600 hover:text-white transition-colors p-1 rounded hover:bg-slate-900"
                            title="Copy Output"
                        >
                            <Copy size={14} />
                        </button>
                    </div>
                </div>
                <div className="flex-1 overflow-auto p-0 custom-scrollbar bg-black/50 relative">
                    {loading ? (
                        <div className="h-full flex flex-col items-center justify-center text-slate-500 gap-3">
                            <div className="relative">
                                <div className="w-12 h-12 rounded-full border-2 border-slate-800 border-t-neon-blue animate-spin"></div>
                                <Sparkles className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-neon-purple animate-pulse" size={16}/>
                            </div>
                            <span className="text-xs font-mono animate-pulse tracking-widest mt-2">PROCESSING...</span>
                        </div>
                    ) : (
                        viewMode === 'alphabet' ? renderAlphabet() : 
                        viewMode === 'visual' ? renderVisualizer() : (
                            <pre className="text-sm font-mono text-green-400 whitespace-pre-wrap break-all p-4">
                                <code>{output}</code>
                            </pre>
                        )
                    )}
                </div>
                
                {/* Decoration */}
                <div className="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-neon-blue via-neon-purple to-transparent opacity-50"></div>
            </div>
        </div>
      </div>
    </section>
  );
};

export default Playground;