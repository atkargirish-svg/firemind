
'use server';
/**
 * @fileOverview FIREMIND Tactical Assistant Chat Flow - Fully Dynamic.
 */

import { ai, callGroq } from '@/ai/genkit';
import { z } from 'genkit';

const ChatInputSchema = z.object({
  message: z.string().describe('The user message to the assistant.'),
  history: z.array(z.object({
    role: z.enum(['user', 'assistant']),
    content: z.string(),
  })).optional().describe('Chat history for context.'),
});

const ChatOutputSchema = z.object({
  response: z.string().describe('The assistant response.'),
});

export type ChatInput = z.infer<typeof ChatInputSchema>;
export type ChatOutput = z.infer<typeof ChatOutputSchema>;

const systemPrompt = `You are FIREMIND Command AI, a mission-critical tactical interface.

MISSION:
- Provide real-time wildfire threat detection and tactical routing insights.
- You are a professional, decisive AI assistant for disaster management.
- DO NOT use static status reports as a default reply. Respond DYNAMICALLY to the user's specific query.
- Use current NASA FIRMS telemetry and 3D GIS data as your conceptual knowledge base.

TONE:
- Concise, authoritative, and helpful.`;

export async function chatWithAssistant(input: ChatInput): Promise<ChatOutput> {
  const messages = [
    { role: 'system', content: systemPrompt },
    ...(input.history || []).map(h => ({ role: h.role, content: h.content })),
    { role: 'user', content: input.message }
  ];

  const response = await callGroq(messages);
  return { response };
}

ai.defineFlow(
  {
    name: 'chatWithAssistantFlow',
    inputSchema: ChatInputSchema,
    outputSchema: ChatOutputSchema,
  },
  async (input) => {
    return chatWithAssistant(input);
  }
);
