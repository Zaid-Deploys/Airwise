/**
 * AIRWISE — Deterministic Chat Fallback Templates
 *
 * Provides scientifically grounded, structured fallback responses when
 * Gemini AI is offline, unconfigured, or times out.
 */

import type { AirQualityData, UserPreferences } from '../types/index.js';

export interface FallbackContext {
  city: string;
  aqi: number;
  category: string;
  prominentPollutant: string;
  exerciseType: string;
}

export function buildFallbackContext(
  aqData: AirQualityData | null,
  preferences: UserPreferences
): FallbackContext {
  return {
    city: preferences.location.city,
    aqi: aqData?.aqi ?? 250,
    category: aqData?.category ?? 'Poor',
    prominentPollutant: aqData?.prominentPollutant.toUpperCase() ?? 'PM2.5',
    exerciseType: preferences.lifestyle.exerciseType,
  };
}

export function getExerciseFallback({ city, aqi, category, exerciseType }: FallbackContext): string {
  if (category === 'Severe' || category === 'Very Poor') {
    return `### Outdoor Exercise Advisory for ${city} (AQI: ${aqi} — ${category})\n\n**Recommendation: Avoid all strenuous outdoor exercise today.**\n\nWhen exercising vigorously outdoors in high air pollution, your respiration rate increases 3-5x, drawing fine PM2.5 and toxic aerosols deep into the alveolar regions of your lungs where they can enter the bloodstream.\n\n* **Indoor Alternatives:** Gentle yoga, indoor bodyweight exercises, or mobility workouts.\n* **Timing:** Do not attempt early morning runs as winter temperature inversions trap smog at ground level.\n* **Evidence:** CPCB and WHO guidelines advise that the cardiovascular benefits of exercise are negated by acute particulate inhalation at AQI > 200.`;
  }
  if (category === 'Poor') {
    return `### Exercise Guidance for ${city} (AQI: ${aqi} — ${category})\n\n**Recommendation: Shift workout indoors or postpone to early afternoon.**\n\nAir quality is currently in the Poor category. While brief outdoor walks are acceptable for healthy individuals, prolonged aerobic exercise (running, cycling) will cause throat irritation and increased oxidative lung stress.\n\n* **Safe Action:** Exercise indoors, or wait until 1:00 PM – 3:30 PM when solar heating raises the atmospheric boundary layer, reducing ground-level pollution concentrations.`;
  }
  return `### Exercise Guidance for ${city} (AQI: ${aqi} — ${category})\n\n**Recommendation: Outdoor exercise is generally acceptable.**\n\nAir quality is in the ${category} category. You can proceed with your regular outdoor ${exerciseType} routine. Choose green parks and tree-lined avenues rather than roadsides with heavy motor traffic.`;
}

export function getVentilationFallback({ city, aqi, category }: FallbackContext): string {
  if (category === 'Poor' || category === 'Very Poor' || category === 'Severe') {
    return `### Ventilation Advisory for ${city} (AQI: ${aqi} — ${category})\n\n**Recommendation: Keep windows and balcony doors sealed.**\n\nOutdoor air contains dangerous concentrations of fine particulate matter (PM2.5). Opening windows in the morning or evening rush hours will rapidly compromise your indoor living areas.\n\n* **Optimal Window:** If indoor spaces feel stuffy, crack cross-ventilation windows for only 10–15 minutes between 1:00 PM and 3:00 PM (when ambient dispersion is at its peak).\n* **Cooking:** Ensure your kitchen exhaust fan is operating whenever cooking to expel indoor combustion gases without opening outside windows.`;
  }
  return `### Ventilation Guidance for ${city} (AQI: ${aqi} — ${category})\n\n**Recommendation: Open windows for 20–30 minutes for cross-ventilation.**\n\nWith ${category} air quality (${aqi}), natural morning ventilation will refresh stale indoor air, flush out accumulated CO2 from overnight sleep, and reduce volatile organic compounds (VOCs).`;
}

export function getPurifierFallback(): string {
  return `### Indoor Air Quality & Purifier Best Practices\n\n1. **Purifier Placement:** Place the unit in the bedroom or living area at least 30 cm away from walls and curtains so airflow is unobstructed.\n2. **Run Time:** Air purifiers are most effective when run continuously on low/auto mode with closed doors and windows.\n3. **Without a Purifier:** \n   - Wet-mop floors with microfiber cloths (never dry-sweep with brooms, which resuspends settled PM2.5 for hours).\n   - Avoid burning incense (agarbatti), dhoop, and mosquito coils inside closed spaces.\n   - Seal micro-cracks under exterior doors with draft stoppers.`;
}

export function getCommuteFallback(): string {
  return `### Commute & Respiratory Protection Guide\n\n* **Mask Type:** Only certified **N95 / FFP2 / KN95** respirators with an airtight perimeter seal provide protection against PM2.5 particles. Surgical masks and cloth bandanas allow >70% of fine particles to leak around the sides.\n* **In-Car Travel:** Turn car AC to **Recirculation Mode** to stop drawing contaminated outside air into the passenger compartment.\n* **Two-Wheelers & Autos:** Always wear your N95 respirator snugly over your nose and chin to shield against intense ground-level diesel particulate exhaust in stop-and-go traffic.`;
}

export function getDefaultFallback({ city, aqi, category, prominentPollutant }: FallbackContext): string {
  return `### AIRWISE Assistant for ${city}\n\nCurrent ambient conditions in **${city}** are at **AQI ${aqi} (${category})** with **${prominentPollutant}** as the dominant pollutant.\n\n* **Daily Plan:** Review your personalized Daily Action Plan for tailored morning, afternoon, evening, and night recommendations.\n* **Indoor Air:** Check the Indoor Air Guide for room-by-room pollutant reduction advice.\n* **Sustainable Alternatives:** Explore low-emission transportation and household alternatives that reduce your carbon footprint while guarding your respiratory health.\n\n*Feel free to ask specific questions about your daily commute, exercise schedule, window ventilation timing, or indoor purifier setup!*`;
}

/**
 * Match a user message to an appropriate deterministic advisory.
 */
export function generateDeterministicChatFallback(
  message: string,
  aqData: AirQualityData | null,
  preferences: UserPreferences
): string {
  const lower = message.toLowerCase();
  const context = buildFallbackContext(aqData, preferences);

  if (lower.includes('exercise') || lower.includes('run') || lower.includes('walk') || lower.includes('jog') || lower.includes('outside')) {
    return getExerciseFallback(context);
  }

  if (lower.includes('ventilate') || lower.includes('window') || lower.includes('fresh air')) {
    return getVentilationFallback(context);
  }

  if (lower.includes('purifier') || lower.includes('filter') || lower.includes('indoor')) {
    return getPurifierFallback();
  }

  if (lower.includes('commute') || lower.includes('travel') || lower.includes('mask') || lower.includes('n95')) {
    return getCommuteFallback();
  }

  return getDefaultFallback(context);
}
