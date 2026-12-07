/**
 * Smart Pantry Design System
 * Premium, minimalist, Instagram-style interface with warm off-white
 * backgrounds, muted sage green accents, and generous whitespace.
 */

export const colors = {
  // Backgrounds
  background: '#FAF9F6',
  backgroundWarm: '#F5F4F0',
  card: '#FFFFFF',

  // Accents
  sage: '#8A9A87',
  sageLight: '#A8B5A0',
  sageDark: '#6E7D6B',
  sageMuted: '#D6DED3',

  // Semantic
  success: '#8A9A87',
  warning: '#D4A056',
  danger: '#C87E6A',
  info: '#7A9AA8',

  // Text
  textPrimary: '#2C2C2C',
  textSecondary: '#6B6B6B',
  textTertiary: '#9A9A9A',
  textInverse: '#FFFFFF',

  // UI
  border: '#E8E6E1',
  borderLight: '#F0EEEA',
  shadow: 'rgba(44, 44, 44, 0.06)',
  overlay: 'rgba(44, 44, 44, 0.45)',

  // Macros
  protein: '#8A9A87',
  carbs: '#D4A056',
  fat: '#C87E6A',
  calories: '#7A9AA8',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const borderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  round: 999,
};

export const typography = {
  h1: {
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: -0.4,
    lineHeight: 31,
  },
  h2: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.2,
    lineHeight: 25,
  },
  h3: {
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: -0.1,
    lineHeight: 21,
  },
  body: {
    fontSize: 14,
    fontWeight: '400',
    lineHeight: 19,
  },
  bodyMedium: {
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 19,
  },
  caption: {
    fontSize: 12,
    fontWeight: '400',
    lineHeight: 16,
  },
  captionMedium: {
    fontSize: 12,
    fontWeight: '500',
    lineHeight: 16,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.4,
    lineHeight: 14,
  },
};

export const shadows = {
  card: {
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 3,
  },
  floating: {
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 1,
    shadowRadius: 20,
    elevation: 6,
  },
  subtle: {
    shadowColor: colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 6,
    elevation: 2,
  },
};

export const commonStyles = {
  screen: {
    flex: 1,
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: colors.background,
  },
  screenContent: {
    flex: 1,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    ...shadows.card,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  subtitle: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
};
