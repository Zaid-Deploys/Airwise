/**
 * Evening and night recommendation generators.
 *
 * Covers: evening commute, air purifier / damp cleaning,
 * incense awareness, sleep environment, and overnight airway care.
 */

import type { Recommendation, UserPreferences, AqiFlags } from './types.js';

/** Evening commute staggering recommendation. */
export function generateEveningCommuteRec(
  createId: (prefix: string) => string,
  prefs: UserPreferences,
  flags: AqiFlags
): Recommendation | null {
  const { aqi, category, isPoorOrWorse, isSevereOrVeryPoor } = flags;
  const commute = prefs.lifestyle.commuteMode;
  if (!isPoorOrWorse || commute === 'work_from_home') return null;

  return {
    id: createId('rec-e-com'),
    action: 'Stagger evening return departure away from peak rush hour (avoid 6:30 PM – 8:30 PM if flexible)',
    reason: `Evening rush hour coincides with sunset cooling, which collapses the boundary layer and traps vehicle emissions close to the street level (${category}, AQI: ${aqi}).`,
    context: `Commute mode: ${commute}. Evening ambient AQI: ${aqi}.`,
    expectedBenefit: 'Reduces commute travel time and drops peak roadside toxic gas inhalation (NO2, Benzene).',
    limitation: 'Depends on workplace flexibility and transit scheduling.',
    source: 'Central Pollution Control Board Urban Emissions Inventory',
    priority: isSevereOrVeryPoor ? 'high' : 'medium',
    category: 'commute',
    timeOfDay: 'evening',
    impactType: 'both',
    isCompleted: false,
  };
}

/** Evening air purifier or damp-cleaning recommendation. */
export function generateEveningAirCareRec(
  createId: (prefix: string) => string,
  prefs: UserPreferences,
  flags: AqiFlags
): Recommendation {
  const { aqi, category, isSevereOrVeryPoor, isPoor, isPoorOrWorse, isModerate } = flags;

  if (prefs.home.hasAirPurifier) {
    if (isSevereOrVeryPoor) {
      return {
        id: createId('rec-e-pur'),
        action: 'Operate bedroom air purifier per manufacturer room-size specifications; verify filters are clean',
        reason: `During high ambient pollution (${category}, AQI: ${aqi}), indoor PM2.5 builds up through infiltration. A properly sized HEPA purifier maintains an indoor clean-air buffer.`,
        context: 'Air purifier available in household.',
        expectedBenefit: 'Lowers indoor PM2.5 concentrations in sleeping quarters during nighttime inversion hours.',
        limitation: 'Ensure air purifier does not use ozone generation (ionizers or electrostatic devices without ozone filters). Follow manufacturer filter replacement schedules.',
        source: 'MoHFW Health Advisory (Nov 2025); AHAM CADR Guidelines',
        priority: 'high',
        category: 'indoor_air',
        timeOfDay: 'evening',
        impactType: 'exposure_reduction',
        isCompleted: false,
      };
    } else if (isPoor || isModerate) {
      return {
        id: createId('rec-e-pur'),
        action: 'Run bedroom air purifier on medium in the evening with doors and windows closed',
        reason: 'Pre-cleans the room before bedtime to lower particulate exposure during resting hours.',
        context: 'Air purifier available in household.',
        expectedBenefit: 'Brings bedroom air through air changes to lower baseline PM2.5 before sleep.',
        limitation: 'Ensure purifier intake is unobstructed. Clean pre-filters periodically per manufacturer instructions.',
        source: 'AHAM Guidelines; MoHFW Advisory',
        priority: isPoor ? 'high' : 'medium',
        category: 'indoor_air',
        timeOfDay: 'evening',
        impactType: 'exposure_reduction',
        isCompleted: false,
      };
    } else {
      return {
        id: createId('rec-e-pur'),
        action: 'Air purifier maintenance: inspect pre-filters and run on low or auto as needed',
        reason: `Outdoor air is clean (${category}, AQI: ${aqi}). Purifier operation is elective and can focus on routine dust and allergen control.`,
        context: 'Air purifier available in clean ambient conditions.',
        expectedBenefit: 'Maintains appliance readiness and captures localized household dust.',
        limitation: 'Continuous high-speed operation is unnecessary in clean ambient conditions.',
        source: 'AHAM Guidelines',
        priority: 'low',
        category: 'indoor_air',
        timeOfDay: 'evening',
        impactType: 'health_benefit',
        isCompleted: false,
      };
    }
  } else {
    // No air purifier
    if (isPoorOrWorse) {
      return {
        id: createId('rec-e-nopur'),
        action: 'Damp-mop hard floors with microfiber cloth instead of dry sweeping; use door sweeps',
        reason: 'Dry sweeping with traditional brooms resuspends settled fine dust into the air for hours. Damp mopping captures particles safely.',
        context: 'Household without mechanical air purifier during elevated pollution.',
        expectedBenefit: 'Eliminates dust resuspension, reducing indoor particulate spikes without specialized machinery.',
        limitation: 'Damp mopping captures settled dust on surfaces; it does not filter suspended airborne ultrafine particles.',
        source: 'US EPA Indoor Air Quality Tools for Schools; CPCB Advisory',
        priority: isSevereOrVeryPoor ? 'high' : 'medium',
        category: 'indoor_air',
        timeOfDay: 'evening',
        impactType: 'exposure_reduction',
        isCompleted: false,
      };
    } else if (isModerate) {
      return {
        id: createId('rec-e-nopur'),
        action: 'Damp-mop floors with damp microfiber cloth instead of dry sweeping',
        reason: 'Captures floor dust without resuspending fine particulates into the living area.',
        context: 'Routine household dust management.',
        expectedBenefit: 'Keeps settled particulate matter low.',
        limitation: 'Use damp cotton or microfiber mops.',
        source: 'CPCB Advisory',
        priority: 'medium',
        category: 'indoor_air',
        timeOfDay: 'evening',
        impactType: 'exposure_reduction',
        isCompleted: false,
      };
    } else {
      return {
        id: createId('rec-e-nopur'),
        action: 'Routine housekeeping: damp-wipe surfaces to keep household dust low',
        reason: `Outdoor air is ${category} (AQI: ${aqi}). Standard cleaning maintains a comfortable, dust-free indoor environment.`,
        context: 'Routine housekeeping in clean air.',
        expectedBenefit: 'Maintains general indoor hygiene.',
        limitation: 'None.',
        source: 'CPCB Advisory',
        priority: 'low',
        category: 'indoor_air',
        timeOfDay: 'evening',
        impactType: 'health_benefit',
        isCompleted: false,
      };
    }
  }
}

