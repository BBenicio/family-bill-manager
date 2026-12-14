import * as XLSX from 'xlsx';

export interface ExcelExtractResult {
  cashTsv: string;
  installmentTsv: string;
  matchedSheets: string[];
  availableSheets: string[];
}

const normalizeSheetName = (name: string): string =>
  name
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');

const formatExcelDate = (date: Date): string => {
  // Compensate SheetJS cellDates 1ms floating-point rounding near midnight
  const fixed = new Date(date.getTime() + 60_000);
  const day = String(fixed.getDate()).padStart(2, '0');
  const month = String(fixed.getMonth() + 1).padStart(2, '0');
  const year = fixed.getFullYear();
  return `${day}/${month}/${year}`;
};

const formatExcelCell = (value: unknown): string => {
  if (value === null || value === undefined) return '';
  if (value instanceof Date) {
    return isNaN(value.getTime()) ? '' : formatExcelDate(value);
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? String(value) : '';
  }
  return String(value).replace(/[\t\r\n]+/g, ' ').trim();
};

const sheetToTsv = (sheet: XLSX.WorkSheet, expectedColumns: number): string => {
  const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: '',
    raw: true,
  });

  const lines: string[] = [];
  for (const row of rows) {
    if (!Array.isArray(row)) continue;
    const cells = Array.from({ length: expectedColumns }, (_, idx) => formatExcelCell(row[idx]));
    const hasContent = cells.some((c) => c.length > 0);
    if (!hasContent) continue;
    lines.push(cells.join('\t'));
  }

  return lines.join('\n');
};

const findSheetName = (sheetNames: string[], candidates: string[]): string | undefined =>
  sheetNames.find((name) => {
    const normalized = normalizeSheetName(name);
    return candidates.includes(normalized) || candidates.includes(normalized.replace(/\s+/g, ''));
  });

/**
 * Lê um arquivo Excel (.xlsx/.xls) com duas abas separadas ("A vista" e "Parceladas")
 * e converte o conteúdo para os dois blocos TSV compatíveis com `parseMonthlyTSV`.
 */
export const extractExcelSheetsToTsv = (buffer: ArrayBuffer): ExcelExtractResult => {
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
  const availableSheets = workbook.SheetNames;

  const cashSheetName = findSheetName(availableSheets, ['a vista', 'avista']);
  const installmentSheetName = findSheetName(availableSheets, ['parceladas', 'parcelada']);

  const matchedSheets: string[] = [];
  let cashTsv = '';
  let installmentTsv = '';

  if (cashSheetName && workbook.Sheets[cashSheetName]) {
    cashTsv = sheetToTsv(workbook.Sheets[cashSheetName], 6);
    matchedSheets.push(cashSheetName);
  }

  if (installmentSheetName && workbook.Sheets[installmentSheetName]) {
    installmentTsv = sheetToTsv(workbook.Sheets[installmentSheetName], 9);
    matchedSheets.push(installmentSheetName);
  }

  return {
    cashTsv,
    installmentTsv,
    matchedSheets,
    availableSheets,
  };
};
