import React, { useState } from 'react';
import { ArrowRight, Bell, Calendar, Check, Plus, Send, Server, Trash2 } from 'lucide-react';
import type { Card, CategoryRule, Payer, Reminder } from '../types/finance';
import { getCurrentYearMonth } from '../utils/financeUtils';

interface RemindersViewProps {
  cards: Card[];
  reminders: Reminder[];
  rules: Record<string, CategoryRule>;
  permission: NotificationPermission;
  isNativeAndroid: boolean;
  isPushSubscribed: boolean;
  isSyncing: boolean;
  pushServerUrl: string;
  setPushServerUrl: (url: string) => void;
  onEnablePush: () => void;
  onTestPush: () => void;
  onToggleReminderDone: (id: string) => void;
  onAddReminder: (cardId: string, dayOfMonth: number, note: string) => void;
  onDeleteReminder: (id: string) => void;
  onDownloadICS: (rem: Reminder) => void;
  onDeleteRule: (key: string) => void;
  getCard: (id: string) => Card;
  getPayer: (id: string) => Payer;
}

export function RemindersView({
  cards,
  reminders,
  rules,
  permission,
  isNativeAndroid,
  isPushSubscribed,
  isSyncing,
  pushServerUrl,
  setPushServerUrl,
  onEnablePush,
  onTestPush,
  onToggleReminderDone,
  onAddReminder,
  onDeleteReminder,
  onDownloadICS,
  onDeleteRule,
  getCard,
  getPayer,
}: RemindersViewProps) {
  const [newReminderCard, setNewReminderCard] = useState(cards[0]?.id || '');
  const [newReminderDay, setNewReminderDay] = useState(5);
  const [newReminderNote, setNewReminderNote] = useState('');
  const [showServerConfig, setShowServerConfig] = useState(false);

  const currentMonth = getCurrentYearMonth();
  const activeReminderCard = cards.some((c) => c.id === newReminderCard) ? newReminderCard : (cards[0]?.id || '');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReminderNote.trim() || !activeReminderCard) return;
    onAddReminder(activeReminderCard, Number(newReminderDay) || 1, newReminderNote.trim());
    setNewReminderNote('');
  };

  return (
    <section className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Bell className="w-5 h-5 text-slate-700" />
              Lembretes Mensais de Fatura
            </h2>
            <p className="text-xs text-slate-500">
              Alertas mensais para baixar os TSVs dos cartões e fazer a triagem.
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={onEnablePush}
              className={`text-xs font-semibold px-3 py-2 rounded-xl border transition ${
                isPushSubscribed
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-slate-900 text-white border-slate-900'
              }`}
            >
              {isNativeAndroid
                ? isPushSubscribed
                  ? 'Alertas Ativos'
                  : 'Ativar Alertas'
                : isPushSubscribed
                  ? 'Push Ativo'
                  : 'Ativar Push'}
            </button>
          </div>
        </div>

        {/* Barra de status das notificações */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="text-xs text-slate-600 space-y-0.5">
              <div>
                Permissão:{' '}
                <strong
                  className={
                    permission === 'granted'
                      ? 'text-emerald-700'
                      : permission === 'denied'
                        ? 'text-rose-700'
                        : 'text-amber-700'
                  }
                >
                  {permission === 'granted' ? 'Permitida' : permission === 'denied' ? 'Bloqueada' : 'Não solicitada'}
                </strong>
              </div>
              <div className="text-[11px] text-slate-500">
                Modo:{' '}
                {isNativeAndroid
                  ? isPushSubscribed
                    ? `Agendamento local nativo no Android (100% offline) ${isSyncing ? '(atualizando...)' : ''}`
                    : 'Toque em "Ativar Alertas" para agendar lembretes às 09:00 no celular'
                  : isPushSubscribed
                    ? `Web Push em segundo plano ativo ${isSyncing ? '(sincronizando...)' : ''}`
                    : 'Alertas locais ao abrir o app + Agenda .ICS'}
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onTestPush}
                className="bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-xs font-semibold px-2.5 py-1.5 rounded-lg flex items-center gap-1"
              >
                <Send className="w-3 h-3" />
                Testar
              </button>
              {!isNativeAndroid && (
                <button
                  type="button"
                  onClick={() => setShowServerConfig((v) => !v)}
                  className="bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 text-xs font-semibold px-2.5 py-1.5 rounded-lg flex items-center gap-1"
                  title="Configurar URL do servidor Push"
                >
                  <Server className="w-3 h-3" />
                  Servidor
                </button>
              )}
            </div>
          </div>

          {!isNativeAndroid && showServerConfig && (
            <div className="pt-2 border-t border-slate-200 space-y-1.5">
              <label className="block text-[11px] font-semibold text-slate-600">
                URL do Servidor Web Push (gratuito: Render/Koyeb/local)
              </label>
              <input
                type="url"
                value={pushServerUrl}
                onChange={(e) => setPushServerUrl(e.target.value)}
                placeholder="https://seu-push-server.onrender.com"
                className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-mono"
              />
              <p className="text-[10px] text-slate-400">
                Apenas sua inscrição push e os lembretes são enviados a este servidor. Seus gastos ficam 100% no celular.
              </p>
            </div>
          )}
        </div>

        {/* Lista de lembretes ativos */}
        <div className="space-y-2.5">
          {reminders.map((rem) => {
            const card = getCard(rem.cardId);
            const doneThisMonth = rem.lastDoneMonth === currentMonth;
            return (
              <div
                key={rem.id}
                className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                  doneThisMonth ? 'bg-slate-50 border-slate-200 opacity-70' : 'bg-white border-slate-300'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <button
                    onClick={() => onToggleReminderDone(rem.id)}
                    className={`mt-0.5 w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition ${
                      doneThisMonth ? 'bg-slate-800 border-slate-800 text-white' : 'border-slate-300 bg-white'
                    }`}
                  >
                    {doneThisMonth && <Check className="w-4 h-4" />}
                  </button>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 mb-0.5 flex-wrap">
                      <span className="text-xs font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded">
                        Todo dia {rem.dayOfMonth}
                      </span>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${card.badge}`}>
                        {card.name}
                      </span>
                    </div>
                    <div
                      className={`text-sm font-semibold ${
                        doneThisMonth ? 'line-through text-slate-400' : 'text-slate-800'
                      }`}
                    >
                      {rem.note}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => onDownloadICS(rem)}
                    title="Adicionar à Agenda do Celular (.ics)"
                    className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg border border-slate-200 text-xs flex items-center gap-1"
                  >
                    <Calendar className="w-4 h-4 text-slate-700" />
                    <span className="hidden sm:inline">Agenda</span>
                  </button>
                  <button
                    onClick={() => onDeleteReminder(rem.id)}
                    className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Formulário para novo lembrete */}
        <form onSubmit={handleSubmit} className="border-t border-slate-100 pt-3 space-y-2.5">
          <div className="text-xs font-bold text-slate-700">Cadastrar Novo Lembrete Mensal</div>
          <div className="grid grid-cols-3 gap-2">
            <select
              value={activeReminderCard}
              onChange={(e) => setNewReminderCard(e.target.value)}
              disabled={cards.length === 0}
              className="col-span-2 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold disabled:opacity-60"
            >
              {cards.length === 0 ? (
                <option value="">Importe um TSV ou crie um cartão</option>
              ) : (
                cards.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))
              )}
            </select>
            <div className="flex items-center bg-slate-50 border border-slate-300 rounded-xl px-2.5">
              <span className="text-xs text-slate-400 mr-1">Dia</span>
              <input
                type="number"
                min="1"
                max="31"
                value={newReminderDay}
                onChange={(e) => setNewReminderDay(Number(e.target.value))}
                className="w-full bg-transparent text-xs font-bold py-2 focus:outline-none"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Ex: Baixar fatura e cobrar parcelas da Mãe"
              value={newReminderNote}
              onChange={(e) => setNewReminderNote(e.target.value)}
              className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-slate-500"
            />
            <button
              type="submit"
              className="bg-slate-900 text-white text-xs font-semibold px-4 py-2 rounded-xl flex items-center gap-1 shrink-0"
            >
              <Plus className="w-4 h-4" /> Adicionar
            </button>
          </div>
        </form>
      </div>

      {/* Dicionário automático */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900">
            Dicionário Automático ({Object.keys(rules).length} regras)
          </h3>
          <p className="text-xs text-slate-500">
            Sempre que uma fatura contiver estas palavras, o nome limpo e a categoria são preenchidos sozinhos.
          </p>
        </div>
        <div className="divide-y divide-slate-100">
          {Object.entries(rules).map(([key, rule]) => (
            <div key={key} className="py-2.5 flex items-center justify-between text-xs">
              <div>
                <span className="font-mono font-bold bg-slate-100 px-1.5 py-0.5 rounded text-slate-700 mr-2">
                  {key}
                </span>
                <ArrowRight className="w-3 h-3 inline text-slate-400 mr-2" />
                <strong className="text-slate-900">{rule.cleanName}</strong>
                <span className="text-slate-400 ml-1.5">
                  ({rule.category} • {getPayer(rule.defaultPayer).name})
                </span>
              </div>
              <button onClick={() => onDeleteRule(key)} className="text-slate-400 hover:text-rose-600 p-1">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
