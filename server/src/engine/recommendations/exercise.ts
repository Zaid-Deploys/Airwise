/**
 * Exercise recommendation generator.
 *
 * Produces a single exercise recommendation based on the user's
 * exercise type, location, and current AQI conditions.
 */

import type { Recommendation, UserPreferences, TimeOfDay, AqiFlags } from './types.js';
import { createSensitivityFlags } from './types.js';

export function generateExerciseRecommendation(
  createId: (prefix: string) => string,
  prefs: UserPreferences,
  flags: AqiFlags,
  exerciseSlot: TimeOfDay
): Recommendation | null {
  if (prefs.lifestyle.exerciseType === 'none') return null;

  const { aqi, category, isSevere, isSevereOrVeryPoor, isPoor, isModerate } = flags;
  const isIndoorExercise = prefs.lifestyle.exerciseLocation === 'indoor';

  if (isIndoorExercise) {
    if (isSevereOrVeryPoor) {
      return {
        id: createId('rec-ex'),
        action: 'Maintain indoor workout routine; keep workout intensity moderate and ensure exercise space is sheltered',
        reason: `Ambient AQI is ${category} (${aqi}). Exercising indoors protects lungs from hazardous surface air pollution while maintaining daily fitness.`,
        context: `Scheduled indoor ${prefs.lifestyle.exerciseType} routine.`,
        expectedBenefit: 'Avoids heavy inhalation of fine particulate matter (PM2.5) that occurs during elevated respiration rates outdoors.',
        limitation: 'Keep windows closed in the exercise area. If an air purifier is available, operate it in the room during your workout.',
        source: 'WHO Global Air Quality Guidelines (2021); CPCB Health Advisory',
        priority: isSevere ? 'high' : 'medium',
        category: 'exercise',
        timeOfDay: exerciseSlot,
        impactType: 'exposure_reduction',
        isCompleted: false,
      };
    } else if (isPoor) {
      return {
        id: createId('rec-ex'),
        action: 'Proceed with indoor workout as scheduled; keep external windows closed in the exercise area',
        reason: `Outdoor air is Poor (${aqi}). Indoor exercise avoids direct exposure to ground-level vehicle exhaust and ambient particulate spikes.`,
        context: `Indoor ${prefs.lifestyle.exerciseType} routine.`,
        expectedBenefit: 'Maintains daily cardiovascular routine without outdoor pollutant intake.',
        limitation: 'Rely on internal ceiling fan or indoor air circulation without drawing in unconditioned outside air.',
        source: 'CPCB NAQI Guidelines',
        priority: 'medium',
        category: 'exercise',
        timeOfDay: exerciseSlot,
        impactType: 'exposure_reduction',
        isCompleted: false,
      };
    } else {
      return {
        id: createId('rec-ex'),
        action: `Proceed with scheduled indoor ${prefs.lifestyle.exerciseType} workout`,
        reason: `Ambient air is ${category} (AQI: ${aqi}). Indoor physical activity supports daily cardiovascular fitness in controlled conditions.`,
        context: `Indoor ${prefs.lifestyle.exerciseType} session.`,
        expectedBenefit: 'Cardiovascular and physical fitness with controlled indoor air conditions.',
        limitation: 'None under current atmospheric conditions.',
        source: 'CPCB National Air Quality Index Guidelines',
        priority: 'low',
        category: 'exercise',
        timeOfDay: exerciseSlot,
        impactType: 'health_benefit',
        isCompleted: false,
      };
    }
  } else {
    // Outdoor exercise (or both)
    if (isSevereOrVeryPoor) {
      return {
        id: createId('rec-ex'),
        action: 'Switch to gentle indoor workout (yoga, stretching, or light calisthenics)',
        reason: `Ambient AQI is ${category} (${aqi}). Strenuous outdoor cardiovascular breathing multiplies deep lung deposition of fine toxic particulates (PM2.5).`,
        context: `Scheduled outdoor ${prefs.lifestyle.exerciseType} routine during high pollution.`,
        expectedBenefit: 'Drastically cuts inhaled PM2.5 dosage compared to outdoor cardiovascular cardio.',
        limitation: 'Outdoor workouts should be completely avoided until air dispersion improves.',
        source: 'WHO Global Air Quality Guidelines (2021); CPCB Health Advisory',
        priority: 'critical',
        category: 'exercise',
        timeOfDay: exerciseSlot,
        impactType: 'exposure_reduction',
        isCompleted: false,
      };
    } else if (isPoor) {
      return {
        id: createId('rec-ex'),
        action: 'Relocate workout indoors or postpone until midday when atmospheric dispersion improves',
        reason: `Ambient air is Poor (${aqi}). Temperature inversions trap ground-level particulate matter in early morning and late evening.`,
        context: `Scheduled outdoor exercise: ${prefs.lifestyle.exerciseType}.`,
        expectedBenefit: 'Avoids peak particulate exposure during stagnant inversion hours.',
        limitation: 'Requires adequate clean indoor workout space.',
        source: 'Central Pollution Control Board (CPCB) NAQI Guidelines',
        priority: 'high',
        category: 'exercise',
        timeOfDay: exerciseSlot,
        impactType: 'exposure_reduction',
        isCompleted: false,
      };
    } else if (isModerate) {
      const sensitivity = createSensitivityFlags(prefs);

      if (sensitivity.hasAnySensitive) {
        return {
          id: createId('rec-ex'),
          action: 'Limit intense outdoor exertion for sensitive members; consider indoor exercise alternatives',
          reason: `Moderate AQI (${aqi}) can trigger airway irritation in sensitive respiratory tracts during vigorous exertion.`,
          context: 'Household with sensitive or vulnerable members.',
          expectedBenefit: 'Reduces risk of acute coughing, wheezing, and bronchial irritation.',
          limitation: 'Healthy adults can engage in outdoor exercise but should avoid high-traffic corridors.',
          source: 'Ministry of Health & Family Welfare (MoHFW) Health Advisory',
          priority: 'medium',
          category: 'exercise',
          timeOfDay: exerciseSlot,
          impactType: 'exposure_reduction',
          isCompleted: false,
        };
      } else {
        return {
          id: createId('rec-ex'),
          action: 'Proceed with outdoor workout, prioritizing parks and tree-lined corridors away from arterial traffic',
          reason: `AQI is Moderate (${aqi}). Tree canopies filter a fraction of coarse dust and distance you from immediate tailpipe emissions.`,
          context: `Outdoor ${prefs.lifestyle.exerciseType} routine.`,
          expectedBenefit: 'Balances cardiovascular fitness gains against acceptable exposure levels.',
          limitation: 'Avoid busy roads where localized nitrogen dioxide (NO2) and vehicle soot spike.',
          source: 'CPCB Guidelines',
          priority: 'low',
          category: 'exercise',
          timeOfDay: exerciseSlot,
          impactType: 'health_benefit',
          isCompleted: false,
        };
      }
    } else {
      // Good or Satisfactory
      return {
        id: createId('rec-ex'),
        action: 'Enjoy normal outdoor exercise and activities freely',
        reason: `Air quality is ${category} (AQI: ${aqi}). Excellent atmospheric conditions for outdoor physical fitness.`,
        context: `Daily ${prefs.lifestyle.exerciseType} session.`,
        expectedBenefit: 'Full cardiovascular and psychological benefits with minimal pollutant exposure.',
        limitation: 'None under current ambient conditions.',
        source: 'CPCB National Air Quality Index',
        priority: 'low',
        category: 'exercise',
        timeOfDay: exerciseSlot,
        impactType: 'health_benefit',
        isCompleted: false,
      };
    }
  }
}
