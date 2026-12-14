import React, { useState, useMemo, useEffect } from 'react';
import {
  CreditCard,
  Users,
  Bell,
  Calendar,
  Layers,
  CheckCircle2,
  AlertTriangle,
  Filter,
  Upload,
  Copy,
  Check,
  Plus,
  Trash2,
  ArrowRight,
  Sparkles,
  Clock,
  Edit3,
  X,
  Download,
  TrendingUp,
  ChevronRight,
  PieChart,
  FileSpreadsheet
} from 'lucide-react';

// ============================================================================
// DADOS INICIAIS & CONFIGURAÇÕES DA FAMÍLIA (PALETA NEUTRA E DISCRETA)
// ============================================================================

const INITIAL_CARDS = [
  { id: 'c1', name: 'Nubank Roxo', closingDay: 3, dueDay: 10, badge: 'bg-slate-100 text-slate-700 border-slate-200' },
  { id: 'c2', name: 'Itaú Platinum', closingDay: 12, dueDay: 20, badge: 'bg-stone-100 text-stone-700 border-stone-200' },
  { id: 'c3', name: 'XP Visa Infinite', closingDay: 18, dueDay: 25, badge: 'bg-zinc-100 text-zinc-700 border-zinc-300' },
  { id: 'c4', name: 'Inter Black', closingDay: 24, dueDay: 1, badge: 'bg-neutral-100 text-neutral-700 border-neutral-200' },
];

const INITIAL_PAYERS = [
  { id: 'p1', name: 'Nós (Casa)', dot: 'bg-slate-700', badge: 'bg-slate-100 text-slate-800 border-slate-300' },
  { id: 'p2', name: 'Mãe', dot: 'bg-sky-700', badge: 'bg-sky-50/70 text-sky-900 border-sky-200/80' },
  { id: 'p3', name: 'Irmão', dot: 'bg-teal-700', badge: 'bg-teal-50/70 text-teal-900 border-teal-200/80' },
  { id: 'p4', name: 'Sogra', dot: 'bg-amber-700', badge: 'bg-amber-50/70 text-amber-900 border-amber-200/80' },
];

const CATEGORIES = [
  'Mercado',
  'Alimentação',
  'Transporte',
  'Saúde',
  'Compras',
  'Assinaturas',
  'Casa & Contas',
  'Lazer',
  'Outros'
];

// Regras pré-configuradas (aprendizado contínuo)
const INITIAL_RULES = {
  'IFOOD': { cleanName: 'iFood', category: 'Alimentação', defaultPayer: 'p1' },
  'UBER': { cleanName: 'Uber', category: 'Transporte', defaultPayer: 'p1' },
  'ASSAI': { cleanName: 'Assaí Atacadista', category: 'Mercado', defaultPayer: 'p1' },
  'DROGASIL': { cleanName: 'Drogasil', category: 'Saúde', defaultPayer: 'p2' },
  'NETFLIX': { cleanName: 'Netflix', category: 'Assinaturas', defaultPayer: 'p1' },
  'MAGALU': { cleanName: 'Magazine Luiza', category: 'Compras', defaultPayer: 'p4' },
};

// Transações iniciais (Outubro consolidado + Novembro com itens pendentes e parcelas para auditar)
const INITIAL_TRANSACTIONS = [
  // --- OUTUBRO 2026 (Mês anterior consolidado) ---
  {
    id: 't1', month: '2026-10', date: '05/10', cardId: 'c1',
    originalDesc: 'MAGALU *LOJA 04/10', cleanName: 'Magazine Luiza',
    amount: 249.90, category: 'Compras', payerId: 'p4',
    isInstallment: true, installmentCurrent: 4, installmentTotal: 10, status: 'reviewed'
  },
  {
    id: 't2', month: '2026-10', date: '11/10', cardId: 'c2',
    originalDesc: 'LEROY MERLIN PARC 02/05', cleanName: 'Leroy Merlin',
    amount: 320.00, category: 'Casa & Contas', payerId: 'p1',
    isInstallment: true, installmentCurrent: 2, installmentTotal: 5, status: 'reviewed'
  },
  {
    id: 't3', month: '2026-10', date: '15/10', cardId: 'c3',
    originalDesc: 'CLINICA ODONTO 03/06', cleanName: 'Dentista',
    amount: 180.00, category: 'Saúde', payerId: 'p3',
    isInstallment: true, installmentCurrent: 3, installmentTotal: 6, status: 'reviewed'
  },
  {
    id: 't4', month: '2026-10', date: '20/10', cardId: 'c1',
    originalDesc: 'ASSAI ATACADISTA RJ', cleanName: 'Assaí Atacadista',
    amount: 640.50, category: 'Mercado', payerId: 'p1',
    isInstallment: false, installmentCurrent: 1, installmentTotal: 1, status: 'reviewed'
  },

  // --- NOVEMBRO 2026 (Mês atual - mistura de revisados e pendentes de triagem) ---
  {
    id: 't5', month: '2026-11', date: '05/11', cardId: 'c1',
    originalDesc: 'MAGALU *LOJA 05/10', cleanName: 'Magazine Luiza',
    amount: 249.90, category: 'Compras', payerId: 'p4',
    isInstallment: true, installmentCurrent: 5, installmentTotal: 10, status: 'reviewed'
  },
  {
    id: 't6', month: '2026-11', date: '11/11', cardId: 'c2',
    originalDesc: 'LEROY MERLIN PARC 03/05', cleanName: 'Leroy Merlin',
    amount: 320.00, category: 'Casa & Contas', payerId: 'p1',
    isInstallment: true, installmentCurrent: 3, installmentTotal: 5, status: 'reviewed'
  },
  // Nota: CLINICA ODONTO 04/06 (do Irmão no XP) propositalmente ausente aqui para demonstrar o alerta de conferência!
  {
    id: 't7', month: '2026-11', date: '08/11', cardId: 'c1',
    originalDesc: 'PAG*MERCADOLIVRE 01/04', cleanName: 'Mercado Livre',
    amount: 145.00, category: 'Compras', payerId: 'p3',
    isInstallment: true, installmentCurrent: 1, installmentTotal: 4, status: 'pending'
  },
  {
    id: 't8', month: '2026-11', date: '14/11', cardId: 'c2',
    originalDesc: 'MP *FARMACIA SAO JOAO', cleanName: 'Farmácia São João',
    amount: 89.40, category: 'Saúde', payerId: 'p2',
    isInstallment: false, installmentCurrent: 1, installmentTotal: 1, status: 'pending'
  },
  {
    id: 't9', month: '2026-11', date: '19/11', cardId: 'c3',
    originalDesc: 'IFD*OUTBACK STEAKHOUSE', cleanName: 'Outback',
    amount: 215.80, category: 'Alimentação', payerId: 'p1',
    isInstallment: false, installmentCurrent: 1, installmentTotal: 1, status: 'pending'
  },
  {
    id: 't10', month: '2026-11', date: '22/11', cardId: 'c4',
    originalDesc: 'AMAZON BR 02/03', cleanName: 'Amazon',
    amount: 110.00, category: 'Compras', payerId: 'p2',
    isInstallment: true, installmentCurrent: 2, installmentTotal: 3, status: 'pending'
  }
];

