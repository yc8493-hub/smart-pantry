import { MOCK_FOOD_NUTRITION } from '../constants';

export function findNutritionProfile(name) {
  if (!name) return null;
  const normalized = name.toLowerCase().trim();
  const exact = MOCK_FOOD_NUTRITION[normalized];
  if (exact) return exact;

  // Fuzzy prefix / contains matching
  const keys = Object.keys(MOCK_FOOD_NUTRITION);
  const match = keys.find(
    (k) => normalized.includes(k) || k.includes(normalized)
  );
  return match ? MOCK_FOOD_NUTRITION[match] : null;
}

export function estimateNutrition(foodName, quantity, unit) {
  const profile = findNutritionProfile(foodName);
  if (!profile || !quantity) {
    return { calories: 0, protein: 0, carbs: 0, fat: 0 };
  }

  const unitWeight = profile.unitWeight || 100;
  let grams;
  switch (unit) {
    case 'g':
    case 'ml':
      grams = quantity;
      break;
    case 'kg':
    case 'l':
      grams = quantity * 1000;
      break;
    case 'oz':
      grams = quantity * 28.35;
      break;
    case 'lb':
      grams = quantity * 453.6;
      break;
    case 'pcs':
    case 'slice':
    case 'clove':
      grams = quantity * unitWeight;
      break;
    case 'cups':
      grams = quantity * 240;
      break;
    case 'tbsp':
      grams = quantity * 15;
      break;
    case 'tsp':
      grams = quantity * 5;
      break;
    default:
      grams = quantity;
  }

  const ratio = grams / profile.per;
  return {
    calories: Math.round(profile.calories * ratio),
    protein: Math.round(profile.protein * ratio * 10) / 10,
    carbs: Math.round(profile.carbs * ratio * 10) / 10,
    fat: Math.round(profile.fat * ratio * 10) / 10,
  };
}

export function sumMacros(entries) {
  return entries.reduce(
    (acc, entry) => ({
      calories: acc.calories + (entry.calories || 0),
      protein: acc.protein + (entry.protein || 0),
      carbs: acc.carbs + (entry.carbs || 0),
      fat: acc.fat + (entry.fat || 0),
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );
}

export function macroCalorieGap(goals) {
  if (!goals) return { fromMacros: 0, diff: 0, inconsistent: false };
  const fromMacros = goals.protein * 4 + goals.carbs * 4 + goals.fat * 9;
  const diff = Math.abs(fromMacros - goals.calories);
  return {
    fromMacros: Math.round(fromMacros),
    diff: Math.round(diff),
    inconsistent: diff > Math.max(150, goals.calories * 0.1),
  };
}

export function clampProgress(value, max) {
  if (!max || max <= 0) return 0;
  return Math.min(value / max, 1);
}
