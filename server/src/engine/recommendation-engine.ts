/**
 * AIRWISE — Deterministic Recommendation Engine (Orchestrator)
 *
 * Coordinates domain-specific recommendation generators based on:
 * 1. Current CPCB AQI and individual pollutant concentrations
 * 2. User schedule (wake, sleep, work)
 * 3. User lifestyle (commute mode, exercise type, location, timing, outdoor habits)
 * 4. Household setup (ventilation, purifier, cooking fuel, exhaust)
 * 5. Sensitive members (children, elderly, respiratory issues)
 *
 * Core Safety Principles:
 * - Exposure reduction ALWAYS trumps emission reduction in high pollution.
 * - Strenuous outdoor exercise is strictly prohibited in Poor, Very Poor, and Severe AQI.
 * - Non-existent appliances (e.g. exhaust fans) are never instructed to be operated.
 * - Context-sensitive priority calibration: reserve 'critical' for genuinely urgent health protections.
 * - Transparent trade-offs, evidence citations, and no fabricated clinical claims.
 */

import type {
  AirQualityData,
  UserPreferences,
  DailyActionPlan,
  Recommendation,
  IndoorRecommendation,
  SustainableAlternative,
  RoomType,
  TimeOfDay,
  AqiCategory,
} from '../types/index.js';

import {
  createAqiFlags,
  createSensitivityFlags,
  generateExerciseRecommendation,
  generateCommuteRecommendation,
  generateMorningVentilation,
  generateAfternoonVentilation,
  generateVulnerableGroupRecommendation,
  generateCookingRecommendation,
  generateEveningCommuteRec,
  generateEveningAirCareRec,
  generateIncenseRec,
  generateSleepRec,
  generateAirwayCareRec,
  generateIndoorRecommendations as generateIndoorModule,
  generateSustainableAlternatives as generateSustainableModule,
} from './recommendations/index.js';

/**
 * Factory that returns a scoped ID generator.
 * Combines prefix, base-36 timestamp, a pseudo-random instance seed,
 * and a per-instance sequential counter.
 *
 * This guarantees:
 * 1. Monotonic ordering and strict uniqueness within a single generator instance (via counter).
 * 2. Practical collision resistance across concurrent or back-to-back requests
 *    occurring in the same millisecond within warm serverless instances (via instance seed).
 */
export function makeIdGenerator(): (prefix: string) => string {
  let counter = 0;
  const instanceSeed = Math.random().toString(36).slice(2, 8).padEnd(6, '0');
  return (prefix: string): string => {
    counter += 1;
    return `${prefix}-${Date.now().toString(36)}-${instanceSeed}-${counter}`;
  };
}

/**
 * Generates human-readable summary and keyMessage advisory for the action plan.
 */
function getPlanSummaryAndKeyMessage(
  category: AqiCategory,
  aqi: number
): { summary: string; keyMessage: string } {
  if (category === 'Severe') {
    return {
      keyMessage: 'EMERGENCY AIR ADVISORY: Severe air pollution. Stay indoors, eliminate all outdoor exertion, and keep rooms strictly sealed with air purification.',
      summary: `Today's AQI is in the SEVERE zone (${aqi}). Outdoor exposure represents a serious health hazard for all individuals. Prioritize remaining indoors, utilizing certified N95 respirators if transit is unavoidable, keeping indoor spaces sealed, and monitoring vulnerable family members.`,
    };
  }

  if (category === 'Very Poor') {
    return {
      keyMessage: 'VERY POOR AIR: Protect your lungs by relocating all exercise indoors and wearing N95 masks during transit.',
      summary: `Current AQI is Very Poor (${aqi}). Vulnerable groups, children, and elderly members should remain indoors with activity levels kept low. Limit non-essential travel and optimize indoor air filtration.`,
    };
  }

  if (category === 'Poor') {
    return {
      keyMessage: 'POOR AIR: Reduce prolonged outdoor exposure, switch workouts indoors, and optimize ventilation timing.',
      summary: `Air quality is currently Poor (${aqi}). Temperature inversions trap pollution during morning and evening rush hours. Midday hours offer relatively better dispersion if ventilation is needed. Protect yourself during transit.`,
    };
  }

  if (category === 'Moderate') {
    return {
      keyMessage: 'MODERATE AIR: Sensitive individuals should limit prolonged outdoor exertion; routine outdoor tasks are acceptable for healthy adults.',
      summary: `AQI is Moderate (${aqi}). Healthy individuals can proceed with typical routines with reasonable precautions. Sensitive household members should take breaks during strenuous outdoor exertion.`,
    };
  }

  if (category === 'Satisfactory') {
    return {
      keyMessage: 'SATISFACTORY AIR: Acceptable ambient air quality. Normal outdoor activities and natural ventilation can proceed.',
      summary: `Current AQI is Satisfactory (${aqi}). Atmospheric conditions are broadly favorable. Sensitive individuals with respiratory conditions should monitor symptoms during prolonged strenuous exertion.`,
    };
  }

  return {
    keyMessage: 'GOOD AIR: Clean ambient air quality. Outdoor activities, workouts, and natural cross-ventilation are encouraged today.',
    summary: `Current AQI is Good (${aqi}). Excellent atmospheric conditions for all age groups to enjoy outdoor activities and ventilate living spaces.`,
  };
}

