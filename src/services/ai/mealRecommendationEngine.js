import { findNutritionProfile } from '../../core/utils/nutrition';
import { daysUntil } from '../../core/utils/date';

/**
 * AI meal recommendation engine (mock implementation).
 * Returns meals that use expiring pantry items while filling remaining macros.
 * The interface is intentionally separated so a real model can be swapped in.
 */
export const MealRecommendationEngine = {
  /**
   * Generate meal recommendations.
   * @param {import('../../core/types').PantryItem[]} pantryItems
   * @param {import('../../core/types').MacroGoals} remainingGoals
   * @param {Function} t - i18n translate function
   * @returns {import('../../core/types').MealRecommendation[]}
   */
  async recommend(pantryItems, remainingGoals, t = (k) => k) {
    return rankMeals(pantryItems, remainingGoals, t).slice(0, 4);
  },
};

const EXTRA_IDS = new Set(['rice', 'olive_oil', 'garlic', 'quinoa', 'bread', 'oats', 'honey', 'pasta', 'soy_sauce']);

function freshItems(pantryItems) {
  return pantryItems.filter((item) => daysUntil(item.expirationDate) >= 0);
}

function rankMeals(pantryItems, remainingGoals, t) {
  const fresh = freshItems(pantryItems);
  const meals = [];
  for (const candidate of getCandidateMeals()) {
    const tracked = [];
    const extras = [];
    for (const ing of candidate.ingredients) {
      const line = {
        id: ing.id,
        en: ing.en,
        aliases: ing.aliases,
        grams: ing.grams,
        unit: ing.unit || 'g',
      };
      const inStock = fresh.some((item) => ingredientMatches(item.name, ing));
      if (inStock && !EXTRA_IDS.has(ing.id) && !ing.extra) tracked.push(line);
      else extras.push(line);
    }
    if (tracked.length === 0) continue;
    const nutrition = estimateMealNutrition([...tracked, ...extras]);
    const expiringCount = tracked.filter((line) => {
      const item = fresh.find((pantryItem) => ingredientMatches(pantryItem.name, line));
      return item && daysUntil(item.expirationDate) <= 7;
    }).length;
    meals.push({
      id: `meal-${candidate.id}`,
      title: t(`meal_${candidate.id}`) || candidate.title,
      usage: tracked,
      extras,
      calories: nutrition.calories,
      protein: nutrition.protein,
      carbs: nutrition.carbs,
      fat: nutrition.fat,
      rationale: t('mealRationale', { count: expiringCount || tracked.length }),
      instructions: candidate.instructionKeys.map((key) => t(key)),
      score: scoreMeal(tracked, fresh, nutrition, remainingGoals, expiringCount),
    });
  }
  return meals.sort((a, b) => b.score - a.score);
}

function ingredientMatches(pantryName, ingredient) {
  const p = pantryName.toLowerCase();
  return (
    ingredient.aliases.some((alias) => p === alias || p.includes(alias)) ||
    p === ingredient.en.toLowerCase() ||
    p.includes(ingredient.en.toLowerCase()) ||
    ingredient.en.toLowerCase().includes(p)
  );
}

function estimateMealNutrition(ingredients) {
  let calories = 0;
  let protein = 0;
  let carbs = 0;
  let fat = 0;
  for (const ing of ingredients) {
    const profile = findNutritionProfile(ing.en);
    if (profile) {
      const ratio = ing.grams / profile.per;
      calories += profile.calories * ratio;
      protein += profile.protein * ratio;
      carbs += profile.carbs * ratio;
      fat += profile.fat * ratio;
    }
  }
  return {
    calories: Math.round(calories),
    protein: Math.round(protein),
    carbs: Math.round(carbs),
    fat: Math.round(fat),
  };
}

function scoreMeal(tracked, fresh, nutrition, remaining, expiringCount) {
  let score = expiringCount * 80;
  for (const line of tracked) {
    const item = fresh.find((pantryItem) => ingredientMatches(pantryItem.name, line));
    if (!item) continue;
    const days = daysUntil(item.expirationDate);
    if (days <= 7) score += (8 - days) * 25 + Math.min(line.grams, 400) / 8;
    else score += 4;
  }
  const calorieFit = Math.max(0, 40 - Math.abs((nutrition.calories || 0) - (remaining?.calories || 0)) / 40);
  return score + calorieFit;
}

