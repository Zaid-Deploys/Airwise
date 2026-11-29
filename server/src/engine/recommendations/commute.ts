/**
 * Morning commute recommendation generator.
 *
 * Covers all 8 supported commute modes with AQI-tier-specific guidance:
 * bicycle/walk, motorcycle/auto_rickshaw, car, metro, bus, work_from_home.
 */

import type { Recommendation, UserPreferences, AqiFlags } from './types.js';

export function generateCommuteRecommendation(
  createId: (prefix: string) => string,
  prefs: UserPreferences,
  flags: AqiFlags
): Recommendation | null {
  const { aqi, category, isSevereOrVeryPoor, isPoor, isPoorOrWorse, isModerate } = flags;
  const commute = prefs.lifestyle.commuteMode;

  if (commute === 'bicycle' || commute === 'walk') {
    return generateActiveCommuteRec(createId, commute, aqi, category, isSevereOrVeryPoor, isPoor, isModerate);
  } else if (commute === 'motorcycle' || commute === 'auto_rickshaw') {
    return generateOpenTransitRec(createId, commute, prefs, aqi, category, isSevereOrVeryPoor, isPoor, isModerate);
  } else if (commute === 'car') {
    return generateCarRec(createId, aqi, category, isPoorOrWorse, isModerate);
  } else if (commute === 'metro') {
    return generateMetroRec(createId, aqi, category, isPoorOrWorse, isModerate);
  } else if (commute === 'bus') {
    return generateBusRec(createId, aqi, category, isPoorOrWorse, isModerate);
  } else if (commute === 'work_from_home') {
    return generateWfhRec(createId, aqi, category, isPoorOrWorse);
  }
  return null;
}

function generateActiveCommuteRec(
  createId: (prefix: string) => string, commute: string,
  aqi: number, category: string,
  isSevereOrVeryPoor: boolean, isPoor: boolean, isModerate: boolean
): Recommendation {
  if (isSevereOrVeryPoor) {
    return {
      id: createId('rec-m-com'),
      action: 'If active commute is unavoidable, use a well-fitted particulate respirator (such as N95/FFP2) or switch to closed transit',
      reason: `Active commuting in AQI ${aqi} (${category}) increases breathing rate, which can increase particulate inhalation along traffic corridors.`,
      context: `Commute mode: ${commute}. Active commute during high ambient pollution.`,
      expectedBenefit: 'Particulate respirators help reduce inhalation of airborne particles when an effective face seal is maintained.',
      limitation: 'Cloth or standard surgical masks provide minimal particulate filtration. Respirators increase breathing resistance during exertion and do not substitute for avoiding high-pollution exposure.',
      source: 'MoHFW Health Advisory on Air Pollution (November 2025)',
      priority: 'critical',
      category: 'commute',
      timeOfDay: 'morning',
      impactType: 'exposure_reduction',
      isCompleted: false,
    };
  } else if (isPoor) {
    return {
      id: createId('rec-m-com'),
      action: 'Wear a well-fitted certified N95 mask or choose closed public transport during morning inversion hours',
      reason: `Ambient air is Poor (${aqi}). Active commuting on roadways exposes pedestrians and cyclists to concentrated vehicle exhaust.`,
      context: `Active commute: ${commute}.`,
      expectedBenefit: 'Significantly reduces inhalation of fine particulate matter (PM2.5) and diesel soot.',
      limitation: 'Ensure mask fits snugly over the bridge of the nose and chin.',
      source: 'CPCB NAQI Advisory',
      priority: 'high',
      category: 'commute',
      timeOfDay: 'morning',
      impactType: 'exposure_reduction',
      isCompleted: false,
    };
  } else if (isModerate) {
    return {
      id: createId('rec-m-com'),
      action: `Proceed with active commute (${commute}) via low-traffic secondary streets; wear a mask if sensitive`,
      reason: `AQI is Moderate (${aqi}). Choosing secondary streets keeps you away from arterial vehicle exhaust plumes.`,
      context: `Commute: ${commute}.`,
      expectedBenefit: 'Reduces roadside nitrogen dioxide and particulate inhalation.',
      limitation: 'Secondary routes may slightly increase travel distance.',
      source: 'Clean Air Asia Sustainable Urban Mobility Guide',
      priority: 'medium',
      category: 'commute',
      timeOfDay: 'morning',
      impactType: 'both',
      isCompleted: false,
    };
  } else {
    return {
      id: createId('rec-m-com'),
      action: `Proceed with active commute (${commute}) via low-traffic secondary streets`,
      reason: `AQI is ${category} (${aqi}). Atmospheric conditions are clean and favorable for active walking or cycling.`,
      context: `Green commute: ${commute}.`,
      expectedBenefit: 'Zero tailpipe emissions and personal fitness benefit in clean air.',
      limitation: 'None under current ambient conditions.',
      source: 'Clean Air Asia Sustainable Urban Mobility Guide',
      priority: 'low',
      category: 'commute',
      timeOfDay: 'morning',
      impactType: 'both',
      isCompleted: false,
    };
  }
}

