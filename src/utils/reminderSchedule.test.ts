import { describe, expect, it } from 'vitest';
import type { Reminder } from '../types/finance';
import { getReminderNotificationId, getUpcomingReminderDates } from './reminderSchedule';

const baseReminder: Reminder = {
  id: 'rem-1',
  cardId: 'card-nubank',
  dayOfMonth: 10,
  note: 'Baixar fatura Nubank',
  active: true,
  lastDoneMonth: null,
};

describe('getUpcomingReminderDates', () => {
  it('agenda para o próprio dia quando ainda não passou das 09:00', () => {
    const now = new Date(2026, 4, 10, 8, 30, 0); // 10/05/2026 08:30
    const dates = getUpcomingReminderDates(baseReminder, now, 3);

    expect(dates).toHaveLength(3);
    expect(dates[0].getFullYear()).toBe(2026);
    expect(dates[0].getMonth()).toBe(4);
    expect(dates[0].getDate()).toBe(10);
    expect(dates[0].getHours()).toBe(9);
  });

  it('pula para o próximo mês quando já passou das 09:00 no dia do lembrete', () => {
    const now = new Date(2026, 4, 10, 9, 5, 0); // 10/05/2026 09:05
    const dates = getUpcomingReminderDates(baseReminder, now, 2);

    expect(dates[0].getMonth()).toBe(5); // Junho
    expect(dates[0].getDate()).toBe(10);
    expect(dates[1].getMonth()).toBe(6); // Julho
  });

  it('pula o mês atual quando lastDoneMonth já está concluído', () => {
    const now = new Date(2026, 4, 5, 8, 0, 0); // 05/05/2026
    const doneReminder: Reminder = { ...baseReminder, lastDoneMonth: '2026-05' };
    const dates = getUpcomingReminderDates(doneReminder, now, 2);

    expect(dates[0].getMonth()).toBe(5); // Junho
    expect(dates[0].getDate()).toBe(10);
  });

  it('ajusta dia 31 para o último dia de fevereiro (comum e bissexto) e meses de 30 dias', () => {
    const rem31: Reminder = { ...baseReminder, dayOfMonth: 31 };
    const now = new Date(2024, 0, 31, 10, 0, 0); // 31/01/2024 10:00 (2024 é bissexto)
    const dates = getUpcomingReminderDates(rem31, now, 3);

    expect(dates[0].getMonth()).toBe(1); // Fev 2024
    expect(dates[0].getDate()).toBe(29);
    expect(dates[1].getMonth()).toBe(2); // Mar 2024
    expect(dates[1].getDate()).toBe(31);
    expect(dates[2].getMonth()).toBe(3); // Abr 2024
    expect(dates[2].getDate()).toBe(30);
  });

  it('retorna lista vazia para lembrete inativo', () => {
    const inactive: Reminder = { ...baseReminder, active: false };
    expect(getUpcomingReminderDates(inactive, new Date(2026, 4, 1, 8, 0, 0))).toEqual([]);
  });
});

describe('getReminderNotificationId', () => {
  it('gera IDs inteiros positivos distintos por lembrete e offset', () => {
    const a0 = getReminderNotificationId('rem-1', 0);
    const a1 = getReminderNotificationId('rem-1', 1);
    const b0 = getReminderNotificationId('rem-2', 0);

    expect(Number.isInteger(a0)).toBe(true);
    expect(a0).toBeGreaterThanOrEqual(1000);
    expect(a0).not.toBe(a1);
    expect(a0).not.toBe(b0);
  });
});
