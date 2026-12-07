import React, { useEffect, useState } from 'react';
import { Platform, View, StyleSheet } from 'react-native';
import { createPortal } from 'react-dom';

const HOST_ID = 'foodmate-overlay';

/**
 * Sheet anchored to the phone screen. React Native Modal on web is portaled
 * onto the browser page, so it draws outside the phone frame.
 */
export function PhoneSheet({ visible, children }) {
  const [host, setHost] = useState(null);

  useEffect(() => {
    if (!visible || Platform.OS !== 'web') return undefined;
    setHost(document.getElementById(HOST_ID));
    return undefined;
  }, [visible]);

  if (!visible) return null;

  const sheet = (
    <View pointerEvents="auto" style={styles.fill}>
      {children}
    </View>
  );
  if (Platform.OS === 'web') {
    if (!host) return null;
    return createPortal(sheet, host);
  }
  return sheet;
}

const styles = StyleSheet.create({
  fill: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    overflow: 'auto',
  },
});
