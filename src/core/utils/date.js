export function formatDate(date) {
  if (!date) return '';
  const d = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatDateISO(date) {
  const d = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(d.getTime())) return '';
  const offset = d.getTimezoneOffset();
  const local = new Date(d.getTime() - offset * 60 * 1000);
  return local.toISOString().split('T')[0];
}

export function addDays(date, days) {
  const d = typeof date === 'string' ? new Date(date) : new Date(date.getTime());
  d.setDate(d.getDate() + days);
  return d;
}

export function daysUntil(date) {
  const target = typeof date === 'string' ? new Date(date) : date;
  const now = new Date();
  const diff = target.setHours(0, 0, 0, 0) - now.setHours(0, 0, 0, 0);
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function getExpirationStatus(expirationDate) {
  const days = daysUntil(expirationDate);
  if (days < 0) return 'expired';
  if (days <= 2) return 'urgent';
  if (days <= 7) return 'warning';
  return 'good';
}

export function expirationLabel(days, t = null) {
  const translate = t || ((key, repl) => key);
  if (days < 0) return translate('expiredAgo', { days: Math.abs(days) });
  if (days === 0) return translate('expiresToday');
  if (days === 1) return translate('dayLeft');
  return translate('daysLeft', { days });
}
