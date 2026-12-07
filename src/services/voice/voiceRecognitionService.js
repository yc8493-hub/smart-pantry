import { formatDateISO, addDays } from '../../core/utils/date';
import { findNutritionProfile } from '../../core/utils/nutrition';
import { parsePantryCommand } from '../../core/utils/pantryUsage';

/**
 * Voice recognition service interface (mock implementation).
 * Parses a natural-language phrase into structured pantry/nutrition fields.
 * The interface is separated so a real STT + NLP pipeline can replace it.
 */
export const VoiceRecognitionService = {
  /**
   * Recognize a voice phrase and return editable structured data.
   * @param {string} phrase
   * @returns {Promise<{
   *   raw: string,
   *   intent: 'add_pantry' | 'log_food' | 'unknown',
   *   name?: string,
   *   quantity?: number,
   *   unit?: string,
   *   storageLocation?: string,
   *   expirationDate?: string,
   *   calories?: number,
   *   protein?: number,
   *   carbs?: number,
   *   fat?: number,
   * }>}
   */
  async recognize(phrase) {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(parsePhrase(phrase));
      }, 800);
    });
  },
};

function parsePhrase(phrase) {
  const raw = phrase || '';
  const lower = raw.toLowerCase();
  const command = parsePantryCommand(raw);
  const intent = command?.intent === 'add' || command?.intent === 'consume' || command?.intent === 'unclear'
    ? command.intent
    : 'unclear';
  const name = command?.name || extractFoodName(raw);
  const quantity = command?.quantity || extractQuantity(lower);
  const unit = command?.unit || extractUnit(raw) || defaultUnitFor(name);
  const storageLocation = command?.storageLocation || extractStorageLocation(lower);
  const expirationDate = extractExpirationDate(lower);

  const profile = findNutritionProfile(name);
  const nutrition = profile
    ? estimateFromProfile(profile, quantity, unit)
    : { calories: undefined, protein: undefined, carbs: undefined, fat: undefined };

  return {
    raw,
    intent,
    name,
    quantity,
    unit,
    storageLocation,
    expirationDate,
    ...nutrition,
  };
}

function inferIntent(phrase) {
  const logSignals = ['ate', 'had', 'eat', 'log', 'consumed', 'drank', 'drink'];
  const addSignals = ['add', 'bought', 'have', 'expires', 'expiration', 'put'];
  if (logSignals.some((s) => phrase.includes(s))) return 'log_food';
  if (addSignals.some((s) => phrase.includes(s))) return 'add_pantry';
  return 'add_pantry';
}

function extractFoodName(phrase) {
  // Remove common stop words and dates to isolate food name
  const cleaned = phrase
    .replace(/\b(add|bought|have|ate|had|eat|log|consumed|drank|drink|expires?|expiration|on|in|the|a|an|of|and|with|tomorrow|today|next|week)\b/gi, '')
    .replace(/\d+\s*(g|kg|ml|l|oz|lb|pcs|cups|tbsp|tsp|slices?|pieces?|cloves?)?/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned || phrase.trim();
}

function extractQuantity(phrase) {
  const match = phrase.match(/(\d+(?:\.\d+)?)/);
  return match ? parseFloat(match[1]) : 1;
}

function extractUnit(phrase) {
  const unitMap = {
    grams: 'g', gram: 'g', g: 'g',
    kilograms: 'kg', kilogram: 'kg', kg: 'kg',
    milliliters: 'ml', milliliter: 'ml', ml: 'ml',
    liters: 'l', liter: 'l', l: 'l',
    ounces: 'oz', ounce: 'oz', oz: 'oz',
    pounds: 'lb', pound: 'lb', lb: 'lb',
    pieces: 'pcs', piece: 'pcs', pcs: 'pcs',
    slices: 'slice', slice: 'slice',
    cloves: 'clove', clove: 'clove',
    cups: 'cups', cup: 'cups',
    tablespoons: 'tbsp', tablespoon: 'tbsp', tbsp: 'tbsp',
    teaspoons: 'tsp', teaspoon: 'tsp', tsp: 'tsp',
  };
  for (const [word, unit] of Object.entries(unitMap)) {
    if (new RegExp(`\\b${word}\\b`, 'i').test(phrase)) return unit;
  }
  return null;
}

function extractStorageLocation(phrase) {
  if (/fridge|refrigerator/.test(phrase)) return 'fridge';
  if (/freezer|frozen/.test(phrase)) return 'freezer';
  if (/pantry|cupboard|cabinet|shelf/.test(phrase)) return 'pantry';
  if (/counter|table/.test(phrase)) return 'counter';
  return 'fridge';
}

function extractExpirationDate(phrase) {
  const now = new Date();
  if (/today/.test(phrase)) return formatDateISO(now);
  if (/tomorrow/.test(phrase)) return formatDateISO(addDays(now, 1));
  const inDays = phrase.match(/in\s+(\d+)\s+days?/);
  if (inDays) return formatDateISO(addDays(now, parseInt(inDays[1], 10)));
  const nextWeek = phrase.match(/next\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday)/);
  if (nextWeek) {
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const target = days.indexOf(nextWeek[1]);
    const current = now.getDay();
    const delta = (target - current + 7) % 7 || 7;
    return formatDateISO(addDays(now, delta));
  }
  return formatDateISO(addDays(now, 7));
}

function defaultUnitFor(name) {
  const profile = findNutritionProfile(name);
  return profile?.defaultUnit || 'pcs';
}

function estimateFromProfile(profile, quantity, unit) {
  const ratio = computeGrams(profile, quantity, unit) / profile.per;
  return {
    calories: Math.round(profile.calories * ratio),
    protein: Math.round(profile.protein * ratio * 10) / 10,
    carbs: Math.round(profile.carbs * ratio * 10) / 10,
    fat: Math.round(profile.fat * ratio * 10) / 10,
  };
}

function computeGrams(profile, quantity, unit) {
  const unitWeight = profile.unitWeight || 100;
  switch (unit) {
    case 'g':
    case 'ml':
      return quantity;
    case 'kg':
    case 'l':
      return quantity * 1000;
    case 'oz':
      return quantity * 28.35;
    case 'lb':
      return quantity * 453.6;
    case 'pcs':
    case 'slice':
    case 'clove':
      return quantity * unitWeight;
    case 'cups':
      return quantity * 240;
    case 'tbsp':
      return quantity * 15;
    case 'tsp':
      return quantity * 5;
    default:
      return quantity;
  }
}
