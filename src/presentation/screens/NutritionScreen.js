import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, commonStyles, borderRadius } from '../../core/theme';
import { Card } from '../components/shared/Card';
import { Button } from '../components/shared/Button';
import { MacroProgress } from '../components/shared/MacroProgress';
import { ProgressRing, ProgressRingLabel } from '../components/shared/ProgressRing';
import { EmptyState } from '../components/shared/EmptyState';
import { PhoneSheet } from '../components/shared/PhoneSheet';
import { estimateNutrition } from '../../core/utils/nutrition';
import { formatDateISO } from '../../core/utils/date';
import { getFoodDisplayName } from '../../core/utils/foodNames';
import { formatUnit } from '../../core/utils/units';
import { useLanguage } from '../../hooks/useLanguage';

let seedCounter = 0;
function generateId() {
  seedCounter += 1;
  return `${Date.now().toString(36)}-${seedCounter}`;
}

export function NutritionScreen({
  goals,
  todayEntries,
  todayTotals,
  weeklyTotalsByDay,
  onUpdateGoals,
  onAddEntry,
  onConfirmEntry,
  onDeleteEntry,
}) {
  const { t, language, setLanguage, languages } = useLanguage();
  const [goalsModalVisible, setGoalsModalVisible] = useState(false);
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [langModalVisible, setLangModalVisible] = useState(false);

  const progress = goals ? Math.min(todayTotals.calories / goals.calories, 1) : 0;

  const openAddFood = () => setAddModalVisible(true);

  const handleAddFood = (entry) => {
    onAddEntry(entry);
    setAddModalVisible(false);
  };

  return (
    <SafeAreaView style={commonStyles.screen} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={commonStyles.sectionTitle}>{t('nutrition')}</Text>
          <View style={styles.headerActions}>
            <TouchableOpacity onPress={() => setLangModalVisible(true)} style={styles.headerButton}>
              <Text style={styles.langLabel}>{languages[language]}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setGoalsModalVisible(true)} style={styles.headerButton}>
              <Ionicons name="settings-outline" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Daily Progress */}
        <Card style={styles.progressCard}>
          <View style={styles.progressHeader}>
            <ProgressRing progress={progress} size={100} strokeWidth={12} color={colors.sage}>
              <ProgressRingLabel value={Math.round(progress * 100)} unit="%" label={t('todayLabel')} />
            </ProgressRing>
            <View style={styles.progressSummary}>
              <Text style={styles.progressValue}>{Math.round(todayTotals.calories)}</Text>
              <Text style={styles.progressGoal}>/ {goals?.calories || 0} {t('kcal')}</Text>
            </View>
          </View>
          <View style={styles.macroList}>
            <MacroProgress label={t('protein')} value={todayTotals.protein} goal={goals?.protein || 0} unit="g" color={colors.protein} />
            <MacroProgress label={t('carbs')} value={todayTotals.carbs} goal={goals?.carbs || 0} unit="g" color={colors.carbs} />
            <MacroProgress label={t('fat')} value={todayTotals.fat} goal={goals?.fat || 0} unit="g" color={colors.fat} />
          </View>
        </Card>

        {/* Weekly Chart */}
        <View style={styles.section}>
          <Text style={commonStyles.sectionTitle}>{t('weeklyProgress')}</Text>
          <Card style={styles.chartCard}>
            <View style={styles.chart}>
              {weeklyTotalsByDay.map((day, index) => {
                const max = Math.max(...weeklyTotalsByDay.map((d) => d.calories), goals?.calories || 2000);
                const height = max ? Math.min((day.calories / max) * 120, 120) : 0;
                const d = new Date(day.date);
                const weekday = d.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
                const label = t(`weekday_${weekday}`) || d.toLocaleDateString('en-US', { weekday: 'short' });
                return (
                  <View key={day.date} style={styles.barColumn}>
                    <View style={[styles.bar, { height, backgroundColor: index === 6 ? colors.sage : colors.sageMuted }]} />
                    <Text style={styles.barLabel}>{label}</Text>
                  </View>
                );
              })}
            </View>
          </Card>
        </View>

        {/* Today's Log */}
        <View style={styles.section}>
          <View style={commonStyles.rowBetween}>
            <Text style={commonStyles.sectionTitle}>{t('todaysLog')}</Text>
            <Button title={`+ ${t('logFood')}`} size="sm" onPress={openAddFood} />
          </View>
          {todayEntries.length === 0 ? (
            <EmptyState icon="restaurant-outline" title={t('nothingLoggedTitle')} message={t('nothingLoggedMessage')}>
              <Button title={t('logFood')} onPress={openAddFood} />
            </EmptyState>
          ) : (
            todayEntries
              .sort((a, b) => new Date(b.loggedAt) - new Date(a.loggedAt))
              .map((entry) => (
                <EntryCard
                  key={entry.id}
                  entry={entry}
                  t={t}
                  onConfirm={() => onConfirmEntry(entry.id)}
                  onDelete={() => onDeleteEntry(entry.id)}
                />
              ))
          )}
        </View>

        <View style={{ height: spacing.xxl }} />
      </ScrollView>

      <PhoneSheet visible={goalsModalVisible}>
        <GoalsModal t={t} goals={goals} onClose={() => setGoalsModalVisible(false)} onSave={onUpdateGoals} />
      </PhoneSheet>

      <PhoneSheet visible={addModalVisible}>
        <AddFoodModal t={t} onClose={() => setAddModalVisible(false)} onSave={handleAddFood} />
      </PhoneSheet>

      <PhoneSheet visible={langModalVisible}>
        <LanguageModal
          t={t}
          current={language}
          languages={languages}
          onSelect={setLanguage}
          onClose={() => setLangModalVisible(false)}
        />
      </PhoneSheet>
    </SafeAreaView>
  );
}

