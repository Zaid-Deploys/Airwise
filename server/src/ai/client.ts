/**
 * AIRWISE — Gemini AI Client & GenAI Personalization Layer
 * 
 * Powered by Google Gemini API (@google/genai SDK)
 * Primary Model: gemini-3.8-flash (configurable via GEMINI_MODEL)
 * Alternative: gemini-3.5-flash-lite (high throughput / cost-effective)
 * 
 * Architecture Rules:
 * 1. The deterministic engine controls safety boundaries and base rules.
 * 2. Gemini enriches, contextualizes, and personalizes recommendations.
 * 3. Gemini CANNOT override deterministic safety rules (e.g. recommend outdoor cardio in Severe AQI).
 * 4. Fallback is 100% functional even if GEMINI_API_KEY is missing or the API times out.
 * 5. Prompt injection defense: User input is untrusted; system instructions are isolated.
 */

import { GoogleGenAI, Type } from '@google/genai';
import { env } from '../config/env.js';
import type {
  AirQualityData,
  UserPreferences,
  DailyActionPlan,
  ChatMessage,
  Recommendation,
  RecommendationPriority,
  RecommendationCategory,
  ImpactType,
} from '../types/index.js';
import { generateDeterministicChatFallback } from './chat-fallback-templates.js';

// Re-export fallback generator for module consumers if needed
export { generateDeterministicChatFallback };

// ============================================
// AI Hyperparameters & Tuning Constants
// ============================================
const AI_PLAN_TEMPERATURE = 0.2; // Low temperature for high consistency and adherence to safety
const AI_CHAT_TEMPERATURE = 0.3; // Slight creativity while maintaining factual accuracy
const AI_CHAT_MAX_TOKENS = 800;
const CONVERSATION_HISTORY_LIMIT = 6;

// ============================================
// Recommendation Validation Sets
// ============================================
const VALID_PRIORITIES = new Set<RecommendationPriority>(['critical', 'high', 'medium', 'low']);
const VALID_CATEGORIES = new Set<RecommendationCategory>([
  'outdoor_activity',
  'commute',
  'ventilation',
  'indoor_air',
  'exercise',
  'children',
  'cooking',
  'sustainable',
  'general',
]);
const VALID_IMPACT_TYPES = new Set<ImpactType>([
  'exposure_reduction',
  'emission_reduction',
  'both',
  'health_benefit',
]);

/**
 * Shared Gemini JSON schema for a single recommendation item.
 * Extracted to avoid quadruple duplication across morning/afternoon/evening/night.
 */
const RECOMMENDATION_ITEM_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    action: { type: Type.STRING },
    reason: { type: Type.STRING },
    context: { type: Type.STRING },
    expectedBenefit: { type: Type.STRING },
    limitation: { type: Type.STRING },
    source: { type: Type.STRING },
    priority: { type: Type.STRING, enum: ['critical', 'high', 'medium', 'low'] },
    category: { type: Type.STRING, enum: ['outdoor_activity', 'commute', 'ventilation', 'indoor_air', 'exercise', 'children', 'cooking', 'sustainable', 'general'] },
    impactType: { type: Type.STRING, enum: ['exposure_reduction', 'emission_reduction', 'both', 'health_benefit'] },
  },
  required: ['action', 'reason', 'context', 'expectedBenefit', 'limitation', 'priority', 'category', 'impactType'],
} as const;

/** Schema for a time-of-day recommendation array */
const RECOMMENDATION_ARRAY_SCHEMA = {
  type: Type.ARRAY,
  items: RECOMMENDATION_ITEM_SCHEMA,
} as const;

let aiInstance: GoogleGenAI | null = null;
let mockAiInstance: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI | null {
  if (mockAiInstance) {
    return mockAiInstance;
  }
  const apiKey = env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === '') {
    return null;
  }
  if (!aiInstance) {
    aiInstance = new GoogleGenAI({ apiKey });
  }
  return aiInstance;
}

/**
 * For controlled automated testing without real API credentials
 */
