/**
 * Evidence-based sustainable alternatives generator.
 */

import type {
  AirQualityData,
  UserPreferences,
  SustainableAlternative,
} from '../../types/index.js';
import type { IdGenerator } from './types.js';

export function generateSustainableAlternatives(
  aqData: AirQualityData,
  preferences: UserPreferences,
  createId: IdGenerator
): SustainableAlternative[] {
  const { category } = aqData;
  const isHighPollution = category === 'Poor' || category === 'Very Poor' || category === 'Severe';
  const commute = preferences.lifestyle.commuteMode;

  const alternatives: SustainableAlternative[] = [
    {
      id: createId('sus-commute-solo'),
      currentBehavior: `Solo driving or private vehicle travel (${commute}) for daily commute`,
      suggestedAlternative: isHighPollution
        ? 'Shift to Air-Conditioned Metro rail or carpooling with colleagues, keeping car windows sealed'
        : 'Shift to Metro rail, shared electric buses, or cycling along secondary green lanes',
      exposureImpact: isHighPollution
        ? 'Reduces reliance on individual vehicle emissions. However, personal exposure cannot be assumed lower without local measurements, as conditions vary at station access points, outdoor platforms, and inside passenger coaches.'
        : 'Reduces individual contribution to street-level vehicle exhaust; personal exposure depends on local station and route conditions.',
      emissionImpact: 'Saves approximately 120–180g of CO2 per passenger-kilometer compared to solo petrol/diesel cars, plus cuts localized NOx and particulate emissions.',
      otherBenefits: 'Eliminates driving stress, saves daily parking hassles, and reduces monthly fuel expenses by 50–70%.',
      practicalConsideration: 'Check last-mile connectivity from metro station to office before finalizing route.',
      safetyNote: isHighPollution
        ? 'CRITICAL: Do NOT switch to cycling or open walking commute during Severe/Poor AQI simply to reduce emissions; your respiratory health must always take priority over personal emission reduction.'
        : undefined,
    },
    {
      id: createId('sus-idle'),
      currentBehavior: 'Leaving vehicle engine idling while waiting at traffic signals, school pickups, or railway crossings',
      suggestedAlternative: 'Switch off the ignition for any stop anticipated to exceed 20 seconds',
      exposureImpact: 'Eliminates the dense micro-cloud of exhaust that enters through vehicle fresh air intakes while stationary behind other idling vehicles.',
      emissionImpact: 'Idling for just 10 minutes wastes fuel and generates direct CO2 and toxic CO into street-level air.',
      otherBenefits: 'Saves fuel costs and reduces engine thermal wear during hot city conditions.',
      practicalConsideration: 'Modern vehicle starter motors and batteries are engineered to handle thousands of restart cycles without accelerated wear.',
    },
    {
      id: createId('sus-cook-fuel'),
      currentBehavior: preferences.home.cookingFuel === 'wood' || preferences.home.cookingFuel === 'mixed'
        ? 'Using solid biomass, wood, or coal for cooking or heating'
        : 'Cooking exclusively on open gas burners without lids or induction pairing',
      suggestedAlternative: preferences.home.cookingFuel === 'wood' || preferences.home.cookingFuel === 'mixed'
        ? 'Transition to Pradhan Mantri Ujjwala Yojana (PMUY) LPG or clean induction electric cooktops'
        : 'Use energy-efficient induction cooktops or electric pressure cookers for long-simmering dishes',
      exposureImpact: 'Eliminates household indoor biomass smoke, which is among the top environmental health hazards globally.',
      emissionImpact: 'Induction cookers transfer 85–90% of electrical energy directly into food compared to only 40% thermal efficiency for open gas flames, substantially cutting primary energy waste.',
      otherBenefits: 'Cooking time reduced by 30%, cooler kitchen environment in summer, and easier cleaning without scorched pot bottoms.',
      practicalConsideration: 'Induction requires compatible magnetic stainless steel or cast iron cookware.',
    },
    {
      id: createId('sus-waste-burn'),
      currentBehavior: 'Burning garden leaf litter, dry sweepings, or domestic paper waste in street corners or courtyards',
      suggestedAlternative: 'Adopt household composting for leaves and organic matter; utilize municipal segregated waste collection',
      exposureImpact: 'Open biomass smoldering generates high concentrations of dioxins, furans, and black carbon at ground breathing level right outside your doorstep.',
      emissionImpact: 'Composting converts organic matter into stable soil humus without open combustion emissions that spike localized particulate levels.',
      otherBenefits: 'Produces rich organic soil amendment for balcony plants and urban kitchen gardens for zero cost.',
      practicalConsideration: 'Ensure compost bin has adequate aeration to prevent anaerobic odors.',
      safetyNote: 'Open burning of municipal solid waste or leaves is strictly illegal under National Green Tribunal (NGT) orders across Indian urban areas.',
    },
    {
      id: createId('sus-energy-conserve'),
      currentBehavior: 'Running air conditioners on low temperatures (18°C–20°C) with unsealed door gaps',
      suggestedAlternative: 'Set AC to 24°C–26°C and pair with ceiling fan running at low speed',
      exposureImpact: 'Moderate temperatures reduce thermal stress and airway dryness caused by excessively cold indoor air.',
      emissionImpact: 'Every 1°C increase in AC temperature saves approximately 6% of compressor electricity consumption, reducing fossil fuel burn at power plants.',
      otherBenefits: 'Lowers monthly electricity utility bills while extending AC compressor lifespan.',
      practicalConsideration: 'Clean AC indoor dust filters every 2 weeks during peak smog season to maintain airflow efficiency.',
    },
  ];

  return alternatives;
}
