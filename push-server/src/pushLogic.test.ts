import { describe, expect, it } from 'vitest';
import { getDueRemindersForDate, type SyncedReminder } from './pushLogic.js';

describe('pushLogic - getDueRemindersForDate', () => {
  const sample: SyncedReminder[] = [
    { id: '1', cardName: 'Nu Bru', dayOfMonth: 27, note: 'Fechou', active: true, lastDoneMonth: null },
    { id: '2', cardName: 'Itaú', dayOfMonth: 27, note: 'Já feito', active: true, lastDoneMonth: '2026-11' },
    { id: '3', cardName: 'XP', dayOfMonth: 27, note: 'Inativo', active: false, lastDoneMonth: null },
    { id: '4', cardName: 'Inter', dayOfMonth: 31, note: 'Dia 31', active: true, lastDoneMonth: null },
  ];

  it('filtra apenas lembretes ativos e pendentes do dia', () => {
    const nov27 = new Date(2026, 10, 27, 9, 0, 0);
    const due = getDueRemindersForDate(sample, nov27);
    expect(due.map((r) => r.id)).toEqual(['1']);
  });

  it('dispara lembrete do dia 31 no dia 28 de fevereiro em ano não bissexto', () => {
    const feb28 = new Date(2026, 1, 28, 9, 0, 0);
    const due = getDueRemindersForDate(sample, feb28);
    expect(due.map((r) => r.id)).toEqual(['4']);
  });
});
