/**
 * Vulnerable household and cooking recommendation generators.
 */

import type { Recommendation, UserPreferences, AqiFlags, SensitivityFlags } from './types.js';

/** Vulnerable household member recommendation (all 6 AQI tiers). */
export function generateVulnerableGroupRecommendation(
  createId: (prefix: string) => string,
  flags: AqiFlags,
  sensitivity: SensitivityFlags
): Recommendation | null {
  if (!sensitivity.hasAnySensitive) return null;

  const { aqi, isSevere, isVeryPoor, isPoor, isModerate, isSatisfactory, isGood } = flags;
  const vulnerableLabels: string[] = [];
  if (sensitivity.hasChildren) vulnerableLabels.push('children');
  if (sensitivity.hasElderly) vulnerableLabels.push('elderly members');
  if (sensitivity.hasSensitiveMembers) vulnerableLabels.push('sensitive members');
  const groupName = vulnerableLabels.join(', ');

  if (isSevere) {
    return {
      id: createId('rec-m-vuln'),
      action: `Emergency protection: strictly avoid all outdoor exposure for ${groupName}`,
      reason: `Severe AQI (${aqi}) is an emergency health hazard. Fine particulate matter penetrates deep into sensitive lungs and systemic circulation, significantly worsening symptoms.`,
      context: `Household with ${groupName} in Severe smog.`,
      expectedBenefit: 'Shields vulnerable cardiovascular and respiratory systems from dangerous pollutant surges.',
      limitation: 'Establish an indoor clean room with air filtration; avoid any indoor smoke. Family members with clinician-prescribed respiratory management plans should keep prescribed medications accessible per doctor instructions.',
      source: 'MoHFW Health Advisory (Nov 2025); CPCB Emergency Advisory',
      priority: 'critical',
      category: 'children',
      timeOfDay: 'morning',
      impactType: 'exposure_reduction',
      isCompleted: false,
    };
  } else if (isVeryPoor) {
    return {
      id: createId('rec-m-vuln'),
      action: `Keep ${groupName} indoors and maintain low physical activity levels`,
      reason: `Very Poor air quality (${aqi}) triggers respiratory discomfort and cardiovascular stress on prolonged exposure in vulnerable groups.`,
      context: `Household with ${groupName}.`,
      expectedBenefit: 'Lowers acute respiratory inflammation and prevents exposure spikes.',
      limitation: 'Keep indoor living areas filtered and closed. Consult a healthcare provider if coughing, wheezing, or chest tightness develops. Note: standard adult N95 respirators do not fit young children properly without pediatric fit evaluation.',
      source: 'MoHFW Health Advisory (Nov 2025); CPCB Health Advisory',
      priority: 'critical',
      category: 'children',
      timeOfDay: 'morning',
      impactType: 'exposure_reduction',
      isCompleted: false,
    };
  } else if (isPoor) {
    return {
      id: createId('rec-m-vuln'),
      action: `Restrict prolonged outdoor activities and playground exertion for ${groupName}`,
      reason: `Poor air quality (${aqi}) causes breathing discomfort on prolonged exposure. Children breathe more air per kilogram of body weight, and seniors have reduced respiratory reserve.`,
      context: `Household with ${groupName}.`,
      expectedBenefit: 'Avoids heavy particulate deposition in sensitive airways during daily pollution peaks.',
      limitation: 'Organize indoor play and gentle activities. Ensure clinician-prescribed inhalers or medicines are kept accessible as directed by your physician.',
      source: 'MoHFW Health Advisory (Nov 2025); CPCB Health Advisory',
      priority: 'high',
      category: 'children',
      timeOfDay: 'morning',
      impactType: 'exposure_reduction',
      isCompleted: false,
    };
  } else if (isModerate) {
    return {
      id: createId('rec-m-vuln'),
      action: `Reduce prolonged or strenuous outdoor exertion for ${groupName}`,
      reason: `Moderate AQI (${aqi}) may cause breathing discomfort to people with lung/heart conditions, children, and seniors during extended physical exertion.`,
      context: `Household with ${groupName}.`,
      expectedBenefit: 'Prevents acute airway irritation while allowing normal routine activities.',
      limitation: 'Take frequent resting breaks during outdoor tasks; avoid high-traffic corridors.',
      source: 'CPCB NAQI Guidelines; MoHFW Advisory',
      priority: 'medium',
      category: 'children',
      timeOfDay: 'morning',
      impactType: 'exposure_reduction',
      isCompleted: false,
    };
  } else if (isSatisfactory) {
    return {
      id: createId('rec-m-vuln'),
      action: `Satisfactory air: ${groupName} can participate in outdoor activities, monitoring for symptoms`,
      reason: `AQI is Satisfactory (${aqi}). Unusually sensitive individuals with preexisting respiratory conditions should observe symptoms during prolonged strenuous exertion.`,
      context: `Household with ${groupName}.`,
      expectedBenefit: 'Supports normal outdoor play, schooling, and walks without unnecessary alarm.',
      limitation: 'Sensitive individuals should pace themselves during heavy sports.',
      source: 'CPCB National Air Quality Index Health Advisory',
      priority: 'low',
      category: 'children',
      timeOfDay: 'morning',
      impactType: 'health_benefit',
      isCompleted: false,
    };
  } else if (isGood) {
    return {
      id: createId('rec-m-vuln'),
      action: `Clean air conditions: ${groupName} can enjoy outdoor activities freely`,
      reason: `Air quality is Good (${aqi}). Atmospheric conditions pose minimal impact to health for all age groups.`,
      context: `Household with ${groupName}.`,
      expectedBenefit: 'Full physical, developmental, and psychological benefits of outdoor play and fresh air.',
      limitation: 'None under current clean conditions.',
      source: 'CPCB National Air Quality Index',
      priority: 'low',
      category: 'children',
      timeOfDay: 'morning',
      impactType: 'health_benefit',
      isCompleted: false,
    };
  }

  return null;
}