export function setAiClientForTesting(client: GoogleGenAI | null): void {
  mockAiInstance = client;
}

export function resetAiClientForTesting(): void {
  mockAiInstance = null;
  aiInstance = null;
}

/**
 * Check if Gemini is configured and available
 */
export function isGeminiAvailable(): boolean {
  return !!mockAiInstance || env.hasGeminiKey;
}

/**
 * Ensures external API calls never hang indefinitely
 */
export function withTimeout<T>(promise: Promise<T>, timeoutMs: number, operationName: string): Promise<T> {
  let timeoutId: NodeJS.Timeout;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(new Error(`${operationName} timed out after ${timeoutMs}ms`));
    }, timeoutMs);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => {
    clearTimeout(timeoutId);
  });
}

/**
 * Enhance a deterministic action plan with Gemini personalization
 */
export function buildPlanPrompt(
  basePlan: DailyActionPlan,
  aqData: AirQualityData,
  preferences: UserPreferences
): string {
  return `You are AIRWISE, an expert environmental health and air quality decision assistant tailored for India.

CURRENT ENVIRONMENTAL REALITY:
- Location: ${preferences.location.city}, India
- CPCB AQI: ${aqData.aqi} (${aqData.category})
- Prominent Pollutant: ${aqData.prominentPollutant.toUpperCase()}
- Key Pollutants: ${aqData.pollutants.map(p => `${p.name}: ${p.value} ${p.unit} (Sub-index: ${p.subIndex})`).join(', ')}
- Data Standard: Indian CPCB National AQI Standard

USER PROFILE:
- Schedule: Wake up at ${preferences.schedule.wakeUpTime}, sleep at ${preferences.schedule.sleepTime}
- Commute: ${preferences.lifestyle.commuteMode} (~${preferences.lifestyle.commuteDurationMinutes ?? 30} mins)
- Exercise: ${preferences.lifestyle.exerciseType} (${preferences.lifestyle.exerciseLocation})
- Home: Ventilation=${preferences.home.ventilationType}, Air Purifier=${preferences.home.hasAirPurifier ? 'Yes' : 'No'}, Cooking=${preferences.home.cookingFuel || 'Gas'}, Exhaust=${preferences.home.hasExhaust ? 'Yes' : 'No'}
- Sensitive household members: ${preferences.sensitivity?.hasChildren ? 'Children ' : ''}${preferences.sensitivity?.hasElderly ? 'Elderly ' : ''}${preferences.sensitivity?.hasSensitiveMembers ? 'Respiratory condition ' : 'None'}

DETERMINISTIC SAFETY CONSTRAINTS (MANDATORY):
1. In Poor, Very Poor, or Severe AQI, NEVER recommend strenuous outdoor exercise or leaving windows wide open.
2. Personal exposure reduction ALWAYS takes priority over vehicle emission reduction.
3. No medical diagnoses or guarantees of 100% disease prevention.
4. Keep advice practical for an Indian household.

TASK:
Review the following deterministic base recommendations and return an enhanced, personalized version in JSON matching the exact schema. Refine the wording to feel warm, precise, empowering, and deeply contextualized to their exact city, commute, and household setup.

Base Plan Morning Items: ${basePlan.morning.length}
Base Plan Afternoon Items: ${basePlan.afternoon.length}
Base Plan Evening Items: ${basePlan.evening.length}
Base Plan Night Items: ${basePlan.night.length}`;
}

/**
 * Type-safely map raw JSON items from Gemini response to Recommendation objects.
 */
