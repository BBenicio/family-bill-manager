import * as XLSX from 'xlsx';
import { describe, expect, it } from 'vitest';
import { CARD_BADGE_PALETTE, PAYER_STYLE_PALETTE } from '../data/defaults';
import type { Card, CategoryRule, Payer } from '../types/finance';
import { extractExcelSheetsToTsv } from './excelImport';
import { parseMonthlyTSV } from './financeUtils';

const TEST_CARDS: Card[] = [
  { id: 'c1', name: 'Nu Bru', closingDay: 27, dueDay: 3, badge: CARD_BADGE_PALETTE[0] },
];

const TEST_PAYERS: Payer[] = [
  { id: 'p1', name: 'Noiz', ...PAYER_STYLE_PALETTE[0] },
];

const TEST_RULES: Record<string, CategoryRule> = {};

const buildWorkbookBuffer = (sheets: Array<{ name: string; rows: unknown[][] }>): ArrayBuffer => {
  const wb = XLSX.utils.book_new();
  for (const sheet of sheets) {
    const ws = XLSX.utils.aoa_to_sheet(sheet.rows);
    XLSX.utils.book_append_sheet(wb, ws, sheet.name);
  }
  const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
  return out;
};

describe('extractExcelSheetsToTsv', () => {
  it('lê abas "A vista" e "Parceladas" com datas e números e integra com parseMonthlyTSV', () => {
    const buffer = buildWorkbookBuffer([
      {
        name: 'A vista',
        rows: [
          ['Data da Compra', 'Descrição', 'Valor', 'Quem Paga', 'Cartão', 'Próximo Vencimento'],
          [new Date(2026, 8, 24), 'Mercadolivre*Altesepe', 33.0, 'Noiz', 'Nu Bru', new Date(2026, 10, 3)],
          ['', '', '', '', '', ''],
        ],
      },
      {
        name: 'Parceladas',
        rows: [
          [
            'Data da Compra',
            'Primeiro Pagamento',
            'Descrição',
            'Valor',
            'Total Parcelas',
            'Parcela Atual',
            'Quem Paga',
            'Cartão',
            'Próximo Vencimento',
          ],
          [
            new Date(2026, 8, 24),
            new Date(2026, 8, 3),
            'Cea Nis 799 Ecpc',
            49.99,
            3,
            3,
            'Noiz',
            'Nu Bru',
            new Date(2026, 10, 3),
          ],
        ],
      },
    ]);

    const extracted = extractExcelSheetsToTsv(buffer);
    expect(extracted.matchedSheets).toEqual(['A vista', 'Parceladas']);

    const combined = [extracted.cashTsv, extracted.installmentTsv].filter(Boolean).join('\n');
    const parsed = parseMonthlyTSV(combined, TEST_CARDS, TEST_PAYERS, TEST_RULES);

    expect(parsed.skippedLines).toBe(0);
    expect(parsed.transactions).toHaveLength(2);
    expect(parsed.transactions[0].date).toBe('24/09/2026');
    expect(parsed.transactions[0].dueDate).toBe('03/11/2026');
    expect(parsed.transactions[0].amount).toBe(33);
    expect(parsed.transactions[0].isInstallment).toBe(false);

    expect(parsed.transactions[1].isInstallment).toBe(true);
    expect(parsed.transactions[1].installmentCurrent).toBe(3);
    expect(parsed.transactions[1].installmentTotal).toBe(3);
    expect(parsed.transactions[1].amount).toBe(49.99);
  });

  it('reconhece variações de acento/caixa e ignora colunas extras', () => {
    const buffer = buildWorkbookBuffer([
      {
        name: 'À Vista',
        rows: [['24/09/2026', 'Padaria', 15.5, 'Noiz', 'Nu Bru', '03/11/2026', 'obs ignorada']],
      },
    ]);

    const extracted = extractExcelSheetsToTsv(buffer);
    expect(extracted.matchedSheets).toEqual(['À Vista']);
    expect(extracted.cashTsv).toBe('24/09/2026\tPadaria\t15.5\tNoiz\tNu Bru\t03/11/2026');
    expect(extracted.installmentTsv).toBe('');
  });

  it('retorna matchedSheets vazio e lista abas disponíveis quando não encontra as abas esperadas', () => {
    const buffer = buildWorkbookBuffer([
      {
        name: 'Planilha1',
        rows: [['teste']],
      },
    ]);

    const extracted = extractExcelSheetsToTsv(buffer);
    expect(extracted.matchedSheets).toEqual([]);
    expect(extracted.availableSheets).toEqual(['Planilha1']);
  });
});