/**
 * Generate a complete, personalized Daily Action Plan
 */
export function generateDailyPlan(
  aqData: AirQualityData,
  preferences: UserPreferences
): DailyActionPlan {
  const createId = makeIdGenerator();
  const { aqi, category } = aqData;
  const aqiFlags = createAqiFlags(category, aqi);
  const sensitivityFlags = createSensitivityFlags(preferences);

  const morning: Recommendation[] = [];
  const afternoon: Recommendation[] = [];
  const evening: Recommendation[] = [];
  const night: Recommendation[] = [];

  const addToSlot = (time: TimeOfDay, rec: Recommendation) => {
    rec.timeOfDay = time;
    if (time === 'morning') morning.push(rec);
    else if (time === 'afternoon') afternoon.push(rec);
    else if (time === 'evening') evening.push(rec);
    else night.push(rec);
  };

  // 1. Exercise recommendation (placed by exerciseTime preference)
  const exerciseSlot: TimeOfDay = preferences.lifestyle.exerciseTime || 'morning';
  const exerciseRec = generateExerciseRecommendation(createId, preferences, aqiFlags, exerciseSlot);
  if (exerciseRec) {
    addToSlot(exerciseSlot, exerciseRec);
  }

  // 2. Morning commute recommendations (all 8 modes supported)
  const commuteRec = generateCommuteRecommendation(createId, preferences, aqiFlags);
  if (commuteRec) {
    morning.push(commuteRec);
  }

  // 3. Morning ventilation recommendation
  morning.push(generateMorningVentilation(createId, preferences, aqiFlags));

  // 4. Vulnerable household personalization (all 6 tiers)
  const vulnRec = generateVulnerableGroupRecommendation(createId, aqiFlags, sensitivityFlags);
  if (vulnRec) {
    morning.push(vulnRec);
  }

  // 5. Afternoon cooking (source control & realistic ventilation)
  afternoon.push(generateCookingRecommendation(createId, preferences, aqiFlags));

  // 6. Afternoon window ventilation & errands
  const afternoonVentRecs = generateAfternoonVentilation(createId, preferences, aqiFlags);
  afternoon.push(...afternoonVentRecs);

  // 7. Evening commute & rush hour
  const eveningCommuteRec = generateEveningCommuteRec(createId, preferences, aqiFlags);
  if (eveningCommuteRec) {
    evening.push(eveningCommuteRec);
  }

  // 8. Evening indoor air purifier / damp cleaning
  evening.push(generateEveningAirCareRec(createId, preferences, aqiFlags));

  // 9. Indoor incense & combustion awareness
  evening.push(generateIncenseRec(createId, aqiFlags));

  // 10. Night sleep environment
  night.push(generateSleepRec(createId, preferences, aqiFlags));

  // 11. Overnight hydration and airway care
  const airwayCareRec = generateAirwayCareRec(createId, aqiFlags);
  if (airwayCareRec) {
    night.push(airwayCareRec);
  }

  const { summary, keyMessage } = getPlanSummaryAndKeyMessage(category, aqi);

  return {
    date: new Date().toISOString().slice(0, 10),
    location: preferences.location.city,
    currentAqi: aqi,
    aqiCategory: category,
    generatedAt: new Date().toISOString(),
    isAiGenerated: false,
    isFallback: false,
    morning,
    afternoon,
    evening,
    night,
    summary,
    keyMessage,
  };
}

/**
 * Generate room-specific indoor air quality recommendations
 */
export function generateIndoorRecommendations(
  aqData: AirQualityData,
  preferences: UserPreferences,
  room?: RoomType
): IndoorRecommendation[] {
  const createId = makeIdGenerator();
  return generateIndoorModule(aqData, preferences, createId, room);
}

/**
 * Generate evidence-based sustainable alternatives tailored to user's lifestyle
 */
export function generateSustainableAlternatives(
  aqData: AirQualityData,
  preferences: UserPreferences
): SustainableAlternative[] {
  const createId = makeIdGenerator();
  return generateSustainableModule(aqData, preferences, createId);
}
