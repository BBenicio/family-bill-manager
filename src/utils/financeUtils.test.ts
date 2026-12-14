import { describe, expect, it } from 'vitest';
import { CARD_BADGE_PALETTE, PAYER_STYLE_PALETTE } from '../data/defaults';
import type { Card, CategoryRule, Payer, Reminder, Transaction } from '../types/finance';
import {
  calculateEqualSplits,
  computeFutureProjection,
  computeInstallmentAudit,
  getDueReminders,
  getTransactionAmountForPayer,
  getTransactionSplits,
  parseBackupJSON,
  parseMonthlyTSV,
} from './financeUtils';

const TEST_CARDS: Card[] = [
  { id: 'c1', name: 'Nu Bru', closingDay: 27, dueDay: 3, badge: CARD_BADGE_PALETTE[0] },
  { id: 'c2', name: 'Itaú Platinum', closingDay: 12, dueDay: 20, badge: CARD_BADGE_PALETTE[1] },
  { id: 'c3', name: 'XP Visa Infinite', closingDay: 18, dueDay: 25, badge: CARD_BADGE_PALETTE[2] },
  { id: 'c4', name: 'Inter Black', closingDay: 24, dueDay: 1, badge: CARD_BADGE_PALETTE[3] },
];

const TEST_PAYERS: Payer[] = [
  { id: 'p1', name: 'Noiz', ...PAYER_STYLE_PALETTE[0] },
  { id: 'p2', name: 'Mãe', ...PAYER_STYLE_PALETTE[1] },
  { id: 'p3', name: 'Irmão', ...PAYER_STYLE_PALETTE[2] },
  { id: 'p4', name: 'Sogra', ...PAYER_STYLE_PALETTE[3] },
];

const TEST_RULES: Record<string, CategoryRule> = {
  IFOOD: { cleanName: 'iFood', category: 'Alimentação', defaultPayer: 'p1' },
};

const TEST_TRANSACTIONS: Transaction[] = [
  {
    id: 't1',
    month: '2026-10',
    date: '05/10/2026',
    cardId: 'c1',
    originalDesc: 'MAGALU *LOJA 04/10',
    cleanName: 'Magazine Luiza',
    amount: 249.9,
    category: 'Compras',
    payerId: 'p4',
    isInstallment: true,
    installmentCurrent: 4,
    installmentTotal: 10,
    status: 'reviewed',
  },
  {
    id: 't3',
    month: '2026-10',
    date: '15/10/2026',
    cardId: 'c3',
    originalDesc: 'CLINICA ODONTO 03/06',
    cleanName: 'Dentista',
    amount: 180.0,
    category: 'Saúde',
    payerId: 'p3',
    isInstallment: true,
    installmentCurrent: 3,
    installmentTotal: 6,
    status: 'reviewed',
  },
  {
    id: 't5',
    month: '2026-11',
    date: '05/11/2026',
    cardId: 'c1',
    originalDesc: 'MAGALU *LOJA 05/10',
    cleanName: 'Magazine Luiza',
    amount: 249.9,
    category: 'Compras',
    payerId: 'p4',
    isInstallment: true,
    installmentCurrent: 5,
    installmentTotal: 10,
    status: 'reviewed',
  },
];

