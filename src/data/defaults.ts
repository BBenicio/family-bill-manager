export const CARD_COLOR_OPTIONS = [
  { id: 'slate', label: 'Grafite', swatch: 'bg-slate-600', badge: 'bg-slate-100 text-slate-700 border-slate-200' },
  { id: 'purple', label: 'Roxo', swatch: 'bg-purple-600', badge: 'bg-purple-50 text-purple-800 border-purple-200' },
  { id: 'orange', label: 'Laranja', swatch: 'bg-orange-500', badge: 'bg-orange-50 text-orange-800 border-orange-200' },
  { id: 'sky', label: 'Azul', swatch: 'bg-sky-600', badge: 'bg-sky-50 text-sky-800 border-sky-200' },
  { id: 'emerald', label: 'Verde', swatch: 'bg-emerald-600', badge: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  { id: 'amber', label: 'Âmbar', swatch: 'bg-amber-500', badge: 'bg-amber-50 text-amber-800 border-amber-200' },
  { id: 'rose', label: 'Rosa', swatch: 'bg-rose-600', badge: 'bg-rose-50 text-rose-800 border-rose-200' },
  { id: 'zinc', label: 'Preto', swatch: 'bg-zinc-800', badge: 'bg-zinc-100 text-zinc-800 border-zinc-300' },
];

export const CARD_BADGE_PALETTE = CARD_COLOR_OPTIONS.map((c) => c.badge);

export const PAYER_COLOR_OPTIONS = [
  { id: 'slate', label: 'Grafite', dot: 'bg-slate-700', badge: 'bg-slate-100 text-slate-800 border-slate-300' },
  { id: 'sky', label: 'Azul', dot: 'bg-sky-700', badge: 'bg-sky-50/70 text-sky-900 border-sky-200/80' },
  { id: 'teal', label: 'Verde-água', dot: 'bg-teal-700', badge: 'bg-teal-50/70 text-teal-900 border-teal-200/80' },
  { id: 'amber', label: 'Âmbar', dot: 'bg-amber-700', badge: 'bg-amber-50/70 text-amber-900 border-amber-200/80' },
  { id: 'indigo', label: 'Índigo', dot: 'bg-indigo-700', badge: 'bg-indigo-50/70 text-indigo-900 border-indigo-200/80' },
  { id: 'rose', label: 'Rosa', dot: 'bg-rose-700', badge: 'bg-rose-50/70 text-rose-900 border-rose-200/80' },
  { id: 'emerald', label: 'Esmeralda', dot: 'bg-emerald-700', badge: 'bg-emerald-50/70 text-emerald-900 border-emerald-200/80' },
  { id: 'purple', label: 'Roxo', dot: 'bg-purple-700', badge: 'bg-purple-50/70 text-purple-900 border-purple-200/80' },
];

export const PAYER_STYLE_PALETTE = PAYER_COLOR_OPTIONS.map(({ dot, badge }) => ({ dot, badge }));

export const CATEGORIES = [
  'Mercado',
  'Alimentação',
  'Transporte',
  'Saúde',
  'Compras',
  'Assinaturas',
  'Casa & Contas',
  'Lazer',
  'Outros',
];
