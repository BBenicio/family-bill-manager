import React from 'react';
import { CreditCard, Download, Settings, Upload } from 'lucide-react';
import type { Card, Payer, Transaction } from '../types/finance';
import { formatMonthLabel } from '../utils/financeUtils';

interface HeaderTimelineProps {
  cards: Card[];
  payers: Payer[];
  transactions: Transaction[];
  availableMonths: string[];
  selectedMonth: string;
  setSelectedMonth: (m: string) => void;
  filterCard: string;
  setFilterCard: (c: string) => void;
  filterPayer: string;
  setFilterPayer: (p: string) => void;
  onOpenSettings: () => void;
  onOpenExport: () => void;
  onOpenImport: () => void;
}

export function HeaderTimeline({
  cards,
  payers,
  transactions,
  availableMonths,
  selectedMonth,
  setSelectedMonth,
  filterCard,
  setFilterCard,
  filterPayer,
  setFilterPayer,
  onOpenSettings,
  onOpenExport,
  onOpenImport,
}: HeaderTimelineProps) {
  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
      <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-2">
        <div>
          <h1 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-slate-700" />
            Faturas da Família
          </h1>
          <p className="text-[11px] text-slate-500">
            {cards.length} Cartões • {payers.length} Pagadores • Parcelas
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={onOpenSettings}
            className="bg-white hover:bg-slate-50 active:scale-95 transition text-slate-700 border border-slate-300 p-2 rounded-xl"
            title="Configurar Cartões, Pagadores e Backup"
          >
            <Settings className="w-4 h-4 text-slate-600" />
          </button>

          <button
            onClick={onOpenExport}
            className="bg-white hover:bg-slate-50 active:scale-95 transition text-slate-700 border border-slate-300 text-xs font-semibold px-2.5 py-2 rounded-xl flex items-center gap-1.5"
            title="Exportar toda a base de dados"
          >
            <Download className="w-3.5 h-3.5 text-slate-600" />
            <span className="hidden sm:inline">Exportar</span>
          </button>

          <button
            onClick={onOpenImport}
            className="bg-slate-900 hover:bg-slate-800 active:scale-95 transition text-white text-xs font-semibold px-3 py-2 rounded-xl flex items-center gap-1.5 shadow-xs"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Importar TSV</span>
          </button>
        </div>
      </div>

      <div className="bg-slate-50/90 border-t border-slate-200/80 px-4 pt-2.5 pb-2">
        <div className="max-w-3xl mx-auto space-y-2.5">
          {availableMonths.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1 shrink-0">
                Meses:
              </span>
              <div className="inline-flex items-center bg-slate-200/70 p-1 rounded-full">
                {availableMonths.map((m, index) => {
                  const isActive = selectedMonth === m;
                  const pendingInMonth = transactions.filter((t) => t.month === m && t.status === 'pending').length;
                  return (
                    <React.Fragment key={m}>
                      <button
                        onClick={() => setSelectedMonth(m)}
                        className={`px-3.5 py-1 rounded-full text-xs font-semibold transition flex items-center gap-1.5 shrink-0 ${
                          isActive ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        <span>{formatMonthLabel(m)}</span>
                        {pendingInMonth > 0 && (
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-amber-300' : 'bg-slate-400'}`}
                            title={`${pendingInMonth} pendente(s)`}
                          />
                        )}
                      </button>
                      {index < availableMonths.length - 1 && (
                        <span className="w-2 h-[1px] bg-slate-300 mx-0.5 shrink-0" />
                      )}
                    </React.Fragment>
                  );
                })}
                <button
                  onClick={() => setSelectedMonth('all')}
                  className={`ml-1 px-3 py-1 rounded-full text-xs font-semibold transition shrink-0 ${
                    selectedMonth === 'all'
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Todos
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <select
              value={filterCard}
              onChange={(e) => setFilterCard(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-400"
            >
              <option value="all">Cartão: Todos ({cards.length})</option>
              {cards.map((c) => (
                <option key={c.id} value={c.id}>
                  Cartão: {c.name}
                </option>
              ))}
            </select>

            <select
              value={filterPayer}
              onChange={(e) => setFilterPayer(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-400"
            >
              <option value="all">Pagador: Todos ({payers.length})</option>
              {payers.map((p) => (
                <option key={p.id} value={p.id}>
                  Pagador: {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </header>
  );
}
