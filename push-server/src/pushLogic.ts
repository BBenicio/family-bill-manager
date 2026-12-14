import fs from 'node:fs';
import path from 'node:path';
import webpush from 'web-push';

export interface SyncedReminder {
  id: string;
  cardName: string;
  dayOfMonth: number;
  note: string;
  active: boolean;
  lastDoneMonth: string | null;
}

export interface StoredSubscription {
  endpoint: string;
  subscription: webpush.PushSubscription;
  reminders: SyncedReminder[];
  updatedAt: string;
  lastNotifiedDate?: string; // YYYY-MM-DD
}

export interface StoreData {
  vapidKeys: {
    publicKey: string;
    privateKey: string;
  };
  subscriptions: Record<string, StoredSubscription>;
}

export const getTodayParts = (now = new Date()): { yearMonth: string; dateStr: string; day: number; daysInMonth: number } => {
  const y = now.getFullYear();
  const m = now.getMonth() + 1;
  const d = now.getDate();
  const daysInMonth = new Date(y, m, 0).getDate();
  const mm = String(m).padStart(2, '0');
  const dd = String(d).padStart(2, '0');
  return {
    yearMonth: `${y}-${mm}`,
    dateStr: `${y}-${mm}-${dd}`,
    day: d,
    daysInMonth,
  };
};

export const getDueRemindersForDate = (reminders: SyncedReminder[], now = new Date()): SyncedReminder[] => {
  const { yearMonth, day, daysInMonth } = getTodayParts(now);
  return reminders.filter((rem) => {
    if (!rem.active) return false;
    if (rem.lastDoneMonth === yearMonth) return false;
    const effectiveDay = Math.min(rem.dayOfMonth, daysInMonth);
    return effectiveDay === day;
  });
};

export const loadOrInitStore = (filePath: string): StoreData => {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  if (fs.existsSync(filePath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as StoreData;
      if (parsed.vapidKeys?.publicKey && parsed.vapidKeys?.privateKey && parsed.subscriptions) {
        return parsed;
      }
    } catch {
      // Recria se corrompido
    }
  }

  const envPublic = process.env.VAPID_PUBLIC_KEY;
  const envPrivate = process.env.VAPID_PRIVATE_KEY;
  const vapidKeys =
    envPublic && envPrivate
      ? { publicKey: envPublic, privateKey: envPrivate }
      : webpush.generateVAPIDKeys();

  const initial: StoreData = { vapidKeys, subscriptions: {} };
  fs.writeFileSync(filePath, JSON.stringify(initial, null, 2));
  return initial;
};

export const saveStore = (filePath: string, data: StoreData): void => {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
};
