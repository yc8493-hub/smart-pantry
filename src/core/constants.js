export const STORAGE_KEYS = {
  PANTRY_ITEMS: '@smartpantry/pantry_items',
  NUTRITION_ENTRIES: '@smartpantry/nutrition_entries',
  USER_GOALS: '@smartpantry/user_goals',
  SCAN_QUOTA: '@smartpantry/scan_quota',
  PREMIUM: '@smartpantry/premium',
  UNDO: '@smartpantry/undo_snapshot',
};

export const SCAN_QUOTA_DAILY = 5;

export const STORAGE_LOCATIONS = [
  { key: 'fridge', label: 'Fridge', icon: 'snowflake' },
  { key: 'freezer', label: 'Freezer', icon: 'cube-outline' },
  { key: 'pantry', label: 'Pantry', icon: 'archive-outline' },
  { key: 'counter', label: 'Counter', icon: 'ellipse-outline' },
];

export const UNITS = ['g', 'kg', 'ml', 'l', 'pcs', 'cups', 'tbsp', 'tsp', 'oz', 'lb'];

export const DEFAULT_GOALS = {
  calories: 2000,
  protein: 150,
  carbs: 250,
  fat: 65,
};

export const EXPIRATION_DAYS = {
  URGENT: 2,
  WARNING: 7,
};

export const TRIAL_DAYS = 7;

export const STAPLE_FOODS = ['rice', 'pasta', 'olive oil', 'oats', 'honey', 'bread', 'quinoa', 'almonds', 'peanut butter', 'beans', 'lentils', 'garlic', 'butter'];

export const MOCK_FOOD_NUTRITION = {
  'egg': { calories: 155, protein: 13, carbs: 1.1, fat: 11, per: 100, defaultUnit: 'pcs', unitWeight: 50 },
  'chicken breast': { calories: 165, protein: 31, carbs: 0, fat: 3.6, per: 100, defaultUnit: 'g' },
  'salmon': { calories: 208, protein: 20, carbs: 0, fat: 13, per: 100, defaultUnit: 'g' },
  'rice': { calories: 130, protein: 2.7, carbs: 28, fat: 0.3, per: 100, defaultUnit: 'g' },
  'pasta': { calories: 131, protein: 5, carbs: 25, fat: 1.1, per: 100, defaultUnit: 'g' },
  'bread': { calories: 265, protein: 9, carbs: 49, fat: 3.2, per: 100, defaultUnit: 'slice', unitWeight: 30 },
  'milk': { calories: 42, protein: 3.4, carbs: 5, fat: 1, per: 100, defaultUnit: 'ml' },
  'yogurt': { calories: 59, protein: 10, carbs: 3.6, fat: 0.4, per: 100, defaultUnit: 'g' },
  'cheese': { calories: 402, protein: 25, carbs: 1.3, fat: 33, per: 100, defaultUnit: 'g' },
  'spinach': { calories: 23, protein: 2.9, carbs: 3.6, fat: 0.4, per: 100, defaultUnit: 'g' },
  'broccoli': { calories: 34, protein: 2.8, carbs: 7, fat: 0.4, per: 100, defaultUnit: 'g' },
  'apple': { calories: 52, protein: 0.3, carbs: 14, fat: 0.2, per: 100, defaultUnit: 'pcs', unitWeight: 180 },
  'banana': { calories: 89, protein: 1.1, carbs: 23, fat: 0.3, per: 100, defaultUnit: 'pcs', unitWeight: 120 },
  'avocado': { calories: 160, protein: 2, carbs: 9, fat: 15, per: 100, defaultUnit: 'pcs', unitWeight: 200 },
  'tomato': { calories: 18, protein: 0.9, carbs: 3.9, fat: 0.2, per: 100, defaultUnit: 'pcs', unitWeight: 120 },
  'potato': { calories: 77, protein: 2, carbs: 17, fat: 0.1, per: 100, defaultUnit: 'pcs', unitWeight: 170 },
  'carrot': { calories: 41, protein: 0.9, carbs: 10, fat: 0.2, per: 100, defaultUnit: 'pcs', unitWeight: 60 },
  'onion': { calories: 40, protein: 1.1, carbs: 9, fat: 0.1, per: 100, defaultUnit: 'pcs', unitWeight: 150 },
  'garlic': { calories: 149, protein: 6.4, carbs: 33, fat: 0.5, per: 100, defaultUnit: 'clove', unitWeight: 5 },
  'olive oil': { calories: 884, protein: 0, carbs: 0, fat: 100, per: 100, defaultUnit: 'ml' },
  'butter': { calories: 717, protein: 0.9, carbs: 0.1, fat: 81, per: 100, defaultUnit: 'g' },
  'honey': { calories: 304, protein: 0.3, carbs: 82, fat: 0, per: 100, defaultUnit: 'ml' },
  'oats': { calories: 389, protein: 16.9, carbs: 66, fat: 6.9, per: 100, defaultUnit: 'g' },
  'peanut butter': { calories: 588, protein: 25, carbs: 20, fat: 50, per: 100, defaultUnit: 'g' },
  'tuna': { calories: 132, protein: 28, carbs: 0, fat: 1, per: 100, defaultUnit: 'g' },
  'tofu': { calories: 76, protein: 8, carbs: 1.9, fat: 4.8, per: 100, defaultUnit: 'g' },
  'beans': { calories: 127, protein: 9, carbs: 20, fat: 0.5, per: 100, defaultUnit: 'g' },
  'lentils': { calories: 116, protein: 9, carbs: 20, fat: 0.4, per: 100, defaultUnit: 'g' },
  'quinoa': { calories: 120, protein: 4.4, carbs: 21, fat: 1.9, per: 100, defaultUnit: 'g' },
  'almonds': { calories: 579, protein: 21, carbs: 22, fat: 50, per: 100, defaultUnit: 'g' },
};