/** Indoor incense/combustion awareness recommendation. */
export function generateIncenseRec(
  createId: (prefix: string) => string,
  flags: AqiFlags
): Recommendation {
  const { aqi, category, isPoorOrWorse } = flags;

  if (isPoorOrWorse) {
    return {
      id: createId('rec-e-incense'),
      action: 'Avoid burning agarbatti (incense), dhoop, mosquito coils, or decorative candles in enclosed rooms',
      reason: `Indoor combustion sources generate concentrated localized spikes of PM2.5, benzene, and formaldehyde that compound outdoor smog burdens (${category}, AQI: ${aqi}).`,
      context: 'Evening religious rituals or insect repellent habits during high pollution episodes.',
      expectedBenefit: 'Prevents extreme localized indoor pollution spikes that aggravate respiratory passages.',
      limitation: 'Use liquid vaporizer repellents or LED diyas; if burning incense for rituals, perform near external openings or in well-ventilated courtyards.',
      source: 'National Institute of Environmental Health Sciences (NIEHS); MoHFW Advisory',
      priority: 'medium',
      category: 'indoor_air',
      timeOfDay: 'evening',
      impactType: 'exposure_reduction',
      isCompleted: false,
    };
  } else {
    return {
      id: createId('rec-e-incense'),
      action: 'Minimize burning incense or mosquito coils in closed rooms; ensure good ventilation during rituals',
      reason: 'A burning incense stick or mosquito coil in a closed room can produce substantial particulate concentrations and volatile organics.',
      context: 'Routine indoor combustion awareness.',
      expectedBenefit: 'Maintains clean indoor air quality during evening rituals.',
      limitation: 'Ensure rooms have cross-ventilation when burning incense.',
      source: 'NIEHS Indoor Air Studies',
      priority: 'low',
      category: 'indoor_air',
      timeOfDay: 'evening',
      impactType: 'health_benefit',
      isCompleted: false,
    };
  }
}

