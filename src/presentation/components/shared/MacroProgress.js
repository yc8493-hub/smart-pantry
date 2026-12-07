import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, spacing, borderRadius, typography } from '../../../core/theme';
import { clampProgress } from '../../../core/utils/nutrition';

export function MacroProgress({ label, value, goal, unit, color }) {
  const progress = clampProgress(value, goal);
  const isOver = value > goal;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.values}>
          <Text style={[styles.value, isOver && styles.over]}>{Math.round(value)}</Text>
          <Text style={styles.goal}> / {goal}{unit}</Text>
        </Text>
      </View>
      <View style={styles.track}>
        <View
          style={[
            styles.fill,
            { width: `${Math.min(progress * 100, 100)}%`, backgroundColor: color },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  label: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  values: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  value: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  over: {
    color: colors.warning,
  },
  goal: {
    ...typography.caption,
    color: colors.textTertiary,
  },
  track: {
    height: 6,
    backgroundColor: colors.borderLight,
    borderRadius: borderRadius.round,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: borderRadius.round,
  },
});
