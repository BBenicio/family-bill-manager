# Push Server — Gestor de Faturas Familiar

Serviço leve em Node.js + TypeScript + `web-push` (VAPID) para disparar notificações de lembretes mesmo quando o PWA está fechado no celular.

**Privacidade:** Apenas a inscrição Web Push (`PushSubscription`) e a agenda dos lembretes (cartão, dia do mês, nota) são sincronizadas com este servidor. Todos os gastos e transações permanecem 100% locais no celular.

## Rodar localmente

```bash
cd push-server
npm install
npm run dev
```

O servidor gera automaticamente as chaves VAPID em `data/store.json` na primeira execução e expõe:
- `GET /vapid-public-key`
- `POST /api/subscriptions`
- `POST /api/test-push`
- `POST /api/cron/run` (opcional para disparo via cron externo)

## Hospedagem Gratuita (Render / Koyeb / Fly.io)

1. Suba a pasta `push-server/` como um Web Service Node.js gratuito.
2. Defina as variáveis de ambiente (recomendado fixar as chaves para não perder inscrições em reinícios):
   - `VAPID_PUBLIC_KEY` e `VAPID_PRIVATE_KEY` (gere uma vez com `npx web-push generate-vapid-keys`)
   - `VAPID_SUBJECT=mailto:seu-email@exemplo.com`
   - `CRON_TIMEZONE=America/Sao_Paulo`
   - `CRON_SECRET=um-segredo-forte`
3. **Dica para planos gratuitos que hibernam (ex: Render Free):** configure um agendamento diário gratuito no [cron-job.org](https://cron-job.org) chamando `POST https://seu-servico.onrender.com/api/cron/run` com header `Authorization: Bearer <CRON_SECRET>` todos os dias às 09:00.
4. No app (aba **Lembretes**), informe a URL do seu servidor (ex: `https://seu-servico.onrender.com`) e clique em **Ativar Push**.