const INITIAL_REMINDERS = [
  { id: 'r1', cardId: 'c1', dayOfMonth: 4, note: 'Baixar PDF Nubank e lançar', active: true, doneThisMonth: true },
  { id: 'r2', cardId: 'c2', dayOfMonth: 13, note: 'Fechamento Itaú - conferir parcelas', active: true, doneThisMonth: true },
  { id: 'r3', cardId: 'c3', dayOfMonth: 19, note: 'Fatura XP fechou - cobrar Irmão', active: true, doneThisMonth: false },
  { id: 'r4', cardId: 'c4', dayOfMonth: 25, note: 'Pegar fatura Inter Black', active: true, doneThisMonth: false },
];

// ============================================================================
// FUNÇÕES AUXILIARES
// ============================================================================

const formatBRL = (val) => {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val || 0);
};

const formatMonthLabel = (ym) => {
  if (!ym) return '';
  const [y, m] = ym.split('-');
  const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  return `${months[parseInt(m, 10) - 1]}/${y}`;
};

const addMonths = (ym, count) => {
  const [y, m] = ym.split('-').map(Number);
  const date = new Date(y, m - 1 + count, 1);
  const newY = date.getFullYear();
  const newM = String(date.getMonth() + 1).padStart(2, '0');
  return `${newY}-${newM}`;
};

const getPrevMonth = (ym) => addMonths(ym, -1);

// Extrai informações de parcela de strings como "LOJA 03/10", "PARC 2 DE 5", etc.
const detectInstallment = (desc) => {
  const match = desc.match(/(?:PARC(?:ELA)?\s*)?(\d{1,2})\s*(?:\/|DE)\s*(\d{1,2})/i);
  if (match) {
    const current = parseInt(match[1], 10);
    const total = parseInt(match[2], 10);
    if (total > 1 && current >= 1 && current <= total && total <= 48) {
      return { isInstallment: true, current, total };
    }
  }
  return { isInstallment: false, current: 1, total: 1 };
};

