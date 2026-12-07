import React, { useEffect, useState } from 'react';
import { Platform, View, StyleSheet } from 'react-native';
import { colors } from '../../../core/theme';

// iPhone 17 Pro Max body: 78.0 × 163.4 mm (3.07 × 6.43 in). Screen: 440 × 956 pt.
const BODY_WIDTH_MM = 78;
const BODY_HEIGHT_MM = 163.4;

export function PhoneFrame({ children }) {
  const size = useFrameSize();

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    document.documentElement.style.height = '100%';
    document.documentElement.style.overflow = 'hidden';
    document.body.style.height = '100%';
    document.body.style.margin = '0';
    document.body.style.overflow = 'hidden';
    document.body.style.background = '#D9D5CC';
    const root = document.getElementById('root');
    if (root) {
      root.style.height = '100%';
      root.style.overflow = 'hidden';
    }
    document.title = 'Foodmate';
  }, []);

  if (Platform.OS !== 'web') return children;

  const bezel = Math.max(7, Math.round(size.width * 0.028));
  const radius = Math.round(size.width * 0.18);

  return (
    <View style={styles.stage}>
      <View style={[styles.device, { width: size.width, height: size.height, borderRadius: radius, padding: bezel }]}>
        <View style={[styles.screen, { borderRadius: Math.max(radius - bezel, 24), paddingBottom: 18 }]}>
          <View style={styles.island} />
          <View style={styles.app}>{children}</View>
          <View nativeID="foodmate-overlay" pointerEvents="box-none" style={styles.overlayHost} />
        </View>
      </View>
    </View>
  );
}

function measureFrame() {
  if (typeof window === 'undefined') return { width: 360, height: 754 };
  const margin = 16;
  const availableHeight = Math.max(window.innerHeight - margin, 320);
  const availableWidth = Math.max(window.innerWidth - margin, 200);
  let height = availableHeight;
  let width = height * (BODY_WIDTH_MM / BODY_HEIGHT_MM);
  if (width > availableWidth) {
    width = availableWidth;
    height = width * (BODY_HEIGHT_MM / BODY_WIDTH_MM);
  }
  return { width: Math.round(width), height: Math.round(height) };
}

function useFrameSize() {
  const [size, setSize] = useState(measureFrame);

  useEffect(() => {
    if (Platform.OS !== 'web') return undefined;
    const onResize = () => setSize(measureFrame());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return size;
}

const styles = StyleSheet.create({
  stage: {
    flex: 1,
    width: '100%',
    height: '100%',
    overflow: 'hidden',
    backgroundColor: '#D9D5CC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  device: {
    backgroundColor: '#111111',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.18,
    shadowRadius: 28,
  },
  screen: {
    flex: 1,
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: colors.background,
  },
  island: {
    position: 'absolute',
    top: 8,
    alignSelf: 'center',
    width: 96,
    height: 22,
    borderRadius: 12,
    backgroundColor: '#111111',
    zIndex: 5,
  },
  app: {
    flex: 1,
    paddingTop: 18,
    overflow: 'hidden',
  },
  overlayHost: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 20,
  },
});
