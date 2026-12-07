import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Minimal AsyncStorage abstraction with clear read/write/delete interface.
 */
export const Storage = {
  async getItem(key) {
    try {
      const value = await AsyncStorage.getItem(key);
      return value ? JSON.parse(value) : null;
    } catch (error) {
      console.warn(`Storage.getItem error for ${key}:`, error);
      return null;
    }
  },

  async setItem(key, value) {
    try {
      await AsyncStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.warn(`Storage.setItem error for ${key}:`, error);
      return false;
    }
  },

  async removeItem(key) {
    try {
      await AsyncStorage.removeItem(key);
      return true;
    } catch (error) {
      console.warn(`Storage.removeItem error for ${key}:`, error);
      return false;
    }
  },
};
