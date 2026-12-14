import { CARD_BADGE_PALETTE, PAYER_STYLE_PALETTE } from '../data/defaults';
import type {
  AppBackup,
  Card,
  CategoryRule,
  CategoryRuleSplit,
  Payer,
  Reminder,
  Transaction,
  TransactionSplit,
  TsvParseResult,
} from '../types/finance';

export const getTransactionSplits = (tx: Transaction): TransactionSplit[] => {
  if (tx.splits && tx.splits.length > 0) {
    return tx.splits;
  }
  return tx.payerId ? [{ payerId: tx.payerId, amount: tx.amount }] : [];
};

export const getTransactionAmountForPayer = (tx: Transaction, filterPayer: string): number => {
  if (filterPayer === 'all') return tx.amount;
  return getTransactionSplits(tx)
    .filter((s) => s.payerId === filterPayer)
    .reduce((sum, s) => sum + s.amount, 0);
};

export const calculateEqualSplits = (totalAmount: number, payerIds: string[]): TransactionSplit[] => {
  if (payerIds.length === 0) return [];
  const totalCents = Math.round(totalAmount * 100);
  const count = payerIds.length;
  const baseCents = Math.floor(totalCents / count);
  const remainder = totalCents - baseCents * count;

  return payerIds.map((payerId, idx) => ({
    payerId,
    amount: (baseCents + (idx < remainder ? 1 : 0)) / 100,
  }));
};

export const applyRuleSplits = (totalAmount: number, ruleSplits: CategoryRuleSplit[]): TransactionSplit[] => {
  if (ruleSplits.length === 0) return [];
  const totalCents = Math.round(totalAmount * 100);
  const ratioSum = ruleSplits.reduce((sum, s) => sum + s.ratio, 0) || 1;
  let allocated = 0;

  return ruleSplits.map((s, idx) => {
    const cents =
      idx === ruleSplits.length - 1
        ? totalCents - allocated
        : Math.round((totalCents * s.ratio) / ratioSum);
    allocated += cents;
    return {
      payerId: s.payerId,
      amount: cents / 100,
    };
  });
};

export const formatBRL = (val: number): string =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val || 0);

export const getCurrentYearMonth = (date = new Date()): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
};

export const formatMonthLabel = (ym: string): string => {
  if (!ym || !ym.includes('-')) return ym;
  const [y, m] = ym.split('-');
  const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
  const idx = parseInt(m, 10) - 1;
  return `${months[idx] || m}/${y}`;
};

export const addMonths = (ym: string, count: number): string => {
  const [y, m] = ym.split('-').map(Number);
  const date = new Date(y, m - 1 + count, 1);
  const newY = date.getFullYear();
  const newM = String(date.getMonth() + 1).padStart(2, '0');
  return `${newY}-${newM}`;
};

export const getPrevMonth = (ym: string): string => addMonths(ym, -1);

