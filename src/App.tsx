import { useMemo, useState } from 'react';
import { Bell, CheckCircle2, FileUp, Layers, Sparkles, Users, X } from 'lucide-react';
import { CARD_BADGE_PALETTE, PAYER_STYLE_PALETTE } from './data/defaults';
import { HeaderTimeline } from './components/HeaderTimeline';
import { ExportModal, ImportTsvModal } from './components/ImportExportModals';
import { InstallmentsView } from './components/InstallmentsView';
import { RemindersView } from './components/RemindersView';
import { SettingsModal } from './components/SettingsModal';
import { StatementView } from './components/StatementView';
import { TriageCard } from './components/TriageCard';
import { usePersistentState } from './hooks/usePersistentState';
import { useReminderNotifications } from './hooks/useReminderNotifications';
import type { Card, CategoryRule, Payer, Reminder, Transaction, TsvParseResult } from './types/finance';
import {
  applyRuleSplits,
  computeFutureProjection,
  computeInstallmentAudit,
  extractRuleKeyword,
  formatMonthLabel,
  getCurrentYearMonth,
  getTransactionAmountForPayer,
  getTransactionSplits,
  parseBackupJSON,
} from './utils/financeUtils';

type ActiveTab = 'triagem' | 'extrato' | 'parcelas' | 'lembretes';

const FALLBACK_CARD: Card = {
  id: 'unknown-card',
  name: 'Cartão',
  closingDay: 1,
  dueDay: 10,
  badge: CARD_BADGE_PALETTE[0],
};