/** Afternoon cooking recommendation (all fuel types). */
export function generateCookingRecommendation(
  createId: (prefix: string) => string,
  prefs: UserPreferences,
  flags: AqiFlags
): Recommendation {
  const { category, aqi, isSevereOrVeryPoor, isPoorOrWorse } = flags;
  const cookingFuel = prefs.home.cookingFuel || 'gas';
  const hasExhaust = prefs.home.hasExhaust;

  if (cookingFuel === 'electric' || cookingFuel === 'induction') {
    return {
      id: createId('rec-a-cook'),
      action: 'Clean electric/induction cooking: use lids on cookware to contain cooking aerosols and moisture',
      reason: 'Electric and induction cooktops produce zero combustion gases (NO2 and CO), maintaining clean baseline kitchen air.',
      context: `Cooking setup: ${cookingFuel} cooktop.`,
      expectedBenefit: 'Eliminates household fossil fuel combustion products and reduces indoor humidity.',
      limitation: 'High-heat oil frying can still aerosolize fine oil droplets; cover pans during searing.',
      source: 'WHO Household Air Quality Guidelines; BEE Clean Cooking Guide',
      priority: 'low',
      category: 'cooking',
      timeOfDay: 'afternoon',
      impactType: 'health_benefit',
      isCompleted: false,
    };
  } else if (cookingFuel === 'gas') {
    if (hasExhaust) {
      return {
        id: createId('rec-a-cook'),
        action: 'Operate kitchen exhaust fan on high throughout cooking and for 5–10 minutes afterwards',
        reason: 'LPG burners and high-heat frying emit nitrogen dioxide (NO2), carbon monoxide (CO), and fine aerosol droplets.',
        context: 'Cooking setup: gas stove with outdoor exhaust fan.',
        expectedBenefit: 'Evacuates over 70% of combustion by-products directly before they disperse into adjacent bedrooms and living areas.',
        limitation: 'Ensure exhaust ducting vents directly outside rather than recirculating.',
        source: 'WHO Household Air Quality Guidelines; Bureau of Indian Standards (BIS)',
        priority: isSevereOrVeryPoor ? 'high' : 'medium',
        category: 'cooking',
        timeOfDay: 'afternoon',
        impactType: 'exposure_reduction',
        isCompleted: false,
      };
    } else {
      return {
        id: createId('rec-a-cook'),
        action: 'Maximize natural kitchen ventilation, isolate living areas, and use tight lids while cooking on gas burners',
        reason: 'LPG combustion produces nitrogen dioxide (NO2) and fine aerosolized particles. Without an outdoor-venting exhaust fan, combustion emissions accumulate indoors.',
        context: 'Cooking setup: gas stove without an outdoor exhaust fan.',
        expectedBenefit: 'Covers contain oil droplets, and isolating the kitchen door prevents fumes from spreading to bedrooms.',
        limitation: isPoorOrWorse
          ? `Outdoor AQI is ${category} (${aqi}). Keep interior kitchen doors closed to isolate cooking gases; avoid prolonged high-heat frying. Only crack an exterior window if fumes are dense, and close it promptly to block outdoor smog infiltration. Note: portable room HEPA purifiers cannot replace outdoor exhaust and should not be placed near stoves where grease can clog filters.`
          : 'Open an exterior kitchen window while keeping interior doors to living areas closed, allowing combustion gases to vent outdoors. Note: portable room HEPA purifiers cannot substitute for outdoor ventilation.',
        source: 'WHO Household Air Quality Guidelines; BIS Standards',
        priority: 'high',
        category: 'cooking',
        timeOfDay: 'afternoon',
        impactType: 'exposure_reduction',
        isCompleted: false,
      };
    }
  } else {
    // Solid fuel (wood / mixed)
    if (hasExhaust) {
      return {
        id: createId('rec-a-cook'),
        action: 'Operate exhaust fan on maximum, keep kitchen isolated from living areas, and plan transition to clean cooking',
        reason: 'Solid biomass combustion produces hazardous concentrations of particulate matter, carbon monoxide, and carcinogens.',
        context: 'Solid biomass/wood cooking with exhaust.',
        expectedBenefit: 'Exhaust captures a portion of heavy smoke at the point of origin.',
        limitation: 'Biomass smoke is hazardous even with exhaust; transition to LPG/induction (e.g. PMUY scheme) is strongly advised.',
        source: 'WHO Household Air Quality Guidelines; PMUY Guidelines',
        priority: 'high',
        category: 'cooking',
        timeOfDay: 'afternoon',
        impactType: 'exposure_reduction',
        isCompleted: false,
      };
    } else {
      return {
        id: createId('rec-a-cook'),
        action: 'Isolate cooking space from living quarters, ensure cross-breeze through external openings, and prioritize clean fuel access',
        reason: 'Solid fuel combustion in an unventilated kitchen creates toxic indoor PM2.5 levels that can exceed 1000 μg/m³, posing severe health risks.',
        context: 'Solid fuel cooking without dedicated exhaust.',
        expectedBenefit: 'Isolating the area protects sleeping quarters and children from dense smoke.',
        limitation: 'Acute exposure hazard. Transitioning to clean fuel (LPG under PMUY or electric induction) is the only definitive protection.',
        source: 'WHO Guidelines for Household Fuel Combustion',
        priority: 'critical',
        category: 'cooking',
        timeOfDay: 'afternoon',
        impactType: 'exposure_reduction',
        isCompleted: false,
      };
    }
  }
}
