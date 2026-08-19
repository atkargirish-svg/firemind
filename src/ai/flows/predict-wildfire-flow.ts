
'use server';
/**
 * @fileOverview AI Wildfire Risk Prediction - Enhanced with Spread Time estimation.
 */

import { ai, callGroq } from '@/ai/genkit';
import { z } from 'genkit';

const PredictionInputSchema = z.object({
  temperature: z.number(),
  humidity: z.number(),
  windSpeed: z.number(),
  vegetationCondition: z.enum(['Healthy', 'Dry', 'Parched', 'Critical']),
  rainfall: z.number(),
});

const PredictionOutputSchema = z.object({
  riskScore: z.number(),
  classification: z.enum(['LOW', 'MODERATE', 'HIGH', 'CRITICAL']),
  contributingFactors: z.array(z.string()),
  estimatedSpreadTime: z.string().describe('Estimated time for significant fire spread under current conditions.'),
});

export type WildfirePredictionInput = z.infer<typeof PredictionInputSchema>;
export type WildfirePredictionOutput = z.infer<typeof PredictionOutputSchema>;

function calculateRiskFallback(input: WildfirePredictionInput): WildfirePredictionOutput {
  const { temperature, humidity, windSpeed } = input;
  let score = (temperature * 1.5) + (windSpeed * 0.8) - (humidity * 0.4);
  score = Math.min(100, Math.max(0, Math.round(score)));
  const classification = score > 75 ? 'CRITICAL' : score > 50 ? 'HIGH' : score > 25 ? 'MODERATE' : 'LOW';

  const timeFactor = 24 / (1 + (windSpeed * 0.1) + (temperature * 0.05));

  return {
    riskScore: score,
    classification,
    contributingFactors: [
      `Thermal Vector: ${temperature}°C`, 
      `Wind Momentum: ${windSpeed}km/h`, 
      `Atmospheric Deficit: ${humidity}%`
    ],
    estimatedSpreadTime: `${timeFactor.toFixed(1)} hours to critical perimeter expansion`
  };
}

export async function predictWildfireRisk(input: WildfirePredictionInput): Promise<WildfirePredictionOutput> {
  try {
    const prompt = `Analyze tactical risk for: Temp ${input.temperature}C, Humidity ${input.humidity}%, Wind ${input.windSpeed}km/h, Veg: ${input.vegetationCondition}.
    
    Return JSON object ONLY:
    {
      "riskScore": number (0-100),
      "classification": "LOW" | "MODERATE" | "HIGH" | "CRITICAL",
      "contributingFactors": string[],
      "estimatedSpreadTime": string
    }
    Use thresholds: 0-24 LOW, 25-49 MODERATE, 50-74 HIGH, 75-100 CRITICAL.`;

    const response = await callGroq([
      { role: 'system', content: 'You are a mission-critical wildfire prediction engine. Output valid JSON mode only.' },
      { role: 'user', content: prompt }
    ], true);

    const parsed = JSON.parse(response);
    return parsed as WildfirePredictionOutput;
  } catch (error) {
    console.error('Groq Prediction Engine Fallback:', error);
    return calculateRiskFallback(input);
  }
}

ai.defineFlow(
  {
    name: 'predictWildfireRiskFlow',
    inputSchema: PredictionInputSchema,
    outputSchema: PredictionOutputSchema,
  },
  async (input) => {
    return predictWildfireRisk(input);
  }
);