export const detectInstallment = (desc: string): { isInstallment: boolean; current: number; total: number } => {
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

export const suggestCleanName = (raw: string): string =>
  raw
    .replace(/^(PAG\*|MP\s*\*|IFD\*|EC\s*\*|PG\s*\*)/i, '')
    .replace(/(?:PARC(?:ELA)?\s*)?\d{1,2}\s*(?:\/|DE)\s*\d{1,2}/gi, '')
    .replace(/\*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
    .replace(/(?:^|\s)\S/g, (a) => a.toUpperCase());

export const extractRuleKeyword = (originalDesc: string): string =>
  originalDesc
    .replace(/^(PAG\*|MP\s*\*|IFD\*|EC\s*\*|PG\s*\*)/i, '')
    .split(/[\s*0-9/]/)[0]
    .toUpperCase();

export const parseAmount = (raw: string): number => {
  const cleaned = raw.replace(/R\$/gi, '').replace(/\s+/g, '').trim();
  if (!cleaned) return NaN;

  const lastDot = cleaned.lastIndexOf('.');
  const lastComma = cleaned.lastIndexOf(',');

  let normalized = cleaned;
  if (lastDot !== -1 && lastComma !== -1) {
    if (lastComma > lastDot) {
      // Formato 1.234,56
      normalized = cleaned.replace(/\./g, '').replace(',', '.');
    } else {
      // Formato 1,234.56
      normalized = cleaned.replace(/,/g, '');
    }
  } else if (lastComma !== -1) {
    normalized = cleaned.replace(',', '.');
  }

  return parseFloat(normalized);
};

export const extractMonthFromDate = (dateStr: string, fallbackYm = getCurrentYearMonth()): string => {
  const trimmed = dateStr.trim();
  // DD/MM/YYYY
  const brMatch = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (brMatch) {
    const month = brMatch[2].padStart(2, '0');
    const year = brMatch[3];
    return `${year}-${month}`;
  }
  // YYYY-MM-DD
  const isoMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2].padStart(2, '0')}`;
  }
  return fallbackYm;
};

const extractDayFromDate = (dateStr: string, fallbackDay = 10): number => {
  const brMatch = dateStr.trim().match(/^(\d{1,2})\/\d{1,2}\/\d{4}$/);
  if (brMatch) return Math.min(31, Math.max(1, parseInt(brMatch[1], 10)));
  return fallbackDay;
};

/**
 * Faz o parsing dos dois formatos de TSV mensais:
 * - À vista (6 colunas): Data da Compra, Descrição, Valor, Quem Paga, Cartão, Próximo Vencimento
 * - Parcelada (9 colunas): Data da Compra, Primeiro Pagamento, Descrição, Valor, Total Parcelas, Parcela Atual, Quem Paga, Cartão, Próximo Vencimento
 */
export const parseMonthlyTSV = (
  rawText: string,
  existingCards: Card[],
  existingPayers: Payer[],
  rules: Record<string, CategoryRule>,
  fallbackMonth = getCurrentYearMonth()
): TsvParseResult => {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .filter((l) => l.trim().length > 0);

  const transactions: Transaction[] = [];
  const newCards: Card[] = [];
  const newPayers: Payer[] = [];
  let skippedLines = 0;

  const findOrCreateCard = (cardName: string, dueDate: string): Card => {
    const resolvedName = cardName.trim() || 'Cartão';
    const normalized = resolvedName.toLowerCase();
    const allCards = [...existingCards, ...newCards];
    const found = allCards.find((c) => c.name.trim().toLowerCase() === normalized);
    if (found) return found;

    const dueDay = extractDayFromDate(dueDate, 10);
    const created: Card = {
      id: `c-${Date.now()}-${newCards.length}`,
      name: resolvedName,
      dueDay,
      closingDay: dueDay > 7 ? dueDay - 7 : 25,
      badge: CARD_BADGE_PALETTE[allCards.length % CARD_BADGE_PALETTE.length],
    };
    newCards.push(created);
    return created;
  };

  const findOrCreatePayer = (payerName: string): Payer | null => {
    const trimmed = payerName.trim();
    if (!trimmed) return null;

    const normalized = trimmed.toLowerCase();
    const allPayers = [...existingPayers, ...newPayers];
    const found = allPayers.find((p) => p.name.trim().toLowerCase() === normalized);
    if (found) return found;

    const style = PAYER_STYLE_PALETTE[allPayers.length % PAYER_STYLE_PALETTE.length];
    const created: Payer = {
      id: `p-${Date.now()}-${newPayers.length}`,
      name: trimmed,
      dot: style.dot,
      badge: style.badge,
    };
    newPayers.push(created);
    return created;
  };

  lines.forEach((line, idx) => {
    const parts = line.split('\t').map((s) => s.trim().replace(/^"|"$/g, ''));

    // Ignora cabeçalho
    if (
      parts.length >= 6 &&
      /data da compra/i.test(parts[0]) &&
      (/descri/i.test(parts[1]) || /primeiro pagamento/i.test(parts[1]))
    ) {
      return;
    }

    if (parts.length !== 6 && parts.length !== 9) {
      skippedLines++;
      return;
    }

    const isInstallmentRow = parts.length === 9;
    const purchaseDate = parts[0];
    const firstPaymentDate = isInstallmentRow ? parts[1] : undefined;
    const originalDesc = isInstallmentRow ? parts[2] : parts[1];
    const rawAmount = isInstallmentRow ? parts[3] : parts[2];
    const totalParc = isInstallmentRow ? parseInt(parts[4], 10) : 1;
    const currParc = isInstallmentRow ? parseInt(parts[5], 10) : 1;
    const payerName = isInstallmentRow ? parts[6] : parts[3];
    const cardName = isInstallmentRow ? parts[7] : parts[4];
    const dueDate = isInstallmentRow ? parts[8] : parts[5];

    const amount = parseAmount(rawAmount);
    if (isNaN(amount) || !originalDesc) {
      skippedLines++;
      return;
    }

    const card = findOrCreateCard(cardName, dueDate);
    const payer = findOrCreatePayer(payerName);
    const hasKnownPayer = payer !== null;
    const month = extractMonthFromDate(dueDate, extractMonthFromDate(purchaseDate, fallbackMonth));

    const upperDesc = originalDesc.toUpperCase();
    const matchedRuleKey = Object.keys(rules).find((k) => upperDesc.includes(k));
    const matchedRule = matchedRuleKey ? rules[matchedRuleKey] : null;
    const ruleSplits =
      !payer && matchedRule?.defaultSplits && matchedRule.defaultSplits.length >= 2
        ? applyRuleSplits(amount, matchedRule.defaultSplits)
        : undefined;

    transactions.push({
      id: `tsv-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      month,
      date: purchaseDate,
      firstPaymentDate,
      dueDate,
      cardId: card.id,
      originalDesc,
      cleanName: matchedRule ? matchedRule.cleanName : suggestCleanName(originalDesc),
      amount,
      category: matchedRule ? matchedRule.category : 'Outros',
      payerId: payer ? payer.id : '',
      ...(ruleSplits ? { splits: ruleSplits } : {}),
      isInstallment: isInstallmentRow && totalParc > 1,
      installmentCurrent: isInstallmentRow ? Math.max(1, currParc || 1) : 1,
      installmentTotal: isInstallmentRow ? Math.max(1, totalParc || 1) : 1,
      status: matchedRule && (hasKnownPayer || Boolean(ruleSplits)) ? 'reviewed' : 'pending',
    });
  });

  return { transactions, newCards, newPayers, skippedLines };
};

