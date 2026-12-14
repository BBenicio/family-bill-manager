import type { Reminder } from '../types/finance';

export const DEFAULT_REMINDER_HOUR = 9;
export const DEFAULT_REMINDER_MINUTE = 0;

const pad2 = (n: number): string => String(n).padStart(2, '0');

export const formatYearMonth = (year: number, monthIndex0: number): string =>
  `${year}-${pad2(monthIndex0 + 1)}`;

/**
 * Gera um ID inteiro positivo determinístico (31 bits) para o Android LocalNotifications,
 * evitando colisões entre lembretes diferentes e entre os meses futuros agendados.
 */
export const getReminderNotificationId = (reminderId: string, monthOffset: number): number => {
  const key = `${reminderId}:${monthOffset}`;
  let hash = 2166136261;
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  // Garante inteiro positivo >= 1000 dentro de int32 (reservando < 1000 para testes/avulsos)
  return (Math.abs(hash) % 2_000_000_000) + 1000;
};

/**
 * Calcula as próximas `monthsAhead` datas de disparo (às 09:00 locais) para um lembrete mensal.
 * - Ajusta `dayOfMonth` para o último dia do mês quando o mês for mais curto (ex: dia 31 em fev -> 28/29).
 * - Pula o mês atual se já foi marcado como concluído (`lastDoneMonth`) ou se o horário de hoje já passou.
 */
export const getUpcomingReminderDates = (
  reminder: Reminder,
  now = new Date(),
  monthsAhead = 3
): Date[] => {
  if (!reminder.active || monthsAhead <= 0) return [];

  const results: Date[] = [];
  let year = now.getFullYear();
  let month = now.getMonth(); // 0..11

  // Limite de segurança para evitar loop infinito
  for (let i = 0; i < monthsAhead + 2 && results.length < monthsAhead; i++) {
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const effectiveDay = Math.max(1, Math.min(reminder.dayOfMonth, daysInMonth));
    const candidate = new Date(
      year,
      month,
      effectiveDay,
      DEFAULT_REMINDER_HOUR,
      DEFAULT_REMINDER_MINUTE,
      0,
      0
    );

    const ym = formatYearMonth(year, month);
    const isAlreadyDoneThisMonth = reminder.lastDoneMonth === ym;

    if (!isAlreadyDoneThisMonth && candidate.getTime() > now.getTime()) {
      results.push(candidate);
    }

    month += 1;
    if (month > 11) {
      month = 0;
      year += 1;
    }
  }

  return results;
};