function generateOpenTransitRec(
  createId: (prefix: string) => string, commute: string,
  prefs: UserPreferences,
  aqi: number, category: string,
  isSevereOrVeryPoor: boolean, isPoor: boolean, isModerate: boolean
): Recommendation {
  if (isSevereOrVeryPoor) {
    return {
      id: createId('rec-m-com'),
      action: 'If open transit is unavoidable, wear a properly fitted particulate respirator (such as N95) per manufacturer instructions',
      reason: `Open motorized transit exposes riders directly to traffic exhaust and elevated ambient particulate matter (${category}, AQI: ${aqi}).`,
      context: `Transit mode: ${commute} (${prefs.lifestyle.commuteDurationMinutes ?? 30} mins typical duration).`,
      expectedBenefit: 'A properly fitted particulate respirator helps reduce inhalation of airborne particulate matter during unavoidable travel.',
      limitation: 'A continuous perimeter seal per manufacturer instructions is required; respirators do not filter toxic exhaust gases and are not a guarantee of protection or a substitute for avoiding exposure.',
      source: 'MoHFW Health Advisory on Air Pollution (November 2025)',
      priority: 'critical',
      category: 'commute',
      timeOfDay: 'morning',
      impactType: 'exposure_reduction',
      isCompleted: false,
    };
  } else if (isPoor) {
    return {
      id: createId('rec-m-com'),
      action: 'Consider a properly fitted particulate respirator (such as N95) if open transit is necessary',
      reason: `Ambient air is Poor (${category}, AQI: ${aqi}). Open vehicle riders experience direct exposure to roadway traffic emissions.`,
      context: `Transit mode: ${commute}.`,
      expectedBenefit: 'Helps reduce inhaled particulate matter when fitted according to manufacturer instructions.',
      limitation: 'Respirators reduce particulate exposure but do not filter exhaust gases, guarantee complete protection, or replace avoiding unnecessary travel.',
      source: 'MoHFW Health Advisory on Air Pollution (November 2025)',
      priority: 'high',
      category: 'commute',
      timeOfDay: 'morning',
      impactType: 'exposure_reduction',
      isCompleted: false,
    };
  } else if (isModerate) {
    return {
      id: createId('rec-m-com'),
      action: 'Consider wearing a particulate mask during open transit along congested traffic corridors if sensitive',
      reason: `Moderate AQI (${aqi}) combined with localized vehicle exhaust can cause airway irritation in sensitive individuals.`,
      context: `Transit mode: ${commute}.`,
      expectedBenefit: 'Provides a barrier against localized road dust and coarse vehicle emissions.',
      limitation: 'Ensure mask is comfortable and does not impede helmet fit, strap closure, or peripheral vision.',
      source: 'CPCB NAQI Guidelines',
      priority: 'medium',
      category: 'commute',
      timeOfDay: 'morning',
      impactType: 'exposure_reduction',
      isCompleted: false,
    };
  } else {
    return {
      id: createId('rec-m-com'),
      action: `Open transit (${commute}) is safe in current ambient air`,
      reason: `Air quality is ${category} (AQI: ${aqi}). Minimal particulate exposure risk during outdoor transit.`,
      context: `Transit mode: ${commute}.`,
      expectedBenefit: 'Normal travel without specific respiratory protection required.',
      limitation: 'Standard road safety precautions apply.',
      source: 'CPCB National Air Quality Index',
      priority: 'low',
      category: 'commute',
      timeOfDay: 'morning',
      impactType: 'health_benefit',
      isCompleted: false,
    };
  }
}

