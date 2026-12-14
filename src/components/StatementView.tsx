import { Copy, Edit3, Layers, PieChart, Users } from 'lucide-react';
import type { Card, Payer, Transaction } from '../types/finance';
import { formatBRL, getTransactionAmountForPayer, getTransactionSplits } from '../utils/financeUtils';

interface StatementViewProps {
  payers: Payer[];
  filteredTransactions: Transaction[];
  summaryStats: {
    total: number;
    totalInstallment: number;
    totalSingle: number;
    byPayer: Record<string, number>;
    sortedCategories: Array<[string, number]>;
  };
  filterCard: string;
  filterPayer: string;
  setFilterPayer: (p: string) => void;
  filterCategory: string;
  setFilterCategory: (c: string) => void;
  filterInstallmentType: 'all' | 'installment' | 'single';
  setFilterInstallmentType: (t: 'all' | 'installment' | 'single') => void;
  onResetFilters: () => void;
  onCopyForSheets: () => void;
  onEditTx: (tx: Transaction) => void;
  getCard: (id: string) => Card;
  getPayer: (id: string) => Payer;
}

export function StatementView({
  payers,
  filteredTransactions,
  summaryStats,
  filterCard,
  filterPayer,
  setFilterPayer,
  filterCategory,
  setFilterCategory,
  filterInstallmentType,
  setFilterInstallmentType,
  onResetFilters,
  onCopyForSheets,
  onEditTx,
  getCard,
  getPayer,
}: StatementViewProps) {
  return (
    <section className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs space-y-4">
        <div className="flex items-start justify-between">
          <div>
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Total Filtrado</span>
            <div className="text-2xl font-extrabold text-slate-900">{formatBRL(summaryStats.total)}</div>
          </div>
          <button
            onClick={onCopyForSheets}
            className="bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold px-3 py-2 rounded-xl flex items-center gap-1.5"
          >
            <Copy className="w-3.5 h-3.5" />
            Copiar p/ Sheets
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            onClick={() => setFilterInstallmentType(filterInstallmentType === 'installment' ? 'all' : 'installment')}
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
                {summaryStats.total > 0 ? Math.round((summaryStats.totalInstallment / summaryStats.total) * 100) : 0}%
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

      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-xs font-bold uppercase text-slate-500">
            Lançamentos ({filteredTransactions.length})
          </h3>
          {(filterCard !== 'all' ||
            filterPayer !== 'all' ||
            filterCategory !== 'all' ||
            filterInstallmentType !== 'all') && (
            <button onClick={onResetFilters} className="text-xs text-slate-700 underline font-semibold">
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
            const splits = getTransactionSplits(tx);
            const isSplit = splits.length >= 2;
            const singlePayer = getPayer(splits[0]?.payerId || tx.payerId);
            const displayAmount = getTransactionAmountForPayer(tx, filterPayer);
            const isFilteredSplit = isSplit && filterPayer !== 'all';

            return (
              <div
                key={tx.id}
                onClick={() => onEditTx(tx)}
                className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-2xs active:bg-slate-50 cursor-pointer flex items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap mb-1">
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${card.badge}`}>
                      {card.name}
                    </span>
                    {isSplit ? (
                      <>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full border bg-indigo-50 text-indigo-700 border-indigo-200 inline-flex items-center gap-1">
                          <Users className="w-2.5 h-2.5" />
                          Dividido
                        </span>
                        {splits.map((s) => {
                          const sp = getPayer(s.payerId);
                          return (
                            <span
                              key={s.payerId}
                              className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${sp.badge}`}
                            >
                              {sp.name}: {formatBRL(s.amount)}
                            </span>
                          );
                        })}
                      </>
                    ) : (
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${singlePayer.badge}`}>
                        {singlePayer.name}
                      </span>
                    )}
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
                  <div className="font-extrabold text-sm text-slate-900">{formatBRL(displayAmount)}</div>
                  {isFilteredSplit && (
                    <div className="text-[10px] text-slate-400">de {formatBRL(tx.amount)}</div>
                  )}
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
  );
}
