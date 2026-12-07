/**
 * Food name localization and canonical lookup.
 * Maps canonical English names to display names per language.
 */

const FOOD_NAME_MAP = {
  egg: { en: 'Eggs', zh: '鸡蛋', aliases: ['egg', '鸡蛋'] },
  'chicken breast': { en: 'Chicken Breast', zh: '鸡胸肉', aliases: ['chicken breast', '鸡胸肉'] },
  salmon: { en: 'Salmon', zh: '三文鱼', aliases: ['salmon', '三文鱼'] },
  rice: { en: 'Rice', zh: '大米', aliases: ['rice', '大米', '米饭'] },
  pasta: { en: 'Pasta', zh: '意大利面', aliases: ['pasta', '意大利面'] },
  bread: { en: 'Bread', zh: '面包', aliases: ['bread', '面包'] },
  milk: { en: 'Milk', zh: '牛奶', aliases: ['milk', '牛奶'] },
  yogurt: { en: 'Yogurt', zh: '酸奶', aliases: ['yogurt', '酸奶', 'yoghurt'] },
  cheese: { en: 'Cheese', zh: '奶酪', aliases: ['cheese', '奶酪'] },
  spinach: { en: 'Spinach', zh: '菠菜', aliases: ['spinach', '菠菜'] },
  broccoli: { en: 'Broccoli', zh: '西兰花', aliases: ['broccoli', '西兰花'] },
  apple: { en: 'Apple', zh: '苹果', aliases: ['apple', '苹果'] },
  banana: { en: 'Banana', zh: '香蕉', aliases: ['banana', '香蕉'] },
  avocado: { en: 'Avocado', zh: '牛油果', aliases: ['avocado', '牛油果'] },
  tomato: { en: 'Tomato', zh: '番茄', aliases: ['tomato', '番茄', '西红柿'] },
  potato: { en: 'Potato', zh: '土豆', aliases: ['potato', '土豆', '马铃薯'] },
  carrot: { en: 'Carrot', zh: '胡萝卜', aliases: ['carrot', '胡萝卜'] },
  onion: { en: 'Onion', zh: '洋葱', aliases: ['onion', '洋葱'] },
  garlic: { en: 'Garlic', zh: '大蒜', aliases: ['garlic', '大蒜'] },
  'olive oil': { en: 'Olive Oil', zh: '橄榄油', aliases: ['olive oil', '橄榄油'] },
  butter: { en: 'Butter', zh: '黄油', aliases: ['butter', '黄油'] },
  honey: { en: 'Honey', zh: '蜂蜜', aliases: ['honey', '蜂蜜'] },
  oats: { en: 'Oats', zh: '燕麦', aliases: ['oats', '燕麦', 'oatmeal'] },
  'peanut butter': { en: 'Peanut Butter', zh: '花生酱', aliases: ['peanut butter', '花生酱'] },
  tuna: { en: 'Tuna', zh: '金枪鱼', aliases: ['tuna', '金枪鱼'] },
  tofu: { en: 'Tofu', zh: '豆腐', aliases: ['tofu', '豆腐'] },
  beans: { en: 'Beans', zh: '豆类', aliases: ['beans', '豆类'] },
  lentils: { en: 'Lentils', zh: '小扁豆', aliases: ['lentils', '小扁豆'] },
  quinoa: { en: 'Quinoa', zh: '藜麦', aliases: ['quinoa', '藜麦'] },
  almonds: { en: 'Almonds', zh: '杏仁', aliases: ['almonds', '杏仁'] },
  'greek yogurt': { en: 'Greek Yogurt', zh: '希腊酸奶', aliases: ['greek yogurt', '希腊酸奶'] },
  'frozen salmon': { en: 'Frozen Salmon', zh: '冷冻三文鱼', aliases: ['frozen salmon', '冷冻三文鱼', 'salmon', '三文鱼'] },
};

export function getCanonicalFoodName(input) {
  if (!input) return null;
  const normalized = input.toLowerCase().trim();
  for (const [canonical, data] of Object.entries(FOOD_NAME_MAP)) {
    if (data.aliases.some((alias) => normalized === alias || normalized.includes(alias))) {
      return canonical;
    }
  }
  return null;
}

export function toStoredFoodName(input) {
  const canonical = getCanonicalFoodName(input);
  if (!canonical) return (input || '').trim();
  return FOOD_NAME_MAP[canonical].en;
}

export function getFoodDisplayName(name, t = (k) => k) {
  const canonical = getCanonicalFoodName(name);
  if (!canonical) return name;
  return t(`food_${canonical.replace(/\s+/g, '_')}`) || FOOD_NAME_MAP[canonical].en;
}

export function getAllCanonicalFoods() {
  return Object.keys(FOOD_NAME_MAP);
}