function generateCarRec(
  createId: (prefix: string) => string,
  aqi: number, category: string,
  isPoorOrWorse: boolean, isModerate: boolean
): Recommendation {
  if (isPoorOrWorse) {
    return {
      id: createId('rec-m-com'),
      action: 'Set car climate control to Cabin Recirculation mode and ensure cabin filter is clean',
      reason: `Setting HVAC to internal recirculation prevents drawing polluted outside air (${category}, AQI: ${aqi}) into the enclosed vehicle cabin during traffic crawl.`,
      context: `Car commute during high pollution.`,
      expectedBenefit: 'Reduces in-cabin PM2.5 concentrations compared to outside traffic levels.',
      limitation: 'Extended recirculation with multiple passengers elevates CO2; crack windows briefly in clean, moving sections if drowsiness occurs.',
      source: 'Society of Automotive Engineers (SAE) In-Cabin Air Quality Study',
      priority: 'high',
      category: 'commute',
      timeOfDay: 'morning',
      impactType: 'exposure_reduction',
      isCompleted: false,
    };
  } else if (isModerate) {
    return {
      id: createId('rec-m-com'),
      action: 'Use Cabin Recirculation mode in congested traffic bottlenecks',
      reason: `Moderate AQI (${aqi}). Recirculation shields cabin occupants from localized stop-and-go diesel plumes.`,
      context: `Car commute in moderate air.`,
      expectedBenefit: 'Prevents direct intrusion of tailpipe exhaust into passenger compartment.',
      limitation: 'Switch back to fresh air intake periodically when driving at speed in open corridors.',
      source: 'SAE In-Cabin Air Quality Study',
      priority: 'medium',
      category: 'commute',
      timeOfDay: 'morning',
      impactType: 'exposure_reduction',
      isCompleted: false,
    };
  } else {
    return {
      id: createId('rec-m-com'),
      action: 'Normal vehicle transit; fresh air intake is acceptable in clean ambient air',
      reason: `Air quality is ${category} (AQI: ${aqi}). Outside air is clean for cabin ventilation.`,
      context: `Car commute.`,
      expectedBenefit: 'Provides fresh cabin air without elevated particulate risk.',
      limitation: 'None under current atmospheric conditions.',
      source: 'CPCB National Air Quality Index',
      priority: 'low',
      category: 'commute',
      timeOfDay: 'morning',
      impactType: 'health_benefit',
      isCompleted: false,
    };
  }
}

function generateMetroRec(
  createId: (prefix: string) => string,
  aqi: number, category: string,
  isPoorOrWorse: boolean, isModerate: boolean
): Recommendation {
  if (isPoorOrWorse) {
    return {
      id: createId('rec-m-com'),
      action: 'Metro transit: wear a certified N95 mask while walking to stations and waiting on open-air elevated platforms',
      reason: `Metro trains bypass road traffic, but walking segments and outdoor elevated platforms are exposed to ambient smog (${category}, AQI: ${aqi}).`,
      context: 'Metro rail commuter routine during high pollution.',
      expectedBenefit: 'Protects respiratory tract during walking and platform waiting periods.',
      limitation: 'Do not assume train coaches have medical-grade filtration unless closed, filtered HVAC is actively operating.',
      source: 'CPCB Urban Transit Health Advisory',
      priority: 'high',
      category: 'commute',
      timeOfDay: 'morning',
      impactType: 'exposure_reduction',
      isCompleted: false,
    };
  } else if (isModerate) {
    return {
      id: createId('rec-m-com'),
      action: 'Metro transit avoids road congestion; consider a mask on outdoor platforms if sensitive',
      reason: `Moderate AQI (${aqi}). Metro rail avoids street-level tailpipe exhaust plumes.`,
      context: 'Metro commute in moderate air.',
      expectedBenefit: 'Lower direct exhaust exposure compared to surface road transit.',
      limitation: 'Be mindful of crowded station concourses.',
      source: 'Clean Air Asia Sustainable Urban Mobility Guide',
      priority: 'low',
      category: 'commute',
      timeOfDay: 'morning',
      impactType: 'both',
      isCompleted: false,
    };
  } else {
    return {
      id: createId('rec-m-com'),
      action: 'Metro transit provides efficient, low-emission urban mobility in clean air conditions',
      reason: `Air quality is ${category} (AQI: ${aqi}). Rail transit has minimal personal exposure and low environmental footprint.`,
      context: 'Metro commute in clean ambient air.',
      expectedBenefit: 'Low personal emission footprint and smooth transit.',
      limitation: 'None.',
      source: 'Clean Air Asia Mobility Guide',
      priority: 'low',
      category: 'commute',
      timeOfDay: 'morning',
      impactType: 'both',
      isCompleted: false,
    };
  }
}

