import { useMemo } from 'react';
import { daysUntil, getExpirationStatus, formatDateISO } from '../core/utils/date';
import { clampProgress } from '../core/utils/nutrition';

export function useToday(pantryItems, nutritionState) {
  const { goals, todayTotals } = nutritionState;

  const progress = useMemo(() => {
    if (!goals) {
      return { calories: 0, protein: 0, carbs: 0, fat: 0 };
    }
    return {
      calories: clampProgress(todayTotals.calories, goals.calories),
      protein: clampProgress(todayTotals.protein, goals.protein),
      carbs: clampProgress(todayTotals.carbs, goals.carbs),
      fat: clampProgress(todayTotals.fat, goals.fat),
    };
  }, [goals, todayTotals]);

  const remaining = useMemo(() => {
    if (!goals) return { calories: 0, protein: 0, carbs: 0, fat: 0 };
    return {
      calories: Math.max(goals.calories - todayTotals.calories, 0),
      protein: Math.max(goals.protein - todayTotals.protein, 0),
      carbs: Math.max(goals.carbs - todayTotals.carbs, 0),
      fat: Math.max(goals.fat - todayTotals.fat, 0),
    };
  }, [goals, todayTotals]);

  const expiringItems = useMemo(() => {
    return [...pantryItems]
      .map((item) => ({ ...item, daysLeft: daysUntil(item.expirationDate) }))
      .filter((item) => item.daysLeft >= 0 && item.daysLeft <= 7)
      .sort((a, b) => a.daysLeft - b.daysLeft);
  }, [pantryItems]);

  return {
    progress,
    remaining,
    expiringItems,
  };
}
