import http from 'node:http';
import path from 'node:path';
import cron from 'node-cron';
import webpush from 'web-push';
import {
  getDueRemindersForDate,
  getTodayParts,
  loadOrInitStore,
  saveStore,
  type SyncedReminder,
} from './pushLogic.js';

const PORT = Number(process.env.PORT || 3001);
const STORE_PATH = process.env.STORE_PATH || path.resolve(process.cwd(), 'data', 'store.json');
const VAPID_SUBJECT = process.env.VAPID_SUBJECT || 'mailto:faturas@familia.local';
const CRON_SCHEDULE = process.env.CRON_SCHEDULE || '0 9 * * *'; // 09:00 todos os dias
const CRON_TIMEZONE = process.env.CRON_TIMEZONE || 'America/Sao_Paulo';
const CRON_SECRET = process.env.CRON_SECRET || '';

const store = loadOrInitStore(STORE_PATH);
webpush.setVapidDetails(VAPID_SUBJECT, store.vapidKeys.publicKey, store.vapidKeys.privateKey);

const sendJson = (res: http.ServerResponse, status: number, payload: unknown) => {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  });
  res.end(JSON.stringify(payload));
};

const readBody = (req: http.IncomingMessage): Promise<string> =>
  new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf-8')));
    req.on('error', reject);
  });

export const runDailyNotifications = async (now = new Date()): Promise<{ sent: number; removed: number }> => {
  const { dateStr } = getTodayParts(now);
  let sent = 0;
  let removed = 0;

  for (const [endpoint, entry] of Object.entries(store.subscriptions)) {
    if (entry.lastNotifiedDate === dateStr) continue;

    const due = getDueRemindersForDate(entry.reminders, now);
    if (due.length === 0) continue;

    const title =
      due.length === 1
        ? `Fatura ${due[0].cardName}: lembrete de hoje`
        : `${due.length} faturas para conferir hoje`;
    const body = due.map((r) => `• ${r.cardName}: ${r.note}`).join('\n');

    try {
      await webpush.sendNotification(
        entry.subscription,
        JSON.stringify({
          title,
          body,
          url: '/?tab=lembretes',
          tag: `daily-${dateStr}`,
        })
      );
      entry.lastNotifiedDate = dateStr;
      sent++;
    } catch (err: unknown) {
      const statusCode = (err as { statusCode?: number })?.statusCode;
      if (statusCode === 404 || statusCode === 410) {
        delete store.subscriptions[endpoint];
        removed++;
      } else {
        console.error('Erro ao enviar push:', err);
      }
    }
  }

  saveStore(STORE_PATH, store);
  return { sent, removed };
};

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    sendJson(res, 204, {});
    return;
  }

  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  if (req.method === 'GET' && url.pathname === '/health') {
    sendJson(res, 200, {
      ok: true,
      subscriptions: Object.keys(store.subscriptions).length,
    });
    return;
  }

  if (req.method === 'GET' && url.pathname === '/vapid-public-key') {
    sendJson(res, 200, { publicKey: store.vapidKeys.publicKey });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/subscriptions') {
    try {
      const raw = await readBody(req);
      const body = JSON.parse(raw) as {
        subscription?: webpush.PushSubscription;
        reminders?: SyncedReminder[];
      };

      if (!body.subscription?.endpoint) {
        sendJson(res, 400, { error: 'subscription.endpoint é obrigatório' });
        return;
      }

      const prev = store.subscriptions[body.subscription.endpoint];
      store.subscriptions[body.subscription.endpoint] = {
        endpoint: body.subscription.endpoint,
        subscription: body.subscription,
        reminders: Array.isArray(body.reminders) ? body.reminders : prev?.reminders || [],
        updatedAt: new Date().toISOString(),
        lastNotifiedDate: prev?.lastNotifiedDate,
      };
      saveStore(STORE_PATH, store);
      sendJson(res, 200, { ok: true });
    } catch {
      sendJson(res, 400, { error: 'JSON inválido' });
    }
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/test-push') {
    try {
      const raw = await readBody(req);
      const body = JSON.parse(raw) as { subscription?: webpush.PushSubscription };
      if (!body.subscription?.endpoint) {
        sendJson(res, 400, { error: 'subscription.endpoint é obrigatório' });
        return;
      }

      await webpush.sendNotification(
        body.subscription,
        JSON.stringify({
          title: 'Faturas da Família — Push Ativo!',
          body: 'Tudo certo! Você receberá alertas nos dias dos seus lembretes.',
          url: '/?tab=lembretes',
          tag: 'test-push',
        })
      );
      sendJson(res, 200, { ok: true });
    } catch (err) {
      console.error('Erro no test-push:', err);
      sendJson(res, 500, { error: 'Falha ao enviar push de teste' });
    }
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/cron/run') {
    if (CRON_SECRET && req.headers.authorization !== `Bearer ${CRON_SECRET}`) {
      sendJson(res, 401, { error: 'Não autorizado' });
      return;
    }
    const result = await runDailyNotifications();
    sendJson(res, 200, { ok: true, ...result });
    return;
  }

  sendJson(res, 404, { error: 'Rota não encontrada' });
});

cron.schedule(
  CRON_SCHEDULE,
  () => {
    runDailyNotifications()
      .then((r) => console.log(`[Cron] Push diário executado:`, r))
      .catch((e) => console.error('[Cron] Erro:', e));
  },
  { timezone: CRON_TIMEZONE }
);

server.listen(PORT, () => {
  console.log(`[push-server] Rodando na porta ${PORT}`);
  console.log(`[push-server] Chave pública VAPID: ${store.vapidKeys.publicKey}`);
});