// Limpa prefixos comuns de gateways/maquininhas
const suggestCleanName = (raw) => {
  return raw
    .replace(/^(PAG\*|MP\s*\*|IFD\*|EC\s*\*|PG\s*\*)/i, '')
    .replace(/(?:PARC(?:ELA)?\s*)?\d{1,2}\s*(?:\/|DE)\s*\d{1,2}/gi, '')
    .replace(/\*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
    .replace(/(?:^|\s)\S/g, (a) => a.toUpperCase());
};

// ============================================================================
// COMPONENTE PRINCIPAL
// ============================================================================

export default function App() {
  // Navegação principal
  const [activeTab, setActiveTab] = useState('triagem'); // 'triagem' | 'extrato' | 'parcelas' | 'lembretes'

  // Dados da aplicação
  const [cards] = useState(INITIAL_CARDS);
  const [payers] = useState(INITIAL_PAYERS);
  const [rules, setRules] = useState(INITIAL_RULES);
  const [transactions, setTransactions] = useState(INITIAL_TRANSACTIONS);
  const [reminders, setReminders] = useState(INITIAL_REMINDERS);

  // Filtros globais / de tela
  const [selectedMonth, setSelectedMonth] = useState('2026-11');
  const [filterCard, setFilterCard] = useState('all');
  const [filterPayer, setFilterPayer] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [filterInstallmentType, setFilterInstallmentType] = useState('all'); // 'all' | 'installment' | 'single'

  // Estados de UI / Modais / Toast
  const [toastMessage, setToastMessage] = useState(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [importCardId, setImportCardId] = useState('c1');
  const [importMonth, setImportMonth] = useState('2026-11');
  const [csvText, setCsvText] = useState('');
  const [editingTx, setEditingTx] = useState(null);

  // Novo lembrete
  const [newReminderCard, setNewReminderCard] = useState('c1');
  const [newReminderDay, setNewReminderDay] = useState(5);
  const [newReminderNote, setNewReminderNote] = useState('');

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Helpers de busca
  const getCard = (id) => cards.find((c) => c.id === id) || cards[0];
  const getPayer = (id) => payers.find((p) => p.id === id) || payers[0];

  // ==========================================================================
  // LÓGICA DE TRIAGEM E REGRAS
  // ==========================================================================

  const pendingTransactions = useMemo(() => {
    return transactions.filter((t) => t.status === 'pending' && t.month === selectedMonth);
  }, [transactions, selectedMonth]);

  const handleApproveTransaction = (tx, updatedFields, saveRule = true) => {
    const finalTx = {
      ...tx,
      ...updatedFields,
      status: 'reviewed',
    };

    // Extrai palavra-chave principal para salvar regra
    const keyword = tx.originalDesc
      .replace(/^(PAG\*|MP\s*\*|IFD\*|EC\s*\*)/i, '')
      .split(/[\s*0-9/]/)[0]
      .toUpperCase();

    if (saveRule && keyword && keyword.length >= 3) {
      setRules((prev) => ({
        ...prev,
        [keyword]: {
          cleanName: finalTx.cleanName,
          category: finalTx.category,
          defaultPayer: finalTx.payerId,
        },
      }));
    }

    // Atualiza esta transação e aplica automaticamente a outras pendentes semelhantes
    setTransactions((prev) =>
      prev.map((item) => {
        if (item.id === tx.id) return finalTx;
        if (
          saveRule &&
          keyword.length >= 3 &&
          item.status === 'pending' &&
          item.originalDesc.toUpperCase().includes(keyword)
        ) {
          return {
            ...item,
            cleanName: finalTx.cleanName,
            category: finalTx.category,
            payerId: finalTx.payerId,
            status: 'reviewed',
          };
        }
        return item;
      })
    );

    showToast(`Salvo: ${finalTx.cleanName} (${getPayer(finalTx.payerId).name})`);
  };

  // Importação de CSV colado ou arquivo
  const handleProcessCSV = () => {
    if (!csvText.trim()) {
      showToast('Cole o conteúdo do CSV antes de importar.');
      return;
    }

    const lines = csvText.trim().split('\n');
    const newItems = [];

    lines.forEach((line, idx) => {
      // Pula cabeçalho se houver
      if (idx === 0 && /data|descri|valor/i.test(line)) return;

      const sep = line.includes(';') ? ';' : ',';
      const parts = line.split(sep).map((s) => s.trim().replace(/^"|"$/g, ''));
      if (parts.length < 3) return;

      const [dateStr, rawDesc, rawVal] = parts;
      const cleanVal = parseFloat(rawVal.replace('R$', '').replace(/\./g, '').replace(',', '.').trim());
      if (isNaN(cleanVal)) return;

      const inst = detectInstallment(rawDesc);

      // Verifica se já existe regra cadastrada
      const upperDesc = rawDesc.toUpperCase();
      const matchedRuleKey = Object.keys(rules).find((k) => upperDesc.includes(k));
      const matchedRule = matchedRuleKey ? rules[matchedRuleKey] : null;

      newItems.push({
        id: `imp-${Date.now()}-${idx}`,
        month: importMonth,
        date: dateStr,
        cardId: importCardId,
        originalDesc: rawDesc,
        cleanName: matchedRule ? matchedRule.cleanName : suggestCleanName(rawDesc),
        amount: cleanVal,
        category: matchedRule ? matchedRule.category : 'Outros',
        payerId: matchedRule ? matchedRule.defaultPayer : 'p1',
        isInstallment: inst.isInstallment,
        installmentCurrent: inst.current,
        installmentTotal: inst.total,
        status: matchedRule ? 'reviewed' : 'pending',
      });
    });

    if (newItems.length === 0) {
      showToast('Nenhuma linha válida encontrada. Use formato: Data;Descrição;Valor');
      return;
    }

    setTransactions((prev) => [...newItems, ...prev]);
    setSelectedMonth(importMonth);
    setCsvText('');
    setShowImportModal(false);

    const autoCount = newItems.filter((i) => i.status === 'reviewed').length;
    const pendCount = newItems.length - autoCount;
    showToast(`${newItems.length} gastos importados! (${autoCount} automáticos, ${pendCount} para revisar)`);
  };

  // ==========================================================================
  // FILTROS E CONSOLIDAÇÃO (EXTRATO)
  // ==========================================================================

  const availableMonths = useMemo(() => {
    const set = new Set(['2026-10', '2026-11', '2026-12', '2027-01']);
    transactions.forEach((t) => set.add(t.month));
    return Array.from(set).sort();
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    return transactions.filter((t) => {
      if (selectedMonth !== 'all' && t.month !== selectedMonth) return false;
      if (filterCard !== 'all' && t.cardId !== filterCard) return false;
      if (filterPayer !== 'all' && t.payerId !== filterPayer) return false;
      if (filterCategory !== 'all' && t.category !== filterCategory) return false;
      if (filterInstallmentType === 'installment' && !t.isInstallment) return false;
      if (filterInstallmentType === 'single' && t.isInstallment) return false;
      return true;
    });
  }, [transactions, selectedMonth, filterCard, filterPayer, filterCategory, filterInstallmentType]);

  const summaryStats = useMemo(() => {
    let total = 0;
    let totalInstallment = 0;
    let totalSingle = 0;
    const byPayer = {};
    const byCard = {};
    const byCategory = {};

    payers.forEach((p) => (byPayer[p.id] = 0));
    cards.forEach((c) => (byCard[c.id] = 0));

    filteredTransactions.forEach((t) => {
      total += t.amount;
      if (t.isInstallment) totalInstallment += t.amount;
      else totalSingle += t.amount;

      byPayer[t.payerId] = (byPayer[t.payerId] || 0) + t.amount;
      byCard[t.cardId] = (byCard[t.cardId] || 0) + t.amount;
      byCategory[t.category] = (byCategory[t.category] || 0) + t.amount;
    });

    const sortedCategories = Object.entries(byCategory).sort((a, b) => b[1] - a[1]);

    return { total, totalInstallment, totalSingle, byPayer, byCard, sortedCategories };
  }, [filteredTransactions, payers, cards]);

  // ==========================================================================
  // AUDITORIA DE PARCELAS E PROJEÇÃO DE MESES FUTUROS
  // ==========================================================================

  const installmentAudit = useMemo(() => {
    const targetMonth = selectedMonth === 'all' ? '2026-11' : selectedMonth;
    const prevMonth = getPrevMonth(targetMonth);

    // Parcelas que estavam ativas no mês anterior (ainda não haviam chegado na última parcela)
    const prevOpenInstallments = transactions.filter(
      (t) => t.month === prevMonth && t.isInstallment && t.installmentCurrent < t.installmentTotal
    );

    const currentMonthTxs = transactions.filter((t) => t.month === targetMonth);

    return prevOpenInstallments.map((prevTx) => {
      const expectedNum = prevTx.installmentCurrent + 1;
      const found = currentMonthTxs.find(
        (curr) =>
          curr.cardId === prevTx.cardId &&
          curr.isInstallment &&
          curr.installmentCurrent === expectedNum &&
          curr.installmentTotal === prevTx.installmentTotal &&
          (curr.cleanName.toLowerCase() === prevTx.cleanName.toLowerCase() ||
            Math.abs(curr.amount - prevTx.amount) < 1)
      );

      return {
        prevTx,
        expectedParcel: `${expectedNum}/${prevTx.installmentTotal}`,
        foundTx: found || null,
        isMissing: !found,
      };
    });
  }, [transactions, selectedMonth]);

  const futureProjection = useMemo(() => {
    const baseMonth = selectedMonth === 'all' ? '2026-11' : selectedMonth;
    const baseTxs = transactions.filter((t) => {
      if (t.month !== baseMonth || !t.isInstallment) return false;
      if (filterCard !== 'all' && t.cardId !== filterCard) return false;
      if (filterPayer !== 'all' && t.payerId !== filterPayer) return false;
      return true;
    });

    const monthsAhead = [1, 2, 3, 4, 5, 6].map((offset) => {
      const targetYm = addMonths(baseMonth, offset);
      const items = [];
      let total = 0;
      const byPayer = {};
      payers.forEach((p) => (byPayer[p.id] = 0));

      baseTxs.forEach((tx) => {
        const projectedParcel = tx.installmentCurrent + offset;
        if (projectedParcel <= tx.installmentTotal) {
          items.push({
            ...tx,
            projectedParcel,
          });
          total += tx.amount;
          byPayer[tx.payerId] = (byPayer[tx.payerId] || 0) + tx.amount;
        }
      });

      return {
        month: targetYm,
        label: formatMonthLabel(targetYm),
        items,
        total,
        byPayer,
      };
    });

    return monthsAhead;
  }, [transactions, selectedMonth, filterCard, filterPayer, payers]);

  // ==========================================================================
  // LEMBRETES MENSAIS (NOTIFICAÇÃO E ARQUIVO DE AGENDA .ICS)
  // ==========================================================================

  const handleRequestBrowserNotification = async () => {
    if (!('Notification' in window)) {
      showToast('Seu navegador não suporta notificações push.');
      return;
    }
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      new Notification('Lembretes de Fatura Ativados!', {
        body: 'Você será lembrado nos dias de fechamento dos seus cartões.',
      });
      showToast('Notificações ativadas com sucesso!');
    } else {
      showToast('Permissão de notificação negada no navegador.');
    }
  };

  const handleDownloadICS = (reminder) => {
    const card = getCard(reminder.cardId);
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(reminder.dayOfMonth).padStart(2, '0');
    const dtStart = `${year}${month}${day}T090000`;

    const icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Gestor Faturas Familia//PT-BR',
      'BEGIN:VEVENT',
      `SUMMARY:Fatura ${card.name} - ${reminder.note}`,
      `DESCRIPTION:Baixar PDF da fatura do cartão ${card.name} e fazer triagem dos gastos da família.`,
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
    showToast(`Evento mensal para ${card.name} baixado! Abra para salvar na agenda.`);
  };

  const handleAddReminder = (e) => {
    e.preventDefault();
    if (!newReminderNote.trim()) {
      showToast('Escreva uma descrição para o lembrete.');
      return;
    }
    setReminders((prev) => [
      ...prev,
      {
        id: `r-${Date.now()}`,
        cardId: newReminderCard,
        dayOfMonth: Number(newReminderDay) || 1,
        note: newReminderNote.trim(),
        active: true,
        doneThisMonth: false,
      },
    ]);
    setNewReminderNote('');
    showToast('Lembrete mensal cadastrado!');
  };

  // Copiar formatado para Google Sheets (TSV)
  const handleCopyForSheets = () => {
    if (filteredTransactions.length === 0) {
      showToast('Nenhum lançamento no filtro atual para copiar.');
      return;
    }

    const rows = filteredTransactions.map((t) => {
      const cardName = getCard(t.cardId).name;
      const payerName = getPayer(t.payerId).name;
      const parcelaStr = t.isInstallment ? `${t.installmentCurrent}/${t.installmentTotal}` : 'À vista';
      const valStr = t.amount.toFixed(2).replace('.', ',');
      return [t.month, t.date, cardName, t.cleanName, parcelaStr, t.category, payerName, valStr, t.originalDesc].join('\t');
    });

    navigator.clipboard.writeText(rows.join('\n')).then(() => {
      showToast(`${rows.length} linhas copiadas! Cole direto no Google Sheets.`);
    });
  };

  // Exportar TODOS os dados da base (CSV completo ou Backup JSON)
  const handleExportAllCSV = () => {
    const header = ['Mes_Fatura', 'Data', 'Cartao', 'Estabelecimento', 'Parcela', 'Categoria', 'Quem_Paga', 'Valor', 'Descricao_Original', 'Status'].join(';');
    const rows = transactions.map((t) => {
      const cardName = getCard(t.cardId).name;
      const payerName = getPayer(t.payerId).name;
      const parcelaStr = t.isInstallment ? `${t.installmentCurrent}/${t.installmentTotal}` : 'À vista';
      const valStr = t.amount.toFixed(2).replace('.', ',');
      const statusStr = t.status === 'reviewed' ? 'Revisado' : 'Pendente';
      return [t.month, t.date, cardName, t.cleanName, parcelaStr, t.category, payerName, valStr, t.originalDesc, statusStr].join(';');
    });

    const blob = new Blob(['\uFEFF' + [header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `faturas_familia_completo_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setShowExportModal(false);
    showToast(`Base completa exportada (${transactions.length} lançamentos em CSV)!`);
  };

  const handleExportAllJSON = () => {
    const payload = {
      exportadoEm: new Date().toISOString(),
      cartoes: cards,
      pagadores: payers,
      regras,
      lembretes: reminders,
      lancamentos: transactions,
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

  // ==========================================================================
  // RENDERIZAÇÃO
  // ==========================================================================

  const missingCount = installmentAudit.filter((a) => a.isMissing).length;
  const pendingRemindersCount = reminders.filter((r) => r.active && !r.doneThisMonth).length;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-24 font-sans">
      {/* TOAST FLUTUANTE */}
      {toastMessage && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-md bg-slate-800 text-white px-4 py-3 rounded-2xl shadow-lg flex items-center gap-3 text-sm font-medium animate-fade-in">
          <Sparkles className="w-4 h-4 text-slate-300 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* CABEÇALHO SUPERIOR COMPACTO */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-2">
          <div>
            <h1 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-slate-700" />
              Faturas da Família
            </h1>
            <p className="text-[11px] text-slate-500">4 Cartões • 4 Pagadores • Parcelas</p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowExportModal(true)}
              className="bg-white hover:bg-slate-50 active:scale-95 transition text-slate-700 border border-slate-300 text-xs font-semibold px-3 py-2 rounded-xl flex items-center gap-1.5"
              title="Exportar toda a base de dados"
            >
              <Download className="w-3.5 h-3.5 text-slate-600" />
              <span>Exportar Tudo</span>
            </button>

            <button
              onClick={() => setShowImportModal(true)}
              className="bg-slate-900 hover:bg-slate-800 active:scale-95 transition text-white text-xs font-semibold px-3 py-2 rounded-xl flex items-center gap-1.5 shadow-xs"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Importar</span>
            </button>
          </div>
        </div>

        {/* LINHA DO TEMPO CONTÍNUA DE MESES (PÍLULAS CONECTADAS) */}
        <div className="bg-slate-50/90 border-t border-slate-200/80 px-4 pt-2.5 pb-2">
          <div className="max-w-3xl mx-auto space-y-2.5">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1 shrink-0">
                Linha do Tempo:
              </span>
              <div className="inline-flex items-center bg-slate-200/70 p-1 rounded-full">
                {availableMonths.map((m, index) => {
                  const isActive = selectedMonth === m;
                  const pendingInMonth = transactions.filter((t) => t.month === m && t.status === 'pending').length;
                  return (
                    <React.Fragment key={m}>
                      <button
                        onClick={() => setSelectedMonth(m)}
                        className={`px-3.5 py-1 rounded-full text-xs font-semibold transition flex items-center gap-1.5 shrink-0 ${
                          isActive
                            ? 'bg-slate-900 text-white shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <span>{formatMonthLabel(m)}</span>
                        {pendingInMonth > 0 && (
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              isActive ? 'bg-amber-300' : 'bg-slate-400'
                            }`}
                            title={`${pendingInMonth} pendente(s)`}
                          />
                        )}
                      </button>
                      {index < availableMonths.length - 1 && (
                        <span className="w-2 h-[1px] bg-slate-300 mx-0.5 shrink-0" />
                      )}
                    </React.Fragment>
                  );
                })}
                <button
                  onClick={() => setSelectedMonth('all')}
                  className={`ml-1 px-3 py-1 rounded-full text-xs font-semibold transition shrink-0 ${
                    selectedMonth === 'all'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Todos
                </button>
              </div>
            </div>

            {/* FILTROS SECUNDÁRIOS: CARTÃO E QUEM PAGA */}
            <div className="grid grid-cols-2 gap-2">
              <select
                value={filterCard}
                onChange={(e) => setFilterCard(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-400"
              >
                <option value="all">Cartão: Todos (4)</option>
                {cards.map((c) => (
                  <option key={c.id} value={c.id}>
                    Cartão: {c.name}
                  </option>
                ))}
              </select>

              <select
                value={filterPayer}
                onChange={(e) => setFilterPayer(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-400"
              >
                <option value="all">Pagador: Todos (4)</option>
                {payers.map((p) => (
                  <option key={p.id} value={p.id}>
                    Pagador: {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </header>

      {/* CONTEÚDO PRINCIPAL */}
      <main className="max-w-3xl mx-auto px-4 pt-4 space-y-5">
        {/* ====================================================================
            ABA 1: TRIAGEM RÁPIDA (CLASSIFICAR QUEM PAGA, NOME E PARCELA)
           ==================================================================== */}
        {activeTab === 'triagem' && (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-800">
                  Triagem de Gastos ({pendingTransactions.length} pendentes)
                </h2>
                <p className="text-xs text-slate-500">
                  Defina quem paga e o nome limpo. O sistema memoriza para os próximos meses.
                </p>
              </div>
            </div>

            {pendingTransactions.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3 shadow-xs">
                <div className="w-12 h-12 bg-slate-100 text-slate-700 rounded-full flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-slate-800">
                  Tudo revisado{selectedMonth !== 'all' ? ` em ${formatMonthLabel(selectedMonth)}` : ''}!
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
            ) : (
              <div className="space-y-4">
                {pendingTransactions.map((tx) => (
                  <TriageCard
                    key={tx.id}
                    tx={tx}
                    card={getCard(tx.cardId)}
                    payers={payers}
                    onApprove={handleApproveTransaction}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {/* ====================================================================
            ABA 2: EXTRATO, DIVISÃO POR PESSOA & RESUMO POR CATEGORIA
           ==================================================================== */}
        {activeTab === 'extrato' && (
          <section className="space-y-4">
            {/* Card de Totais + Separação Parceladas / À vista */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Total Filtrado</span>
                  <div className="text-2xl font-extrabold text-slate-900">{formatBRL(summaryStats.total)}</div>
                </div>
                <button
                  onClick={handleCopyForSheets}
                  className="bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold px-3 py-2 rounded-xl flex items-center gap-1.5"
                >
                  <Copy className="w-3.5 h-3.5" />
                  Copiar p/ Sheets
                </button>
              </div>

              {/* Barra de proporção Parceladas vs À Vista */}
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  onClick={() =>
                    setFilterInstallmentType(filterInstallmentType === 'installment' ? 'all' : 'installment')
                  }
                  className={`p-3 rounded-xl border text-left transition ${
                    filterInstallmentType === 'installment'
                      ? 'bg-slate-100 border-slate-500 ring-1 ring-slate-500'
                      : 'bg-slate-50/70 border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                    <span className="font-semibold flex items-center gap-1 text-slate-700">
                      <Layers className="w-3.5 h-3.5 text-slate-500" />
                      Parceladas
                    </span>
                    <span className="text-[10px] bg-slate-200/80 text-slate-700 px-1.5 py-0.5 rounded font-semibold">
                      {summaryStats.total > 0
                        ? Math.round((summaryStats.totalInstallment / summaryStats.total) * 100)
                        : 0}
                      %
                    </span>
                  </div>
                  <div className="text-sm font-bold text-slate-900">{formatBRL(summaryStats.totalInstallment)}</div>
                </button>

                <button
                  onClick={() => setFilterInstallmentType(filterInstallmentType === 'single' ? 'all' : 'single')}
                  className={`p-3 rounded-xl border text-left transition ${
                    filterInstallmentType === 'single'
                      ? 'bg-slate-100 border-slate-500 ring-1 ring-slate-500'
                      : 'bg-slate-50/70 border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                    <span className="font-semibold text-slate-700">À Vista</span>
                    <span className="text-[10px] bg-slate-200/80 text-slate-700 px-1.5 py-0.5 rounded font-semibold">
                      {summaryStats.total > 0 ? Math.round((summaryStats.totalSingle / summaryStats.total) * 100) : 0}%
                    </span>
                  </div>
                  <div className="text-sm font-bold text-slate-900">{formatBRL(summaryStats.totalSingle)}</div>
                </button>
              </div>

              {/* Quanto cada pessoa deve pagar */}
              <div className="border-t border-slate-100 pt-3">
                <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" />
                  Acerto por Pessoa (Quem Paga)
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {payers.map((p) => {
                    const val = summaryStats.byPayer[p.id] || 0;
                    const isSelected = filterPayer === p.id;
                    return (
                      <button
                        key={p.id}
                        onClick={() => setFilterPayer(isSelected ? 'all' : p.id)}
                        className={`p-2.5 rounded-xl border text-left transition ${
                          isSelected ? 'ring-1 ring-slate-700 bg-slate-50 border-slate-400' : 'bg-white border-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className={`w-2 h-2 rounded-full ${p.dot}`} />
                          <span className="text-[11px] font-semibold text-slate-700 truncate">{p.name}</span>
                        </div>
                        <div className="text-sm font-extrabold text-slate-900">{formatBRL(val)}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* RESUMO POR CATEGORIA */}
              <div className="border-t border-slate-100 pt-3">
                <div className="flex items-center justify-between mb-2.5">
                  <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                    <PieChart className="w-3.5 h-3.5" />
                    Resumo por Categoria
                  </h3>
                  {filterCategory !== 'all' && (
                    <button
                      onClick={() => setFilterCategory('all')}
                      className="text-[11px] text-slate-600 underline font-medium"
                    >
                      Mostrar todas
                    </button>
                  )}
                </div>

                {summaryStats.sortedCategories.length === 0 ? (
                  <p className="text-xs text-slate-400">Sem gastos registrados neste filtro.</p>
                ) : (
                  <div className="space-y-2.5">
                    {summaryStats.sortedCategories.map(([cat, val]) => {
                      const pct = summaryStats.total > 0 ? Math.round((val / summaryStats.total) * 100) : 0;
                      const isCatSelected = filterCategory === cat;
                      return (
                        <button
                          key={cat}
                          onClick={() => setFilterCategory(isCatSelected ? 'all' : cat)}
                          className={`w-full text-left p-2 rounded-xl transition ${
                            isCatSelected ? 'bg-slate-100 ring-1 ring-slate-300' : 'hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center justify-between text-xs mb-1">
                            <span className="font-semibold text-slate-800">{cat}</span>
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] text-slate-400">{pct}%</span>
                              <span className="font-bold text-slate-900">{formatBRL(val)}</span>
                            </div>
                          </div>
                          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-slate-600 rounded-full transition-all duration-300"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Lista de Lançamentos */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-xs font-bold uppercase text-slate-500">
                  Lançamentos ({filteredTransactions.length})
                </h3>
                {(filterCard !== 'all' ||
                  filterPayer !== 'all' ||
                  filterCategory !== 'all' ||
                  filterInstallmentType !== 'all') && (
                  <button
                    onClick={() => {
                      setFilterCard('all');
                      setFilterPayer('all');
                      setFilterCategory('all');
                      setFilterInstallmentType('all');
                    }}
                    className="text-xs text-slate-700 underline font-semibold"
                  >
                    Limpar filtros
                  </button>
                )}
              </div>

              {filteredTransactions.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center text-xs text-slate-500">
                  Nenhum lançamento encontrado para os filtros selecionados.
                </div>
              ) : (
                filteredTransactions.map((tx) => {
                  const card = getCard(tx.cardId);
                  const payer = getPayer(tx.payerId);
                  return (
                    <div
                      key={tx.id}
                      onClick={() => setEditingTx(tx)}
                      className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-2xs active:bg-slate-50 cursor-pointer flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap mb-1">
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${card.badge}`}>
                            {card.name}
                          </span>
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${payer.badge}`}>
                            {payer.name}
                          </span>
                          {tx.isInstallment ? (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                              Parc. {tx.installmentCurrent}/{tx.installmentTotal}
                            </span>
                          ) : (
                            <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-50 text-slate-500">
                              À vista
                            </span>
                          )}
                        </div>
                        <div className="font-bold text-sm text-slate-900 truncate">{tx.cleanName}</div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {tx.date} • {tx.category} • <span className="font-mono">{tx.originalDesc}</span>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="font-extrabold text-sm text-slate-900">{formatBRL(tx.amount)}</div>
                        <span className="text-[10px] text-slate-500 font-medium inline-flex items-center gap-0.5">
                          <Edit3 className="w-2.5 h-2.5" /> Editar
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        )}

        {/* ====================================================================
            ABA 3: CONFERÊNCIA DE PARCELAS & MESES FUTUROS
           ==================================================================== */}
        {activeTab === 'parcelas' && (
          <section className="space-y-5">
            {/* BLOCO A: AUDITORIA / CONFERÊNCIA DAS PARCELAS EM ABERTO */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-slate-700" />
                    Conferência de Parcelas
                  </h2>
                  <p className="text-xs text-slate-500">
                    Verifica se todas as parcelas ativas de <strong>{formatMonthLabel(getPrevMonth(selectedMonth))}</strong> entraram em{' '}
                    <strong>{formatMonthLabel(selectedMonth)}</strong>.
                  </p>
                </div>
                {missingCount > 0 ? (
                  <span className="bg-amber-100/80 text-amber-900 border border-amber-200 text-xs font-bold px-2.5 py-1 rounded-full shrink-0">
                    {missingCount} pendente
                  </span>
                ) : (
                  <span className="bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold px-2.5 py-1 rounded-full shrink-0">
                    100% Conferido
                  </span>
                )}
              </div>

              {installmentAudit.length === 0 ? (
                <p className="text-xs text-slate-500 bg-slate-50 p-3 rounded-xl">
                  Não havia compras parceladas em aberto no mês anterior ({formatMonthLabel(getPrevMonth(selectedMonth))}).
                </p>
              ) : (
                <div className="space-y-2.5">
                  {installmentAudit.map(({ prevTx, expectedParcel, isMissing }, idx) => {
                    const card = getCard(prevTx.cardId);
                    const payer = getPayer(prevTx.payerId);
                    return (
                      <div
                        key={idx}
                        className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                          isMissing ? 'bg-amber-50/40 border-amber-300/80' : 'bg-slate-50/60 border-slate-200'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 mb-1">
                            {isMissing ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-amber-800 text-white px-2 py-0.5 rounded">
                                <AlertTriangle className="w-3 h-3" /> NÃO IDENTIFICADA ({expectedParcel})
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-slate-700 text-white px-2 py-0.5 rounded">
                                <Check className="w-3 h-3" /> CONFERIDA ({expectedParcel})
                              </span>
                            )}
                            <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${card.badge}`}>
                              {card.name}
                            </span>
                          </div>
                          <div className="font-bold text-sm text-slate-900">{prevTx.cleanName}</div>
                          <div className="text-xs text-slate-600">
                            Pagador: <strong>{payer.name}</strong> • Valor esperado: <strong>{formatBRL(prevTx.amount)}</strong>
                          </div>
                          {isMissing && (
                            <p className="text-[11px] text-amber-900/80 mt-1">
                              Verifique se a fatura do {card.name} já foi importada ou se veio com outro nome.
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* BLOCO B: PROJEÇÃO DE MESES FUTUROS (PARCELADAS COMPROMETIDAS) */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-4">
              <div>
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-slate-700" />
                  Meses Futuros (Parcelas Comprometidas)
                </h2>
                <p className="text-xs text-slate-500">
                  Projeção automática das parcelas já assumidas para os próximos 6 meses.
                </p>
              </div>

              <div className="space-y-3">
                {futureProjection.map((proj) => (
                  <div key={proj.month} className="border border-slate-200 rounded-xl p-3.5 bg-slate-50/40 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="bg-slate-800 text-white text-xs font-bold px-2.5 py-1 rounded-lg">
                          {proj.label}
                        </span>
                        <span className="text-xs text-slate-500">{proj.items.length} parcela(s) ativa(s)</span>
                      </div>
                      <span className="text-base font-extrabold text-slate-900">{formatBRL(proj.total)}</span>
                    </div>

                    {/* Divisão por pagador naquele mês futuro */}
                    {proj.total > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {payers.map((p) => {
                          const pVal = proj.byPayer[p.id] || 0;
                          if (pVal === 0) return null;
                          return (
                            <span
                              key={p.id}
                              className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${p.badge}`}
                            >
                              {p.name}: {formatBRL(pVal)}
                            </span>
                          );
                        })}
                      </div>
                    )}

                    {/* Lista resumida dos itens futuros */}
                    {proj.items.length > 0 && (
                      <div className="border-t border-slate-200/80 pt-2 space-y-1">
                        {proj.items.map((item, idx) => (
                          <div key={idx} className="flex items-center justify-between text-xs text-slate-600">
                            <span className="truncate pr-2">
                              • <strong>{item.cleanName}</strong> ({item.projectedParcel}/{item.installmentTotal}) —{' '}
                              <span className="text-slate-400">{getCard(item.cardId).name}</span>
                            </span>
                            <span className="font-semibold text-slate-800 shrink-0">{formatBRL(item.amount)}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ====================================================================
            ABA 4: LEMBRETES MENSAIS & REGRAS SALVAS
           ==================================================================== */}
        {activeTab === 'lembretes' && (
          <section className="space-y-5">
            {/* LEMBRETES DE FECHAMENTO DE FATURA */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <Bell className="w-5 h-5 text-slate-700" />
                    Lembretes Mensais de Fatura
                  </h2>
                  <p className="text-xs text-slate-500">
                    Alertas mensais para baixar o PDF de cada um dos 4 cartões e fazer a triagem.
                  </p>
                </div>
                <button
                  onClick={handleRequestBrowserNotification}
                  className="bg-slate-100 text-slate-800 border border-slate-300 text-xs font-semibold px-3 py-2 rounded-xl shrink-0"
                >
                  Ativar Push
                </button>
              </div>

              {/* Lista de lembretes ativos */}
              <div className="space-y-2.5">
                {reminders.map((rem) => {
                  const card = getCard(rem.cardId);
                  return (
                    <div
                      key={rem.id}
                      className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                        rem.doneThisMonth ? 'bg-slate-50 border-slate-200 opacity-70' : 'bg-white border-slate-300'
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <button
                          onClick={() =>
                            setReminders((prev) =>
                              prev.map((r) => (r.id === rem.id ? { ...r, doneThisMonth: !r.doneThisMonth } : r))
                            )
                          }
                          className={`mt-0.5 w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition ${
                            rem.doneThisMonth
                              ? 'bg-slate-800 border-slate-800 text-white'
                              : 'border-slate-300 bg-white'
                          }`}
                        >
                          {rem.doneThisMonth && <Check className="w-4 h-4" />}
                        </button>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 mb-0.5">
                            <span className="text-xs font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded">
                              Todo dia {rem.dayOfMonth}
                            </span>
                            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${card.badge}`}>
                              {card.name}
                            </span>
                          </div>
                          <div className={`text-sm font-semibold ${rem.doneThisMonth ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                            {rem.note}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => handleDownloadICS(rem)}
                          title="Adicionar à Agenda do Celular (.ics)"
                          className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg border border-slate-200 text-xs flex items-center gap-1"
                        >
                          <Calendar className="w-4 h-4 text-slate-700" />
                          <span className="hidden sm:inline">Agenda</span>
                        </button>
                        <button
                          onClick={() => setReminders((prev) => prev.filter((r) => r.id !== rem.id))}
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
              <form onSubmit={handleAddReminder} className="border-t border-slate-100 pt-3 space-y-2.5">
                <div className="text-xs font-bold text-slate-700">Cadastrar Novo Lembrete Mensal</div>
                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={newReminderCard}
                    onChange={(e) => setNewReminderCard(e.target.value)}
                    className="col-span-2 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold"
                  >
                    {cards.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <div className="flex items-center bg-slate-50 border border-slate-300 rounded-xl px-2.5">
                    <span className="text-xs text-slate-400 mr-1">Dia</span>
                    <input
                      type="number"
                      min="1"
                      max="31"
                      value={newReminderDay}
                      onChange={(e) => setNewReminderDay(e.target.value)}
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
                    className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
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

            {/* REGRAS DE RENOMEAÇÃO APRENDIDAS */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Dicionário Automático ({Object.keys(rules).length} regras)</h3>
                <p className="text-xs text-slate-500">
                  Sempre que uma fatura contiver estas palavras, o nome, categoria e pagador são preenchidos sozinhos.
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
                    <button
                      onClick={() => {
                        const copy = { ...rules };
                        delete copy[key];
                        setRules(copy);
                        showToast(`Regra "${key}" removida.`);
                      }}
                      className="text-slate-400 hover:text-rose-600 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>

      {/* ======================================================================
          NAVEGAÇÃO INFERIOR MOBILE-FIRST (4 ABAS - TONS NEUTROS)
         ====================================================================== */}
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

      {/* ======================================================================
          MODAL DE EXPORTAÇÃO COMPLETA DE TODOS OS DADOS
         ====================================================================== */}
      {showExportModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-2xl p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Exportar Todos os Dados</h3>
              <button onClick={() => setShowExportModal(false)} className="p-1.5 bg-slate-100 rounded-full">
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Baixe todo o histórico cadastrado ({transactions.length} lançamentos de todos os meses e cartões) para guardar ou abrir no Google Sheets / Excel.
            </p>

            <div className="space-y-2.5">
              <button
                onClick={handleExportAllCSV}
                className="w-full p-3.5 rounded-xl border border-slate-300 bg-slate-900 text-white hover:bg-slate-800 transition flex items-center justify-between"
              >
                <div className="flex items-center gap-3 text-left">
                  <FileSpreadsheet className="w-5 h-5 text-slate-300 shrink-0" />
                  <div>
                    <div className="text-xs font-bold">Planilha Completa (.CSV)</div>
                    <div className="text-[11px] text-slate-300">Todos os meses, cartões, pagadores e parcelas</div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </button>

              <button
                onClick={handleExportAllJSON}
                className="w-full p-3.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 transition flex items-center justify-between"
              >
                <div className="flex items-center gap-3 text-left">
                  <Download className="w-5 h-5 text-slate-600 shrink-0" />
                  <div>
                    <div className="text-xs font-bold">Backup Completo do Sistema (.JSON)</div>
                    <div className="text-[11px] text-slate-500">Inclui lançamentos + regras aprendidas + lembretes</div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================================
          MODAL DE IMPORTAÇÃO DE CSV (GERADO PELO SCRIPT PYTHON)
         ====================================================================== */}
      {showImportModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full max-w-lg rounded-t-3xl sm:rounded-2xl p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Importar CSV da Fatura</h3>
              <button onClick={() => setShowImportModal(false)} className="p-1.5 bg-slate-100 rounded-full">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Qual Cartão?</label>
                <select
                  value={importCardId}
                  onChange={(e) => setImportCardId(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold"
                >
                  {cards.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Mês da Fatura</label>
                <input
                  type="month"
                  value={importMonth}
                  onChange={(e) => setImportMonth(e.target.value)}
                  className="w-full border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">
                Cole as linhas do CSV (Data;Descrição;Valor)
              </label>
              <textarea
                rows={5}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                placeholder={'15/11;CLINICA ODONTO 04/06;180,00\n18/11;PAG*POSTO IPIRANGA;150,00'}
                className="w-full border border-slate-300 rounded-xl p-3 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <p className="text-[11px] text-slate-400 mt-1">
                Dica: O sistema detecta parcelas automaticamente (ex: 04/06) e aplica suas regras já salvas.
              </p>
            </div>

            <div className="flex gap-2 pt-1">
              <button
                onClick={() => setShowImportModal(false)}
                className="flex-1 py-3 rounded-xl border border-slate-300 text-xs font-bold text-slate-700"
              >
                Cancelar
              </button>
              <button
                onClick={handleProcessCSV}
                className="flex-1 py-3 rounded-xl bg-slate-900 text-white text-xs font-bold shadow-xs"
              >
                Processar Fatura
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================================
          MODAL DE EDIÇÃO RÁPIDA DE LANÇAMENTO JÁ REVISADO
         ====================================================================== */}
      {editingTx && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full max-w-lg rounded-t-3xl sm:rounded-2xl p-5 space-y-4 shadow-2xl">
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
            />
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// SUBCOMPONENTE: CARTÃO DE TRIAGEM MOBILE-FIRST
// ============================================================================

function TriageCard({ tx, card, payers, onApprove, isModal = false }) {
  const [cleanName, setCleanName] = useState(tx.cleanName);
  const [payerId, setPayerId] = useState(tx.payerId);
  const [category, setCategory] = useState(tx.category);
  const [isInstallment, setIsInstallment] = useState(tx.isInstallment);
  const [instCurr, setInstCurr] = useState(tx.installmentCurrent || 1);
  const [instTotal, setInstTotal] = useState(tx.installmentTotal || 2);
  const [saveRule, setSaveRule] = useState(true);

  return (
    <div className={`${isModal ? '' : 'bg-white border border-slate-200 rounded-2xl p-4 shadow-sm'} space-y-3.5`}>
      {/* Cabeçalho do gasto */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5 mb-1">
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${card.badge}`}>{card.name}</span>
            <span className="text-xs text-slate-400">{tx.date}</span>
          </div>
          <div className="text-[11px] font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded inline-block">
            Original: {tx.originalDesc}
          </div>
        </div>
        <div className="text-lg font-extrabold text-slate-900">{formatBRL(tx.amount)}</div>
      </div>

      {/* Campo Nome Limpo */}
      <div>
        <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Nome Limpo (para o Sheets)</label>
        <input
          type="text"
          value={cleanName}
          onChange={(e) => setCleanName(e.target.value)}
          className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />
      </div>

      {/* Seletor de Quem Paga (Botões grandes fáceis de tocar) */}
      <div>
        <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1.5">Quem deve pagar?</label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {payers.map((p) => {
            const selected = payerId === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setPayerId(p.id)}
                className={`py-2.5 px-2 rounded-xl border text-xs font-bold transition text-center ${
                  selected
                    ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {p.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Parcelada vs À Vista */}
      <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 flex items-center justify-between gap-2 flex-wrap">
        <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={isInstallment}
            onChange={(e) => setIsInstallment(e.target.checked)}
            className="w-4 h-4 rounded text-indigo-600"
          />
          Compra Parcelada?
        </label>

        {isInstallment && (
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-500">Parcela</span>
            <input
              type="number"
              min="1"
              max="48"
              value={instCurr}
              onChange={(e) => setInstCurr(Number(e.target.value))}
              className="w-12 border border-slate-300 rounded-lg px-1.5 py-1 text-center font-bold bg-white"
            />
            <span className="text-slate-500">de</span>
            <input
              type="number"
              min="2"
              max="48"
              value={instTotal}
              onChange={(e) => setInstTotal(Number(e.target.value))}
              className="w-12 border border-slate-300 rounded-lg px-1.5 py-1 text-center font-bold bg-white"
            />
          </div>
        )}
      </div>

      {/* Categorias em Pílulas */}
      <div>
        <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1.5">Categoria</label>
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                category === cat
                  ? 'bg-slate-800 text-white border-slate-800'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Rodapé de confirmação */}
      <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-3">
        <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
          <input
            type="checkbox"
            checked={saveRule}
            onChange={(e) => setSaveRule(e.target.checked)}
            className="w-4 h-4 rounded text-slate-800"
          />
          Memorizar regra
        </label>

        <button
          type="button"
          onClick={() =>
            onApprove(
              tx,
              {
                cleanName: cleanName.trim() || tx.cleanName,
                payerId,
                category,
                isInstallment,
                installmentCurrent: isInstallment ? instCurr : 1,
                installmentTotal: isInstallment ? instTotal : 1,
              },
              saveRule
            )
          }
          className="bg-slate-900 hover:bg-slate-800 active:scale-95 transition text-white text-xs font-bold px-5 py-3 rounded-xl flex items-center gap-1.5 shadow-xs"
        >
          <Check className="w-4 h-4" />
          Confirmar
        </button>
      </div>
    </div>
  );
}