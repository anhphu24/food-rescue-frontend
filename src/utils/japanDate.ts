export type ExpiryGroup = 'expired' | 'today' | 'future';

export function japanToday(now = new Date()): string {
  return now.toLocaleDateString('sv-SE', { timeZone: 'Asia/Tokyo' });
}

export function classifyExpiry(expiryDate: string, expiryTime: string | null = null, now = new Date()): ExpiryGroup {
  const today = japanToday(now);
  if (expiryDate < today) return 'expired';
  if (expiryDate > today) return 'future';
  const deadline = expiryTime && (expiryTime.length === 5 ? `${expiryTime}:00` : expiryTime.slice(0, 8));
  if (deadline && deadline <= now.toLocaleTimeString('sv-SE', { timeZone: 'Asia/Tokyo', hour12: false }).slice(0, 8)) return 'expired';
  return 'today';
}