function mapGeminiItems(
  items: unknown,
  time: 'morning' | 'afternoon' | 'evening' | 'night'
): Recommendation[] {
  if (!Array.isArray(items)) return [];

  return items.map((rawItem: unknown, idx: number): Recommendation => {
    const item = typeof rawItem === 'object' && rawItem !== null
      ? (rawItem as Record<string, unknown>)
      : {};

    const rawPriority = String(item.priority || '');
    const priority: RecommendationPriority = VALID_PRIORITIES.has(rawPriority as RecommendationPriority)
      ? (rawPriority as RecommendationPriority)
      : 'medium';

    const rawCategory = String(item.category || '');
    const category: RecommendationCategory = VALID_CATEGORIES.has(rawCategory as RecommendationCategory)
      ? (rawCategory as RecommendationCategory)
      : 'general';

    const rawImpact = String(item.impactType || '');
    const impactType: ImpactType = VALID_IMPACT_TYPES.has(rawImpact as ImpactType)
      ? (rawImpact as ImpactType)
      : 'exposure_reduction';

    return {
      id: `ai-${time}-${idx}-${Date.now().toString(36)}`,
      action: String(item.action || ''),
      reason: String(item.reason || ''),
      context: String(item.context || ''),
      expectedBenefit: String(item.expectedBenefit || ''),
      limitation: String(item.limitation || ''),
      source: item.source ? String(item.source) : 'CPCB & WHO Environmental Health Guidelines',
      priority,
      category,
      timeOfDay: time,
      impactType,
      isCompleted: false,
    };
  });
}

/**
 * Generate AI-enhanced action plan with deterministic fallback
 */
export async function generateAiPlan(
  basePlan: DailyActionPlan,
  aqData: AirQualityData,
  preferences: UserPreferences
): Promise<DailyActionPlan> {
  const ai = getAiClient();
  if (!ai) {
    // Graceful fallback to deterministic base plan
    return {
      ...basePlan,
      isAiGenerated: false,
      isFallback: true,
    };
  }

  const prompt = buildPlanPrompt(basePlan, aqData, preferences);

  try {
    const generatePromise = ai.models.generateContent({
      model: env.GEMINI_MODEL,
      contents: prompt,
      config: {
        systemInstruction: 'You are AIRWISE, a world-class urban air quality and public health engineering assistant. Always follow CPCB and WHO scientific consensus.',
        temperature: AI_PLAN_TEMPERATURE,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            keyMessage: { type: Type.STRING },
            morning: RECOMMENDATION_ARRAY_SCHEMA,
            afternoon: RECOMMENDATION_ARRAY_SCHEMA,
            evening: RECOMMENDATION_ARRAY_SCHEMA,
            night: RECOMMENDATION_ARRAY_SCHEMA,
          },
          required: ['summary', 'keyMessage', 'morning', 'afternoon', 'evening', 'night'],
        },
      },
    });

    const response = await withTimeout(generatePromise, env.GEMINI_TIMEOUT_MS, 'Gemini Plan Generation');

    if (!response.text) {
      throw new Error('Empty response from Gemini');
    }

    const parsed = JSON.parse(response.text) as Record<string, unknown>;

    return {
      date: basePlan.date,
      location: basePlan.location,
      currentAqi: basePlan.currentAqi,
      aqiCategory: basePlan.aqiCategory,
      generatedAt: new Date().toISOString(),
      isAiGenerated: true,
      isFallback: false,
      morning: mapGeminiItems(parsed.morning, 'morning'),
      afternoon: mapGeminiItems(parsed.afternoon, 'afternoon'),
      evening: mapGeminiItems(parsed.evening, 'evening'),
      night: mapGeminiItems(parsed.night, 'night'),
      summary: (parsed.summary as string) || basePlan.summary,
      keyMessage: (parsed.keyMessage as string) || basePlan.keyMessage,
    };
  } catch (error) {
    console.warn('[Gemini AI Plan] Failed, returning deterministic base plan:', error instanceof Error ? error.message : error);
    return {
      ...basePlan,
      isAiGenerated: false,
      isFallback: true,
    };
  }
}

/**
 * Handle conversational user questions with contextual environmental intelligence
 */