function EntryCard({ entry, t, onConfirm, onDelete }) {
  return (
    <Card style={styles.entryCard}>
      <View style={styles.entryRow}>
        <View style={styles.entryIcon}>
          <Ionicons name="nutrition-outline" size={20} color={entry.confirmed ? colors.sage : colors.textTertiary} />
        </View>
        <View style={styles.entryInfo}>
          <Text style={styles.entryName}>{getFoodDisplayName(entry.foodName, t)}</Text>
          <Text style={styles.entryMeta}>
            {entry.quantity} {formatUnit(entry.unit, t)} · {entry.calories} {t('kcal')}
          </Text>
        </View>
        <View style={styles.entryActions}>
          {!entry.confirmed ? (
            <TouchableOpacity style={styles.confirmButton} onPress={onConfirm}>
              <Text style={styles.confirmText}>{t('confirm')}</Text>
            </TouchableOpacity>
          ) : (
            <Ionicons name="checkmark-circle" size={22} color={colors.sage} />
          )}
          <TouchableOpacity onPress={onDelete} style={styles.deleteButton}>
            <Ionicons name="trash-outline" size={18} color={colors.textTertiary} />
          </TouchableOpacity>
        </View>
      </View>
    </Card>
  );
}

function GoalsModal({ t, goals, onClose, onSave }) {
  const [calories, setCalories] = useState(goals?.calories?.toString() || '');
  const [protein, setProtein] = useState(goals?.protein?.toString() || '');
  const [carbs, setCarbs] = useState(goals?.carbs?.toString() || '');
  const [fat, setFat] = useState(goals?.fat?.toString() || '');

  const save = () => {
    onSave({
      calories: parseInt(calories, 10) || 0,
      protein: parseInt(protein, 10) || 0,
      carbs: parseInt(carbs, 10) || 0,
      fat: parseInt(fat, 10) || 0,
    });
    onClose();
  };

  return (
    <View style={modalStyles.overlay}>
      <View style={modalStyles.container}>
        <View style={modalStyles.header}>
          <Text style={modalStyles.title}>{t('dailyGoals')}</Text>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={24} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
        <GoalInput t={t} label={t('calories')} value={calories} onChange={setCalories} suffix={t('kcal')} />
        <GoalInput t={t} label={t('protein')} value={protein} onChange={setProtein} suffix="g" />
        <GoalInput t={t} label={t('carbs')} value={carbs} onChange={setCarbs} suffix="g" />
        <GoalInput t={t} label={t('fat')} value={fat} onChange={setFat} suffix="g" />
        <Button title={t('saveGoals')} onPress={save} style={modalStyles.saveButton} />
      </View>
    </View>
  );
}

function GoalInput({ t, label, value, onChange, suffix }) {
  return (
    <View style={modalStyles.inputGroup}>
      <Text style={modalStyles.label}>{label} ({suffix})</Text>
      <TextInput
        style={modalStyles.input}
        value={value}
        onChangeText={onChange}
        keyboardType="number-pad"
      />
    </View>
  );
}