const FALLBACK_PAYER: Payer = {
  id: 'unknown-payer',
  name: 'Pagador',
  ...PAYER_STYLE_PALETTE[0],
};

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>(() => {
    const params = new URLSearchParams(window.location.search);
    const tab = params.get('tab');
    if (tab === 'extrato' || tab === 'parcelas' || tab === 'lembretes') return tab;
    return 'triagem';
  });

  // Dados persistidos localmente no dispositivo
  const [cards, setCards] = usePersistentState<Card[]>('fbm_cards_v2', []);
  const [payers, setPayers] = usePersistentState<Payer[]>('fbm_payers_v2', []);
  const [rules, setRules] = usePersistentState<Record<string, CategoryRule>>('fbm_rules_v2', {});
  const [transactions, setTransactions] = usePersistentState<Transaction[]>('fbm_transactions_v2', []);
  const [reminders, setReminders] = usePersistentState<Reminder[]>('fbm_reminders_v2', []);

  // Filtros
  const [selectedMonth, setSelectedMonth] = useState<string>(() => getCurrentYearMonth());
  const [filterCard, setFilterCard] = useState('all');
  const [filterPayer, setFilterPayer] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterInstallmentType, setFilterInstallmentType] = useState<'all' | 'installment' | 'single'>('all');

  // Modais & Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const getCard = (id: string) => cards.find((c) => c.id === id) || cards[0] || FALLBACK_CARD;
  const getPayer = (id: string) => payers.find((p) => p.id === id) || payers[0] || FALLBACK_PAYER;

  const {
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
  } = useReminderNotifications(reminders, cards, showToast);

  // Linha do tempo e filtros (apenas meses com dados)
  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    transactions.forEach((t) => set.add(t.month));
    return Array.from(set).sort();
  }, [transactions]);

  const effectiveSelectedMonth = useMemo(() => {
    if (selectedMonth === 'all' || availableMonths.length === 0) return 'all';
    if (availableMonths.includes(selectedMonth)) return selectedMonth;
    return availableMonths[availableMonths.length - 1];
  }, [selectedMonth, availableMonths]);

  const pendingTransactions = useMemo(() => {
    return transactions.filter(
      (t) => t.status === 'pending' && (effectiveSelectedMonth === 'all' || t.month === effectiveSelectedMonth)
    );
  }, [transactions, effectiveSelectedMonth]);

  const handleApproveTransaction = (
    tx: Transaction,
    updatedFields: Pick<
      Transaction,
      'cleanName' | 'payerId' | 'splits' | 'category' | 'isInstallment' | 'installmentCurrent' | 'installmentTotal'
    >,
    saveRule = true
  ) => {
    const finalTx: Transaction = { ...tx, ...updatedFields, status: 'reviewed' };
    if (!finalTx.splits || finalTx.splits.length < 2) {
      delete finalTx.splits;
    }
    const keyword = extractRuleKeyword(tx.originalDesc);
    const ruleSplits =
      finalTx.splits && finalTx.splits.length >= 2
        ? finalTx.splits.map((s) => ({
            payerId: s.payerId,
            ratio: finalTx.amount > 0 ? s.amount / finalTx.amount : 1 / finalTx.splits!.length,
          }))
        : undefined;

    if (saveRule && keyword && keyword.length >= 3) {
      setRules((prev) => ({
        ...prev,
        [keyword]: {
          cleanName: finalTx.cleanName,
          category: finalTx.category,
          defaultPayer: finalTx.payerId,
          ...(ruleSplits ? { defaultSplits: ruleSplits } : {}),
        },
      }));
    }

    setTransactions((prev) =>
      prev.map((item) => {
        if (item.id === tx.id) return finalTx;
        if (
          saveRule &&
          keyword.length >= 3 &&
          item.status === 'pending' &&
          item.originalDesc.toUpperCase().includes(keyword)
        ) {
          const hasExistingSplits = item.splits && item.splits.length >= 2;
          const autoSplits =
            !item.payerId && !hasExistingSplits && ruleSplits
              ? applyRuleSplits(item.amount, ruleSplits)
              : item.splits;
          return {
            ...item,
            cleanName: finalTx.cleanName,
            category: finalTx.category,
            payerId: hasExistingSplits || autoSplits ? item.payerId : item.payerId || finalTx.payerId,
            ...(autoSplits ? { splits: autoSplits } : {}),
            status: 'reviewed',
          };
        }
        return item;
      })
    );

    const payerLabel =
      finalTx.splits && finalTx.splits.length >= 2
        ? finalTx.splits.map((s) => getPayer(s.payerId).name).join(' + ')
        : getPayer(finalTx.payerId).name;
    showToast(`Salvo: ${finalTx.cleanName} (${payerLabel})`);
  };

  const handleDeleteTransaction = (txId: string) => {
    setTransactions((prev) => prev.filter((t) => t.id !== txId));
    setEditingTx(null);
    showToast('Lançamento removido.');
  };

  const handleImportTSV = (result: TsvParseResult) => {
    if (result.newCards.length > 0) setCards((prev) => [...prev, ...result.newCards]);
    if (result.newPayers.length > 0) setPayers((prev) => [...prev, ...result.newPayers]);
    setTransactions((prev) => [...result.transactions, ...prev]);

    const firstMonth = result.transactions[0]?.month;
    if (firstMonth) setSelectedMonth(firstMonth);

    setShowImportModal(false);
    const autoCount = result.transactions.filter((t) => t.status === 'reviewed').length;
    const pendCount = result.transactions.length - autoCount;
    showToast(`${result.transactions.length} gastos importados! (${autoCount} automáticos, ${pendCount} para revisar)`);
  };

  const filteredTransactions = useMemo(() => {
    return transactions.filter((t) => {
      if (effectiveSelectedMonth !== 'all' && t.month !== effectiveSelectedMonth) return false;
      if (filterCard !== 'all' && t.cardId !== filterCard) return false;
      if (filterPayer !== 'all' && !getTransactionSplits(t).some((s) => s.payerId === filterPayer)) return false;
      if (filterCategory !== 'all' && t.category !== filterCategory) return false;
      if (filterInstallmentType === 'installment' && !t.isInstallment) return false;
      if (filterInstallmentType === 'single' && t.isInstallment) return false;
      return true;
    });
  }, [transactions, effectiveSelectedMonth, filterCard, filterPayer, filterCategory, filterInstallmentType]);

  const summaryStats = useMemo(() => {
    let total = 0;
    let totalInstallment = 0;
    let totalSingle = 0;
    const byPayer: Record<string, number> = {};
    const byCategory: Record<string, number> = {};

    payers.forEach((p) => (byPayer[p.id] = 0));

    filteredTransactions.forEach((t) => {
      const effectiveAmount = getTransactionAmountForPayer(t, filterPayer);
      total += effectiveAmount;
      if (t.isInstallment) totalInstallment += effectiveAmount;
      else totalSingle += effectiveAmount;
      byCategory[t.category] = (byCategory[t.category] || 0) + effectiveAmount;

      getTransactionSplits(t).forEach((s) => {
        if (filterPayer === 'all' || s.payerId === filterPayer) {
          byPayer[s.payerId] = (byPayer[s.payerId] || 0) + s.amount;
        }
      });
    });

    const sortedCategories = Object.entries(byCategory).sort((a, b) => b[1] - a[1]);
    return { total, totalInstallment, totalSingle, byPayer, sortedCategories };
  }, [filteredTransactions, payers, filterPayer]);

  // Auditoria de parcelas e projeção futura
  const targetAuditMonth = effectiveSelectedMonth === 'all' ? getCurrentYearMonth() : effectiveSelectedMonth;
  const installmentAudit = useMemo(
    () => computeInstallmentAudit(transactions, targetAuditMonth),
    [transactions, targetAuditMonth]
  );
  const futureProjection = useMemo(
    () => computeFutureProjection(transactions, targetAuditMonth, payers, filterCard, filterPayer),
    [transactions, targetAuditMonth, payers, filterCard, filterPayer]
  );

  // Exportação e Backup
  const handleCopyForSheets = () => {
    if (filteredTransactions.length === 0) {
      showToast('Nenhum lançamento no filtro atual para copiar.');
      return;
    }
    const rows = filteredTransactions.flatMap((t) => {
      const cardName = getCard(t.cardId).name;
      const parcelaStr = t.isInstallment ? `${t.installmentCurrent}/${t.installmentTotal}` : 'À vista';
      const splits = getTransactionSplits(t);
      const entries =
        splits.length > 0 ? splits : [{ payerId: t.payerId, amount: t.amount }];

      return entries
        .filter((s) => filterPayer === 'all' || s.payerId === filterPayer)
        .map((s) => {
          const payerName = getPayer(s.payerId).name;
          const valStr = s.amount.toFixed(2).replace('.', ',');
          return [t.month, t.date, cardName, t.cleanName, parcelaStr, t.category, payerName, valStr, t.originalDesc].join(
            '\t'
          );
        });
    });
    navigator.clipboard.writeText(rows.join('\n')).then(() => {
      showToast(`${rows.length} linhas copiadas! Cole direto no Google Sheets.`);
    });
  };

  const handleExportAllCSV = () => {
    const header = [
      'Mes_Fatura',
      'Data',
      'Cartao',
      'Estabelecimento',
      'Parcela',
      'Categoria',
      'Quem_Paga',
      'Valor',
      'Descricao_Original',
      'Status',
    ].join(';');
    const rows = transactions.flatMap((t) => {
      const cardName = getCard(t.cardId).name;
      const parcelaStr = t.isInstallment ? `${t.installmentCurrent}/${t.installmentTotal}` : 'À vista';
      const statusStr = t.status === 'reviewed' ? 'Revisado' : 'Pendente';
      const splits = getTransactionSplits(t);
      const entries =
        splits.length > 0 ? splits : [{ payerId: t.payerId, amount: t.amount }];

      return entries.map((s) => {
        const payerName = getPayer(s.payerId).name;
        const valStr = s.amount.toFixed(2).replace('.', ',');
        return [t.month, t.date, cardName, t.cleanName, parcelaStr, t.category, payerName, valStr, t.originalDesc, statusStr].join(';');
      });
    });
    const blob = new Blob(['\uFEFF' + [header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `faturas_familia_completo_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setShowExportModal(false);
    showToast(`Base completa exportada (${rows.length} linhas em CSV)!`);
  };

  const handleExportAllJSON = () => {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      cards,
      payers,
      rules,
      reminders,
      transactions,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup_faturas_familia_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setShowExportModal(false);
    showToast('Backup completo em JSON baixado!');
  };

  const handleRestoreJSON = (raw: string) => {
    const parsed = parseBackupJSON(raw);
    if (!parsed) {
      showToast('Arquivo JSON inválido ou incompatível.');
      return;
    }
    setCards(parsed.cards);
    setPayers(parsed.payers);
    setRules(parsed.rules);
    setReminders(parsed.reminders);
    setTransactions(parsed.transactions);
    setShowExportModal(false);
    showToast(`Backup restaurado (${parsed.transactions.length} lançamentos)!`);
  };

  // Lembretes & .ICS
  const currentMonth = getCurrentYearMonth();
  const handleToggleReminderDone = (id: string) => {
    setReminders((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, lastDoneMonth: r.lastDoneMonth === currentMonth ? null : currentMonth } : r
      )
    );
  };

  const handleDownloadICS = (reminder: Reminder) => {
    const card = getCard(reminder.cardId);
    const now = new Date();
    const targetDate =
      reminder.dayOfMonth < now.getDate()
        ? new Date(now.getFullYear(), now.getMonth() + 1, reminder.dayOfMonth)
        : new Date(now.getFullYear(), now.getMonth(), reminder.dayOfMonth);
    const year = targetDate.getFullYear();
    const month = String(targetDate.getMonth() + 1).padStart(2, '0');
    const day = String(targetDate.getDate()).padStart(2, '0');
    const dtStart = `${year}${month}${day}T090000`;

    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Gestor Faturas Familia//PT-BR',
      'BEGIN:VEVENT',
      `SUMMARY:Fatura ${card.name} - ${reminder.note}`,
      `DESCRIPTION:Baixar TSV da fatura do cartão ${card.name} e fazer triagem dos gastos da família.`,
      `DTSTART:${dtStart}`,
      'RRULE:FREQ=MONTHLY',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lembrete-${card.name.toLowerCase().replace(/\s+/g, '-')}.ics`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Evento mensal para ${card.name} baixado!`);
  };

  const missingCount = installmentAudit.filter((a) => a.isMissing).length;
  const pendingRemindersCount = reminders.filter((r) => r.active && r.lastDoneMonth !== currentMonth).length;
  const urgentRemindersCount = dueToday.length + overdue.length;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-24 font-sans">
      {toastMessage && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-md bg-slate-800 text-white px-4 py-3 rounded-2xl shadow-lg flex items-center gap-3 text-sm font-medium">
          <Sparkles className="w-4 h-4 text-slate-300 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      <HeaderTimeline
        cards={cards}
        payers={payers}
        transactions={transactions}
        availableMonths={availableMonths}
        selectedMonth={effectiveSelectedMonth}
        setSelectedMonth={setSelectedMonth}
        filterCard={filterCard}
        setFilterCard={setFilterCard}
        filterPayer={filterPayer}
        setFilterPayer={setFilterPayer}
        onOpenSettings={() => setShowSettingsModal(true)}
        onOpenExport={() => setShowExportModal(true)}
        onOpenImport={() => setShowImportModal(true)}
      />

      {/* Banner de lembretes vencendo hoje / atrasados */}
      {urgentRemindersCount > 0 && activeTab !== 'lembretes' && (
        <div className="max-w-3xl mx-auto px-4 pt-3">
          <div className="bg-amber-50 border border-amber-300 rounded-2xl p-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Bell className="w-4 h-4 text-amber-800 shrink-0" />
              <div className="text-xs text-amber-950 truncate">
                <strong>
                  {dueToday.length > 0 ? `${dueToday.length} lembrete(s) hoje` : `${overdue.length} lembrete(s) atrasado(s)`}:
                </strong>{' '}
                {getCard((dueToday[0] || overdue[0]).cardId).name} — {(dueToday[0] || overdue[0]).note}
              </div>
            </div>
            <button
              onClick={() => setActiveTab('lembretes')}
              className="bg-amber-900 text-white text-[11px] font-bold px-3 py-1.5 rounded-xl shrink-0"
            >
              Ver
            </button>
          </div>
        </div>
      )}

      <main className="max-w-3xl mx-auto px-4 pt-4 space-y-5">
        {activeTab === 'triagem' && (
          <section className="space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-800">
                Triagem de Gastos ({pendingTransactions.length} pendentes)
              </h2>
              <p className="text-xs text-slate-500">
                Defina quem paga, categoria e nome limpo. O sistema memoriza para os próximos meses.
              </p>
            </div>

            {pendingTransactions.length === 0 ? (
              transactions.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3 shadow-xs">
                  <div className="w-12 h-12 bg-slate-100 text-slate-700 rounded-full flex items-center justify-center mx-auto">
                    <FileUp className="w-6 h-6" />
                  </div>
                  <h3 className="font-bold text-slate-800">Nenhum lançamento importado</h3>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto">
                    Importe seus arquivos TSV (compras à vista e parceladas) para começar a triagem. Cartões e pagadores são criados automaticamente.
                  </p>
                  <div className="pt-2 flex justify-center">
                    <button
                      onClick={() => setShowImportModal(true)}
                      className="bg-slate-900 text-white text-xs font-semibold px-4 py-2.5 rounded-xl inline-flex items-center gap-1.5"
                    >
                      <FileUp className="w-4 h-4" /> Importar TSVs
                    </button>
                  </div>
                </div>
              ) : (
                <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3 shadow-xs">
                  <div className="w-12 h-12 bg-slate-100 text-slate-700 rounded-full flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <h3 className="font-bold text-slate-800">
                    Tudo revisado{effectiveSelectedMonth !== 'all' ? ` em ${formatMonthLabel(effectiveSelectedMonth)}` : ''}!
                  </h3>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto">
                    Todos os gastos deste período já foram classificados entre os pagadores e categorias.
                  </p>
                  <div className="pt-2 flex justify-center gap-2">
                    <button
                      onClick={() => setActiveTab('extrato')}
                      className="bg-slate-900 text-white text-xs font-semibold px-4 py-2.5 rounded-xl"
                    >
                      Ver Resumo & Categorias
                    </button>
                    <button
                      onClick={() => setActiveTab('parcelas')}
                      className="bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold px-4 py-2.5 rounded-xl"
                    >
                      Conferir Parcelas ({missingCount} alerta)
                    </button>
                  </div>
                </div>
              )
            ) : (
              <div className="space-y-4">
                {pendingTransactions.map((tx) => (
                  <TriageCard
                    key={tx.id}
                    tx={tx}
                    card={getCard(tx.cardId)}
                    payers={payers}
                    onApprove={handleApproveTransaction}
                    onDelete={handleDeleteTransaction}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === 'extrato' && (
          <StatementView
            payers={payers}
            filteredTransactions={filteredTransactions}
            summaryStats={summaryStats}
            filterCard={filterCard}
            filterPayer={filterPayer}
            setFilterPayer={setFilterPayer}
            filterCategory={filterCategory}
            setFilterCategory={setFilterCategory}
            filterInstallmentType={filterInstallmentType}
            setFilterInstallmentType={setFilterInstallmentType}
            onResetFilters={() => {
              setFilterCard('all');
              setFilterPayer('all');
              setFilterCategory('all');
              setFilterInstallmentType('all');
            }}
            onCopyForSheets={handleCopyForSheets}
            onEditTx={setEditingTx}
            getCard={getCard}
            getPayer={getPayer}
          />
        )}

        {activeTab === 'parcelas' && (
          <InstallmentsView
            targetMonth={targetAuditMonth}
            installmentAudit={installmentAudit}
            missingCount={missingCount}
            futureProjection={futureProjection}
            payers={payers}
            getCard={getCard}
            getPayer={getPayer}
          />
        )}

        {activeTab === 'lembretes' && (
          <RemindersView
            cards={cards}
            reminders={reminders}
            rules={rules}
            permission={permission}
            isNativeAndroid={isNativeAndroid}
            isPushSubscribed={isPushSubscribed}
            isSyncing={isSyncing}
            pushServerUrl={pushServerUrl}
            setPushServerUrl={setPushServerUrl}
            onEnablePush={enablePushNotifications}
            onTestPush={sendTestPush}
            onToggleReminderDone={handleToggleReminderDone}
            onAddReminder={(cardId, dayOfMonth, note) => {
              setReminders((prev) => [
                ...prev,
                { id: `r-${Date.now()}`, cardId, dayOfMonth, note, active: true, lastDoneMonth: null },
              ]);
              showToast('Lembrete mensal cadastrado!');
            }}
            onDeleteReminder={(id) => setReminders((prev) => prev.filter((r) => r.id !== id))}
            onDownloadICS={handleDownloadICS}
            onDeleteRule={(key) => {
              setRules((prev) => {
                const copy = { ...prev };
                delete copy[key];
                return copy;
              });
              showToast(`Regra "${key}" removida.`);
            }}
            getCard={getCard}
            getPayer={getPayer}
          />
        )}
      </main>

      <nav className="fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 z-30 px-2 py-1.5 shadow-md">
        <div className="max-w-3xl mx-auto grid grid-cols-4 gap-1">
          <button
            onClick={() => setActiveTab('triagem')}
            className={`flex flex-col items-center justify-center py-1.5 rounded-xl relative transition ${
              activeTab === 'triagem' ? 'text-slate-900 bg-slate-100 font-bold' : 'text-slate-500'
            }`}
          >
            <Sparkles className="w-5 h-5 mb-0.5" />
            <span className="text-[11px]">Triagem</span>
            {pendingTransactions.length > 0 && (
              <span className="absolute top-1 right-3 bg-slate-800 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                {pendingTransactions.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('extrato')}
            className={`flex flex-col items-center justify-center py-1.5 rounded-xl transition ${
              activeTab === 'extrato' ? 'text-slate-900 bg-slate-100 font-bold' : 'text-slate-500'
            }`}
          >
            <Users className="w-5 h-5 mb-0.5" />
            <span className="text-[11px]">Divisão & Extrato</span>
          </button>

          <button
            onClick={() => setActiveTab('parcelas')}
            className={`flex flex-col items-center justify-center py-1.5 rounded-xl relative transition ${
              activeTab === 'parcelas' ? 'text-slate-900 bg-slate-100 font-bold' : 'text-slate-500'
            }`}
          >
            <Layers className="w-5 h-5 mb-0.5" />
            <span className="text-[11px]">Parcelas & Futuro</span>
            {missingCount > 0 && (
              <span className="absolute top-1 right-3 bg-amber-700 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                !
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('lembretes')}
            className={`flex flex-col items-center justify-center py-1.5 rounded-xl relative transition ${
              activeTab === 'lembretes' ? 'text-slate-900 bg-slate-100 font-bold' : 'text-slate-500'
            }`}
          >
            <Bell className="w-5 h-5 mb-0.5" />
            <span className="text-[11px]">Lembretes</span>
            {pendingRemindersCount > 0 && (
              <span className="absolute top-1 right-3 bg-slate-600 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                {pendingRemindersCount}
              </span>
            )}
          </button>
        </div>
      </nav>

      {showExportModal && (
        <ExportModal
          transactionsCount={transactions.length}
          onClose={() => setShowExportModal(false)}
          onExportCSV={handleExportAllCSV}
          onExportJSON={handleExportAllJSON}
          onRestoreJSON={handleRestoreJSON}
        />
      )}

      {showImportModal && (
        <ImportTsvModal
          cards={cards}
          payers={payers}
          rules={rules}
          onClose={() => setShowImportModal(false)}
          onImport={handleImportTSV}
        />
      )}

      {showSettingsModal && (
        <SettingsModal
          cards={cards}
          setCards={setCards}
          payers={payers}
          setPayers={setPayers}
          onResetAll={() => {
            setCards([]);
            setPayers([]);
            setRules({});
            setTransactions([]);
            setReminders([]);
            setShowSettingsModal(false);
            showToast('Todos os dados locais foram zerados.');
          }}
          onClearAll={() => {
            setTransactions([]);
            setShowSettingsModal(false);
            showToast('Lançamentos limpos.');
          }}
          onClose={() => setShowSettingsModal(false)}
          showToast={showToast}
        />
      )}

      {editingTx && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full max-w-lg rounded-t-3xl sm:rounded-2xl p-5 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Editar Lançamento</h3>
              <button onClick={() => setEditingTx(null)} className="p-1.5 bg-slate-100 rounded-full">
                <X className="w-4 h-4" />
              </button>
            </div>
            <TriageCard
              tx={editingTx}
              card={getCard(editingTx.cardId)}
              payers={payers}
              isModal
              onApprove={(tx, updated, saveRule) => {
                handleApproveTransaction(tx, updated, saveRule);
                setEditingTx(null);
              }}
              onDelete={handleDeleteTransaction}
            />
          </div>
        </div>
      )}
    </div>
  );
}
