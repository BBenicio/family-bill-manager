import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { LocalNotifications, type LocalNotificationSchema } from '@capacitor/local-notifications';
import type { Card, Reminder } from '../types/finance';
import { getDueReminders } from '../utils/financeUtils';
import { getReminderNotificationId, getUpcomingReminderDates } from '../utils/reminderSchedule';
import { usePersistentState } from './usePersistentState';

const urlBase64ToUint8Array = (base64String: string): Uint8Array => {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
};

export function useReminderNotifications(
  reminders: Reminder[],
  cards: Card[],
  showToast: (msg: string) => void
) {
  const isNativeAndroid = Capacitor.isNativePlatform();
  const [pushServerUrl, setPushServerUrl] = usePersistentState<string>(
    'fbm_push_server_url_v1',
    import.meta.env.VITE_PUSH_SERVER_URL || 'http://localhost:3001'
  );
  const [lastLocalNotifiedDate, setLastLocalNotifiedDate] = usePersistentState<string>(
    'fbm_last_local_notified_v1',
    ''
  );
  const [permission, setPermission] = useState<NotificationPermission>(() => {
    if (isNativeAndroid) return 'default';
    return typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'default';
  });
  const [isPushSubscribed, setIsPushSubscribed] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const lastSyncedPayloadRef = useRef<string>('');
  const lastNativeScheduleRef = useRef<string>('');

  const { dueToday, overdue } = useMemo(() => getDueReminders(reminders), [reminders]);

  const getCardName = useCallback(
    (cardId: string) => cards.find((c) => c.id === cardId)?.name || 'Cartão',
    [cards]
  );

  const serializeReminders = useCallback(
    () =>
      reminders.map((r) => ({
        id: r.id,
        cardName: getCardName(r.cardId),
        dayOfMonth: r.dayOfMonth,
        note: r.note,
        active: r.active,
        lastDoneMonth: r.lastDoneMonth,
      })),
    [reminders, getCardName]
  );

  const showLocalNotification = useCallback(async (title: string, body: string, tag = 'fbm-local') => {
    if (typeof window === 'undefined' || !('Notification' in window) || Notification.permission !== 'granted') {
      return false;
    }
    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.ready;
        await reg.showNotification(title, {
          body,
          icon: '/icon.svg',
          badge: '/icon.svg',
          tag,
          data: { url: '/?tab=lembretes' },
        });
        return true;
      }
      new Notification(title, { body });
      return true;
    } catch {
      return false;
    }
  }, []);

  // Registra Service Worker (Web) ou verifica permissão nativa (Android Capacitor)
  useEffect(() => {
    if (isNativeAndroid) {
      LocalNotifications.checkPermissions()
        .then((res) => {
          const mapped: NotificationPermission =
            res.display === 'granted' ? 'granted' : res.display === 'denied' ? 'denied' : 'default';
          setPermission(mapped);
          setIsPushSubscribed(mapped === 'granted');
        })
        .catch(() => {
          // Ignora em ambiente sem suporte
        });
      return;
    }

    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

    navigator.serviceWorker
      .register('/sw.js')
      .then((reg) => reg.pushManager?.getSubscription())
      .then((sub) => {
        setIsPushSubscribed(Boolean(sub));
      })
      .catch(() => {
        // Ignora falha em ambientes sem suporte
      });
  }, [isNativeAndroid]);

  // Agenda notificações locais nativas no Android (sem necessidade de Push Server)
  const syncNativeReminders = useCallback(async () => {
    if (!isNativeAndroid || permission !== 'granted') return;

    const payloadKey = JSON.stringify(serializeReminders());
    if (payloadKey === lastNativeScheduleRef.current) return;

    try {
      setIsSyncing(true);
      const pending = await LocalNotifications.getPending();
      if (pending.notifications.length > 0) {
        await LocalNotifications.cancel({
          notifications: pending.notifications.map((n) => ({ id: n.id })),
        });
      }

      const now = new Date();
      const notifications: LocalNotificationSchema[] = [];

      for (const rem of reminders) {
        const upcomingDates = getUpcomingReminderDates(rem, now, 3);
        const cardName = getCardName(rem.cardId);
        upcomingDates.forEach((date, offset) => {
          notifications.push({
            id: getReminderNotificationId(rem.id, offset),
            title: `Fatura ${cardName}: lembrete de hoje`,
            body: rem.note,
            schedule: { at: date, allowWhileIdle: true },
            extra: { url: '/?tab=lembretes' },
          });
        });
      }

      if (notifications.length > 0) {
        await LocalNotifications.schedule({ notifications });
      }
      lastNativeScheduleRef.current = payloadKey;
    } catch {
      // Silencioso se o sistema bloquear agendamento
    } finally {
      setIsSyncing(false);
    }
  }, [isNativeAndroid, permission, reminders, getCardName, serializeReminders]);

  // Notificação local automática ao abrir o app (apenas Web/PWA; no Android o alarme nativo já cuida)
  useEffect(() => {
    if (isNativeAndroid) return;
    const todayStr = new Date().toISOString().slice(0, 10);
    if (permission !== 'granted' || lastLocalNotifiedDate === todayStr) return;

    const totalAlert = dueToday.length + overdue.length;
    if (totalAlert === 0) return;

    const first = dueToday[0] || overdue[0];
    const title =
      totalAlert === 1
        ? `Fatura ${getCardName(first.cardId)}`
        : `${totalAlert} lembretes de fatura pendentes`;
    const body =
      totalAlert === 1
        ? first.note
        : `${dueToday.length} para hoje e ${overdue.length} atrasado(s) neste mês.`;

    showLocalNotification(title, body, `daily-local-${todayStr}`).then((ok) => {
      if (ok) setLastLocalNotifiedDate(todayStr);
    });
  }, [isNativeAndroid, dueToday, overdue, permission, lastLocalNotifiedDate, setLastLocalNotifiedDate, getCardName, showLocalNotification]);

  // Sincroniza lembretes com o servidor quando já houver inscrição Push ativa
  const syncRemindersToServer = useCallback(async () => {
    if (!('serviceWorker' in navigator) || !pushServerUrl.trim()) return;
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (!sub) return;

      const payload = JSON.stringify({
        subscription: sub.toJSON(),
        reminders: serializeReminders(),
      });
      if (payload === lastSyncedPayloadRef.current) return;

      setIsSyncing(true);
      const res = await fetch(`${pushServerUrl.replace(/\/$/, '')}/api/subscriptions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
      });
      if (res.ok) {
        lastSyncedPayloadRef.current = payload;
      }
    } catch {
      // Silencioso se o servidor estiver offline
    } finally {
      setIsSyncing(false);
    }
  }, [pushServerUrl, serializeReminders]);

  useEffect(() => {
    if (isNativeAndroid) {
      if (permission === 'granted') {
        syncNativeReminders();
      }
      return;
    }
    if (isPushSubscribed) {
      syncRemindersToServer();
    }
  }, [isNativeAndroid, permission, isPushSubscribed, reminders, cards, syncNativeReminders, syncRemindersToServer]);

  const enablePushNotifications = async () => {
    if (isNativeAndroid) {
      try {
        const res = await LocalNotifications.requestPermissions();
        const granted = res.display === 'granted';
        setPermission(granted ? 'granted' : 'denied');
        setIsPushSubscribed(granted);
        if (!granted) {
          showToast('Permissão de notificação negada no Android.');
          return;
        }
        lastNativeScheduleRef.current = '';
        await syncNativeReminders();
        showToast('Alertas locais agendados no Android!');
      } catch {
        showToast('Não foi possível ativar as notificações no Android.');
      }
      return;
    }

    if (!('Notification' in window)) {
      showToast('Seu navegador não suporta notificações.');
      return;
    }

    const perm = await Notification.requestPermission();
    setPermission(perm);

    if (perm !== 'granted') {
      showToast('Permissão de notificação negada no navegador.');
      return;
    }

    if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
      await showLocalNotification(
        'Alertas Locais Ativados!',
        'Você receberá alertas sempre que abrir o app.'
      );
      showToast('Alertas locais ativados (Push em segundo plano indisponível neste navegador).');
      return;
    }

    try {
      const reg = await navigator.serviceWorker.ready;
      const cleanUrl = pushServerUrl.replace(/\/$/, '');
      const res = await fetch(`${cleanUrl}/vapid-public-key`);
      if (!res.ok) throw new Error('Servidor indisponível');
      const { publicKey } = (await res.json()) as { publicKey: string };

      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey) as BufferSource,
        });
      }

      const saveRes = await fetch(`${cleanUrl}/api/subscriptions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subscription: sub.toJSON(),
          reminders: serializeReminders(),
        }),
      });

      if (!saveRes.ok) throw new Error('Falha ao registrar inscrição');

      setIsPushSubscribed(true);
      showToast('Push em segundo plano ativado e lembretes sincronizados!');
    } catch {
      await showLocalNotification(
        'Alertas Locais Ativados!',
        'Servidor Push offline — alertas funcionarão ao abrir o app.'
      );
      showToast('Permissão concedida! Servidor Push inacessível no momento (modo local ativo).');
    }
  };

  const sendTestPush = async () => {
    if (isNativeAndroid) {
      if (permission !== 'granted') {
        await enablePushNotifications();
        return;
      }
      try {
        await LocalNotifications.schedule({
          notifications: [
            {
              id: 999,
              title: 'Teste — Faturas da Família',
              body: 'Notificações locais agendadas estão funcionando no Android!',
              schedule: { at: new Date(Date.now() + 2000), allowWhileIdle: true },
              extra: { url: '/?tab=lembretes' },
            },
          ],
        });
        showToast('Notificação de teste agendada para 2 segundos!');
      } catch {
        showToast('Falha ao agendar notificação de teste no Android.');
      }
      return;
    }

    if (permission !== 'granted') {
      await enablePushNotifications();
      return;
    }

    if (isPushSubscribed && 'serviceWorker' in navigator) {
      try {
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.getSubscription();
        if (sub) {
          const res = await fetch(`${pushServerUrl.replace(/\/$/, '')}/api/test-push`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ subscription: sub.toJSON() }),
          });
          if (res.ok) {
            showToast('Notificação Push enviada pelo servidor!');
            return;
          }
        }
      } catch {
        // Fallback para teste local
      }
    }

    const ok = await showLocalNotification(
      'Teste — Faturas da Família',
      'As notificações locais estão funcionando neste dispositivo.'
    );
    showToast(ok ? 'Notificação de teste exibida!' : 'Não foi possível exibir a notificação.');
  };

  return {
    permission,
    isNativeAndroid,
    isPushSubscribed,
    isSyncing,
    pushServerUrl,
    setPushServerUrl,
    dueToday,
    overdue,
    enablePushNotifications,
    sendTestPush,
    syncRemindersToServer,
  };
}
