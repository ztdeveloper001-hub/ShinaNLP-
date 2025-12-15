export interface NavItem {
  label: string;
  href: string;
}

export interface Feature {
  title: string;
  description: string;
  icon: string;
}

export interface TimelineEvent {
  year: string;
  title: string;
  description: string;
}

export interface CodeSnippet {
  language: string;
  label: string;
  code: string;
}

export interface SocialLink {
  platform: 'Facebook' | 'Instagram' | 'LinkedIn' | 'Website' | 'GitHub' | 'Twitter';
  url: string;
  iconName: string;
}

export type NLPTask = 'tokenization' | 'translation' | 'pos-tagging' | 'sentiment';

export interface ContributionRecord {
  id: string;
  contributor: string;
  dialect: string;
  speakerGender?: string; 
  speakerAge?: string;    
  dataType: 'file' | 'translation' | 'recording';
  // For files
  fileName?: string;
  fileSize?: string;
  fileContent?: string;
  // For translations
  sourceText?: string;
  translatedText?: string;
  translationContext?: string;
  // For audio
  audioBase64?: string;
  transcription?: string;
  audioTranslation?: string; // New: English translation of the audio
  audioSentiment?: 'positive' | 'negative' | 'neutral'; // New: Sentiment analysis
  transcriptionConfidence?: number;
  alternatives?: string[];
  timestamp: number;
  status: 'pending' | 'verified';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}

declare global {
  interface Window {
    loadPyodide: (config?: any) => Promise<any>;
    pyodide: any;
    askGemini: (prompt: string, modelName?: string) => Promise<string>;
  }
}