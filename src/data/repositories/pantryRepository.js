import { Storage } from '../storage';
import { STORAGE_KEYS } from '../../core/constants';

/**
 * Repository for pantry inventory items.
 * All operations are async and persist to AsyncStorage.
 */
export const PantryRepository = {
  async getAll() {
    const items = (await Storage.getItem(STORAGE_KEYS.PANTRY_ITEMS)) || [];
    return items.sort(
      (a, b) => new Date(a.expirationDate) - new Date(b.expirationDate)
    );
  },

  async getById(id) {
    const items = await this.getAll();
    return items.find((item) => item.id === id) || null;
  },

  async save(item) {
    const items = await this.getAll();
    const index = items.findIndex((i) => i.id === item.id);
    const now = new Date().toISOString();
    const updated = { ...item, updatedAt: now };
    if (index >= 0) {
      items[index] = updated;
    } else {
      items.push({ ...updated, addedAt: now });
    }
    await Storage.setItem(STORAGE_KEYS.PANTRY_ITEMS, items);
    return updated;
  },

  async delete(id) {
    const items = await this.getAll();
    const filtered = items.filter((i) => i.id !== id);
    await Storage.setItem(STORAGE_KEYS.PANTRY_ITEMS, filtered);
    return true;
  },

  async replaceAll(items) {
    await Storage.setItem(STORAGE_KEYS.PANTRY_ITEMS, items);
    return items;
  },

  async clear() {
    await Storage.removeItem(STORAGE_KEYS.PANTRY_ITEMS);
    return true;
  },
};
