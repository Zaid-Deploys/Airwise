/**
 * Shared helper types and utilities for recommendation modules.
 */

import type {
  AqiCategory,
  UserPreferences,
  Recommendation,
  TimeOfDay,
} from '../../types/index.js';

export type { AqiCategory, UserPreferences, Recommendation, TimeOfDay };

/** Computed boolean flags derived from the AQI category */
export interface AqiFlags {
  readonly category: AqiCategory;
  readonly aqi: number;
  readonly isSevere: boolean;
  readonly isVeryPoor: boolean;
  readonly isSevereOrVeryPoor: boolean;
  readonly isPoor: boolean;
  readonly isPoorOrWorse: boolean;
  readonly isModerate: boolean;
  readonly isModerateOrWorse: boolean;
  readonly isSatisfactory: boolean;
  readonly isGood: boolean;
}

/** Computed boolean flags for household sensitivity */
export interface SensitivityFlags {
  readonly hasChildren: boolean;
  readonly hasElderly: boolean;
  readonly hasSensitiveMembers: boolean;
  readonly hasAnySensitive: boolean;
}

/** Signature of the ID generator produced by makeIdGenerator(). */
export type IdGenerator = (prefix: string) => string;

/** Create AQI boolean flags from a category string and numeric value */
export function createAqiFlags(category: AqiCategory, aqi: number): AqiFlags {
  const isSevere = category === 'Severe';
  const isVeryPoor = category === 'Very Poor';
  const isSevereOrVeryPoor = isSevere || isVeryPoor;
  const isPoor = category === 'Poor';
  const isPoorOrWorse = isSevereOrVeryPoor || isPoor;
  const isModerate = category === 'Moderate';
  const isModerateOrWorse = isPoorOrWorse || isModerate;
  const isSatisfactory = category === 'Satisfactory';
  const isGood = category === 'Good';
  return {
    category,
    aqi,
    isSevere,
    isVeryPoor,
    isSevereOrVeryPoor,
    isPoor,
    isPoorOrWorse,
    isModerate,
    isModerateOrWorse,
    isSatisfactory,
    isGood,
  };
}

/** Create sensitivity flags from user preferences */
export function createSensitivityFlags(preferences: UserPreferences): SensitivityFlags {
  const hasChildren = Boolean(preferences.sensitivity?.hasChildren);
  const hasElderly = Boolean(preferences.sensitivity?.hasElderly);
  const hasSensitiveMembers = Boolean(preferences.sensitivity?.hasSensitiveMembers);
  const hasAnySensitive = hasChildren || hasElderly || hasSensitiveMembers;
  return { hasChildren, hasElderly, hasSensitiveMembers, hasAnySensitive };
}
