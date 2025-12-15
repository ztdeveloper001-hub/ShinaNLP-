import { ContributionRecord, ChatMessage } from '../types';

const DB_KEY = 'shina_nlp_contributions_db_v1';
const CHAT_KEY = 'shina_nlp_chat_history_v1';

export const database = {
  /**
   * Helper: Convert Blob to Base64
   */
  blobToBase64: (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  },

  /**
   * Simulates saving a record to a cloud database.
   */
  async saveContribution(data: Omit<ContributionRecord, 'id' | 'timestamp' | 'status'>): Promise<ContributionRecord> {
    // Simulate network latency (1-2 seconds)
    await new Promise(resolve => setTimeout(resolve, 800));

    const newRecord: ContributionRecord = {
      ...data,
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      status: 'pending' // Default status
    };

    try {
      const existingData = localStorage.getItem(DB_KEY);
      const records: ContributionRecord[] = existingData ? JSON.parse(existingData) : [];
      
      // Prepend new record
      const updatedRecords = [newRecord, ...records];
      
      // LocalStorage has a size limit (usually 5MB). If we exceed it, we might need to trim old records or warn.
      try {
        localStorage.setItem(DB_KEY, JSON.stringify(updatedRecords));
      } catch (e) {
        throw new Error("Storage quota exceeded. Please export and clear data.");
      }
      
      return newRecord;
    } catch (error) {
      console.error("Database Error:", error);
      throw error;
    }
  },

  /**
   * Retrieves the most recent contributions.
   */
  async getRecentContributions(limit: number = 5): Promise<ContributionRecord[]> {
    await new Promise(resolve => setTimeout(resolve, 500));
    try {
      const existingData = localStorage.getItem(DB_KEY);
      if (!existingData) return [];
      
      const records: ContributionRecord[] = JSON.parse(existingData);
      return records.slice(0, limit);
    } catch (error) {
      return [];
    }
  },

  /**
   * Retrieves ALL verified contributions formatted for Python training.
   */
  async getTrainingDataset(): Promise<any[]> {
    try {
      const existingData = localStorage.getItem(DB_KEY);
      const contributions: ContributionRecord[] = existingData ? JSON.parse(existingData) : [];
      
      // Get chat logs as informal training data
      const chatData = await this.getChatHistory();
      // Simple heuristic: Treat user messages longer than 3 words as potential training examples
      const chatExamples = chatData
        .filter(msg => msg.role === 'user' && msg.text.split(' ').length > 3)
        .map(msg => ({
             english: "User Query",
             shina: msg.text, 
             context: "chat_log",
             type: "conversational_fragment"
        }));

      // Filter only verified records and map them to a clean format
      const formalData = contributions
        .filter(r => r.status === 'verified')
        .map(r => {
          if (r.dataType === 'translation') {
            return {
              english: r.sourceText,
              shina: r.translatedText,
              context: r.translationContext,
              type: 'translation'
            };
          } else if (r.dataType === 'recording') {
            return {
              english: r.audioTranslation,
              shina: r.transcription,
              context: 'spoken_audio',
              type: 'audio'
            };
          }
          return null;
        })
        .filter(item => item !== null && item.english && item.shina);

      return [...formalData, ...chatExamples];
    } catch (error) {
      console.error("Failed to load training dataset", error);
      return [];
    }
  },

  /**
   * Verifies a pending contribution.
   */
  async verifyContribution(id: string): Promise<void> {
    await new Promise(resolve => setTimeout(resolve, 300));
    try {
        const existingData = localStorage.getItem(DB_KEY);
        if (!existingData) return;
        
        const records: ContributionRecord[] = JSON.parse(existingData);
        const updatedRecords = records.map(record => {
            if (record.id === id) {
                return { ...record, status: 'verified' as const };
            }
            return record;
        });
        localStorage.setItem(DB_KEY, JSON.stringify(updatedRecords));
    } catch (error) {
        throw new Error("Failed to verify contribution.");
    }
  },

  /**
   * Exports the entire dataset as a JSON file.
   */
  exportDataset() {
    try {
      const existingData = localStorage.getItem(DB_KEY);
      const chatData = localStorage.getItem(CHAT_KEY);
      
      const exportData = {
          contributions: existingData ? JSON.parse(existingData) : [],
          chatLogs: chatData ? JSON.parse(chatData) : []
      };

      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `shina_nlp_corpus_${Date.now()}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error("Export failed", error);
    }
  },

  // --- CHAT LOGIC ---

  async saveChatMessage(message: Omit<ChatMessage, 'id' | 'timestamp'>): Promise<void> {
    try {
        const existingData = localStorage.getItem(CHAT_KEY);
        const logs: ChatMessage[] = existingData ? JSON.parse(existingData) : [];
        
        const newMsg: ChatMessage = {
            ...message,
            id: crypto.randomUUID(),
            timestamp: Date.now()
        };

        // Keep last 100 messages to save space
        const updatedLogs = [...logs, newMsg].slice(-100);
        localStorage.setItem(CHAT_KEY, JSON.stringify(updatedLogs));
    } catch (error) {
        console.error("Failed to save chat log", error);
    }
  },

  async getChatHistory(): Promise<ChatMessage[]> {
      try {
          const existingData = localStorage.getItem(CHAT_KEY);
          return existingData ? JSON.parse(existingData) : [];
      } catch (error) {
          return [];
      }
  }
};