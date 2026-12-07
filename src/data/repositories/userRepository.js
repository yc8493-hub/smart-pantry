import { Storage } from '../storage';
import { STORAGE_KEYS, DEFAULT_GOALS, SCAN_QUOTA_DAILY, TRIAL_DAYS } from '../../core/constants';
import { formatDateISO } from '../../core/utils/date';

/**
 * Repository for user profile, goals, and app-level state.
 */
export const UserRepository = {
  async getGoals() {
    return (await Storage.getItem(STORAGE_KEYS.USER_GOALS)) || DEFAULT_GOALS;
  },

  async setGoals(goals) {
    await Storage.setItem(STORAGE_KEYS.USER_GOALS, goals);
    return goals;
  },

  async getScanQuota() {
    const stored = (await Storage.getItem(STORAGE_KEYS.SCAN_QUOTA)) || {};
    const today = formatDateISO(new Date());
    if (stored.date !== today) {
      return { date: today, used: 0, limit: SCAN_QUOTA_DAILY };
    }
    return { ...stored, limit: SCAN_QUOTA_DAILY };
  },

  async incrementScanQuota() {
    const quota = await this.getScanQuota();
    const updated = { ...quota, used: quota.used + 1 };
    await Storage.setItem(STORAGE_KEYS.SCAN_QUOTA, updated);
    return updated;
  },

  async canScan() {
    const quota = await this.getScanQuota();
    return quota.used < quota.limit;
  },

  async getPremium() {
    let stored = await Storage.getItem(STORAGE_KEYS.PREMIUM);
    if (!stored?.trialStartedAt) {
      stored = { trialStartedAt: Date.now(), subscribed: false };
      await Storage.setItem(STORAGE_KEYS.PREMIUM, stored);
    }
    const elapsedDays = (Date.now() - stored.trialStartedAt) / (1000 * 60 * 60 * 24);
    const trialDaysLeft = Math.max(0, Math.ceil(TRIAL_DAYS - elapsedDays));
    const trialActive = elapsedDays < TRIAL_DAYS;
    return {
      ...stored,
      trialDaysLeft,
      active: Boolean(stored.subscribed) || trialActive,
    };
  },

  async setSubscribed(subscribed) {
    const current = await this.getPremium();
    const updated = { trialStartedAt: current.trialStartedAt, subscribed };
    await Storage.setItem(STORAGE_KEYS.PREMIUM, updated);
    return this.getPremium();
  },
};
