import React, { useEffect, useState, useCallback } from 'react';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppNavigator } from './src/presentation/navigation/AppNavigator';
import { LanguageProvider } from './src/hooks/useLanguage';
import { usePantry } from './src/hooks/usePantry';
import { useNutrition } from './src/hooks/useNutrition';
import { useToday } from './src/hooks/useToday';
import { PantryRepository } from './src/data/repositories/pantryRepository';
import { NutritionRepository } from './src/data/repositories/nutritionRepository';
import { estimateNutrition } from './src/core/utils/nutrition';
import { addDays, formatDateISO } from './src/core/utils/date';
import { colors } from './src/core/theme';
import { STAPLE_FOODS } from './src/core/constants';
import { usePremium } from './src/hooks/usePremium';
import { PhoneFrame } from './src/presentation/components/shared/PhoneFrame';

const SEED_KEY = '@smartpantry/seeded';

function isColdFood(item) {
  const name = (item.name || '').toLowerCase();
  if (STAPLE_FOODS.some((staple) => name.includes(staple))) return false;
  if (item.storageLocation === 'pantry' || item.storageLocation === 'counter') return false;
  return true;
}

async function seedIfNeeded() {
  const existing = await PantryRepository.getAll();
  const cold = existing.filter(isColdFood).map(({ storageLocation, ...item }) => item);
  const changed = cold.length !== existing.length || existing.some((item) => item.storageLocation);
  if (existing.length > 0) {
    if (changed) await PantryRepository.replaceAll(cold);
    if (cold.length > 0) return;
  }

  const today = new Date();
  const pantryItems = [
    { name: 'Eggs', quantity: 6, unit: 'pcs', expirationDate: formatDateISO(addDays(today, 3)) },
    { name: 'Spinach', quantity: 200, unit: 'g', expirationDate: formatDateISO(addDays(today, 2)) },
    { name: 'Chicken Breast', quantity: 500, unit: 'g', expirationDate: formatDateISO(addDays(today, 4)) },
    { name: 'Greek Yogurt', quantity: 400, unit: 'g', expirationDate: formatDateISO(addDays(today, 6)) },
    { name: 'Milk', quantity: 1000, unit: 'ml', expirationDate: formatDateISO(addDays(today, 5)) },
    { name: 'Tomato', quantity: 3, unit: 'pcs', expirationDate: formatDateISO(addDays(today, 4)) },
    { name: 'Broccoli', quantity: 250, unit: 'g', expirationDate: formatDateISO(addDays(today, 6)) },
    { name: 'Frozen Salmon', quantity: 300, unit: 'g', expirationDate: formatDateISO(addDays(today, 40)) },
  ];

  for (const item of pantryItems) {
    await PantryRepository.save({ ...item, id: `${Date.now()}-${Math.random().toString(36).slice(2)}` });
  }

  const breakfast = { foodName: 'Oats', quantity: 80, unit: 'g' };
  const lunch = { foodName: 'Chicken breast', quantity: 150, unit: 'g' };
  const macros1 = estimateNutrition(breakfast.foodName, breakfast.quantity, breakfast.unit);
  const macros2 = estimateNutrition(lunch.foodName, lunch.quantity, lunch.unit);

  await NutritionRepository.save({
    id: `${Date.now()}-breakfast`,
    ...breakfast,
    ...macros1,
    loggedAt: new Date().toISOString(),
    dateKey: formatDateISO(today),
    confirmed: true,
  });
  await NutritionRepository.save({
    id: `${Date.now()}-lunch`,
    ...lunch,
    ...macros2,
    loggedAt: new Date().toISOString(),
    dateKey: formatDateISO(today),
    confirmed: true,
  });
}

export default function App() {
  const [ready, setReady] = useState(false);
  const pantry = usePantry();
  const nutrition = useNutrition();
  const premiumState = usePremium();

  const today = useToday(pantry.items, nutrition);

  useEffect(() => {
    let mounted = true;
    (async () => {
      await seedIfNeeded();
      if (mounted) {
        await Promise.all([pantry.refresh(), nutrition.refresh()]);
        setReady(true);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const handleLogMeal = useCallback(
    async (meal) => {
      const scale = meal.servings || 1;
      const usage = (meal.usage || []).map((item) => ({ ...item, grams: Math.round(item.grams * scale) }));
      const deductions = await pantry.applyUsage(usage, { publish: false });
      let entry = null;
      if (meal.logNutrition !== false) {
        entry = await nutrition.addEntry({
          foodName: meal.title,
          quantity: scale,
          unit: 'serving',
          calories: Math.round(meal.calories * scale),
          protein: Math.round(meal.protein * scale * 10) / 10,
          carbs: Math.round(meal.carbs * scale * 10) / 10,
          fat: Math.round(meal.fat * scale * 10) / 10,
          confirmed: true,
        });
      }
      if (deductions?.length) await pantry.publishUndo(entry?.id);
      return { deductions, entryId: entry?.id };
    },
    [nutrition, pantry]
  );

  const handleUndo = useCallback(async () => {
    const entryId = await pantry.undo();
    if (entryId) await nutrition.deleteEntry(entryId);
    return entryId;
  }, [nutrition, pantry]);

  const shell = !ready || pantry.loading || nutrition.loading ? (
    <View style={styles.loader}>
      <ActivityIndicator size="large" color={colors.sage} />
    </View>
  ) : (
    <LanguageProvider>
      <SafeAreaProvider>
        <StatusBar style="dark" />
        <AppNavigator
          pantryItems={pantry.items}
          pantryActions={pantry}
          nutritionState={nutrition}
          onLogMeal={handleLogMeal}
          premium={premiumState.premium}
          onSubscribe={premiumState.subscribe}
          onUndoPantry={handleUndo}
          onDeleteEntry={nutrition.deleteEntry}
          onRecordIntake={nutrition.addEntry}
        />
      </SafeAreaProvider>
    </LanguageProvider>
  );

  return <PhoneFrame>{shell}</PhoneFrame>;
}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
});
