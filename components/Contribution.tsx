import React, { useState, useRef, useEffect } from 'react';
import { UploadCloud, FileText, Mic, Send, X, CheckCircle2, Loader2, Database, Clock, ShieldCheck, Languages, Play, Square, Download, Filter, Wand2, FileJson, FileType, BarChart3, ListPlus, Music, Pause, RefreshCw, Smile, Meh, Frown, BookOpen, Keyboard, Volume2, Settings2, Sliders } from 'lucide-react';
import { useToast } from './ToastProvider';
import { database } from '../services/database';
import { ContributionRecord } from '../types';
import { GoogleGenAI, Modality } from "@google/genai";
import { SHINA_KNOWLEDGE_BASE, SHINA_ALPHABET } from '../data/shinaData';
import VirtualKeyboard from './VirtualKeyboard';

// Sample sentences for translation tasks
const TRANSLATION_PROMPTS = [
  "How are you today?",
  "The weather is very cold in Gilgit.",
  "I am going to the market to buy apples.",
  "What is your name?",
  "The mountains are beautiful in winter."
];

const TRANSLATION_CONTEXTS = [
  "General Conversation",
  "Formal/Respectful",
  "Poetry/Song",
  "Proverb/Idiom",
  "Technical/Modern"
];

const DIALECTS = ['gilgiti', 'kohistani', 'dras', 'gurez'];

// --- Audio Helper Functions for TTS (Raw PCM) ---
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

