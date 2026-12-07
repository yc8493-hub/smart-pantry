import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, commonStyles, borderRadius } from '../../core/theme';
import { Card } from '../components/shared/Card';
import { MacroProgress } from '../components/shared/MacroProgress';
import { ProgressRing, ProgressRingLabel } from '../components/shared/ProgressRing';
import { EmptyState } from '../components/shared/EmptyState';
import { Button } from '../components/shared/Button';
import { PhoneSheet } from '../components/shared/PhoneSheet';
import { getExpirationStatus, expirationLabel } from '../../core/utils/date';
import { getFoodDisplayName } from '../../core/utils/foodNames';
import { formatUnit } from '../../core/utils/units';
import { MealRecommendationEngine } from '../../services/ai/mealRecommendationEngine';
import { macroCalorieGap } from '../../core/utils/nutrition';
import { useLanguage } from '../../hooks/useLanguage';

export function TodayScreen({ pantryItems, nutritionState, onLogMeal, premium, onSubscribe, canUndo, onUndo }) {
  const { t, language, setLanguage, languages } = useLanguage();
  const { goals, todayTotals, weeklyTotalsByDay, updateGoals } = nutritionState;
  const [showWeek, setShowWeek] = useState(false);
  const [showAllExpiring, setShowAllExpiring] = useState(false);
  const [showAllMeals, setShowAllMeals] = useState(false);
  const [goalsOpen, setGoalsOpen] = useState(false);
  const [lastEntryId, setLastEntryId] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [loadingRecs, setLoadingRecs] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedMeal, setSelectedMeal] = useState(null);

  const loadRecommendations = async () => {
    setLoadingRecs(true);
    const remaining = goals
      ? {
          calories: Math.max(goals.calories - todayTotals.calories, 0),
          protein: Math.max(goals.protein - todayTotals.protein, 0),
          carbs: Math.max(goals.carbs - todayTotals.carbs, 0),
          fat: Math.max(goals.fat - todayTotals.fat, 0),
        }
      : { calories: 500, protein: 30, carbs: 60, fat: 15 };
    const recs = await MealRecommendationEngine.recommend(pantryItems, remaining, t);
    setRecommendations(recs);
    setLoadingRecs(false);
  };

  useEffect(() => {
    loadRecommendations();
  }, [pantryItems, goals, todayTotals.calories, t]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadRecommendations();
    setRefreshing(false);
  };

  const progress = goals
    ? Math.min(todayTotals.calories / goals.calories, 1)
    : 0;

  const expiring = [...pantryItems]
    .map((item) => ({ ...item, daysLeft: Math.ceil((new Date(item.expirationDate) - new Date()) / (1000 * 60 * 60 * 24)) }))
    .filter((item) => item.daysLeft >= 0 && item.daysLeft <= 7)
    .sort((a, b) => a.daysLeft - b.daysLeft);
  const visibleExpiring = expiring.length > 4 && !showAllExpiring ? expiring.slice(0, 4) : expiring;
  const goalGap = macroCalorieGap(goals);

  const handleCook = async (meal) => {
    setSelectedMeal(null);
    const result = await onLogMeal?.(meal);
    setLastEntryId(result?.entryId || null);
  };

  const handleUndoMeal = async () => {
    await onUndo?.();
    setLastEntryId(null);
  };

  const handleOpenMeal = (meal) => setSelectedMeal(meal);
  const trialEnded = premium?.active === false;
  const trialLabel = premium?.subscribed
    ? 'Premium'
    : trialEnded
      ? t('trialEndedMark')
      : t('trialMark', { days: premium?.trialDaysLeft ?? 7 });

  return (
    <SafeAreaView style={commonStyles.screen} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>{t('greeting')}</Text>
            <Text style={styles.title}>{t('appName')}</Text>
          </View>
          <View style={styles.headerActions}>
            {premium && (
              <View style={[styles.trialBadge, trialEnded && styles.trialBadgeEnded]}>
                <Ionicons name="diamond" size={11} color={trialEnded ? colors.textSecondary : '#8A6A2F'} />
                <Text style={[styles.trialBadgeText, trialEnded && styles.trialBadgeTextEnded]}>{trialLabel}</Text>
              </View>
            )}
            <TouchableOpacity
              onPress={() => setLanguage(language === 'zh' ? 'en' : 'zh')}
              style={styles.langButton}
            >
              <Text style={styles.langText}>{languages[language === 'zh' ? 'en' : 'zh']}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {(canUndo || lastEntryId) && (
          <TouchableOpacity style={styles.undoBar} onPress={handleUndoMeal}>
            <Text style={styles.undoText}>{t('undo')}</Text>
          </TouchableOpacity>
        )}

        <View style={styles.section}>
          <Text style={commonStyles.sectionTitle}>{t('useSoon')}</Text>
          {expiring.length === 0 ? (
            <Card noShadow style={styles.emptyCard}>
              <Text style={commonStyles.subtitle}>{t('useSoonEmpty')}</Text>
            </Card>
          ) : (
            <View style={styles.expiringGrid}>
              {visibleExpiring.map((item) => {
                const status = getExpirationStatus(item.expirationDate);
                const color = status === 'urgent' ? colors.danger : status === 'warning' ? colors.warning : colors.sage;
                return (
                  <Card key={item.id} style={styles.expiringCard}>
                    <View style={styles.expiringRow}>
                      <View style={styles.expiringInfo}>
                        <Text style={styles.expiringName}>{getFoodDisplayName(item.name, t)}</Text>
                        <Text style={styles.expiringMeta}>{item.quantity} {formatUnit(item.unit, t)}</Text>
                      </View>
                      <View style={[styles.expiringBadge, { backgroundColor: color + '20' }]}>
                        <Text style={[styles.expiringText, { color }]}>{expirationLabel(item.daysLeft, t)}</Text>
                      </View>
                    </View>
                  </Card>
                );
              })}
            </View>
          )}
          {expiring.length > 4 && (
            <Button
              title={showAllExpiring ? t('showLessExpiring') : t('showMoreExpiring', { count: expiring.length - 4 })}
              variant="outline"
              size="xs"
              onPress={() => setShowAllExpiring((open) => !open)}
              style={styles.moreButton}
            />
          )}
        </View>

        {/* Nutrition Progress */}
        <Card style={styles.progressCard}>
          <View style={styles.weekRow}>
            <TouchableOpacity style={styles.weekToggle} onPress={() => setShowWeek((open) => !open)}>
              <Text style={styles.weekToggleText}>{t('weeklyProgress')}</Text>
              <Ionicons name={showWeek ? 'chevron-up' : 'chevron-down'} size={12} color={colors.sage} />
            </TouchableOpacity>
          </View>
          <View style={styles.progressHeader}>
            <ProgressRing progress={progress} size={84} strokeWidth={9} color={colors.sage}>
              <ProgressRingLabel value={Math.round(progress * 100)} unit="%" label={t('calories')} />
            </ProgressRing>
            <View style={styles.progressSummary}>
              <Text style={styles.progressValue}>{Math.round(todayTotals.calories)}</Text>
              <Text style={styles.progressGoal}>/ {goals?.calories || 0} {t('kcal')}</Text>
              <Text style={styles.progressSub}>{Math.max((goals?.calories || 0) - todayTotals.calories, 0)} {t('left')}</Text>
              <TouchableOpacity onPress={() => setGoalsOpen(true)}>
                <Text style={styles.progressSub}>{t('editGoals')}</Text>
              </TouchableOpacity>
            </View>
          </View>
          {goalGap.inconsistent && <Text style={styles.basis}>{t('goalMismatch', { diff: goalGap.diff })}</Text>}
          <View style={styles.macroList}>
            <MacroProgress label={t('protein')} value={todayTotals.protein} goal={goals?.protein || 0} unit={formatUnit('g', t)} color={colors.protein} />
            <MacroProgress label={t('carbs')} value={todayTotals.carbs} goal={goals?.carbs || 0} unit={formatUnit('g', t)} color={colors.carbs} />
            <MacroProgress label={t('fat')} value={todayTotals.fat} goal={goals?.fat || 0} unit={formatUnit('g', t)} color={colors.fat} />
          </View>
          {showWeek && (
            <View style={styles.weekChart}>
              {(weeklyTotalsByDay || []).map((day, index) => {
                const max = Math.max(
                  ...(weeklyTotalsByDay || []).map((item) => item.calories),
                  goals?.calories || 2000
                );
                const height = max ? Math.max(4, Math.min((day.calories / max) * 72, 72)) : 4;
                const weekday = new Date(`${day.date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
                return (
                  <View key={day.date} style={styles.barColumn}>
                    <View style={[styles.bar, { height, backgroundColor: index === 6 ? colors.sage : colors.sageMuted }]} />
                    <Text style={styles.barLabel}>{t(`weekday_${weekday}`)}</Text>
                  </View>
                );
              })}
            </View>
          )}
        </Card>

        {/* AI Recommendations */}
        <View style={styles.section}>
          <View style={commonStyles.rowBetween}>
            <View style={styles.mealHeading}>
              <Text style={commonStyles.sectionTitle}>{t('aiMealIdeas')}</Text>
              <Text style={styles.basis}>{t('calorieBasis')}</Text>
            </View>
            {loadingRecs && <Ionicons name="sync" size={18} color={colors.sage} />}
          </View>
          {premium && !premium.active ? (
            <Card style={styles.mealCard}>
              <Text style={styles.mealRationale}>{t('planLocked')}</Text>
              <Button title={t('mockSubscribe')} size="sm" onPress={onSubscribe} style={styles.cookButton} />
            </Card>
          ) : recommendations.length === 0 ? (
            <EmptyState
              icon="restaurant-outline"
              title={t('noRecommendations')}
              message={t('noRecommendationsHint')}
            />
          ) : (
            (showAllMeals ? recommendations : recommendations.slice(0, 1)).map((meal) => (
              <Card key={meal.id} style={styles.mealCard}>
                <View style={styles.mealHeader}>
                  <View style={styles.mealIcon}>
                    <Ionicons name="restaurant-outline" size={20} color={colors.sage} />
                  </View>
                  <View style={styles.mealInfo}>
                    <Text style={styles.mealTitle}>{meal.title}</Text>
                    <Text style={styles.mealIngredients}>{t('fromFridge')}：{formatUsage(meal.usage, t)}</Text>
                    {!!meal.extras?.length && (
                      <Text style={styles.mealIngredients}>{t('alsoNeed')}：{formatUsage(meal.extras, t)}</Text>
                    )}
                  </View>
                </View>
                <View style={styles.mealMacros}>
                  <MacroPill label={t('calories')} value={meal.calories} />
                  <MacroPill label={t('protein')} value={`${meal.protein}${formatUnit('g', t)}`} />
                  <MacroPill label={t('carbs')} value={`${meal.carbs}${formatUnit('g', t)}`} />
                  <MacroPill label={t('fat')} value={`${meal.fat}${formatUnit('g', t)}`} />
                </View>
                <Button
                  title={t('cookThisMeal')}
                  size="sm"
                  onPress={() => handleOpenMeal(meal)}
                  style={styles.cookButton}
                />
              </Card>
            ))
          )}
          {recommendations.length > 1 && (
            <Button
              title={showAllMeals ? t('showLessExpiring') : t('moreMeals', { count: recommendations.length - 1 })}
              variant="outline"
              size="xs"
              onPress={() => setShowAllMeals((open) => !open)}
              style={styles.moreButton}
            />
          )}
        </View>

        <View style={{ height: spacing.md }} />
      </ScrollView>

      <PhoneSheet visible={!!selectedMeal}>
        <MealDetailModal meal={selectedMeal} onClose={() => setSelectedMeal(null)} onCook={handleCook} t={t} />
      </PhoneSheet>
      <PhoneSheet visible={goalsOpen}>
        <GoalsModal goals={goals} t={t} onClose={() => setGoalsOpen(false)} onSave={updateGoals} />
      </PhoneSheet>
    </SafeAreaView>
  );
}

function formatUsage(usage = [], t) {
  return usage
    .map((item) => {
      const name = item.id ? t(`food_${item.id}`) : item.en;
      const label = name === `food_${item.id}` ? item.en : name;
      return `${label} ${item.grams}${formatUnit(item.unit || 'g', t)}`;
    })
    .join(' · ');
}

function MacroPill({ label, value }) {
  return (
    <View style={styles.pill}>
      <Text style={styles.pillLabel}>{label}</Text>
      <Text style={styles.pillValue}>{value}</Text>
    </View>
  );
}

function MealDetailModal({ meal, onClose, onCook, t }) {
  const [usage, setUsage] = useState(meal?.usage || []);
  const [servings, setServings] = useState('1');
  useEffect(() => {
    setUsage(meal?.usage || []);
    setServings('1');
  }, [meal]);
  if (!meal) return null;
  const scale = Math.max(Number(servings) || 1, 0.1);
  const label = (item) => (t(`food_${item.id}`) === `food_${item.id}` ? item.en : t(`food_${item.id}`));
  return (
    <View style={modalStyles.overlay}>
      <View style={modalStyles.container}>
        <View style={modalStyles.header}>
          <Text style={modalStyles.title}>{meal.title}</Text>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={24} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
        <ScrollView showsVerticalScrollIndicator={false}>
          <Text style={modalStyles.basis}>{t('calorieBasis')}</Text>
          <View style={modalStyles.macroRow}>
            <MacroPill label={t('calories')} value={Math.round(meal.calories * scale)} />
            <MacroPill label={t('protein')} value={`${Math.round(meal.protein * scale)}${formatUnit('g', t)}`} />
            <MacroPill label={t('carbs')} value={`${Math.round(meal.carbs * scale)}${formatUnit('g', t)}`} />
            <MacroPill label={t('fat')} value={`${Math.round(meal.fat * scale)}${formatUnit('g', t)}`} />
          </View>
          <Text style={modalStyles.sectionLabel}>{t('fromFridge')}</Text>
          {usage.map((item, index) => (
            <View key={item.id || item.en} style={modalStyles.stepRow}>
              <Text style={modalStyles.ingredients}>{label(item)}</Text>
              <TextInput
                style={modalStyles.amountInput}
                keyboardType="numeric"
                value={String(item.grams)}
                onChangeText={(value) => setUsage((rows) => rows.map((row, rowIndex) => rowIndex === index ? { ...row, grams: Number(value) || 0 } : row))}
              />
            </View>
          ))}
          {!!meal.extras?.length && (
            <>
              <Text style={modalStyles.sectionLabel}>{t('alsoNeed')}</Text>
              {meal.extras.map((item) => (
                <Text key={item.id} style={modalStyles.ingredients}>{label(item)} · {item.grams}{formatUnit(item.unit || 'g', t)}</Text>
              ))}
            </>
          )}
          <Text style={modalStyles.sectionLabel}>{t('servings')}</Text>
          <TextInput style={modalStyles.amountInput} keyboardType="decimal-pad" value={servings} onChangeText={setServings} />
          <Text style={modalStyles.sectionLabel}>{t('steps')}</Text>
          {meal.instructions.map((step, idx) => (
            <View key={idx} style={modalStyles.stepRow}>
              <Text style={modalStyles.stepNumber}>{idx + 1}</Text>
              <Text style={modalStyles.stepText}>{step}</Text>
            </View>
          ))}
          <Button title={t('confirmCook')} onPress={() => onCook({ ...meal, usage, servings: scale })} style={modalStyles.cookButton} />
        </ScrollView>
      </View>
    </View>
  );
}

function GoalsModal({ goals, t, onClose, onSave }) {
  const [draft, setDraft] = useState(goals || {});
  useEffect(() => setDraft(goals || {}), [goals]);
  const gap = macroCalorieGap({
    calories: Number(draft.calories) || 0,
    protein: Number(draft.protein) || 0,
    carbs: Number(draft.carbs) || 0,
    fat: Number(draft.fat) || 0,
  });
  const field = (key) => (
    <TextInput
      key={key}
      style={modalStyles.amountInput}
      keyboardType="numeric"
      value={String(draft[key] ?? '')}
      placeholder={t(key)}
      onChangeText={(value) => setDraft((current) => ({ ...current, [key]: value }))}
    />
  );
  return (
    <View style={modalStyles.overlay}>
      <View style={modalStyles.container}>
        <ScrollView showsVerticalScrollIndicator={false}>
          <Text style={modalStyles.title}>{t('editGoals')}</Text>
          {['calories', 'protein', 'carbs', 'fat'].map((key) => (
            <View key={key}>
              <Text style={modalStyles.sectionLabel}>{t(key)}</Text>
              {field(key)}
            </View>
          ))}
          {gap.inconsistent && <Text style={modalStyles.basis}>{t('goalMismatch', { diff: gap.diff })}</Text>}
          <Button title={t('save')} onPress={() => { onSave?.({ calories: Number(draft.calories) || 0, protein: Number(draft.protein) || 0, carbs: Number(draft.carbs) || 0, fat: Number(draft.fat) || 0 }); onClose(); }} />
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: spacing.sm,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  trialBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F4E7C8',
    borderRadius: borderRadius.round,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    marginRight: spacing.sm,
  },
  trialBadgeEnded: {
    backgroundColor: colors.borderLight,
  },
  trialBadgeText: {
    ...typography.captionMedium,
    color: '#8A6A2F',
    marginLeft: 4,
  },
  trialBadgeTextEnded: {
    color: colors.textSecondary,
  },
  langButton: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.round,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  langText: {
    ...typography.captionMedium,
    color: colors.sage,
  },
  undoBar: {
    alignSelf: 'flex-start',
    backgroundColor: colors.sage,
    borderRadius: borderRadius.round,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    marginBottom: spacing.sm,
  },
  undoText: {
    ...typography.captionMedium,
    color: colors.textInverse,
  },
  moreButton: {
    alignSelf: 'flex-start',
    marginTop: spacing.xs,
    backgroundColor: colors.card,
  },
  weekRow: {
    alignItems: 'flex-end',
    marginBottom: spacing.md,
  },
  weekToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    maxWidth: '100%',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    borderRadius: borderRadius.round,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  weekToggleText: {
    flexShrink: 1,
    fontSize: 11,
    lineHeight: 14,
    color: colors.sage,
    marginRight: 2,
  },
  weekChart: {
    height: 96,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  barColumn: {
    flex: 1,
    alignItems: 'center',
  },
  bar: {
    width: 14,
    borderRadius: 7,
  },
  barLabel: {
    ...typography.caption,
    color: colors.textTertiary,
    marginTop: spacing.xs,
    fontSize: 11,
  },
  greeting: {
    ...typography.body,
    color: colors.textSecondary,
  },
  title: {
    ...typography.h1,
    color: colors.textPrimary,
  },
  progressCard: {
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  progressSummary: {
    marginLeft: spacing.md,
  },
  progressValue: {
    ...typography.h1,
    color: colors.textPrimary,
  },
  progressGoal: {
    ...typography.caption,
    color: colors.textTertiary,
  },
  progressSub: {
    ...typography.captionMedium,
    color: colors.sage,
    marginTop: spacing.xs,
  },
  macroList: {
    marginTop: spacing.sm,
  },
  section: {
    marginTop: spacing.md,
  },
  emptyCard: {
    padding: spacing.lg,
    alignItems: 'center',
  },
  expiringGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  expiringCard: {
    width: '48%',
    padding: spacing.sm,
    marginBottom: spacing.sm,
  },
  expiringRow: {
    flexDirection: 'column',
  },
  expiringInfo: {
    marginBottom: spacing.xs,
  },
  expiringName: {
    ...typography.captionMedium,
    color: colors.textPrimary,
  },
  expiringMeta: {
    ...typography.caption,
    color: colors.textTertiary,
    marginTop: 2,
  },
  expiringBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 6,
  },
  expiringText: {
    ...typography.captionMedium,
  },
  mealCard: {
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  mealHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing.sm,
  },
  mealIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.sageMuted,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  mealInfo: {
    flex: 1,
  },
  mealTitle: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
    marginBottom: 2,
  },
  mealIngredients: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  mealHeading: {
    flex: 1,
    flexShrink: 1,
  },
  basis: {
    fontSize: 10,
    lineHeight: 14,
    color: colors.textTertiary,
    marginBottom: spacing.sm,
  },
  mealMacros: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: spacing.sm,
  },
  pill: {
    backgroundColor: colors.backgroundWarm,
    borderRadius: 8,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    marginRight: spacing.sm,
    marginBottom: spacing.xs,
  },
  pillLabel: {
    ...typography.caption,
    color: colors.textTertiary,
  },
  pillValue: {
    ...typography.captionMedium,
    color: colors.textPrimary,
  },
  cookButton: {
    alignSelf: 'stretch',
  },
});

const modalStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  container: {
    backgroundColor: colors.background,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxl,
    maxHeight: '100%',
    width: '100%',
    overflow: 'scroll',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  title: {
    ...typography.h2,
    color: colors.textPrimary,
    flex: 1,
  },
  macroRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: spacing.md,
  },
  basis: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.md,
    lineHeight: 18,
  },
  sectionLabel: {
    ...typography.captionMedium,
    color: colors.textSecondary,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  ingredients: {
    ...typography.body,
    color: colors.textPrimary,
  },
  stepRow: {
    flexDirection: 'row',
    marginBottom: spacing.sm,
  },
  stepNumber: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.sage,
    color: colors.textInverse,
    ...typography.captionMedium,
    textAlign: 'center',
    lineHeight: 20,
    marginRight: spacing.sm,
  },
  stepText: {
    flex: 1,
    ...typography.body,
    color: colors.textPrimary,
  },
  cookButton: {
    marginTop: spacing.lg,
  },
  amountInput: {
    minWidth: 72,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    marginBottom: spacing.sm,
    color: colors.textPrimary,
  },
});
