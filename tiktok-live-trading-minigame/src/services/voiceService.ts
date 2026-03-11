import { GoogleGenAI, Modality } from "@google/genai";

class VoiceService {
  private ai: GoogleGenAI | null = null;
  private audioQueue: string[] = [];
  private isPlaying = false;
  private lastSpeakTime = 0;
  private readonly MIN_INTERVAL = 2000; // 2 seconds between speaks to avoid spam

  constructor() {
    if (process.env.GEMINI_API_KEY) {
      this.ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    }
  }

  async speak(text: string, excitement: 'low' | 'medium' | 'high' | 'legendary' = 'low', cost?: number) {
    if (!this.ai) return;

    const now = Date.now();
    // Anti-spam: if too many requests, skip low priority ones
    if (now - this.lastSpeakTime < this.MIN_INTERVAL && excitement === 'low') {
      return;
    }

    this.audioQueue.push(JSON.stringify({ text, excitement, cost }));
    this.processQueue();
  }

  private async processQueue() {
    if (this.isPlaying || this.audioQueue.length === 0) return;

    this.isPlaying = true;
    const item = JSON.parse(this.audioQueue.shift()!);
    
    try {
      const prompt = this.getPrompt(item.text, item.excitement, item.cost);
      const response = await this.ai!.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: prompt }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Puck' }, // Puck is energetic
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) {
        await this.playAudio(base64Audio);
      }
    } catch (error: any) {
      if (error?.message?.includes('429') || error?.message?.includes('RESOURCE_EXHAUSTED')) {
        console.warn("TTS Quota Exceeded. Voice feedback will be disabled for 30 seconds.");
        // Add a temporary cooldown to avoid spamming the API when quota is hit
        this.lastSpeakTime = Date.now() + 30000; 
      } else {
        console.error("TTS Error:", error);
      }
    } finally {
      this.isPlaying = false;
      this.lastSpeakTime = Math.max(this.lastSpeakTime, Date.now());
      this.processQueue();
    }
  }

  private getPrompt(text: string, excitement: string, cost?: number) {
    const costText = cost ? ` That's a massive ${cost} coins!` : '';
    
    if (excitement === 'legendary') {
      return `Say with ABSOLUTE HYSTERICAL EXCITEMENT and disbelief: "OH MY GOD! ${text.toUpperCase()}!!! ${costText.toUpperCase()} WE ARE GOING TO THE MOON! UNBELIEVABLE!"`;
    } else if (excitement === 'high') {
      return `Say with extreme energy and hype: "WOW! ${text}!!!${costText} That is huge!"`;
    } else if (excitement === 'medium') {
      return `Say with clear excitement: "Nice! ${text}!"`;
    }
    return `Say clearly: "${text}"`;
  }

  private playAudio(base64: string): Promise<void> {
    return new Promise((resolve) => {
      const audio = new Audio(`data:audio/wav;base64,${base64}`);
      audio.onended = () => resolve();
      audio.onerror = () => resolve();
      audio.play().catch(() => resolve());
    });
  }
}

export const voiceService = new VoiceService();