function generateBusRec(
  createId: (prefix: string) => string,
  aqi: number, category: string,
  isPoorOrWorse: boolean, isModerate: boolean
): Recommendation {
  if (isPoorOrWorse) {
    return {
      id: createId('rec-m-com'),
      action: 'Wear a certified N95 mask at roadside bus shelters and prefer closed AC buses where available',
      reason: `Roadside waiting areas and open-window buses expose passengers to localized vehicle exhaust plumes and tire dust during high pollution (${category}).`,
      context: 'Public bus transit routine in elevated ambient pollution.',
      expectedBenefit: 'Filters roadside diesel soot and fine particulate matter.',
      limitation: 'Non-AC buses with open windows provide minimal barrier against ambient outdoor smog.',
      source: 'MoHFW Health Advisory on Air Pollution (November 2025)',
      priority: 'high',
      category: 'commute',
      timeOfDay: 'morning',
      impactType: 'exposure_reduction',
      isCompleted: false,
    };
  } else if (isModerate) {
    return {
      id: createId('rec-m-com'),
      action: 'Bus transit: stand away from idling vehicle exhaust pipes while waiting at bus stops',
      reason: `Moderate AQI (${aqi}). Immediate proximity to idling diesel bus exhausts can cause acute throat irritation.`,
      context: 'Public bus commute.',
      expectedBenefit: 'Avoids breathing direct micro-plumes of diesel exhaust.',
      limitation: 'Requires positioning toward the cleaner end of transit shelters.',
      source: 'CPCB Guidelines',
      priority: 'medium',
      category: 'commute',
      timeOfDay: 'morning',
      impactType: 'exposure_reduction',
      isCompleted: false,
    };
  } else {
    return {
      id: createId('rec-m-com'),
      action: 'Public bus commute offers efficient group transit in current favorable air conditions',
      reason: `Air quality is ${category} (AQI: ${aqi}). Group transit lowers per-capita emissions in clean ambient air.`,
      context: 'Bus commute in clean air.',
      expectedBenefit: 'Sustainable travel with minimal exposure risk.',
      limitation: 'None under current atmospheric conditions.',
      source: 'Clean Air Asia Sustainable Urban Mobility Guide',
      priority: 'low',
      category: 'commute',
      timeOfDay: 'morning',
      impactType: 'both',
      isCompleted: false,
    };
  }
}

function generateWfhRec(
  createId: (prefix: string) => string,
  aqi: number, category: string,
  isPoorOrWorse: boolean
): Recommendation {
  if (isPoorOrWorse) {
    return {
      id: createId('rec-m-com'),
      action: 'Working from home eliminates commute exposure; keep home workspace sealed and filtered',
      reason: `Eliminating outdoor morning travel during ${category} AQI (${aqi}) avoids exposure to peak traffic exhaust and morning surface inversion spikes.`,
      context: 'Work from home routine during high pollution.',
      expectedBenefit: 'Zero transit particulate intake; protects lungs during the daily peak pollution window.',
      limitation: 'Maintain indoor workspace cleanliness and avoid indoor combustion sources.',
      source: 'MoHFW Air Pollution Advisory; CPCB Guidelines',
      priority: 'medium',
      category: 'commute',
      timeOfDay: 'morning',
      impactType: 'exposure_reduction',
      isCompleted: false,
    };
  } else {
    return {
      id: createId('rec-m-com'),
      action: 'Work from home routine: take short active breaks; open windows for natural air exchange in clean air',
      reason: `Air quality is ${category} (AQI: ${aqi}). Clean outdoor air allows refreshing your home workspace naturally.`,
      context: 'Work from home setup.',
      expectedBenefit: 'Prevents indoor CO2 accumulation and promotes physical mobility during the workday.',
      limitation: 'None.',
      source: 'CPCB Guidelines',
      priority: 'low',
      category: 'commute',
      timeOfDay: 'morning',
      impactType: 'health_benefit',
      isCompleted: false,
    };
  }
}
