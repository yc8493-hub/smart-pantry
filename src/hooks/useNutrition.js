import { useState, useEffect, useCallback, useMemo } from 'react';
import { NutritionRepository } from '../data/repositories/nutritionRepository';
import { UserRepository } from '../data/repositories/userRepository';
import { sumMacros } from '../core/utils/nutrition';
import { formatDateISO, addDays } from '../core/utils/date';
import { i18n } from '../core/i18n';

let seedCounter = 0;
function generateId() {
  seedCounter += 1;
  return `${Date.now().toString(36)}-${seedCounter}`;
}

export function useNutrition() {
  const [entries, setEntries] = useState([]);
  const [goals, setGoalsState] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshGoals = useCallback(async () => {
    const data = await UserRepository.getGoals();
    setGoalsState(data);
  }, []);

  const refreshEntries = useCallback(async () => {
    const data = await NutritionRepository.getAll();
    setEntries(data);
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    await Promise.all([refreshGoals(), refreshEntries()]);
    setLoading(false);
  }, [refreshGoals, refreshEntries]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const todayEntries = useMemo(() => {
    const today = formatDateISO(new Date());
    return entries.filter((e) => e.dateKey === today);
  }, [entries]);

  const confirmedTodayEntries = useMemo(
    () => todayEntries.filter((e) => e.confirmed),
    [todayEntries]
  );

  const todayTotals = useMemo(
    () => sumMacros(confirmedTodayEntries),
    [confirmedTodayEntries]
  );

  const weeklyEntries = useMemo(() => {
    const today = new Date();
    const start = addDays(today, -6);
    return entries.filter(
      (e) => e.dateKey >= formatDateISO(start) && e.dateKey <= formatDateISO(today)
    );
  }, [entries]);

  const weeklyTotalsByDay = useMemo(() => {
    const map = {};
    for (let i = 6; i >= 0; i--) {
      const d = addDays(new Date(), -i);
      map[formatDateISO(d)] = 0;
    }
    weeklyEntries.forEach((e) => {
      if (!map[e.dateKey]) map[e.dateKey] = 0;
      map[e.dateKey] += e.calories;
    });
    return Object.keys(map).map((date) => ({
      date,
      label: date,
      calories: map[date],
    }));
  }, [weeklyEntries]);

  const updateGoals = useCallback(async (newGoals) => {
    await UserRepository.setGoals(newGoals);
    await refreshGoals();
    return newGoals;
  }, [refreshGoals]);

  const addEntry = useCallback(async (entryData) => {
    const entry = {
      ...entryData,
      id: entryData.id || generateId(),
      confirmed: entryData.confirmed ?? false,
    };
    await NutritionRepository.save(entry);
    await refreshEntries();
    return entry;
  }, [refreshEntries]);

  const confirmEntry = useCallback(async (id) => {
    await NutritionRepository.confirm(id);
    await refreshEntries();
  }, [refreshEntries]);

  const deleteEntry = useCallback(async (id) => {
    await NutritionRepository.delete(id);
    await refreshEntries();
  }, [refreshEntries]);

  return {
    goals,
    entries,
    todayEntries,
    confirmedTodayEntries,
    todayTotals,
    weeklyTotalsByDay,
    loading,
    refresh,
    updateGoals,
    addEntry,
    confirmEntry,
    deleteEntry,
  };
}
