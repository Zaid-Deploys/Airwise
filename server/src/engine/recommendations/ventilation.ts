/**
 * Ventilation recommendation generators (morning and afternoon).
 */

import type { Recommendation, UserPreferences, AqiFlags } from './types.js';

/** Morning ventilation recommendation. */
export function generateMorningVentilation(
  createId: (prefix: string) => string,
  prefs: UserPreferences,
  flags: AqiFlags
): Recommendation {
  const { aqi, category, isSevere, isVeryPoor, isPoor, isModerate } = flags;

  if (isSevere) {
    return {
      id: createId('rec-m-vent'),
      action: 'Keep exterior windows and balcony doors strictly sealed during morning hours',
      reason: `Severe AQI (${aqi}). Morning temperature inversion traps hazardous particulate matter near ground level between 6:00 AM and 10:00 AM.`,
      context: `Home ventilation setup: ${prefs.home.ventilationType}.`,
      expectedBenefit: 'Maintains an indoor particulate buffer, preventing dense outdoor smog from penetrating living spaces.',
      limitation: 'May increase indoor stuffiness; rely on indoor air circulation fans rather than opening exterior windows.',
      source: 'MoHFW Health Advisory (Nov 2025); CPCB Guidelines',
      priority: 'critical',
      category: 'ventilation',
      timeOfDay: 'morning',
      impactType: 'exposure_reduction',
      isCompleted: false,
    };
  } else if (isVeryPoor || isPoor) {
    return {
      id: createId('rec-m-vent'),
      action: 'Keep exterior windows and balcony doors closed during early morning hours',
      reason: `Morning temperature inversion traps ground-level pollution between 6:00 AM and 10:00 AM in ${category} air (${aqi}).`,
      context: `Home ventilation setup: ${prefs.home.ventilationType}.`,
      expectedBenefit: 'Maintains indoor air cleanliness and blocks peak morning traffic soot infiltration.',
      limitation: 'Rely on internal air movement; ventilate conditionally only during afternoon dispersion if necessary.',
      source: 'CPCB & Central Building Research Institute (CBRI) Indoor Guidelines',
      priority: 'high',
      category: 'ventilation',
      timeOfDay: 'morning',
      impactType: 'exposure_reduction',
      isCompleted: false,
    };
  } else if (isModerate) {
    return {
      id: createId('rec-m-vent'),
      action: 'Brief morning ventilation is acceptable; close street-facing windows during peak rush hour',
      reason: `Moderate AQI (${aqi}). Morning air can refresh the home, but immediate traffic plumes should be avoided.`,
      context: 'Daily home air exchange.',
      expectedBenefit: 'Flushes overnight CO2 while minimizing vehicle exhaust intrusion.',
      limitation: 'Close windows if neighborhood dust or localized burning is observed.',
      source: 'CPCB Guidelines',
      priority: 'low',
      category: 'ventilation',
      timeOfDay: 'morning',
      impactType: 'health_benefit',
      isCompleted: false,
    };
  } else {
    return {
      id: createId('rec-m-vent'),
      action: 'Open cross-ventilation windows for 20–30 minutes to flush stale indoor air and reduce CO2',
      reason: `Outdoor air is ${category} (AQI: ${aqi}). Atmospheric conditions are clean and favorable for thorough natural ventilation.`,
      context: 'Daily home air exchange.',
      expectedBenefit: 'Expels indoor volatile organic compounds (VOCs) and accumulated night-time CO2 safely.',
      limitation: 'Close windows if direct construction dust or garden burning occurs nearby.',
      source: 'ASHRAE Standard 62.1; CPCB National Air Quality Index',
      priority: 'low',
      category: 'ventilation',
      timeOfDay: 'morning',
      impactType: 'health_benefit',
      isCompleted: false,
    };
  }
}

/** Afternoon ventilation and errand recommendations. */
export function generateAfternoonVentilation(
  createId: (prefix: string) => string,
  prefs: UserPreferences,
  flags: AqiFlags
): Recommendation[] {
  const { isSevere, isVeryPoor, isPoor } = flags;
  const recs: Recommendation[] = [];

  if (isSevere) {
    recs.push({
      id: createId('rec-a-vent'),
      action: 'Maintain sealed indoor environment throughout the afternoon; do not open windows for ventilation',
      reason: 'Even during midday atmospheric lift, Severe category air remains hazardous for direct home ingress.',
      context: 'Sealed indoor environment during Severe smog.',
      expectedBenefit: 'Prevents acute indoor PM2.5 spikes from outdoor infiltration.',
      limitation: 'If indoor cooking fumes, moisture, or stuffiness accumulate, briefly crack a window on the side of the home facing away from streets while running an exhaust fan, then reseal promptly.',
      source: 'Ministry of Health and Family Welfare (MoHFW) Health Advisory on Air Pollution (Nov 2025)',
      priority: 'high',
      category: 'ventilation',
      timeOfDay: 'afternoon',
      impactType: 'exposure_reduction',
      isCompleted: false,
    });
  } else if (isVeryPoor || isPoor) {
    recs.push({
      id: createId('rec-a-vent'),
      action: 'Conditional afternoon ventilation: open windows only between 12:00 PM and 4:00 PM if indoor air requires refreshing',
      reason: 'Solar heating elevates the atmospheric boundary layer during midday (12 PM – 4 PM), providing relatively better pollutant dispersion compared to morning and evening inversions.',
      context: 'Government of India Health Advisory (Nov 2025) on diurnal ventilation timing.',
      expectedBenefit: 'Permits necessary air exchange to flush accumulated indoor CO2 and moisture when ambient dispersion is relatively favorable.',
      limitation: 'This is not a guaranteed clean-air window. If visible haze, burning odors, or heavy nearby traffic are present, keep windows closed. Always prioritize indoor source control.',
      source: 'MoHFW Health Advisory (Nov 2025); CPCB Guidelines',
      priority: 'medium',
      category: 'ventilation',
      timeOfDay: 'afternoon',
      impactType: 'health_benefit',
      isCompleted: false,
    });
  }

  // Afternoon errands (always added)
  recs.push({
    id: createId('rec-a-errand'),
    action: 'Combine multiple errands into a single consolidated trip during off-peak hours',
    reason: 'Cold vehicle starts consume up to twice as much fuel and produce high emissions during initial engine warm-up.',
    context: `Urban activity planning in ${prefs.location.city}.`,
    expectedBenefit: 'Reduces personal road travel exposure, saves vehicle fuel, and cuts localized stop-and-go emissions.',
    limitation: 'Requires pre-planning errands in chronological or geographic sequence.',
    source: 'BEE (Bureau of Energy Efficiency) Urban Transport Conservation Guide',
    priority: 'low',
    category: 'sustainable',
    timeOfDay: 'afternoon',
    impactType: 'both',
    isCompleted: false,
  });

  return recs;
}
