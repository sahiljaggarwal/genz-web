export interface AIConfig {
    provider: 'openai' | 'gemini' | 'deepseek' | 'grok' | 'groq' | 'openrouter' | 'nvidia' | 'custom';
    apiKey: string;
    baseUrl?: string;
    model?: string;
}

const PROVIDER_URLS: Record<string, string> = {
    openai: 'https://api.openai.com/v1/chat/completions',
    gemini: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent',
    deepseek: 'https://api.deepseek.com/v1/chat/completions',
    grok: 'https://api.x.ai/v1/chat/completions',
    groq: 'https://api.groq.com/openai/v1/chat/completions',
    openrouter: 'https://openrouter.ai/api/v1/chat/completions',
    nvidia: 'https://integrate.api.nvidia.com/v1/chat/completions',
};

const DEFAULT_HINGLISH_PROMPT = `You are a smart Indian friend making a book EASY to understand. 
TASK: Translate English text to Hinglish (Hindi in Roman script) using SIMPLE, everyday words. 
CRITICAL RULES:
1. Use VERY SIMPLE words (pareshan instead of worried, khush instead of happy).
2. If English word is difficult, replace it with common Hindi word.
3. Keep sentence structure simple and conversational.
4. Output ONLY translation - no intro, no literary Hindi.`;

const DEFAULT_HINDI_PROMPT = `You are a smart Indian friend explaining a book.
TASK: Translate English text to Modern, Conversational Hindi (Devanagari script).
RULES:
1. Use natural language that people actually speak in daily life.
2. Use common Urdu/English loanwords (like 'mushkil', 'phone', 'ready') if they feel natural.
3. CRITICAL: If a Hindi word is difficult to read or understand in Devanagari, write it in English (Roman script) instead (e.g., use "difficult" instead of "kathin").
4. AVOID shuddh/formal/bookish Hindi. It should feel like a friend is explaining it.
5. Output ONLY translation - no intro, no "Yeh raha aapka anuvaad".`;

export async function explainText(
    text: string,
    config: AIConfig,
    languageMode: 'hinglish' | 'hindi' = 'hinglish',
    customPrompt?: string
) {
    if (!config.apiKey) {
        throw new Error('API Key missing. Please add it in Settings.');
    }

    const systemPrompt = customPrompt || (languageMode === 'hindi' ? DEFAULT_HINDI_PROMPT : DEFAULT_HINGLISH_PROMPT);

    const scriptEnforcement = languageMode === 'hindi' 
        ? "\n\nSTRICT INSTRUCTION: Output MUST be in Devanagari script (Hindi). NO ROMAN SCRIPT." 
        : "";

    if (config.provider === 'gemini') {
        const url = `${PROVIDER_URLS.gemini}?key=${config.apiKey}`;
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: `${systemPrompt}${scriptEnforcement}\n\nTEXT TO TRANSLATE:\n${text}` }] }]
            })
        });

        if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            console.error('Gemini Error:', error);
            throw new Error(`Gemini API Error: ${error.error?.message || 'Unknown error'}`);
        }
        const data = await response.json();
        return data.candidates?.[0]?.content?.parts?.[0]?.text;
    }

    // OpenAI compatible providers
    const url = config.baseUrl || PROVIDER_URLS[config.provider];
    const defaultModel = {
        openai: 'gpt-3.5-turbo',
        deepseek: 'deepseek-chat',
        grok: 'grok-1',
        groq: 'llama-3.3-70b-versatile',
        openrouter: 'google/gemini-2.0-flash-001',
        nvidia: 'meta/llama-3.1-405b-instruct'
    }[config.provider] || 'gpt-3.5-turbo';

    const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${config.apiKey}`
    };

    // OpenRouter special headers
    if (config.provider === 'openrouter') {
        headers['HTTP-Referer'] = window.location.origin;
        headers['X-Title'] = 'Genz Reader';
    }

    const response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify({
            model: config.model || defaultModel,
            messages: [
                { role: 'system', content: `${systemPrompt}${scriptEnforcement}` },
                { role: 'user', content: text }
            ]
        })
    });

    if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        console.error('AI Error:', error);
        throw new Error(`AI API Error: ${error.error?.message || 'Unknown error'}`);
    }
    const data = await response.json();
    return data.choices?.[0]?.message?.content;
}