/** Night sleep environment recommendation. */
export function generateSleepRec(
  createId: (prefix: string) => string,
  prefs: UserPreferences,
  flags: AqiFlags
): Recommendation {
  const { aqi, category, isSevereOrVeryPoor, isPoor, isModerate } = flags;

  if (isSevereOrVeryPoor) {
    return {
      id: createId('rec-n-sleep'),
      action: 'Ensure bedroom is sealed overnight; close windows to block nighttime pollution infiltration',
      reason: `Night-time temperatures cause atmospheric subsidence, concentrating ambient pollution into the early morning hours (${category}, AQI: ${aqi}).`,
      context: `Sleeping hours: ${prefs.schedule.sleepTime} to ${prefs.schedule.wakeUpTime}.`,
      expectedBenefit: 'Protects the respiratory tract during continuous resting ventilation.',
      limitation: 'Use an interior ceiling fan on low-medium to maintain air movement without pulling in outside air.',
      source: 'MoHFW Air Pollution Advisory; Sleep Medicine Reviews',
      priority: 'high',
      category: 'indoor_air',
      timeOfDay: 'night',
      impactType: 'exposure_reduction',
      isCompleted: false,
    };
  } else if (isPoor) {
    return {
      id: createId('rec-n-sleep'),
      action: 'Keep bedroom windows closed overnight to prevent nighttime pollution drift',
      reason: 'Cooling evening air can bring elevated ground-level particulate concentrations into open windows.',
      context: `Sleeping hours: ${prefs.schedule.sleepTime} to ${prefs.schedule.wakeUpTime}.`,
      expectedBenefit: 'Shields sleeping quarters from nighttime particulate intrusion.',
      limitation: 'Keep interior bedroom door slightly ajar to maintain airflow.',
      source: 'CPCB Guidelines',
      priority: 'medium',
      category: 'indoor_air',
      timeOfDay: 'night',
      impactType: 'exposure_reduction',
      isCompleted: false,
    };
  } else if (isModerate) {
    return {
      id: createId('rec-n-sleep'),
      action: 'Maintain comfortable sleeping environment; keep street-facing windows closed if near heavy traffic',
      reason: `Moderate AQI (${aqi}). Closing street-facing windows avoids roadside particulate spikes.`,
      context: `Sleeping hours: ${prefs.schedule.sleepTime} to ${prefs.schedule.wakeUpTime}.`,
      expectedBenefit: 'Ensures undisturbed sleep with stable indoor air quality.',
      limitation: 'None.',
      source: 'CPCB Guidelines',
      priority: 'low',
      category: 'indoor_air',
      timeOfDay: 'night',
      impactType: 'health_benefit',
      isCompleted: false,
    };
  } else {
    return {
      id: createId('rec-n-sleep'),
      action: 'Maintain comfortable bedroom ventilation; clean outdoor air supports restorative sleep and low CO2',
      reason: `Outdoor air is clean (${category}, AQI: ${aqi}). Normal ventilation keeps indoor CO2 low and supports deep sleep.`,
      context: `Sleeping hours: ${prefs.schedule.sleepTime} to ${prefs.schedule.wakeUpTime}.`,
      expectedBenefit: 'Low indoor CO2 levels prevent morning grogginess and support restful sleep.',
      limitation: 'None under current atmospheric conditions.',
      source: 'ASHRAE Indoor Air Quality Guidelines',
      priority: 'low',
      category: 'indoor_air',
      timeOfDay: 'night',
      impactType: 'health_benefit',
      isCompleted: false,
    };
  }
}

/** Overnight hydration and airway care recommendation. */
export function generateAirwayCareRec(
  createId: (prefix: string) => string,
  flags: AqiFlags
): Recommendation | null {
  const { aqi, category, isModerateOrWorse } = flags;
  if (!isModerateOrWorse) return null;

  return {
    id: createId('rec-n-care'),
    action: 'Stay well hydrated and consider a warm saline gargle before sleep',
    reason: `Fine particulate exposure and dry air can irritate upper respiratory mucous membranes (${category}, AQI: ${aqi}).`,
    context: `Current AQI: ${aqi} (${category}).`,
    expectedBenefit: 'Hydrates upper airway linings, soothing throat irritation and supporting natural mucosal clearance.',
    limitation: 'This is a supportive comfort measure and does not substitute for medical treatment or exposure avoidance.',
    source: 'Indian Academy of Pediatrics & Chest Society Guidelines',
    priority: 'low',
    category: 'general',
    timeOfDay: 'night',
    impactType: 'health_benefit',
    isCompleted: false,
  };
}
