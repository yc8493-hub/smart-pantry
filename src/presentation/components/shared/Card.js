import React from 'react';
import { View, StyleSheet } from 'react-native';
import { colors, borderRadius, shadows } from '../../../core/theme';

export function Card({ children, style, noShadow }) {
  return (
    <View style={[styles.container, noShadow && styles.noShadow, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    ...shadows.card,
  },
  noShadow: {
    shadowOpacity: 0,
    elevation: 0,
  },
});