export interface InstallmentAuditItem {
  prevTx: Transaction;
  expectedParcel: string;
  foundTx: Transaction | null;
  isMissing: boolean;
}

export const computeInstallmentAudit = (transactions: Transaction[], targetMonth: string): InstallmentAuditItem[] => {
  const prevMonth = getPrevMonth(targetMonth);
  const prevOpen = transactions.filter(
    (t) => t.month === prevMonth && t.isInstallment && t.installmentCurrent < t.installmentTotal
  );
  const currentTxs = transactions.filter((t) => t.month === targetMonth);

  return prevOpen.map((prevTx) => {
    const expectedNum = prevTx.installmentCurrent + 1;
    const found = currentTxs.find(
      (curr) =>
        curr.cardId === prevTx.cardId &&
        curr.isInstallment &&
        curr.installmentCurrent === expectedNum &&
        curr.installmentTotal === prevTx.installmentTotal &&
        (curr.cleanName.toLowerCase() === prevTx.cleanName.toLowerCase() || Math.abs(curr.amount - prevTx.amount) < 1)
    );

    return {
      prevTx,
      expectedParcel: `${expectedNum}/${prevTx.installmentTotal}`,
      foundTx: found || null,
      isMissing: !found,
    };
  });
};

export interface FutureProjectionMonth {
  month: string;
  label: string;
  items: Array<Transaction & { projectedParcel: number }>;
  total: number;
  byPayer: Record<string, number>;
}

