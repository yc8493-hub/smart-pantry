import { Storage } from '../storage';
import { STORAGE_KEYS } from '../../core/constants';
import { formatDateISO } from '../../core/utils/date';

/**
 * Repository for nutrition entries and consumption records.
 */
export const NutritionRepository = {
  async getAll() {
    return (await Storage.getItem(STORAGE_KEYS.NUTRITION_ENTRIES)) || [];
  },

  async getByDate(date) {
    const dateKey = typeof date === 'string' ? date : formatDateISO(date);
    const entries = await this.getAll();
    return entries.filter((e) => e.dateKey === dateKey);
  },

  async getByDateRange(startDate, endDate) {
    const start = formatDateISO(startDate);
    const end = formatDateISO(endDate);
    const entries = await this.getAll();
    return entries.filter((e) => e.dateKey >= start && e.dateKey <= end);
  },

  async save(entry) {
    const entries = await this.getAll();
    const index = entries.findIndex((e) => e.id === entry.id);
    const now = new Date().toISOString();
    const dateKey = formatDateISO(entry.loggedAt || now);
    const updated = {
      ...entry,
      loggedAt: entry.loggedAt || now,
      dateKey,
      updatedAt: now,
    };
    if (index >= 0) {
      entries[index] = updated;
    } else {
      entries.push(updated);
    }
    await Storage.setItem(STORAGE_KEYS.NUTRITION_ENTRIES, entries);
    return updated;
  },

  async confirm(id) {
    const entries = await this.getAll();
    const index = entries.findIndex((e) => e.id === id);
    if (index === -1) return null;
    entries[index] = { ...entries[index], confirmed: true, updatedAt: new Date().toISOString() };
    await Storage.setItem(STORAGE_KEYS.NUTRITION_ENTRIES, entries);
    return entries[index];
  },

  async delete(id) {
    const entries = await this.getAll();
    const filtered = entries.filter((e) => e.id !== id);
    await Storage.setItem(STORAGE_KEYS.NUTRITION_ENTRIES, filtered);
    return true;
  },
};