describe('parseMonthlyTSV', () => {
  it('importa compras à vista (6 colunas) e parceladas (9 colunas) com vínculo automático', () => {
    const tsv = [
      'Data da Compra\tDescrição\tValor\tQuem Paga\tCartão\tPróximo Vencimento',
      '24/09/2026\tMercadolivre*Altesepe\t33.00\tNoiz\tNu Bru\t03/11/2026',
      '25/09/2026\tAtelie Deborah Sales\t21.00\tNoiz\tNu Bru\t03/11/2026',
      'Data da Compra\tPrimeiro Pagamento\tDescrição\tValor\tTotal Parcelas\tParcela Atual\tQuem Paga\tCartão\tPróximo Vencimento',
      '24/09/2026\t03/09/2026\tCea Nis 799 Ecpc\t49.99\t3\t3\tNoiz\tNu Bru\t03/11/2026',
      '24/09/2026\t03/09/2026\tShopee *Napolidescarta\t12.85\t3\t3\tNoiz\tNu Bru\t03/11/2026',
    ].join('\n');

    const res = parseMonthlyTSV(tsv, TEST_CARDS, TEST_PAYERS, TEST_RULES);

    expect(res.skippedLines).toBe(0);
    expect(res.transactions).toHaveLength(4);
    expect(res.newCards).toHaveLength(0);
    expect(res.newPayers).toHaveLength(0);

    const [cash1, , inst1, inst2] = res.transactions;
    expect(cash1.month).toBe('2026-11');
    expect(cash1.amount).toBe(33.0);
    expect(cash1.isInstallment).toBe(false);
    expect(cash1.cardId).toBe('c1');
    expect(cash1.payerId).toBe('p1');

    expect(inst1.isInstallment).toBe(true);
    expect(inst1.installmentCurrent).toBe(3);
    expect(inst1.installmentTotal).toBe(3);
    expect(inst1.firstPaymentDate).toBe('03/09/2026');
    expect(inst1.dueDate).toBe('03/11/2026');
    expect(inst2.amount).toBe(12.85);
  });

  it('cria automaticamente cartão e pagador inéditos e aplica regras aprendidas', () => {
    const tsv = '10/10/2026\tIFOOD *RESTAURANTE\t55,90\tTio Paulo\tC6 Black\t15/11/2026';
    const res = parseMonthlyTSV(tsv, TEST_CARDS, TEST_PAYERS, TEST_RULES);

    expect(res.newCards).toHaveLength(1);
    expect(res.newCards[0].name).toBe('C6 Black');
    expect(res.newPayers).toHaveLength(1);
    expect(res.newPayers[0].name).toBe('Tio Paulo');
    expect(res.transactions[0].cleanName).toBe('iFood');
    expect(res.transactions[0].category).toBe('Alimentação');
    expect(res.transactions[0].status).toBe('reviewed');
  });

  it('mantém pagador vazio sem criar "Pagador" e força triagem mesmo com regra conhecida', () => {
    const tsv = [
      '10/10/2026\tIFOOD *RESTAURANTE\t20.00\t\t\t15/11/2026',
      '11/10/2026\tCompra B\t30.00\t\t\t15/11/2026',
    ].join('\n');

    const res = parseMonthlyTSV(tsv, [], [], TEST_RULES);

    expect(res.transactions).toHaveLength(2);
    expect(res.newPayers).toHaveLength(0);
    expect(res.transactions[0].payerId).toBe('');
    expect(res.transactions[0].cleanName).toBe('iFood');
    expect(res.transactions[0].status).toBe('pending');
    expect(res.transactions[1].payerId).toBe('');
    expect(res.transactions[1].status).toBe('pending');
    expect(res.newCards).toHaveLength(1);
    expect(res.newCards[0].name).toBe('Cartão');
  });
});

describe('computeInstallmentAudit & computeFutureProjection', () => {
  it('identifica parcela faltante do mês anterior na fatura atual', () => {
    const audit = computeInstallmentAudit(TEST_TRANSACTIONS, '2026-11');
    const missing = audit.filter((a) => a.isMissing);
    expect(missing).toHaveLength(1);
    expect(missing[0].prevTx.cleanName).toBe('Dentista');
    expect(missing[0].expectedParcel).toBe('4/6');
  });

  it('projeta parcelas futuras separadas por pagador', () => {
    const projection = computeFutureProjection(TEST_TRANSACTIONS, '2026-11', TEST_PAYERS);
    expect(projection).toHaveLength(6);
    expect(projection[0].month).toBe('2026-12');
    expect(projection[0].total).toBeGreaterThan(0);
    expect(projection[0].byPayer['p4']).toBe(249.9);
  });
});

describe('getDueReminders', () => {
  const reminders: Reminder[] = [
    { id: 'r1', cardId: 'c1', dayOfMonth: 15, note: 'Hoje', active: true, lastDoneMonth: null },
    { id: 'r2', cardId: 'c2', dayOfMonth: 10, note: 'Atrasado', active: true, lastDoneMonth: '2026-10' },
    { id: 'r3', cardId: 'c3', dayOfMonth: 10, note: 'Já feito', active: true, lastDoneMonth: '2026-11' },
    { id: 'r4', cardId: 'c4', dayOfMonth: 31, note: 'Fim do mês', active: true, lastDoneMonth: null },
  ];

  it('separa lembretes de hoje, atrasados e ignora os já concluídos no mês', () => {
    const now = new Date(2026, 10, 15, 10, 0, 0); // 15/11/2026
    const { dueToday, overdue } = getDueReminders(reminders, now);

    expect(dueToday.map((r) => r.id)).toEqual(['r1']);
    expect(overdue.map((r) => r.id)).toEqual(['r2']);
  });

  it('ajusta dia 31 para o último dia de fevereiro', () => {
    const feb28 = new Date(2026, 1, 28, 9, 0, 0); // 28/02/2026
    const { dueToday } = getDueReminders([reminders[3]], feb28);
    expect(dueToday).toHaveLength(1);
  });
});

