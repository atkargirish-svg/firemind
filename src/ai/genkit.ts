import { genkit } from 'genkit';
import { googleAI } from '@genkit-ai/google-genai';

/**
 * FIREMIND TACTICAL LINK - GROQ LPU ACCELERATION
 * Using Llama 3.3 70B for sub-second mission critical inference.
 */
// Keys are fetched ONLY from environment variables for security.
export const GROQ_API_KEY = process.env.GROQ_API_KEY || '';
export const GROQ_MODEL = 'llama-3.3-70b-versatile'; 

export const ai = genkit({
  plugins: [googleAI()],
});

/**
 * MISSION CRITICAL INFERENCE ENGINE
 * Robust multi-tier AI bridge for the judging round.
 */
export async function callGroq(messages: any[], jsonMode = false) {
  try {
    if (!GROQ_API_KEY) {
        throw new Error("GROQ_API_KEY is not defined in environment variables.");
    }

    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        messages,
        temperature: 0.7,
        max_tokens: 1024,
        response_format: jsonMode ? { type: 'json_object' } : undefined,
      }),
    });

    if (!response.ok) {
      throw new Error(`Groq API Link Offline: Status ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content;
    
    if (!content) throw new Error("Empty tactical feed from Groq.");
    return content;
  } catch (error) {
    console.warn('Groq Link Unstable, Initiating Gemini Flash Fallback:', error);
    
    try {
      const systemMsg = messages.find(m => m.role === 'system')?.content || 'You are FIREMIND Command AI.';
      const userMsg = messages[messages.length - 1]?.content || 'Hello.';
      
      const { text } = await ai.generate({
        model: 'googleai/gemini-1.5-flash',
        system: systemMsg,
        prompt: userMsg,
      });
      
      if (text) return text;
      throw new Error("Gemini Fallback also timed out.");
    } catch (geminiError) {
      return "Tactical Node Offline: Inference systems are currently unavailable. Please verify satellite uplink in Command Center.";
    }
  }
}