const Contribution = () => {
  const { showToast } = useToast();
  
  // Tabs: 'upload' | 'translate' | 'record'
  const [activeTab, setActiveTab] = useState<'upload' | 'translate' | 'record'>('translate');

  // Common State
  const [contributorName, setContributorName] = useState('');
  const [dialect, setDialect] = useState('gilgiti');
  const [speakerGender, setSpeakerGender] = useState('');
  const [speakerAge, setSpeakerAge] = useState('');
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<'idle' | 'uploading' | 'success'>('idle');
  
  // File Upload State
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [fileContent, setFileContent] = useState<string>('');
  const [dragActive, setDragActive] = useState(false);

  // Translation State
  const [translationPrompt, setTranslationPrompt] = useState(TRANSLATION_PROMPTS[0]);
  const [translationInput, setTranslationInput] = useState('');
  const [translationContext, setTranslationContext] = useState(TRANSLATION_CONTEXTS[0]);
  const [showKeyboard, setShowKeyboard] = useState(false);
  const translationTextAreaRef = useRef<HTMLTextAreaElement>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Audio Recorder & Upload State
  const [isRecording, setIsRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);

  // Audio Settings State
  const [audioSampleRate, setAudioSampleRate] = useState(48000);
  const [echoCancellation, setEchoCancellation] = useState(true);
  const [noiseSuppression, setNoiseSuppression] = useState(true);
  const [autoGainControl, setAutoGainControl] = useState(true);
  const [showAudioSettings, setShowAudioSettings] = useState(false);
  
  // Audio Visualizer State
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  
  // AI Processing State
  const [transcription, setTranscription] = useState('');
  const [audioTranslation, setAudioTranslation] = useState(''); 
  const [audioSentiment, setAudioSentiment] = useState<'positive'|'negative'|'neutral'|null>(null);
  const [transcriptionConfidence, setTranscriptionConfidence] = useState<number | null>(null);
  const [alternatives, setAlternatives] = useState<string[]>([]);
  const [isProcessingAudio, setIsProcessingAudio] = useState(false);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const timerRef = useRef<number | null>(null);

  // Audio Playback State for History
  const [playingId, setPlayingId] = useState<string | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  // Database & Filter State
  const [recentContributions, setRecentContributions] = useState<ContributionRecord[]>([]);
  const [isLoadingDB, setIsLoadingDB] = useState(true);
  const [filterType, setFilterType] = useState<'all' | 'file' | 'translation' | 'recording'>('all');
  const [filterDialect, setFilterDialect] = useState<string>('all');

  // Load contributions on mount
  useEffect(() => {
    refreshDB();
    return () => {
       if (animationRef.current) cancelAnimationFrame(animationRef.current);
       if (audioContextRef.current) audioContextRef.current.close();
    };
  }, []);

  const refreshDB = async () => {
    try {
      const data = await database.getRecentContributions(20);
      setRecentContributions(data);
    } catch (e) {
      console.error("Failed to load DB");
    } finally {
      setIsLoadingDB(false);
    }
  };

  // --- Keyboard Handlers ---
  const handleVirtualKey = (char: string) => {
    const textarea = translationTextAreaRef.current;
    if (!textarea) {
        setTranslationInput(prev => prev + char);
        return;
    }
    
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const value = textarea.value;
    
    const newValue = value.substring(0, start) + char + value.substring(end);
    setTranslationInput(newValue);
    
    // Restore focus and cursor
    setTimeout(() => {
        textarea.focus();
        textarea.setSelectionRange(start + char.length, start + char.length);
    }, 0);
  };

  const handleVirtualBackspace = () => {
    const textarea = translationTextAreaRef.current;
    if (!textarea) return;
    
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const value = textarea.value;
    
    if (start === end && start > 0) {
         const newValue = value.substring(0, start - 1) + value.substring(end);
         setTranslationInput(newValue);
         setTimeout(() => {
            textarea.focus();
            textarea.setSelectionRange(start - 1, start - 1);
        }, 0);
    } else if (start !== end) {
         const newValue = value.substring(0, start) + value.substring(end);
         setTranslationInput(newValue);
         setTimeout(() => {
            textarea.focus();
            textarea.setSelectionRange(start, start);
        }, 0);
    }
  };

  // --- TTS Handler ---
  const handleTextToSpeech = async () => {
    if (!translationInput.trim()) {
        showToast("Please enter text to speak", "info");
        return;
    }
    
    setIsSpeaking(true);
    try {
        if (!process.env.API_KEY) throw new Error("API Key missing");

        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash-preview-tts",
            contents: [{ parts: [{ text: translationInput }] }],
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
            
            source.onended = () => setIsSpeaking(false);
        } else {
             setIsSpeaking(false);
        }
    } catch (error) {
        console.error(error);
        showToast("TTS Failed. Model may be busy.", "error");
        setIsSpeaking(false);
    }
  };

  // --- Visualizer Logic ---
  const startVisualizer = (stream: MediaStream) => {
    if (!canvasRef.current) return;

    const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const analyser = audioCtx.createAnalyser();
    const source = audioCtx.createMediaStreamSource(stream);
    
    source.connect(analyser);
    analyser.fftSize = 256;
    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    
    audioContextRef.current = audioCtx;
    analyserRef.current = analyser;
    sourceRef.current = source;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw = () => {
        if (!isRecording) return; // Stop if not recording
        animationRef.current = requestAnimationFrame(draw);
        analyser.getByteFrequencyData(dataArray);

        ctx.fillStyle = '#0f172a'; // Match bg-slate-900 (approx)
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const barWidth = (canvas.width / bufferLength) * 2.5;
        let barHeight;
        let x = 0;

        for (let i = 0; i < bufferLength; i++) {
            barHeight = dataArray[i] / 2;
            
            // Gradient color based on height
            const gradient = ctx.createLinearGradient(0, canvas.height - barHeight, 0, canvas.height);
            gradient.addColorStop(0, '#00f3ff'); // neon-blue
            gradient.addColorStop(1, '#bc13fe'); // neon-purple
            
            ctx.fillStyle = gradient;
            ctx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);

            x += barWidth + 1;
        }
    };
    
    draw();
  };

  // --- Handlers for Audio Recording & Upload ---
  const startRecording = async () => {
    try {
      // Improved Audio Quality Constraints with user settings
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
            channelCount: 1,
            sampleRate: { ideal: audioSampleRate },
            echoCancellation: { ideal: echoCancellation },
            noiseSuppression: { ideal: noiseSuppression },
            autoGainControl: { ideal: autoGainControl }
        } 
      });
      
      // Visualizer
      setIsRecording(true); // Set state first to allow draw loop
      setTimeout(() => startVisualizer(stream), 100);

      // High bitrate recording (256kbps for better quality)
      const options = { mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 256000 };
      const mediaRecorder = new MediaRecorder(stream, MediaRecorder.isTypeSupported(options.mimeType) ? options : undefined);
      
      mediaRecorderRef.current = mediaRecorder;
      const chunks: BlobPart[] = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        setAudioBlob(blob);
        stream.getTracks().forEach(track => track.stop());
        if (audioContextRef.current) {
            audioContextRef.current.close();
            audioContextRef.current = null;
        }
        if (animationRef.current) cancelAnimationFrame(animationRef.current);
      };

      mediaRecorder.start();
      setRecordingDuration(0);
      // Reset AI fields
      setTranscription('');
      setAudioTranslation('');
      setAudioSentiment(null);
      setTranscriptionConfidence(null);
      setAlternatives([]);
      
      timerRef.current = window.setInterval(() => {
        setRecordingDuration(prev => prev + 1);
      }, 1000);
      showToast(`Recording started at ${audioSampleRate / 1000}kHz`, 'info');

    } catch (err) {
      console.error(err);
      setIsRecording(false);
      showToast("Microphone access denied or not supported.", 'error');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) clearInterval(timerRef.current);
      showToast("Recording stopped.", 'info');
    }
  };

  const handleAudioFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const audioFile = e.target.files[0];
      setAudioBlob(audioFile);
      setTranscription('');
      setAudioTranslation('');
      setAudioSentiment(null);
      setTranscriptionConfidence(null);
      setAlternatives([]);
      showToast(`Loaded ${audioFile.name}`, 'success');
    }
  };

  const processAudio = async () => {
    if (!audioBlob) return;
    setIsProcessingAudio(true);
    try {
        if (!process.env.API_KEY) throw new Error("API Key missing");

        const base64Data = await database.blobToBase64(audioBlob);
        const cleanBase64 = base64Data.split(',')[1] || base64Data;
        const mimeType = audioBlob.type || 'audio/webm';

        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        
        // Prepare training context from recent verified contributions and static knowledge base
        const trainingExamples = recentContributions
             .filter(c => c.status === 'verified' && c.transcription)
             .slice(0, 5) // Use last 5 verified recordings as few-shot examples
             .map(c => ({
                 input_type: 'audio',
                 transcription: c.transcription,
                 translation: c.audioTranslation
             }));
        
        // Combine static knowledge base with dynamic user contributions
        // Pass a much larger slice (100 items) to ensure new data is included
        const trainingContext = JSON.stringify({
            static_knowledge_sample: SHINA_KNOWLEDGE_BASE.slice(0, 100), 
            recent_user_training: trainingExamples,
            alphabet_mapping: SHINA_ALPHABET // Include alphabet in context
        });

        // Dialect-Aware Prompt with "Training" Context
        const prompt = `
            Analyze this audio file. The expected dialect is "${dialect}".
            
            TRAINING DATA CONTEXT:
            ${trainingContext}
            
            Use the provided TRAINING DATA as a dictionary/reference. 
            Use the 'alphabet_mapping' to accurately transcribe Shina sounds to the correct Roman or Urdu characters provided.
            If the audio matches a pattern or vocabulary in the training data (e.g. specific numbers like 'Char biyo' for 80, or greetings), use that exact format and spelling.
            
            Tasks:
            1. Transcribe the speech. If it is Shina language, use Roman or Urdu script based on the alphabet mapping.
            2. Translate the speech into English.
            3. Analyze the sentiment (positive, negative, or neutral).
            4. Provide a confidence score (0.0 to 1.0).
            5. Provide alternative transcriptions if unsure.
            
            Return ONLY a JSON object with this schema:
            {
                "text": "Transcription string",
                "translation": "English translation string",
                "sentiment": "positive",
                "confidence": 0.95,
                "alternatives": ["Alt 1", "Alt 2"]
            }
        `;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: {
                parts: [
                    { inlineData: { mimeType: mimeType, data: cleanBase64 } },
                    { text: prompt }
                ]
            },
            config: {
                responseMimeType: "application/json"
            }
        });

        const result = JSON.parse(response.text);
        
        setTranscription(result.text || "No speech detected.");
        setAudioTranslation(result.translation || "");
        setAudioSentiment(result.sentiment || "neutral");
        setTranscriptionConfidence(result.confidence || 0);
        setAlternatives(result.alternatives || []);
        
        showToast("Audio analysis complete!", 'success');
    } catch (error) {
        console.error(error);
        showToast("AI processing failed. Check console.", 'error');
    } finally {
        setIsProcessingAudio(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  // --- Audio Playback Logic for History ---
  const togglePlayHistory = (id: string, base64: string) => {
    if (playingId === id) {
        audioPlayerRef.current?.pause();
        setPlayingId(null);
        return;
    }

    if (audioPlayerRef.current) {
        audioPlayerRef.current.pause();
    }

    // Handle data URI format
    const src = base64.startsWith('data:') ? base64 : `data:audio/webm;base64,${base64}`;
    const audio = new Audio(src);
    audio.onended = () => setPlayingId(null);
    audio.play().catch(e => showToast("Could not play audio format.", 'error'));
    
    audioPlayerRef.current = audio;
    setPlayingId(id);
  };

  // --- File Handling ---
  const handleFileSelect = async (selectedFile: File) => {
    setFile(selectedFile);
    if (selectedFile.type.startsWith('text/') || selectedFile.name.endsWith('.json') || selectedFile.name.endsWith('.csv') || selectedFile.name.endsWith('.md')) {
        try {
            const text = await selectedFile.text();
            setFileContent(text);
        } catch (e) {
            setFileContent('');
        }
    } else {
        setFileContent('');
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.type === "dragenter" || e.type === "dragover") setDragActive(true);
    else if (e.type === "dragleave") setDragActive(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer.files?.[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const verifyEntry = async (id: string) => {
    try {
        await database.verifyContribution(id);
        setRecentContributions(prev => prev.map(item => 
            item.id === id ? { ...item, status: 'verified' } : item
        ));
        showToast("Contribution verified and added to training set!", 'success');
    } catch (error) {
        showToast("Verification failed.", 'error');
    }
  };

  const handleExport = () => {
    database.exportDataset();
    showToast("Downloading corpus dataset...", 'success');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consent) {
        showToast("You must agree to the data license.", 'error');
        return;
    }

    setStatus('uploading');
    let record: Omit<ContributionRecord, 'id' | 'timestamp' | 'status'> | null = null;

    try {
        if (activeTab === 'upload') {
            if (!file) throw new Error("No file selected");
            record = {
                contributor: contributorName || 'Anonymous',
                dialect,
                speakerGender,
                speakerAge,
                dataType: 'file',
                fileName: file.name,
                fileSize: `${(file.size / 1024).toFixed(2)} KB`,
                fileContent: fileContent.substring(0, 1000) + (fileContent.length > 1000 ? '...' : '') 
            };
        } else if (activeTab === 'translate') {
            if (!translationInput.trim()) throw new Error("Translation is empty");
            record = {
                contributor: contributorName || 'Anonymous',
                dialect,
                speakerGender,
                speakerAge,
                dataType: 'translation',
                sourceText: translationPrompt,
                translatedText: translationInput,
                translationContext: translationContext,
                fileSize: `${translationInput.length} chars`
            };
        } else if (activeTab === 'record') {
            if (!audioBlob) throw new Error("No recording found");
            const base64 = await database.blobToBase64(audioBlob);
            record = {
                contributor: contributorName || 'Anonymous',
                dialect,
                speakerGender,
                speakerAge,
                dataType: 'recording',
                audioBase64: base64,
                transcription: transcription,
                audioTranslation: audioTranslation,
                audioSentiment: audioSentiment || undefined,
                transcriptionConfidence: transcriptionConfidence || undefined,
                alternatives: alternatives,
                fileSize: `${(audioBlob.size / 1024).toFixed(2)} KB`
            };
        }

        if (record) {
            const newRecord = await database.saveContribution(record);
            setRecentContributions(prev => [newRecord, ...prev]);
            setStatus('success');
            showToast("Contribution saved to corpus!", 'success');

            // Reset UI
            setTimeout(() => {
                setStatus('idle');
                setFile(null);
                setFileContent('');
                setTranslationInput('');
                setAudioBlob(null);
                setTranscription('');
                setAudioTranslation('');
                setAudioSentiment(null);
                setTranscriptionConfidence(null);
                setAlternatives([]);
                setRecordingDuration(0);
                if(activeTab === 'translate') {
                    setTranslationPrompt(TRANSLATION_PROMPTS[Math.floor(Math.random() * TRANSLATION_PROMPTS.length)]);
                }
            }, 2500);
        }

    } catch (error: any) {
        setStatus('idle');
        showToast(error.message || "Upload failed", 'error');
    }
  };

  const getTimeAgo = (timestamp: number) => {
    const seconds = Math.floor((Date.now() - timestamp) / 1000);
    if (seconds < 60) return 'Just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    return new Date(timestamp).toLocaleDateString();
  };

  const filteredContributions = recentContributions.filter(item => {
    const typeMatch = filterType === 'all' || item.dataType === filterType;
    const dialectMatch = filterDialect === 'all' || item.dialect === filterDialect;
    return typeMatch && dialectMatch;
  });

  return (
    <section id="contribute" className="py-24 bg-slate-950 relative">
      <div className="absolute top-0 right-0 w-1/3 h-full bg-neon-blue/5 skew-x-12 pointer-events-none"></div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-end mb-12">
            <div>
                <h2 className="text-3xl md:text-4xl font-display font-bold text-white mb-4">
                  Train the <span className="text-neon-purple">Engine</span>
                </h2>
                <p className="text-slate-400 max-w-2xl">
                  Choose a contribution method below. Your data directly improves the accuracy of shinaNLP.
                  All data is stored locally in your browser until you export it.
                </p>
                {/* Knowledge Base Status */}
                {SHINA_KNOWLEDGE_BASE.length > 20 && (
                    <div className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-neon-cyan/10 border border-neon-cyan/30 text-neon-cyan text-xs font-bold animate-in fade-in slide-in-from-left-2">
                        <BookOpen size={14} />
                        <span>Expanded Knowledge Base Active ({SHINA_KNOWLEDGE_BASE.length} items)</span>
                    </div>
                )}
            </div>
            <button 
                onClick={handleExport}
                className="mt-4 md:mt-0 flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded-lg text-sm text-slate-300 transition-all"
            >
                <Download size={16} /> Download Corpus
            </button>
        </div>

        <div className="grid lg:grid-cols-5 gap-12">
            
            {/* Left Column: Input Methods */}
            <div className="lg:col-span-3 glass-panel rounded-2xl border border-slate-800 shadow-2xl overflow-hidden">
                
                {/* Tabs */}
                <div className="flex border-b border-slate-800">
                    <button 
                        onClick={() => setActiveTab('translate')}
                        className={`flex-1 py-4 text-sm font-medium flex items-center justify-center gap-2 transition-colors ${activeTab === 'translate' ? 'bg-slate-800 text-neon-blue border-b-2 border-neon-blue' : 'text-slate-500 hover:text-white hover:bg-slate-900'}`}
                    >
                        <Languages size={18} /> Translation
                    </button>
                    <button 
                        onClick={() => setActiveTab('record')}
                        className={`flex-1 py-4 text-sm font-medium flex items-center justify-center gap-2 transition-colors ${activeTab === 'record' ? 'bg-slate-800 text-neon-purple border-b-2 border-neon-purple' : 'text-slate-500 hover:text-white hover:bg-slate-900'}`}
                    >
                        <Mic size={18} /> Voice
                    </button>
                    <button 
                        onClick={() => setActiveTab('upload')}
                        className={`flex-1 py-4 text-sm font-medium flex items-center justify-center gap-2 transition-colors ${activeTab === 'upload' ? 'bg-slate-800 text-neon-cyan border-b-2 border-neon-cyan' : 'text-slate-500 hover:text-white hover:bg-slate-900'}`}
                    >
                        <UploadCloud size={18} /> Upload
                    </button>
                </div>

                <div className="p-8 md:p-12">
                    {status === 'success' ? (
                        <div className="flex flex-col items-center justify-center py-12 animate-in fade-in zoom-in">
                            <div className="w-20 h-20 bg-green-500/10 rounded-full flex items-center justify-center mb-6 border border-green-500/30">
                                <CheckCircle2 className="w-10 h-10 text-green-500" />
                            </div>
                            <h3 className="text-2xl font-bold text-white mb-2">Saved to Corpus!</h3>
                            <p className="text-slate-400">Thank you for your contribution.</p>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-8">
                            
                            {/* Metadata Row */}
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                <div className="col-span-2 md:col-span-1">
                                    <label className="block text-xs font-medium text-slate-500 mb-2 uppercase">Dialect</label>
                                    <select 
                                        className="w-full bg-slate-900/50 border border-slate-700 rounded-lg p-3 text-white text-sm focus:border-neon-blue outline-none"
                                        value={dialect}
                                        onChange={(e) => setDialect(e.target.value)}
                                    >
                                        {DIALECTS.map(d => <option key={d} value={d} className="capitalize">{d}</option>)}
                                    </select>
                                </div>
                                <div className="col-span-2 md:col-span-2">
                                    <label className="block text-xs font-medium text-slate-500 mb-2 uppercase">Contributor</label>
                                    <input 
                                        type="text" 
                                        className="w-full bg-slate-900/50 border border-slate-700 rounded-lg p-3 text-white text-sm focus:border-neon-blue outline-none"
                                        placeholder="Name (Optional)"
                                        value={contributorName}
                                        onChange={(e) => setContributorName(e.target.value)}
                                    />
                                </div>
                                <div className="col-span-1">
                                    <label className="block text-xs font-medium text-slate-500 mb-2 uppercase">Age</label>
                                    <input 
                                        type="number" 
                                        className="w-full bg-slate-900/50 border border-slate-700 rounded-lg p-3 text-white text-sm focus:border-neon-blue outline-none"
                                        placeholder="25"
                                        value={speakerAge}
                                        onChange={(e) => setSpeakerAge(e.target.value)}
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4 -mt-4">
                                <div>
                                    <label className="block text-xs font-medium text-slate-500 mb-2 uppercase">Gender</label>
                                    <select 
                                        className="w-full bg-slate-900/50 border border-slate-700 rounded-lg p-3 text-white text-sm focus:border-neon-blue outline-none"
                                        value={speakerGender}
                                        onChange={(e) => setSpeakerGender(e.target.value)}
                                    >
                                        <option value="">Select...</option>
                                        <option value="Male">Male</option>
                                        <option value="Female">Female</option>
                                        <option value="Other">Other</option>
                                    </select>
                                </div>
                            </div>

                            {/* DYNAMIC CONTENT AREA */}
                            <div className="min-h-[300px] flex flex-col justify-start">
                                
                                {activeTab === 'translate' && (
                                    <div className="animate-in fade-in slide-in-from-bottom-4 space-y-4">
                                        <div>
                                            <label className="block text-xs font-medium text-slate-500 mb-2 uppercase">Source Text (English)</label>
                                            <div className="bg-slate-800/50 border border-slate-700 p-4 rounded-lg text-lg text-white font-serif italic">
                                                "{translationPrompt}"
                                            </div>
                                        </div>

                                        <div className="relative">
                                            <div className="flex justify-between items-center mb-2">
                                                <label className="block text-xs font-medium text-slate-500 uppercase">Target Text (Shina)</label>
                                                <div className="flex gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={handleTextToSpeech}
                                                        disabled={isSpeaking || !translationInput}
                                                        className={`flex items-center gap-1.5 px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider border transition-all ${
                                                            isSpeaking
                                                            ? 'bg-neon-cyan/20 text-neon-cyan border-neon-cyan/50 animate-pulse'
                                                            : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white disabled:opacity-50'
                                                        }`}
                                                    >
                                                        <Volume2 size={12} />
                                                        {isSpeaking ? 'Speaking...' : 'Speak'}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setShowKeyboard(!showKeyboard)}
                                                        className={`flex items-center gap-1.5 px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider border transition-all ${
                                                            showKeyboard 
                                                            ? 'bg-neon-purple/20 text-neon-purple border-neon-purple/50' 
                                                            : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
                                                        }`}
                                                    >
                                                        <Keyboard size={12} />
                                                        {showKeyboard ? 'Hide Keyboard' : 'Shina Keyboard'}
                                                    </button>
                                                </div>
                                            </div>
                                            <textarea
                                                ref={translationTextAreaRef}
                                                className="w-full bg-slate-900/50 border border-slate-700 rounded-lg p-4 text-white placeholder-slate-600 focus:border-neon-blue outline-none min-h-[100px] font-sans text-lg"
                                                placeholder="Write Shina translation here..."
                                                value={translationInput}
                                                onChange={(e) => setTranslationInput(e.target.value)}
                                                dir="rtl"
                                            ></textarea>
                                            
                                            {showKeyboard && (
                                                <VirtualKeyboard 
                                                    onKeyPress={handleVirtualKey}
                                                    onBackspace={handleVirtualBackspace}
                                                    onSpace={() => handleVirtualKey(' ')}
                                                    onClose={() => setShowKeyboard(false)}
                                                />
                                            )}
                                        </div>

                                        <div className="flex justify-between items-center">
                                            <div className="flex-1 mr-4">
                                                <label className="block text-xs font-medium text-slate-500 mb-1 uppercase">Context / Tone</label>
                                                <select 
                                                    className="w-full bg-slate-900/50 border border-slate-700 rounded-lg p-2 text-sm text-slate-300 focus:border-neon-blue outline-none"
                                                    value={translationContext}
                                                    onChange={(e) => setTranslationContext(e.target.value)}
                                                >
                                                    {TRANSLATION_CONTEXTS.map(ctx => <option key={ctx} value={ctx}>{ctx}</option>)}
                                                </select>
                                            </div>
                                            <button 
                                                type="button" 
                                                onClick={() => setTranslationPrompt(TRANSLATION_PROMPTS[Math.floor(Math.random() * TRANSLATION_PROMPTS.length)])}
                                                className="text-xs text-neon-cyan hover:underline mt-6"
                                            >
                                                Skip / New Sentence
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {activeTab === 'record' && (
                                    <div className="flex flex-col items-center animate-in fade-in slide-in-from-bottom-4">
                                        {!audioBlob && !isRecording && (
                                            <div className="mb-6 text-center w-full">
                                                <p className="text-slate-400 mb-2">Read this aloud or upload a file:</p>
                                                <h3 className="text-xl text-white font-bold mb-4">"Mosh eik khubsurat zaban han."</h3>
                                                
                                                {/* NEW: Audio Settings Toggles */}
                                                <div className="mb-6 max-w-md mx-auto">
                                                    <button 
                                                        type="button"
                                                        onClick={() => setShowAudioSettings(!showAudioSettings)}
                                                        className="text-xs text-slate-500 hover:text-neon-cyan flex items-center justify-center gap-1 mx-auto mb-3 transition-colors uppercase tracking-wider font-bold"
                                                    >
                                                        <Settings2 size={12} /> {showAudioSettings ? 'Hide Recording Settings' : 'Advanced Recording Settings'}
                                                    </button>
                                                    
                                                    {showAudioSettings && (
                                                        <div className="bg-slate-900/80 border border-slate-800 rounded-lg p-4 text-left animate-in fade-in slide-in-from-top-2 grid grid-cols-2 gap-3 text-xs">
                                                            <div className="flex flex-col">
                                                                <label className="text-slate-500 mb-1">Sample Rate</label>
                                                                <select 
                                                                    value={audioSampleRate} 
                                                                    onChange={(e) => setAudioSampleRate(Number(e.target.value))}
                                                                    className="bg-slate-950 border border-slate-700 rounded p-1.5 text-slate-300 outline-none focus:border-neon-purple"
                                                                >
                                                                    <option value={44100}>44.1 kHz (CD)</option>
                                                                    <option value={48000}>48.0 kHz (Digital Video)</option>
                                                                    <option value={96000}>96.0 kHz (High Res)</option>
                                                                </select>
                                                            </div>
                                                            <div className="flex items-center justify-between p-2 rounded bg-slate-950 border border-slate-800">
                                                                <span className="text-slate-400">Echo Cancel</span>
                                                                <input 
                                                                    type="checkbox" 
                                                                    checked={echoCancellation} 
                                                                    onChange={(e) => setEchoCancellation(e.target.checked)}
                                                                    className="accent-neon-purple"
                                                                />
                                                            </div>
                                                            <div className="flex items-center justify-between p-2 rounded bg-slate-950 border border-slate-800">
                                                                <span className="text-slate-400">Noise Supp.</span>
                                                                <input 
                                                                    type="checkbox" 
                                                                    checked={noiseSuppression} 
                                                                    onChange={(e) => setNoiseSuppression(e.target.checked)}
                                                                    className="accent-neon-purple"
                                                                />
                                                            </div>
                                                            <div className="flex items-center justify-between p-2 rounded bg-slate-950 border border-slate-800">
                                                                <span className="text-slate-400">Auto Gain</span>
                                                                <input 
                                                                    type="checkbox" 
                                                                    checked={autoGainControl} 
                                                                    onChange={(e) => setAutoGainControl(e.target.checked)}
                                                                    className="accent-neon-purple"
                                                                />
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>

                                                <div className="flex gap-4 justify-center">
                                                    <button
                                                        type="button"
                                                        onClick={startRecording}
                                                        className="w-16 h-16 rounded-full bg-neon-purple text-white flex items-center justify-center hover:scale-105 shadow-[0_0_20px_#bc13fe] transition-all"
                                                        title="Start Recording"
                                                    >
                                                        <Mic size={24} />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => audioInputRef.current?.click()}
                                                        className="w-16 h-16 rounded-full bg-slate-800 border border-slate-700 text-slate-300 flex items-center justify-center hover:bg-slate-700 hover:text-white transition-all"
                                                        title="Upload Audio File"
                                                    >
                                                        <Music size={24} />
                                                    </button>
                                                    <input 
                                                        ref={audioInputRef} 
                                                        type="file" 
                                                        accept="audio/*" 
                                                        className="hidden" 
                                                        onChange={handleAudioFileUpload}
                                                    />
                                                </div>
                                                <p className="text-[10px] text-slate-600 mt-2">
                                                    Default: 48kHz, Echo Cancel & Noise Supp. Active
                                                </p>
                                            </div>
                                        )}
                                        
                                        {isRecording && (
                                            <div className="flex flex-col items-center mb-6 w-full max-w-md">
                                                {/* Canvas Visualizer */}
                                                <div className="relative w-full h-32 bg-slate-900 rounded-lg border border-slate-800 overflow-hidden mb-4 shadow-inner">
                                                     <canvas ref={canvasRef} width="400" height="128" className="w-full h-full"></canvas>
                                                     <div className="absolute top-2 right-2 flex gap-2">
                                                         <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></div>
                                                         <span className="text-[10px] text-red-400 font-mono">REC</span>
                                                     </div>
                                                </div>
                                                
                                                <button
                                                    type="button"
                                                    onClick={stopRecording}
                                                    className="w-16 h-16 rounded-full flex items-center justify-center border-4 bg-slate-900 border-red-500 text-red-500 transition-all hover:scale-105"
                                                >
                                                    <Square fill="currentColor" size={24} />
                                                </button>
                                                <div className="font-mono text-xl text-slate-300 mt-2">
                                                    {formatTime(recordingDuration)}
                                                </div>
                                                <div className="text-[10px] text-slate-500 mt-1">
                                                    {audioSampleRate / 1000}kHz | {echoCancellation ? 'EC On' : 'EC Off'} | {noiseSuppression ? 'NS On' : 'NS Off'}
                                                </div>
                                            </div>
                                        )}

                                        {audioBlob && !isRecording && (
                                            <div className="w-full space-y-4 animate-in fade-in zoom-in">
                                                <div className="flex justify-between items-center bg-slate-900/50 p-3 rounded-lg border border-slate-700">
                                                    <div className="flex items-center gap-3">
                                                        <div className="p-2 bg-neon-purple/10 rounded-full text-neon-purple">
                                                            <Music size={20} />
                                                        </div>
                                                        <div>
                                                            <p className="text-sm text-white font-medium">Audio Captured</p>
                                                            <p className="text-xs text-slate-500">{(audioBlob.size/1024).toFixed(1)} KB • {dialect.toUpperCase()}</p>
                                                        </div>
                                                    </div>
                                                    <button 
                                                        onClick={() => { setAudioBlob(null); setTranscription(''); setAudioTranslation(''); setAudioSentiment(null); }}
                                                        className="text-slate-500 hover:text-red-400"
                                                    >
                                                        <X size={18} />
                                                    </button>
                                                </div>

                                                <div className="w-full bg-slate-900/50 rounded-lg p-4 border border-slate-700">
                                                    <div className="flex justify-between items-center mb-4">
                                                        <div className="flex items-center gap-2">
                                                            <Wand2 size={14} className="text-neon-purple" />
                                                            <label className="text-xs font-bold text-white uppercase tracking-wider">AI Processor</label>
                                                            {transcriptionConfidence !== null && (
                                                                <span className={`text-[9px] px-1.5 py-0.5 rounded border ${transcriptionConfidence > 0.8 ? 'bg-green-500/10 border-green-500/30 text-green-400' : 'bg-yellow-500/10 border-yellow-500/30 text-yellow-400'} flex items-center gap-1`}>
                                                                    <BarChart3 size={10} /> {Math.round(transcriptionConfidence * 100)}%
                                                                </span>
                                                            )}
                                                            {audioSentiment && (
                                                                <span className={`text-[9px] px-1.5 py-0.5 rounded border flex items-center gap-1 uppercase font-bold
                                                                    ${audioSentiment === 'positive' ? 'bg-green-500/10 border-green-500/30 text-green-400' : 
                                                                    audioSentiment === 'negative' ? 'bg-red-500/10 border-red-500/30 text-red-400' : 
                                                                    'bg-blue-500/10 border-blue-500/30 text-blue-400'}`}>
                                                                    {audioSentiment === 'positive' ? <Smile size={10}/> : audioSentiment === 'negative' ? <Frown size={10}/> : <Meh size={10}/>}
                                                                    {audioSentiment}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <button 
                                                            type="button"
                                                            onClick={processAudio}
                                                            disabled={isProcessingAudio || !!transcription}
                                                            className="flex items-center gap-1 text-xs bg-neon-purple/10 text-neon-purple border border-neon-purple/30 px-2 py-1 rounded hover:bg-neon-purple/20 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                                                        >
                                                            {isProcessingAudio ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
                                                            {isProcessingAudio ? "Processing..." : "Run Analysis"}
                                                        </button>
                                                    </div>
                                                    
                                                    <div className="space-y-3">
                                                        <div className="relative">
                                                            <span className="absolute -top-2 left-2 bg-slate-900 px-1 text-[10px] text-slate-500">Transcription (Shina)</span>
                                                            <textarea
                                                                value={transcription}
                                                                onChange={(e) => setTranscription(e.target.value)}
                                                                placeholder="Generated transcription..."
                                                                className="w-full bg-slate-950/50 border border-slate-800 rounded p-3 text-sm text-slate-300 outline-none focus:border-neon-purple/50 resize-none h-20 pt-3"
                                                            />
                                                        </div>
                                                        <div className="relative">
                                                            <span className="absolute -top-2 left-2 bg-slate-900 px-1 text-[10px] text-slate-500">Translation (English)</span>
                                                            <textarea
                                                                value={audioTranslation}
                                                                onChange={(e) => setAudioTranslation(e.target.value)}
                                                                placeholder="AI Translation..."
                                                                className="w-full bg-slate-950/50 border border-slate-800 rounded p-3 text-sm text-neon-blue/80 outline-none focus:border-neon-blue/50 resize-none h-20 pt-3"
                                                            />
                                                        </div>
                                                    </div>

                                                    {alternatives.length > 0 && (
                                                        <div className="animate-in fade-in slide-in-from-top-2 mt-3">
                                                            <div className="flex items-center gap-1 text-[10px] text-slate-500 mb-2 uppercase tracking-wider">
                                                                <ListPlus size={12} /> Alternatives
                                                            </div>
                                                            <div className="flex flex-wrap gap-2">
                                                                {alternatives.map((alt, idx) => (
                                                                    <button
                                                                        key={idx}
                                                                        type="button"
                                                                        onClick={() => setTranscription(alt)}
                                                                        className="text-xs px-2 py-1 bg-slate-800 hover:bg-slate-700 hover:text-white border border-slate-700 rounded text-slate-400 transition-colors"
                                                                    >
                                                                        {alt}
                                                                    </button>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {activeTab === 'upload' && (
                                    <div className="animate-in fade-in slide-in-from-bottom-4">
                                        <div 
                                            className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-all cursor-pointer mb-4 ${
                                                dragActive ? 'border-neon-cyan bg-neon-cyan/10' : 'border-slate-700 hover:border-neon-cyan/50 hover:bg-slate-900/30'
                                            }`}
                                            onDragEnter={handleDrag}
                                            onDragLeave={handleDrag}
                                            onDragOver={handleDrag}
                                            onDrop={handleDrop}
                                            onClick={() => fileInputRef.current?.click()}
                                        >
                                            <input ref={fileInputRef} type="file" className="hidden" onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])} />
                                            {file ? (
                                                <div className="flex items-center justify-center gap-2">
                                                    <FileText className="text-neon-cyan" />
                                                    <span className="text-white">{file.name}</span>
                                                    <button type="button" onClick={(e) => { e.stopPropagation(); setFile(null); setFileContent(''); }} className="p-1 hover:text-red-500"><X size={16}/></button>
                                                </div>
                                            ) : (
                                                <>
                                                    <UploadCloud className="mx-auto h-12 w-12 text-slate-500 mb-4" />
                                                    <p className="text-slate-300">Drag & drop files here</p>
                                                    <p className="text-xs text-slate-500 mt-2">Supports JSON, CSV, TXT</p>
                                                </>
                                            )}
                                        </div>

                                        {fileContent && (
                                            <div className="bg-slate-900/50 border border-slate-700 rounded-lg p-3">
                                                <div className="flex items-center gap-2 mb-2">
                                                    <FileType size={14} className="text-slate-400" />
                                                    <span className="text-xs font-bold text-slate-400 uppercase">File Content Preview</span>
                                                </div>
                                                <pre className="text-xs text-slate-300 font-mono overflow-auto max-h-[100px] whitespace-pre-wrap">
                                                    {fileContent.substring(0, 300)}{fileContent.length > 300 ? '...' : ''}
                                                </pre>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>

                            {/* Footer */}
                            <div>
                                <div className="flex items-center mb-6">
                                    <input 
                                        type="checkbox" 
                                        checked={consent}
                                        onChange={(e) => setConsent(e.target.checked)}
                                        className="w-4 h-4 rounded bg-slate-700 border-slate-600 text-neon-blue focus:ring-neon-blue" 
                                    />
                                    <label className="ml-2 text-sm text-slate-400">
                                        I verify this data is accurate and agree to the open license.
                                    </label>
                                </div>
                                <button 
                                    type="submit"
                                    disabled={status === 'uploading'}
                                    className="w-full py-4 bg-gradient-to-r from-neon-blue to-purple-600 text-white font-bold rounded-lg hover:shadow-[0_0_20px_rgba(188,19,254,0.3)] transition-all flex justify-center items-center disabled:opacity-50"
                                >
                                    {status === 'uploading' ? <Loader2 className="animate-spin" /> : 'SUBMIT CONTRIBUTION'}
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            </div>

            {/* Right Column: Live Feed */}
            <div className="lg:col-span-2 flex flex-col h-full">
                <div className="flex flex-col mb-6 gap-4">
                    <div className="flex items-center justify-between">
                        <h3 className="text-xl font-display font-bold text-white flex items-center gap-2">
                            <Database size={20} className="text-neon-purple" />
                            Corpus Log
                        </h3>
                        <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-green-500/10 border border-green-500/20 text-green-400 text-[10px] font-bold uppercase animate-pulse">
                            <div className="w-1.5 h-1.5 rounded-full bg-green-400"></div>
                            Syncing
                        </div>
                    </div>
                    
                    {/* Filter Bars */}
                    <div className="flex flex-col gap-2">
                         <div className="flex p-1 bg-slate-900/50 rounded-lg border border-slate-800">
                            {(['all', 'translation', 'recording', 'file'] as const).map((type) => (
                                <button
                                    key={type}
                                    onClick={() => setFilterType(type)}
                                    className={`flex-1 py-1.5 text-[10px] font-bold uppercase rounded transition-colors ${
                                        filterType === type 
                                        ? 'bg-slate-800 text-white shadow-sm' 
                                        : 'text-slate-500 hover:text-slate-300'
                                    }`}
                                >
                                    {type}
                                </button>
                            ))}
                        </div>
                         <div className="flex p-1 bg-slate-900/50 rounded-lg border border-slate-800 overflow-x-auto">
                            <button
                                onClick={() => setFilterDialect('all')}
                                className={`px-3 py-1.5 text-[10px] font-bold uppercase rounded transition-colors whitespace-nowrap ${
                                    filterDialect === 'all' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-500 hover:text-slate-300'
                                }`}
                            >
                                All Dialects
                            </button>
                            {DIALECTS.map((d) => (
                                <button
                                    key={d}
                                    onClick={() => setFilterDialect(d)}
                                    className={`px-3 py-1.5 text-[10px] font-bold uppercase rounded transition-colors whitespace-nowrap ${
                                        filterDialect === d ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-500 hover:text-slate-300'
                                    }`}
                                >
                                    {d}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="flex-1 bg-slate-900/50 border border-slate-800 rounded-xl overflow-hidden flex flex-col">
                    <div className="p-4 overflow-y-auto space-y-3 custom-scrollbar flex-1 max-h-[600px]">
                        {isLoadingDB ? (
                            <div className="text-center text-slate-500 py-10"><Loader2 className="animate-spin inline mr-2"/> Loading...</div>
                        ) : filteredContributions.length === 0 ? (
                            <div className="text-center text-slate-600 py-10 text-sm">No data found.</div>
                        ) : (
                            filteredContributions.map((item) => (
                                <div key={item.id} className={`bg-slate-800/40 border ${item.status === 'verified' ? 'border-green-500/20' : 'border-slate-700/50'} rounded-lg p-3 hover:border-neon-blue/30 transition-all group relative`}>
                                    <div className="flex justify-between items-start mb-2">
                                        <div className="flex items-center gap-3">
                                            <div className={`p-1.5 rounded bg-slate-800 ${item.dataType === 'recording' ? 'text-neon-purple' : item.dataType === 'translation' ? 'text-neon-blue' : 'text-neon-cyan'}`}>
                                                {item.dataType === 'recording' ? <Mic size={14} /> : item.dataType === 'translation' ? <Languages size={14} /> : <FileText size={14} />}
                                            </div>
                                            <div>
                                                <span className="font-bold text-slate-200 text-sm block">{item.contributor}</span>
                                                <span className="text-[10px] text-slate-500 flex items-center gap-1">
                                                    <Clock size={10} /> {getTimeAgo(item.timestamp)}
                                                </span>
                                            </div>
                                        </div>
                                        {item.status === 'pending' ? (
                                            <button onClick={() => verifyEntry(item.id)} className="px-2 py-1 bg-slate-700 hover:bg-green-500 hover:text-white text-slate-300 rounded text-[10px] font-bold uppercase transition-all">Verify</button>
                                        ) : (
                                            <span className="text-green-400"><ShieldCheck size={14}/></span>
                                        )}
                                    </div>
                                    {/* Content Preview */}
                                    <div className="pl-9">
                                        {item.dataType === 'translation' && (
                                            <div className="text-xs text-slate-400 mb-1">
                                                <div className="flex items-center gap-2 mb-1">
                                                    <span className="px-1.5 py-0.5 rounded bg-slate-900 text-[9px] uppercase tracking-wider text-slate-500">{item.translationContext || 'General'}</span>
                                                </div>
                                                <span className="text-slate-600">EN:</span> {item.sourceText?.substring(0, 20)}...<br/>
                                                <span className="text-neon-blue">SH:</span> {item.translatedText?.substring(0, 20)}...
                                            </div>
                                        )}
                                        {item.dataType === 'recording' && (
                                            <div className="text-xs text-slate-400 mb-1">
                                                <div className="flex items-center gap-2 text-neon-purple mb-1.5">
                                                    <button 
                                                        onClick={() => item.audioBase64 && togglePlayHistory(item.id, item.audioBase64)}
                                                        className="flex items-center gap-2 bg-slate-900 hover:bg-slate-700 border border-slate-700 rounded-full px-2 py-1 transition-colors"
                                                    >
                                                        {playingId === item.id ? <Pause size={10} /> : <Play size={10} />}
                                                        <span className="font-bold text-[10px]">{playingId === item.id ? 'Playing' : 'Play Audio'}</span>
                                                    </button>
                                                </div>
                                                {item.transcription && (
                                                    <p className="text-slate-300 italic mb-1">"{item.transcription.substring(0, 40)}..."</p>
                                                )}
                                                {item.audioTranslation && (
                                                    <p className="text-neon-blue/70 text-[10px]">→ {item.audioTranslation.substring(0, 40)}...</p>
                                                )}
                                                 {item.audioSentiment && (
                                                    <div className="flex items-center gap-1 mt-1">
                                                        <span className={`text-[9px] px-1 rounded border flex items-center gap-1 uppercase font-bold
                                                            ${item.audioSentiment === 'positive' ? 'bg-green-500/10 border-green-500/30 text-green-400' : 
                                                            item.audioSentiment === 'negative' ? 'bg-red-500/10 border-red-500/30 text-red-400' : 
                                                            'bg-blue-500/10 border-blue-500/30 text-blue-400'}`}>
                                                            {item.audioSentiment === 'positive' ? <Smile size={10}/> : item.audioSentiment === 'negative' ? <Frown size={10}/> : <Meh size={10}/>}
                                                            {item.audioSentiment}
                                                        </span>
                                                        {item.transcriptionConfidence !== undefined && (
                                                           <span className="text-[9px] text-slate-600">
                                                              Conf: {Math.round(item.transcriptionConfidence * 100)}%
                                                           </span>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                        {item.dataType === 'file' && (
                                            <div className="text-xs text-slate-400 mb-1">
                                                 <span className="text-neon-cyan">{item.fileName}</span>
                                                 {item.fileContent && <p className="text-slate-600 mt-1 truncate">{item.fileContent.substring(0, 30)}...</p>}
                                            </div>
                                        )}
                                        <div className="flex flex-wrap gap-2 text-[10px] text-slate-600 font-mono mt-1 border-t border-slate-800/50 pt-1">
                                            <span className="bg-slate-900 px-1 rounded capitalize">{item.dialect}</span>
                                            {(item.speakerGender || item.speakerAge) && (
                                                <span className="bg-slate-900 px-1 rounded text-slate-500">
                                                    {[item.speakerGender, item.speakerAge ? `${item.speakerAge}yo` : ''].filter(Boolean).join('/')}
                                                </span>
                                            )}
                                            <span>{item.fileSize}</span>
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </div>
      </div>
    </section>
  );
};

export default Contribution;