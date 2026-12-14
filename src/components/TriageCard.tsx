import { useState } from 'react';
import { Check, Equal, Trash2, Users } from 'lucide-react';
import { CATEGORIES } from '../data/defaults';
import type { Card, Payer, Transaction, TransactionSplit } from '../types/finance';
import { calculateEqualSplits, formatBRL } from '../utils/financeUtils';

interface TriageCardProps {
  tx: Transaction;
  card: Card;
  payers: Payer[];
  onApprove: (
    tx: Transaction,
    updatedFields: Pick<
      Transaction,
      'cleanName' | 'payerId' | 'splits' | 'category' | 'isInstallment' | 'installmentCurrent' | 'installmentTotal'
    >,
    saveRule: boolean
  ) => void;
  onDelete?: (txId: string) => void;
  isModal?: boolean;
}

export function TriageCard({ tx, card, payers, onApprove, onDelete, isModal = false }: TriageCardProps) {
  const initialIsSplit = Boolean(tx.splits && tx.splits.length >= 2);
  const [cleanName, setCleanName] = useState(tx.cleanName);
  const [payerId, setPayerId] = useState(tx.payerId);
  const [isSplit, setIsSplit] = useState(initialIsSplit);
  const [splits, setSplits] = useState<TransactionSplit[]>(() =>
    initialIsSplit && tx.splits ? tx.splits : []
  );
  const [category, setCategory] = useState(tx.category);
  const [isInstallment, setIsInstallment] = useState(tx.isInstallment);
  const [instCurr, setInstCurr] = useState(tx.installmentCurrent || 1);
  const [instTotal, setInstTotal] = useState(tx.installmentTotal || 2);
  const [saveRule, setSaveRule] = useState(true);

  const hasValidSinglePayer = payers.some((p) => p.id === payerId);
  const totalCents = Math.round(tx.amount * 100);
  const splitsSumCents = splits.reduce((sum, s) => sum + Math.round((Number(s.amount) || 0) * 100), 0);
  const diffCents = totalCents - splitsSumCents;
  const hasValidSplits =
    splits.length >= 2 &&
    splits.every((s) => payers.some((p) => p.id === s.payerId) && s.amount > 0) &&
    diffCents === 0;
  const canConfirm = isSplit ? hasValidSplits : hasValidSinglePayer;

  const handleEnableSplit = () => {
    setIsSplit(true);
    if (splits.length < 2 && payers.length >= 2) {
      const initialIds =
        hasValidSinglePayer && payers.length >= 2
          ? [payerId, payers.find((p) => p.id !== payerId)!.id]
          : payers.slice(0, 2).map((p) => p.id);
      setSplits(calculateEqualSplits(tx.amount, initialIds));
    }
  };

  const handleToggleSplitPayer = (id: string) => {
    const exists = splits.some((s) => s.payerId === id);
    const nextIds = exists
      ? splits.filter((s) => s.payerId !== id).map((s) => s.payerId)
      : [...splits.map((s) => s.payerId), id];
    setSplits(calculateEqualSplits(tx.amount, nextIds));
  };

  const handleSplitAmountChange = (id: string, rawVal: string) => {
    const parsed = parseFloat(rawVal);
    const amount = Number.isFinite(parsed) && parsed >= 0 ? Math.round(parsed * 100) / 100 : 0;
    setSplits((prev) => prev.map((s) => (s.payerId === id ? { ...s, amount } : s)));
  };

  return (
    <div className={`${isModal ? '' : 'bg-white border border-slate-200 rounded-2xl p-4 shadow-sm'} space-y-3.5`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5 mb-1 flex-wrap">
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${card.badge}`}>{card.name}</span>
            <span className="text-xs text-slate-400">{tx.date}</span>
            {tx.dueDate && <span className="text-[11px] text-slate-400">• Venc. {tx.dueDate}</span>}
          </div>
          <div className="text-[11px] font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded inline-block">
            Original: {tx.originalDesc}
          </div>
        </div>
        <div className="text-lg font-extrabold text-slate-900 shrink-0">{formatBRL(tx.amount)}</div>
      </div>

      <div>
        <label className="block text-[11px] font-bold text-slate-500 uppercase mb-1">Nome Limpo (para o Sheets)</label>
        <input
          type="text"
          value={cleanName}
          onChange={(e) => setCleanName(e.target.value)}
          className="w-full border border-slate-300 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-500"
        />
      </div>

      <div>
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <label className="block text-[11px] font-bold text-slate-500 uppercase">
            Quem deve pagar?
            {!isSplit && !hasValidSinglePayer && (
              <span className="ml-1.5 text-amber-700 normal-case font-semibold">
                (defina um pagador)
              </span>
            )}
          </label>

          {payers.length >= 2 && (
            <div className="inline-flex rounded-lg bg-slate-100 p-0.5 border border-slate-200">
              <button
                type="button"
                onClick={() => setIsSplit(false)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition ${
                  !isSplit ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Único
              </button>
              <button
                type="button"
                onClick={handleEnableSplit}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition inline-flex items-center gap-1 ${
                  isSplit ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Users className="w-3 h-3" />
                Dividir
              </button>
            </div>
          )}
        </div>

        {payers.length === 0 ? (
          <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2.5">
            Nenhum pagador conhecido cadastrado. Adicione um pagador em Configurações.
          </div>
        ) : !isSplit ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {payers.map((p) => {
              const selected = payerId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPayerId(p.id)}
                  className={`py-2.5 px-2 rounded-xl border text-xs font-bold transition text-center truncate ${
                    selected
                      ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                      : !hasValidSinglePayer
                        ? 'bg-amber-50/50 text-slate-700 border-amber-300 hover:bg-amber-50'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {p.name}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[11px] font-semibold text-slate-600">
                Selecione quem participa da divisão:
              </span>
              {splits.length >= 2 && (
                <button
                  type="button"
                  onClick={() => setSplits(calculateEqualSplits(tx.amount, splits.map((s) => s.payerId)))}
                  className="text-[11px] font-bold text-slate-700 hover:text-slate-900 bg-white border border-slate-200 px-2 py-1 rounded-lg inline-flex items-center gap-1"
                >
                  <Equal className="w-3 h-3" />
                  Dividir igualmente
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {payers.map((p) => {
                const selected = splits.some((s) => s.payerId === p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleToggleSplitPayer(p.id)}
                    className={`px-3 py-1.5 rounded-lg border text-xs font-bold transition inline-flex items-center gap-1.5 ${
                      selected
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${selected ? 'bg-white' : p.dot}`} />
                    {p.name}
                  </button>
                );
              })}
            </div>

            {splits.length > 0 && (
              <div className="space-y-1.5 pt-1">
                {splits.map((split) => {
                  const payer = payers.find((p) => p.id === split.payerId);
                  if (!payer) return null;
                  return (
                    <div key={split.payerId} className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
                      <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5 truncate">
                        <span className={`w-2 h-2 rounded-full shrink-0 ${payer.dot}`} />
                        {payer.name}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <span className="text-xs text-slate-400 font-semibold">R$</span>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={split.amount}
                          onChange={(e) => handleSplitAmountChange(split.payerId, e.target.value)}
                          className="w-24 border border-slate-300 rounded-md px-2 py-1 text-right text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-500"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-200/80">
              <span className="text-slate-500">Total da compra: {formatBRL(tx.amount)}</span>
              {splits.length < 2 ? (
                <span className="font-semibold text-amber-700">Selecione pelo menos 2 pagadores</span>
              ) : diffCents === 0 && hasValidSplits ? (
                <span className="font-bold text-emerald-700">Total fechado ✓</span>
              ) : diffCents > 0 ? (
                <span className="font-bold text-amber-700">Faltam {formatBRL(diffCents / 100)}</span>
              ) : (
                <span className="font-bold text-rose-700">Excedente de {formatBRL(Math.abs(diffCents) / 100)}</span>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 flex items-center justify-between gap-2 flex-wrap">
        <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={isInstallment}
            onChange={(e) => setIsInstallment(e.target.checked)}
            className="w-4 h-4 rounded text-slate-800"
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

      <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
        <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
          <input
            type="checkbox"
            checked={saveRule}
            onChange={(e) => setSaveRule(e.target.checked)}
            className="w-4 h-4 rounded text-slate-800"
          />
          Memorizar regra
        </label>

        <div className="flex items-center gap-2">
          {onDelete && (
            <button
              type="button"
              onClick={() => onDelete(tx.id)}
              title="Excluir lançamento"
              className="p-2.5 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 transition"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            disabled={!canConfirm}
            onClick={() =>
              onApprove(
                tx,
                {
                  cleanName: cleanName.trim() || tx.cleanName,
                  payerId: isSplit ? '' : payerId,
                  splits: isSplit ? splits : undefined,
                  category,
                  isInstallment,
                  installmentCurrent: isInstallment ? instCurr : 1,
                  installmentTotal: isInstallment ? instTotal : 1,
                },
                saveRule
              )
            }
            className="bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 disabled:cursor-not-allowed active:scale-95 transition text-white text-xs font-bold px-5 py-3 rounded-xl flex items-center gap-1.5 shadow-xs"
          >
            <Check className="w-4 h-4" />
            Confirmar
          </button>
        </div>
      </div>
    </div>
  );
}