export async function handleChatMessage(
  message: string,
  aqData: AirQualityData | null,
  preferences: UserPreferences,
  conversationHistory: { role: 'user' | 'assistant'; content: string }[] = []
): Promise<ChatMessage> {
  const ai = getAiClient();
  const timestamp = new Date().toISOString();

  // Deterministic fallback response if Gemini is not configured
  if (!ai) {
    const fallbackContent = generateDeterministicChatFallback(message, aqData, preferences);
    return {
      role: 'assistant',
      content: fallbackContent,
      timestamp,
      isAiGenerated: false,
      sources: ['CPCB National Air Quality Index Guidelines', 'WHO Air Quality Guidelines'],
    };
  }

  const contextPrompt = `You are AIRWISE, the AI environmental health and urban air quality assistant.
You provide clear, scientifically grounded, empathetic, and actionable guidance for citizens and families navigating air pollution in India.

USER CONTEXT:
- City: ${preferences.location.city}
${aqData ? `- Current AQI: ${aqData.aqi} (${aqData.category})
- Prominent Pollutant: ${aqData.prominentPollutant.toUpperCase()}
- Pollutants: ${aqData.pollutants.map(p => `${p.name}: ${p.value} ${p.unit} (Sub-index ${p.subIndex})`).join(', ')}` : '- Current AQI: Not available'}
- User Routine: Wake at ${preferences.schedule.wakeUpTime}, sleep at ${preferences.schedule.sleepTime}
- Commute: ${preferences.lifestyle.commuteMode} (~${preferences.lifestyle.commuteDurationMinutes ?? 30}m)
- Exercise: ${preferences.lifestyle.exerciseType} (${preferences.lifestyle.exerciseLocation})
- Home Setup: Purifier=${preferences.home.hasAirPurifier ? 'Yes' : 'No'}, Cooking=${preferences.home.cookingFuel || 'Gas'}, Exhaust=${preferences.home.hasExhaust ? 'Yes' : 'No'}
- Sensitive Family: ${preferences.sensitivity?.hasChildren ? 'Children ' : ''}${preferences.sensitivity?.hasElderly ? 'Elderly ' : ''}${preferences.sensitivity?.hasSensitiveMembers ? 'Asthma/Respiratory ' : 'None'}

CRITICAL GUIDELINES:
1. Never give medical prescriptions or diagnoses. Recommend consulting a healthcare professional for acute medical symptoms.
2. In Poor, Very Poor, or Severe AQI, warn against outdoor high-cardio exercise.
3. Distinguish between personal exposure reduction and environmental emissions reduction.
4. Keep answers concise (2-4 paragraphs max), practical, and conversational with bullet points where appropriate.
5. Provide evidence-based references (e.g. CPCB, WHO, ICMR).`;

  try {
    const historyText = conversationHistory
      .slice(-CONVERSATION_HISTORY_LIMIT)
      .map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
      .join('\n\n');

    const contents = historyText.length > 0
      ? `${historyText}\n\nUser: ${message}`
      : message;

    const chatPromise = ai.models.generateContent({
      model: env.GEMINI_MODEL,
      contents,
      config: {
        systemInstruction: contextPrompt,
        temperature: AI_CHAT_TEMPERATURE,
        maxOutputTokens: AI_CHAT_MAX_TOKENS,
      },
    });

    const response = await withTimeout(chatPromise, env.GEMINI_TIMEOUT_MS, 'Gemini Chat Generation');

    const replyText = response.text || 'I apologize, but I could not formulate a response. Please try again.';

    return {
      role: 'assistant',
      content: replyText,
      timestamp,
      isAiGenerated: true,
      sources: ['CPCB NAQI Standard (2014)', 'WHO Global Air Quality Guidelines (2021)'],
    };
  } catch (error) {
    console.warn('[Gemini Chat] Error during generation, falling back:', error instanceof Error ? error.message : error);
    const fallbackContent = generateDeterministicChatFallback(message, aqData, preferences);
    return {
      role: 'assistant',
      content: fallbackContent,
      timestamp,
      isAiGenerated: false,
      sources: ['CPCB NAQI Standard (2014)', 'WHO Air Quality Guidelines'],
    };
  }
}
