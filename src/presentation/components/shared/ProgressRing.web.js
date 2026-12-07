import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, typography } from '../../../core/theme';

export function ProgressRing({
  progress,
  size = 84,
  strokeWidth = 10,
  color = colors.sage,
  bgColor = colors.borderLight,
  children,
}) {
  const angle = Math.min(Math.max(progress, 0), 1) * 360;
  const innerSize = Math.max(size - strokeWidth * 2, 0);

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <div
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          background: `conic-gradient(${color} 0deg ${angle}deg, ${bgColor} ${angle}deg 360deg)`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            width: innerSize,
            height: innerSize,
            borderRadius: '50%',
            backgroundColor: colors.card,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {children}
        </div>
      </div>
    </View>
  );
}

export function ProgressRingLabel({ value, unit, label }) {
  return (
    <View style={styles.labelContainer}>
      <Text style={styles.value}>
        {value}
        {unit && <Text style={styles.unit}>{unit}</Text>}
      </Text>
      {label && <Text style={styles.label}>{label}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  labelContainer: {
    alignItems: 'center',
  },
  value: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  unit: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  label: {
    ...typography.captionMedium,
    color: colors.textTertiary,
    marginTop: 2,
  },
});