describe('parseBackupJSON', () => {
  it('converte backup antigo com doneThisMonth para lastDoneMonth', () => {
    const raw = JSON.stringify({
      cartoes: TEST_CARDS,
      pagadores: TEST_PAYERS,
      regras: TEST_RULES,
      lembretes: [{ id: 'r1', cardId: 'c1', dayOfMonth: 4, note: 'Teste', active: true, doneThisMonth: true }],
      lancamentos: TEST_TRANSACTIONS,
    });
    const parsed = parseBackupJSON(raw);
    expect(parsed).not.toBeNull();
    expect(parsed?.reminders[0].lastDoneMonth).toMatch(/^\d{4}-\d{2}$/);
  });
});

describe('divisão entre múltiplos pagadores (splits)', () => {
  it('divide igualmente com precisão de centavos', () => {
    const splits = calculateEqualSplits(100, ['p1', 'p2', 'p3']);
    expect(splits).toEqual([
      { payerId: 'p1', amount: 33.34 },
      { payerId: 'p2', amount: 33.33 },
      { payerId: 'p3', amount: 33.33 },
    ]);
    const total = splits.reduce((sum, s) => sum + s.amount, 0);
    expect(Math.round(total * 100)).toBe(10000);
  });

  it('retorna splits e valor por pagador para transações legadas e divididas', () => {
    const legacyTx: Transaction = {
      id: 't-leg',
      month: '2026-11',
      date: '10/11/2026',
      cardId: 'c1',
      originalDesc: 'MERCADO',
      cleanName: 'Mercado',
      amount: 120,
      category: 'Alimentação',
      payerId: 'p1',
      isInstallment: false,
      installmentCurrent: 1,
      installmentTotal: 1,
      status: 'reviewed',
    };
    expect(getTransactionSplits(legacyTx)).toEqual([{ payerId: 'p1', amount: 120 }]);
    expect(getTransactionAmountForPayer(legacyTx, 'p1')).toBe(120);
    expect(getTransactionAmountForPayer(legacyTx, 'p2')).toBe(0);

    const splitTx: Transaction = {
      ...legacyTx,
      id: 't-split',
      payerId: '',
      splits: [
        { payerId: 'p1', amount: 70 },
        { payerId: 'p2', amount: 50 },
      ],
    };
    expect(getTransactionSplits(splitTx)).toHaveLength(2);
    expect(getTransactionAmountForPayer(splitTx, 'all')).toBe(120);
    expect(getTransactionAmountForPayer(splitTx, 'p1')).toBe(70);
    expect(getTransactionAmountForPayer(splitTx, 'p2')).toBe(50);
  });

  it('projeta parcelas futuras divididas corretamente por pagador e com filtro', () => {
    const splitInstallment: Transaction = {
      id: 't-parc-split',
      month: '2026-11',
      date: '05/11/2026',
      cardId: 'c1',
      originalDesc: 'ELETRO 1/3',
      cleanName: 'Eletro',
      amount: 300,
      category: 'Casa',
      payerId: '',
      splits: [
        { payerId: 'p1', amount: 200 },
        { payerId: 'p2', amount: 100 },
      ],
      isInstallment: true,
      installmentCurrent: 1,
      installmentTotal: 3,
      status: 'reviewed',
    };

    const projAll = computeFutureProjection([splitInstallment], '2026-11', TEST_PAYERS);
    expect(projAll[0].total).toBe(300);
    expect(projAll[0].byPayer['p1']).toBe(200);
    expect(projAll[0].byPayer['p2']).toBe(100);
    expect(projAll[2].total).toBe(0); // Parcela 4/3 não existe

    const projP2 = computeFutureProjection([splitInstallment], '2026-11', TEST_PAYERS, 'all', 'p2');
    expect(projP2[0].total).toBe(100);
    expect(projP2[0].byPayer['p1']).toBe(0);
    expect(projP2[0].byPayer['p2']).toBe(100);
  });
});
