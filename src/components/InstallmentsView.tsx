import { AlertTriangle, Check, CheckCircle2, TrendingUp } from 'lucide-react';
import type { Card, Payer } from '../types/finance';
import {
  formatBRL,
  formatMonthLabel,
  getPrevMonth,
  getTransactionSplits,
  type FutureProjectionMonth,
  type InstallmentAuditItem,
} from '../utils/financeUtils';

interface InstallmentsViewProps {
  targetMonth: string;
  installmentAudit: InstallmentAuditItem[];
  missingCount: number;
  futureProjection: FutureProjectionMonth[];
  payers: Payer[];
  getCard: (id: string) => Card;
  getPayer: (id: string) => Payer;
}

export function InstallmentsView({
  targetMonth,
  installmentAudit,
  missingCount,
  futureProjection,
  payers,
  getCard,
  getPayer,
}: InstallmentsViewProps) {
  return (
    <section className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-slate-700" />
              Conferência de Parcelas
            </h2>
            <p className="text-xs text-slate-500">
              Verifica se todas as parcelas ativas de <strong>{formatMonthLabel(getPrevMonth(targetMonth))}</strong>{' '}
              entraram em <strong>{formatMonthLabel(targetMonth)}</strong>.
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
            Não havia compras parceladas em aberto no mês anterior ({formatMonthLabel(getPrevMonth(targetMonth))}).
          </p>
        ) : (
          <div className="space-y-2.5">
            {installmentAudit.map(({ prevTx, expectedParcel, isMissing }, idx) => {
              const card = getCard(prevTx.cardId);
              const splits = getTransactionSplits(prevTx);
              const payerLabel =
                splits.length >= 2
                  ? splits.map((s) => `${getPayer(s.payerId).name} (${formatBRL(s.amount)})`).join(' + ')
                  : getPayer(prevTx.payerId).name;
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
                      Pagador: <strong>{payerLabel}</strong> • Valor esperado: <strong>{formatBRL(prevTx.amount)}</strong>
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
                  <span className="bg-slate-800 text-white text-xs font-bold px-2.5 py-1 rounded-lg">{proj.label}</span>
                  <span className="text-xs text-slate-500">{proj.items.length} parcela(s) ativa(s)</span>
                </div>
                <span className="text-base font-extrabold text-slate-900">{formatBRL(proj.total)}</span>
              </div>

              {proj.total > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {payers.map((p) => {
                    const pVal = proj.byPayer[p.id] || 0;
                    if (pVal === 0) return null;
                    return (
                      <span key={p.id} className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${p.badge}`}>
                        {p.name}: {formatBRL(pVal)}
                      </span>
                    );
                  })}
                </div>
              )}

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
  );
}
