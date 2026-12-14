import React, { useMemo, useState } from 'react';
import { ChevronRight, Download, FileSpreadsheet, FileUp, Upload, X } from 'lucide-react';
import type { Card, CategoryRule, Payer, TsvParseResult } from '../types/finance';
import { extractExcelSheetsToTsv } from '../utils/excelImport';
import { parseMonthlyTSV } from '../utils/financeUtils';

interface ImportTsvModalProps {
  cards: Card[];
  payers: Payer[];
  rules: Record<string, CategoryRule>;
  onClose: () => void;
  onImport: (result: TsvParseResult) => void;
}

export function ImportTsvModal({ cards, payers, rules, onClose, onImport }: ImportTsvModalProps) {
  const [cashTsv, setCashTsv] = useState('');
  const [installmentTsv, setInstallmentTsv] = useState('');
  const [excelStatus, setExcelStatus] = useState<{
    type: 'success' | 'warning' | 'error';
    message: string;
  } | null>(null);

  const combinedText = [cashTsv.trim(), installmentTsv.trim()].filter(Boolean).join('\n');

  const preview = useMemo(() => {
    if (!combinedText) return null;
    return parseMonthlyTSV(combinedText, cards, payers, rules);
  }, [combinedText, cards, payers, rules]);

  const handleFileUpload = (setter: (v: string) => void) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setter(reader.result);
        setExcelStatus(null);
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buffer = await file.arrayBuffer();
      const result = extractExcelSheetsToTsv(buffer);

      if (result.matchedSheets.length === 0) {
        const foundLabel =
          result.availableSheets.length > 0 ? result.availableSheets.join(', ') : 'nenhuma';
        setExcelStatus({
          type: 'warning',
          message: `Nenhuma aba "A vista" ou "Parceladas" encontrada em ${file.name}. Abas encontradas: ${foundLabel}.`,
        });
      } else {
        setCashTsv(result.cashTsv);
        setInstallmentTsv(result.installmentTsv);
        setExcelStatus({
          type: 'success',
          message: `Planilha ${file.name} carregada (Abas: ${result.matchedSheets.join(', ')}).`,
        });
      }
    } catch {
      setExcelStatus({
        type: 'error',
        message: `Não foi possível ler o arquivo "${file.name}". Verifique se é um .xlsx ou .xls válido.`,
      });
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full max-w-lg rounded-t-3xl sm:rounded-2xl p-5 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">Importar Lançamentos Mensais</h3>
            <p className="text-[11px] text-slate-500">
              Cartão, Pagador e Mês de Vencimento são detectados automaticamente.
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 bg-slate-100 rounded-full">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Opção extra: Importar diretamente de Excel (.xlsx / .xls) */}
        <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
              <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
              Importar Planilha Excel
            </div>
            <label className="text-[11px] font-semibold text-white bg-emerald-700 hover:bg-emerald-800 px-3 py-1.5 rounded-lg cursor-pointer inline-flex items-center gap-1.5 shadow-xs">
              <FileUp className="w-3.5 h-3.5" />
              Arquivo .xlsx / .xls
              <input
                type="file"
                accept=".xlsx,.xls"
                className="hidden"
                onChange={handleExcelUpload}
              />
            </label>
          </div>
          <p className="text-[10px] text-emerald-800/80">
            Lê automaticamente as abas <strong>"A vista"</strong> (6 colunas) e <strong>"Parceladas"</strong> (9 colunas).
          </p>
          {excelStatus && (
            <div
              className={`text-[11px] font-medium px-2.5 py-1.5 rounded-lg ${
                excelStatus.type === 'success'
                  ? 'bg-emerald-100 text-emerald-900'
                  : excelStatus.type === 'warning'
                    ? 'bg-amber-100 text-amber-900'
                    : 'bg-rose-100 text-rose-900'
              }`}
            >
              {excelStatus.message}
            </div>
          )}
        </div>

        {/* Bloco 1: Compras à vista (6 colunas) */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-bold text-slate-700">Compras à Vista (6 colunas)</label>
            <label className="text-[11px] font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-lg cursor-pointer inline-flex items-center gap-1">
              <FileUp className="w-3 h-3" />
              Arquivo .tsv
              <input type="file" accept=".tsv,.txt,.csv" className="hidden" onChange={handleFileUpload(setCashTsv)} />
            </label>
          </div>
          <p className="text-[10px] text-slate-400">
            Data da Compra • Descrição • Valor • Quem Paga • Cartão • Próximo Vencimento
          </p>
          <textarea
            rows={3}
            value={cashTsv}
            onChange={(e) => setCashTsv(e.target.value)}
            placeholder={'24/09/2026\tMercadolivre*Altesepe\t33.00\tNoiz\tNu Bru\t03/11/2026'}
            className="w-full border border-slate-300 rounded-xl p-2.5 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-slate-500"
          />
        </div>

        {/* Bloco 2: Compras parceladas (9 colunas) */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-bold text-slate-700">Compras Parceladas (9 colunas)</label>
            <label className="text-[11px] font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 px-2.5 py-1 rounded-lg cursor-pointer inline-flex items-center gap-1">
              <FileUp className="w-3 h-3" />
              Arquivo .tsv
              <input
                type="file"
                accept=".tsv,.txt,.csv"
                className="hidden"
                onChange={handleFileUpload(setInstallmentTsv)}
              />
            </label>
          </div>
          <p className="text-[10px] text-slate-400">
            Data da Compra • Primeiro Pagamento • Descrição • Valor • Total Parcelas • Parcela Atual • Quem Paga • Cartão • Próximo Vencimento
          </p>
          <textarea
            rows={3}
            value={installmentTsv}
            onChange={(e) => setInstallmentTsv(e.target.value)}
            placeholder={'24/09/2026\t03/09/2026\tCea Nis 799 Ecpc\t49.99\t3\t3\tNoiz\tNu Bru\t03/11/2026'}
            className="w-full border border-slate-300 rounded-xl p-2.5 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-slate-500"
          />
        </div>

        {/* Prévia em tempo real */}
        {preview && (
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs space-y-1">
            <div className="font-bold text-slate-800">
              Prévia: {preview.transactions.length} lançamento(s) válido(s)
              {preview.skippedLines > 0 && (
                <span className="text-amber-700 font-semibold ml-1.5">
                  ({preview.skippedLines} linha(s) ignorada(s))
                </span>
              )}
            </div>
            {(preview.newCards.length > 0 || preview.newPayers.length > 0) && (
              <div className="text-[11px] text-slate-600">
                {preview.newCards.length > 0 && (
                  <div>+ Novos cartões: {preview.newCards.map((c) => c.name).join(', ')}</div>
                )}
                {preview.newPayers.length > 0 && (
                  <div>+ Novos pagadores: {preview.newPayers.map((p) => p.name).join(', ')}</div>
                )}
              </div>
            )}
          </div>
        )}

        <div className="flex gap-2 pt-1">
          <button
            onClick={onClose}
            className="flex-1 py-3 rounded-xl border border-slate-300 text-xs font-bold text-slate-700"
          >
            Cancelar
          </button>
          <button
            disabled={!preview || preview.transactions.length === 0}
            onClick={() => preview && onImport(preview)}
            className="flex-1 py-3 rounded-xl bg-slate-900 disabled:bg-slate-300 text-white text-xs font-bold shadow-xs"
          >
            Importar {preview?.transactions.length ? `(${preview.transactions.length})` : ''}
          </button>
        </div>
      </div>
    </div>
  );
}

interface ExportModalProps {
  transactionsCount: number;
  onClose: () => void;
  onExportCSV: () => void;
  onExportJSON: () => void;
  onRestoreJSON: (raw: string) => void;
}

export function ExportModal({
  transactionsCount,
  onClose,
  onExportCSV,
  onExportJSON,
  onRestoreJSON,
}: ExportModalProps) {
  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onRestoreJSON(reader.result);
      }
    };
    reader.readAsText(file, 'utf-8');
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full max-w-md rounded-t-3xl sm:rounded-2xl p-5 space-y-4 shadow-xl">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900">Exportar & Backup</h3>
          <button onClick={onClose} className="p-1.5 bg-slate-100 rounded-full">
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-slate-500">
          Baixe todo o histórico ({transactionsCount} lançamentos) ou restaure um backup anterior.
        </p>

        <div className="space-y-2.5">
          <button
            onClick={onExportCSV}
            className="w-full p-3.5 rounded-xl border border-slate-300 bg-slate-900 text-white hover:bg-slate-800 transition flex items-center justify-between"
          >
            <div className="flex items-center gap-3 text-left">
              <FileSpreadsheet className="w-5 h-5 text-slate-300 shrink-0" />
              <div>
                <div className="text-xs font-bold">Planilha Completa (.CSV)</div>
                <div className="text-[11px] text-slate-300">Todos os meses, cartões, pagadores e parcelas</div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          <button
            onClick={onExportJSON}
            className="w-full p-3.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 transition flex items-center justify-between"
          >
            <div className="flex items-center gap-3 text-left">
              <Download className="w-5 h-5 text-slate-600 shrink-0" />
              <div>
                <div className="text-xs font-bold">Backup Completo do Sistema (.JSON)</div>
                <div className="text-[11px] text-slate-500">Inclui lançamentos + regras + cartões + lembretes</div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400" />
          </button>

          <label className="w-full p-3.5 rounded-xl border border-dashed border-slate-300 bg-white hover:bg-slate-50 text-slate-800 transition flex items-center justify-between cursor-pointer">
            <div className="flex items-center gap-3 text-left">
              <Upload className="w-5 h-5 text-slate-600 shrink-0" />
              <div>
                <div className="text-xs font-bold">Restaurar Backup (.JSON)</div>
                <div className="text-[11px] text-slate-500">Importar dados salvos anteriormente</div>
              </div>
            </div>
            <input type="file" accept=".json" className="hidden" onChange={handleFile} />
          </label>
        </div>
      </div>
    </div>
  );
}