export const computeFutureProjection = (
  transactions: Transaction[],
  baseMonth: string,
  payers: Payer[],
  filterCard = 'all',
  filterPayer = 'all'
): FutureProjectionMonth[] => {
  const baseTxs = transactions.filter((t) => {
    if (t.month !== baseMonth || !t.isInstallment) return false;
    if (filterCard !== 'all' && t.cardId !== filterCard) return false;
    if (filterPayer !== 'all' && !getTransactionSplits(t).some((s) => s.payerId === filterPayer)) return false;
    return true;
  });

  return [1, 2, 3, 4, 5, 6].map((offset) => {
    const targetYm = addMonths(baseMonth, offset);
    const items: Array<Transaction & { projectedParcel: number }> = [];
    let total = 0;
    const byPayer: Record<string, number> = {};
    payers.forEach((p) => (byPayer[p.id] = 0));

    baseTxs.forEach((tx) => {
      const projectedParcel = tx.installmentCurrent + offset;
      if (projectedParcel <= tx.installmentTotal) {
        const effectiveAmount = getTransactionAmountForPayer(tx, filterPayer);
        items.push({ ...tx, amount: effectiveAmount, projectedParcel });
        total += effectiveAmount;
        getTransactionSplits(tx).forEach((split) => {
          if (filterPayer === 'all' || split.payerId === filterPayer) {
            byPayer[split.payerId] = (byPayer[split.payerId] || 0) + split.amount;
          }
        });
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
};

export const getDaysInMonth = (year: number, monthZeroIndexed: number): number =>
  new Date(year, monthZeroIndexed + 1, 0).getDate();

export const getDueReminders = (
  reminders: Reminder[],
  now = new Date()
): { dueToday: Reminder[]; overdue: Reminder[] } => {
  const currentMonth = getCurrentYearMonth(now);
  const todayDay = now.getDate();
  const daysInMonth = getDaysInMonth(now.getFullYear(), now.getMonth());

  const dueToday: Reminder[] = [];
  const overdue: Reminder[] = [];

  for (const rem of reminders) {
    if (!rem.active || rem.lastDoneMonth === currentMonth) continue;
    const effectiveDay = Math.min(rem.dayOfMonth, daysInMonth);
    if (effectiveDay === todayDay) {
      dueToday.push(rem);
    } else if (effectiveDay < todayDay) {
      overdue.push(rem);
    }
  }

  return { dueToday, overdue };
};

export const parseBackupJSON = (raw: string): AppBackup | null => {
  try {
    const data = JSON.parse(raw);
    const cards = data.cards || data.cartoes;
    const payers = data.payers || data.pagadores;
    const rules = data.rules || data.regras;
    const remindersRaw = data.reminders || data.lembretes;
    const transactions = data.transactions || data.lancamentos;

    if (!Array.isArray(cards) || !Array.isArray(payers) || !Array.isArray(transactions)) {
      return null;
    }

    const currentMonth = getCurrentYearMonth();
    const reminders: Reminder[] = Array.isArray(remindersRaw)
      ? remindersRaw.map((r: Reminder & { doneThisMonth?: boolean }) => ({
          id: String(r.id),
          cardId: String(r.cardId),
          dayOfMonth: Number(r.dayOfMonth) || 1,
          note: String(r.note || ''),
          active: r.active !== false,
          lastDoneMonth: r.lastDoneMonth ?? (r.doneThisMonth ? currentMonth : null),
        }))
      : [];

    return {
      version: Number(data.version) || 1,
      exportedAt: String(data.exportedAt || data.exportadoEm || new Date().toISOString()),
      cards,
      payers,
      rules: rules && typeof rules === 'object' ? rules : {},
      reminders,
      transactions,
    };
  } catch {
    return null;
  }
};