function getCandidateMeals() {
  return [
    {
      id: 'veggie_omelette',
      title: 'Veggie Omelette',
      ingredients: [
        { id: 'egg', en: 'Eggs', aliases: ['egg', '鸡蛋'], grams: 150 },
        { id: 'spinach', en: 'Spinach', aliases: ['spinach', '菠菜'], grams: 100 },
        { id: 'tomato', en: 'Tomato', aliases: ['tomato', '番茄', '西红柿'], grams: 100 },
        { id: 'cheese', en: 'Cheese', aliases: ['cheese', '奶酪'], grams: 50 },
      ],
      instructionKeys: [
        'meal_step_veggie_omelette_1',
        'meal_step_veggie_omelette_2',
        'meal_step_veggie_omelette_3',
      ],
    },
    {
      id: 'garlic_chicken_rice_bowl',
      title: 'Garlic Chicken Rice Bowl',
      ingredients: [
        { id: 'chicken_breast', en: 'Chicken Breast', aliases: ['chicken breast', '鸡胸肉'], grams: 200 },
        { id: 'rice', en: 'Rice', aliases: ['rice', '大米', '米饭'], grams: 200 },
        { id: 'broccoli', en: 'Broccoli', aliases: ['broccoli', '西兰花'], grams: 150 },
        { id: 'garlic', en: 'Garlic', aliases: ['garlic', '大蒜'], grams: 10 },
        { id: 'olive_oil', en: 'Olive Oil', aliases: ['olive oil', '橄榄油'], grams: 10, unit: 'ml' },
      ],
      instructionKeys: [
        'meal_step_garlic_chicken_1',
        'meal_step_garlic_chicken_2',
        'meal_step_garlic_chicken_3',
        'meal_step_garlic_chicken_4',
      ],
    },
    {
      id: 'salmon_quinoa_plate',
      title: 'Salmon & Quinoa Plate',
      ingredients: [
        { id: 'salmon', en: 'Salmon', aliases: ['salmon', '三文鱼', 'frozen salmon', '冷冻三文鱼'], grams: 150 },
        { id: 'quinoa', en: 'Quinoa', aliases: ['quinoa', '藜麦'], grams: 150 },
        { id: 'spinach', en: 'Spinach', aliases: ['spinach', '菠菜'], grams: 100 },
      ],
      instructionKeys: [
        'meal_step_salmon_quinoa_1',
        'meal_step_salmon_quinoa_2',
        'meal_step_salmon_quinoa_3',
        'meal_step_salmon_quinoa_4',
      ],
    },
    {
      id: 'avocado_toast_with_egg',
      title: 'Avocado Toast with Egg',
      ingredients: [
        { id: 'bread', en: 'Bread', aliases: ['bread', '面包'], grams: 120 },
        { id: 'avocado', en: 'Avocado', aliases: ['avocado', '牛油果'], grams: 100 },
        { id: 'egg', en: 'Eggs', aliases: ['egg', '鸡蛋'], grams: 100 },
      ],
      instructionKeys: [
        'meal_step_avocado_toast_1',
        'meal_step_avocado_toast_2',
        'meal_step_avocado_toast_3',
      ],
    },
    {
      id: 'banana_oat_pancakes',
      title: 'Banana Oat Pancakes',
      ingredients: [
        { id: 'oats', en: 'Oats', aliases: ['oats', '燕麦', 'oatmeal'], grams: 100 },
        { id: 'banana', en: 'Banana', aliases: ['banana', '香蕉'], grams: 120 },
        { id: 'egg', en: 'Eggs', aliases: ['egg', '鸡蛋'], grams: 100 },
        { id: 'milk', en: 'Milk', aliases: ['milk', '牛奶'], grams: 80, unit: 'ml' },
      ],
      instructionKeys: [
        'meal_step_banana_pancakes_1',
        'meal_step_banana_pancakes_2',
        'meal_step_banana_pancakes_3',
      ],
    },
    {
      id: 'tuna_pasta_salad',
      title: 'Tuna Pasta Salad',
      ingredients: [
        { id: 'pasta', en: 'Pasta', aliases: ['pasta', '意大利面'], grams: 150 },
        { id: 'tuna', en: 'Tuna', aliases: ['tuna', '金枪鱼'], grams: 120 },
        { id: 'olive_oil', en: 'Olive Oil', aliases: ['olive oil', '橄榄油'], grams: 10, unit: 'ml' },
        { id: 'tomato', en: 'Tomato', aliases: ['tomato', '番茄', '西红柿'], grams: 100 },
      ],
      instructionKeys: [
        'meal_step_tuna_pasta_1',
        'meal_step_tuna_pasta_2',
        'meal_step_tuna_pasta_3',
      ],
    },
    {
      id: 'tofu_stir_fry',
      title: 'Tofu Stir-Fry',
      ingredients: [
        { id: 'tofu', en: 'Tofu', aliases: ['tofu', '豆腐'], grams: 200 },
        { id: 'broccoli', en: 'Broccoli', aliases: ['broccoli', '西兰花'], grams: 150 },
        { id: 'carrot', en: 'Carrot', aliases: ['carrot', '胡萝卜'], grams: 100 },
        { id: 'rice', en: 'Rice', aliases: ['rice', '大米', '米饭'], grams: 150 },
      ],
      instructionKeys: [
        'meal_step_tofu_stir_fry_1',
        'meal_step_tofu_stir_fry_2',
        'meal_step_tofu_stir_fry_3',
        'meal_step_tofu_stir_fry_4',
      ],
    },
    {
      id: 'yogurt_parfait',
      title: 'Yogurt Parfait',
      ingredients: [
        { id: 'yogurt', en: 'Yogurt', aliases: ['yogurt', '酸奶', 'greek yogurt', '希腊酸奶'], grams: 200 },
        { id: 'oats', en: 'Oats', aliases: ['oats', '燕麦'], grams: 40 },
        { id: 'apple', en: 'Apple', aliases: ['apple', '苹果'], grams: 100 },
        { id: 'honey', en: 'Honey', aliases: ['honey', '蜂蜜'], grams: 20 },
      ],
      instructionKeys: [
        'meal_step_yogurt_parfait_1',
        'meal_step_yogurt_parfait_2',
        'meal_step_yogurt_parfait_3',
      ],
    },
  ];
}