function AddFoodModal({ t, onClose, onSave }) {
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [unit, setUnit] = useState('g');

  const nutrition = estimateNutrition(name, parseFloat(quantity) || 0, unit);

  const save = () => {
    if (!name.trim()) return;
    onSave({
      id: generateId(),
      foodName: name.trim(),
      quantity: parseFloat(quantity) || 0,
      unit,
      ...nutrition,
      loggedAt: new Date().toISOString(),
      dateKey: formatDateISO(new Date()),
      confirmed: false,
    });
  };

  return (
    <View style={modalStyles.overlay}>
      <View style={modalStyles.container}>
        <View style={modalStyles.header}>
          <Text style={modalStyles.title}>{t('logFoodTitle')}</Text>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={24} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
        <Text style={modalStyles.label}>{t('foodName')}</Text>
        <TextInput
          style={modalStyles.input}
          value={name}
          onChangeText={setName}
          placeholder={t('foodNameLogHint')}
          placeholderTextColor={colors.textTertiary}
        />
        <Text style={modalStyles.label}>{t('quantity')}</Text>
        <TextInput
          style={modalStyles.input}
          value={quantity}
          onChangeText={setQuantity}
          keyboardType="decimal-pad"
        />
        <Text style={modalStyles.label}>{t('unit')}</Text>
        <TextInput
          style={modalStyles.input}
          value={unit}
          onChangeText={setUnit}
          placeholder={t('unitHint')}
        />
        <Card noShadow style={modalStyles.previewCard}>
          <Text style={modalStyles.previewTitle}>{t('estimatedNutrition')}</Text>
          <Text style={modalStyles.previewText}>
            {nutrition.calories} {t('kcal')} · {nutrition.protein}g {t('protein')} · {nutrition.carbs}g {t('carbs')} · {nutrition.fat}g {t('fat')}
          </Text>
        </Card>
        <Button title={t('saveEntry')} onPress={save} style={modalStyles.saveButton} />
      </View>
    </View>
  );
}

function LanguageModal({ t, current, languages, onSelect, onClose }) {
  return (
    <View style={modalStyles.overlay}>
      <View style={modalStyles.container}>
        <View style={modalStyles.header}>
          <Text style={modalStyles.title}>{t('language')}</Text>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={24} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
        {Object.entries(languages).map(([code, label]) => (
          <TouchableOpacity
            key={code}
            style={[modalStyles.langRow, current === code && modalStyles.langRowActive]}
            onPress={() => {
              onSelect(code);
              onClose();
            }}
          >
            <Text style={[modalStyles.langText, current === code && modalStyles.langTextActive]}>
              {label}
            </Text>
            {current === code && <Ionicons name="checkmark" size={20} color={colors.sage} />}
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
    paddingBottom: spacing.xl,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerButton: {
    padding: spacing.sm,
    marginLeft: spacing.xs,
  },
  langLabel: {
    ...typography.captionMedium,
    color: colors.sage,
  },
  progressCard: {
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  progressHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  progressSummary: {
    marginLeft: spacing.lg,
  },
  progressValue: {
    ...typography.h1,
    color: colors.textPrimary,
  },
  progressGoal: {
    ...typography.caption,
    color: colors.textTertiary,
  },
  macroList: {
    marginTop: spacing.sm,
  },
  section: {
    marginTop: spacing.lg,
  },
  chartCard: {
    padding: spacing.md,
  },
  chart: {
    height: 140,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingTop: spacing.sm,
  },
  barColumn: {
    flex: 1,
    alignItems: 'center',
  },
  bar: {
    width: 20,
    borderRadius: 8,
    minHeight: 4,
  },
  barLabel: {
    ...typography.caption,
    color: colors.textTertiary,
    marginTop: spacing.xs,
  },
  entryCard: {
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  entryRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  entryIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.backgroundWarm,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  entryInfo: {
    flex: 1,
  },
  entryName: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  entryMeta: {
    ...typography.caption,
    color: colors.textTertiary,
  },
  entryActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  confirmButton: {
    backgroundColor: colors.sage,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 8,
    marginRight: spacing.sm,
  },
  confirmText: {
    ...typography.captionMedium,
    color: colors.textInverse,
  },
  deleteButton: {
    padding: spacing.xs,
  },
});

const modalStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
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
  },
  inputGroup: {
    marginBottom: spacing.md,
  },
  label: {
    ...typography.captionMedium,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  input: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    ...typography.body,
    color: colors.textPrimary,
    borderWidth: 1,
    borderColor: colors.border,
  },
  saveButton: {
    marginTop: spacing.lg,
  },
  previewCard: {
    padding: spacing.md,
    marginTop: spacing.md,
    backgroundColor: colors.backgroundWarm,
  },
  previewTitle: {
    ...typography.captionMedium,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  previewText: {
    ...typography.body,
    color: colors.textPrimary,
  },
  langRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  langRowActive: {
    backgroundColor: colors.backgroundWarm,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    marginHorizontal: -spacing.md,
  },
  langText: {
    ...typography.body,
    color: colors.textPrimary,
  },
  langTextActive: {
    ...typography.bodyMedium,
    color: colors.sage,
  },
});
