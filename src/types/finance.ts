export interface Card {
  id: string;
  name: string;
  closingDay: number;
  dueDay: number;
  badge: string;
}

export interface Payer {
  id: string;
  name: string;
  dot: string;
  badge: string;
}

export interface CategoryRuleSplit {
  payerId: string;
  ratio: number;
}

export interface CategoryRule {
  cleanName: string;
  category: string;
  defaultPayer: string;
  defaultSplits?: CategoryRuleSplit[];
}

export interface TransactionSplit {
  payerId: string;
  amount: number;
}

export interface Transaction {
  id: string;
  month: string; // YYYY-MM
  date: string; // DD/MM/YYYY ou DD/MM
  firstPaymentDate?: string;
  dueDate?: string;
  cardId: string;
  originalDesc: string;
  cleanName: string;
  amount: number;
  category: string;
  payerId: string;
  splits?: TransactionSplit[];
  isInstallment: boolean;
  installmentCurrent: number;
  installmentTotal: number;
  status: 'pending' | 'reviewed';
}

export interface Reminder {
  id: string;
  cardId: string;
  dayOfMonth: number;
  note: string;
  active: boolean;
  lastDoneMonth: string | null; // YYYY-MM
}

export interface AppBackup {
  version: number;
  exportedAt: string;
  cards: Card[];
  payers: Payer[];
  rules: Record<string, CategoryRule>;
  reminders: Reminder[];
  transactions: Transaction[];
}

export interface TsvParseResult {
  transactions: Transaction[];
  newCards: Card[];
  newPayers: Payer[];
  skippedLines: number;
}
