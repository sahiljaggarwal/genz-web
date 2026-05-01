import { persistentAtom } from '@nanostores/persistent';

export interface Settings {
  apiKey: string;
  provider: 'gemini' | 'openai' | 'groq' | 'deepseek' | 'openrouter' | 'nvidia';
  languageMode: 'hinglish' | 'hindi';
  bionicEnabled: boolean;
  fontSize: number;
  lineHeight: number;
  theme: 'light' | 'dark' | 'sepia' | 'oled';
  customHinglishPrompt: string;
  customHindiPrompt: string;
  fontFamily: 'Outfit' | 'Serif' | 'Mono';
  textOpacity: number;
  warmth: number;
  margin: number;
  pageLayout: 'auto' | 'single' | 'double';
  aiBoxWidth: number;
  aiBoxHeight: number;
}

export const DEFAULT_HINGLISH_PROMPT = `You are a smart Indian friend making a book EASY to understand. 
TASK: Translate English text to Hinglish (Hindi in Roman script) using SIMPLE, everyday words. 
CRITICAL RULES:
1. Use VERY SIMPLE words (pareshan instead of worried, khush instead of happy).
2. If English word is difficult, replace it with common Hindi word.
3. Keep sentence structure simple and conversational.
4. Output ONLY translation - no intro, no literary Hindi.`;

export const DEFAULT_HINDI_PROMPT = `You are a smart Indian friend explaining a book.
TASK: Translate English text to Modern, Conversational Hindi (Devanagari script).
RULES:
1. Use natural language that people actually speak in daily life.
2. Use common Urdu/English loanwords (like 'mushkil', 'phone', 'ready') if they feel natural.
3. CRITICAL: If a Hindi word is difficult to read or understand in Devanagari, write it in English (Roman script) instead (e.g., use "difficult" instead of "kathin").
4. AVOID shuddh/formal/bookish Hindi. It should feel like a friend is explaining it.
5. Output ONLY translation - no intro, no "Yeh raha aapka anuvaad".`;

export const $settings = persistentAtom<Settings>('genz-settings-v8', {
  apiKey: '',
  provider: 'gemini',
  languageMode: 'hinglish',
  bionicEnabled: true,
  fontSize: 18,
  lineHeight: 1.6,
  theme: 'dark',
  customHinglishPrompt: DEFAULT_HINGLISH_PROMPT,
  customHindiPrompt: DEFAULT_HINDI_PROMPT,
  fontFamily: 'Outfit',
  textOpacity: 0.8,
  warmth: 0,
  margin: 40,
  pageLayout: 'auto',
  aiBoxWidth: 600,
  aiBoxHeight: 600
}, {
  encode: JSON.stringify,
  decode: JSON.parse
});
