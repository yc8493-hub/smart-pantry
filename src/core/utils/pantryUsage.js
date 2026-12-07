import { findNutritionProfile } from './nutrition';
import { daysUntil } from './date';
import { getCanonicalFoodName, toStoredFoodName } from './foodNames';

export function quantityToGrams(quantity, unit, foodName) {
  const piece = findNutritionProfile(foodName)?.unitWeight || 100;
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
      return quantity * piece;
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

export function gramsToQuantity(grams, unit, foodName) {
  const piece = findNutritionProfile(foodName)?.unitWeight || 100;
  switch (unit) {
    case 'g':
    case 'ml':
      return grams;
    case 'kg':
    case 'l':
      return grams / 1000;
    case 'oz':
      return grams / 28.35;
    case 'lb':
      return grams / 453.6;
    case 'pcs':
    case 'slice':
    case 'clove':
      return grams / piece;
    case 'cups':
      return grams / 240;
    case 'tbsp':
      return grams / 15;
    case 'tsp':
      return grams / 5;
    default:
      return grams;
  }
}

function roundQuantity(value, unit) {
  if (['kg', 'l'].includes(unit)) return Math.round(value * 100) / 100;
  if (['pcs', 'slice', 'clove'].includes(unit)) return Math.round(value * 10) / 10;
  return Math.max(0, Math.round(value));
}

function matchesUsage(itemName, usage) {
  const name = (itemName || '').toLowerCase();
  return (
    usage.aliases?.some((alias) => name === alias || name.includes(alias) || alias.includes(name)) ||
    name.includes((usage.en || '').toLowerCase()) ||
    (usage.en || '').toLowerCase().includes(name)
  );
}

/**
 * Plan average-use deductions against current pantry items.
 * Each usage entry is { en, aliases, grams }.
 */
export function planPantryDeductions(items, usage = []) {
  const plans = [];
  const usedIds = new Set();

  for (const use of usage) {
    let remaining = use.grams || 0;
    const matches = [...items]
      .filter((item) => !usedIds.has(item.id) && matchesUsage(item.name, use) && daysUntil(item.expirationDate) >= 0)
      .sort((a, b) => new Date(a.expirationDate) - new Date(b.expirationDate));
    for (const match of matches) {
      if (remaining <= 8) break;
      usedIds.add(match.id);
      const currentGrams = quantityToGrams(match.quantity, match.unit, match.name);
      const take = Math.min(currentGrams, remaining);
      remaining -= take;
      const leftover = currentGrams - take;
      if (leftover <= 8) {
        plans.push({ type: 'delete', id: match.id, name: match.name, used: match.quantity, unit: match.unit });
      } else {
        plans.push({
          type: 'update',
          id: match.id,
          name: match.name,
          quantity: roundQuantity(gramsToQuantity(leftover, match.unit, match.name), match.unit),
          used: roundQuantity(gramsToQuantity(take, match.unit, match.name), match.unit),
          unit: match.unit,
        });
      }
    }
  }

  return plans;
}

const CN_DIGIT = { 零: 0, 〇: 0, 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };

function parseChineseNumber(token) {
  if (!token) return null;
  let total = 0;
  let current = 0;
  let seen = false;
  for (const ch of token) {
    if (ch in CN_DIGIT) {
      current = CN_DIGIT[ch];
      seen = true;
    } else if (ch === '十') {
      total += (current || 1) * 10;
      current = 0;
      seen = true;
    } else if (ch === '百') {
      total += (current || 1) * 100;
      current = 0;
      seen = true;
    } else if (ch === '千') {
      total += (current || 1) * 1000;
      current = 0;
      seen = true;
    } else {
      return null;
    }
  }
  return seen ? total + current : null;
}

const UNIT_PATTERN = '千克|公斤|毫升|汤匙|茶匙|盎司|斤|克|升|个|只|片|瓣|杯|kg|ml|pcs|tbsp|tsp|oz|lb|cups|g|l';
const UNIT_WORDS = {
  千克: 'kg',
  公斤: 'kg',
  克: 'g',
  斤: 'jin',
  毫升: 'ml',
  升: 'l',
  汤匙: 'tbsp',
  茶匙: 'tsp',
  盎司: 'oz',
  磅: 'lb',
  个: 'pcs',
  只: 'pcs',
  片: 'slice',
  瓣: 'clove',
  杯: 'cups',
  kg: 'kg',
  ml: 'ml',
  g: 'g',
  l: 'l',
  pcs: 'pcs',
  tbsp: 'tbsp',
  tsp: 'tsp',
  oz: 'oz',
  lb: 'lb',
  cups: 'cups',
};

function normalizeSpokenUnit(rawUnit, foodName) {
  const mapped = UNIT_WORDS[(rawUnit || '').toLowerCase()] || UNIT_WORDS[rawUnit] || null;
  const profile = findNutritionProfile(foodName);
  const natural = profile?.defaultUnit || 'g';
  if (!mapped) return natural;
  if (mapped === 'jin') return 'g';
  if (mapped === 'pcs' && (natural === 'g' || natural === 'ml')) return natural;
  return mapped;
}

export function parsePantryCommand(text) {
  const raw = (text || '').trim();
  if (!raw) return null;
  const consume = /扣减|扣掉|减去|减掉|吃了|吃掉|用掉|用了|消耗/.test(raw) || /\b(deduct|use|used|ate)\b/i.test(raw);
  const add = /添加|加上|买了|放入|新增|加了/.test(raw) || /\b(add|bought)\b/i.test(raw);
  const intent = consume && add ? 'unclear' : consume ? 'consume' : add ? 'add' : 'unclear';

  const amount = raw.match(new RegExp(`(\\d+(?:\\.\\d+)?|[零〇一二两三四五六七八九十百千]+)\\s*(${UNIT_PATTERN})?`, 'i'));
  let quantity = 1;
  let spokenUnit = null;
  let amountText = '';
  if (amount) {
    amountText = amount[0];
    quantity = /^\d/.test(amount[1]) ? parseFloat(amount[1]) : parseChineseNumber(amount[1]);
    spokenUnit = amount[2] || null;
    if (!quantity) return null;
    if (UNIT_WORDS[spokenUnit] === 'jin' || spokenUnit === '斤') quantity *= 500;
  }

  const name = raw
    .replace(amountText, ' ')
    .replace(/扣减|扣掉|减去|减掉|吃了|吃掉|用掉|用了|消耗|添加|加上|买了|放入|新增|加了|了|的/g, ' ')
    .replace(/冰箱|冷冻|冷藏|储物柜|柜子|台面| pantry|fridge|freezer|counter/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!name) return null;

  const stored = toStoredFoodName(name);
  const unit = normalizeSpokenUnit(spokenUnit === '斤' ? 'g' : spokenUnit, stored);
  let storageLocation = 'fridge';
  if (/冷冻|freezer/.test(raw)) storageLocation = 'freezer';
  else if (/储物柜|柜子|pantry/.test(raw)) storageLocation = 'pantry';
  else if (/台面|counter/.test(raw)) storageLocation = 'counter';
  else if (/冰箱|fridge/.test(raw)) storageLocation = 'fridge';

  return { intent, name: stored, quantity, unit, storageLocation };
}

export function parseConsumeInput(text) {
  const parsed = parsePantryCommand(text);
  if (!parsed) return null;
  return { name: parsed.name, quantity: parsed.quantity, unit: parsed.unit };
}

export function consumeInputToUsage(text) {
  const parsed = parseConsumeInput(text);
  if (!parsed) return null;
  const stored = toStoredFoodName(parsed.name);
  const canonical = getCanonicalFoodName(parsed.name);
  return {
    parsed: { ...parsed, name: stored },
    usage: [
      {
        en: stored,
        aliases: [parsed.name.toLowerCase(), stored.toLowerCase(), canonical].filter(Boolean),
        grams: quantityToGrams(parsed.quantity, parsed.unit, stored),
      },
    ],
  };
}
