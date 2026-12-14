import React, { useState } from 'react';
import { CreditCard, Plus, RotateCcw, Trash2, Users, X } from 'lucide-react';
import { CARD_COLOR_OPTIONS, PAYER_COLOR_OPTIONS } from '../data/defaults';
import type { Card, Payer } from '../types/finance';

interface SettingsModalProps {
  cards: Card[];
  setCards: React.Dispatch<React.SetStateAction<Card[]>>;
  payers: Payer[];
  setPayers: React.Dispatch<React.SetStateAction<Payer[]>>;
  onResetAll: () => void;
  onClearAll: () => void;
  onClose: () => void;
  showToast: (msg: string) => void;
}

export function SettingsModal({
  cards,
  setCards,
  payers,
  setPayers,
  onResetAll,
  onClearAll,
  onClose,
  showToast,
}: SettingsModalProps) {
  const [newCardName, setNewCardName] = useState('');
  const [newCardClosing, setNewCardClosing] = useState(5);
  const [newCardDue, setNewCardDue] = useState(12);
  const [newCardBadge, setNewCardBadge] = useState(CARD_COLOR_OPTIONS[1].badge);

  const [newPayerName, setNewPayerName] = useState('');
  const [newPayerStyleIdx, setNewPayerStyleIdx] = useState(0);

  const handleAddCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCardName.trim()) return;
    setCards((prev) => [
      ...prev,
      {
        id: `c-${Date.now()}`,
        name: newCardName.trim(),
        closingDay: Number(newCardClosing) || 1,
        dueDay: Number(newCardDue) || 10,
        badge: newCardBadge,
      },
    ]);
    setNewCardName('');
    showToast('Cartão adicionado!');
  };

  const handleAddPayer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPayerName.trim()) return;
    const style = PAYER_COLOR_OPTIONS[newPayerStyleIdx] || PAYER_COLOR_OPTIONS[0];
    setPayers((prev) => [
      ...prev,
      {
        id: `p-${Date.now()}`,
        name: newPayerName.trim(),
        dot: style.dot,
        badge: style.badge,
      },
    ]);
    setNewPayerName('');
    showToast('Pagador adicionado!');
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="bg-white w-full max-w-lg rounded-t-3xl sm:rounded-2xl p-5 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900">Configurações</h3>
          <button onClick={onClose} className="p-1.5 bg-slate-100 rounded-full">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Cartões */}
        <div className="space-y-2.5">
          <h4 className="text-xs font-bold uppercase text-slate-500 flex items-center gap-1.5">
            <CreditCard className="w-4 h-4" /> Cartões ({cards.length})
          </h4>
          <div className="space-y-2">
            {cards.map((card) => (
              <div key={card.id} className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 space-y-2">
                <div className="flex items-center gap-2">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded border shrink-0 ${card.badge}`}>
                    {card.name || 'Cartão'}
                  </span>
                  <input
                    type="text"
                    value={card.name}
                    onChange={(e) =>
                      setCards((prev) => prev.map((c) => (c.id === card.id ? { ...c, name: e.target.value } : c)))
                    }
                    className="flex-1 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold min-w-0"
                  />
                  {cards.length > 1 && (
                    <button
                      onClick={() => setCards((prev) => prev.filter((c) => c.id !== card.id))}
                      className="p-1.5 text-slate-400 hover:text-rose-600 shrink-0"
                      title="Remover cartão"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    {CARD_COLOR_OPTIONS.map((opt) => {
                      const active = card.badge === opt.badge;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          title={opt.label}
                          onClick={() =>
                            setCards((prev) =>
                              prev.map((c) => (c.id === card.id ? { ...c, badge: opt.badge } : c))
                            )
                          }
                          className={`w-4 h-4 rounded-full ${opt.swatch} transition ${
                            active ? 'ring-2 ring-offset-1 ring-slate-900 scale-110' : 'opacity-70 hover:opacity-100'
                          }`}
                        />
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-1 text-[11px] text-slate-500">
                    <span>Fech.</span>
                    <input
                      type="number"
                      min="1"
                      max="31"
                      value={card.closingDay}
                      onChange={(e) =>
                        setCards((prev) =>
                          prev.map((c) => (c.id === card.id ? { ...c, closingDay: Number(e.target.value) } : c))
                        )
                      }
                      className="w-10 bg-white border border-slate-200 rounded-lg px-1 py-0.5 text-center font-bold"
                    />
                    <span>Venc.</span>
                    <input
                      type="number"
                      min="1"
                      max="31"
                      value={card.dueDay}
                      onChange={(e) =>
                        setCards((prev) =>
                          prev.map((c) => (c.id === card.id ? { ...c, dueDay: Number(e.target.value) } : c))
                        )
                      }
                      className="w-10 bg-white border border-slate-200 rounded-lg px-1 py-0.5 text-center font-bold"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddCard} className="space-y-2 bg-slate-50/70 border border-dashed border-slate-300 rounded-xl p-2.5">
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Novo cartão (ex: Nu Bru)"
                value={newCardName}
                onChange={(e) => setNewCardName(e.target.value)}
                className="flex-1 bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs"
              />
              <input
                type="number"
                min="1"
                max="31"
                value={newCardClosing}
                onChange={(e) => setNewCardClosing(Number(e.target.value))}
                title="Dia fechamento"
                className="w-11 bg-white border border-slate-300 rounded-xl px-1 py-2 text-xs text-center"
              />
              <input
                type="number"
                min="1"
                max="31"
                value={newCardDue}
                onChange={(e) => setNewCardDue(Number(e.target.value))}
                title="Dia vencimento"
                className="w-11 bg-white border border-slate-300 rounded-xl px-1 py-2 text-xs text-center"
              />
              <button type="submit" className="bg-slate-900 text-white px-3 rounded-xl text-xs font-bold">
                <Plus className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-slate-500 mr-1">Cor:</span>
              {CARD_COLOR_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  title={opt.label}
                  onClick={() => setNewCardBadge(opt.badge)}
                  className={`w-4 h-4 rounded-full ${opt.swatch} transition ${
                    newCardBadge === opt.badge ? 'ring-2 ring-offset-1 ring-slate-900 scale-110' : 'opacity-70'
                  }`}
                />
              ))}
            </div>
          </form>
        </div>

        {/* Pagadores */}
        <div className="space-y-2.5 border-t border-slate-100 pt-4">
          <h4 className="text-xs font-bold uppercase text-slate-500 flex items-center gap-1.5">
            <Users className="w-4 h-4" /> Pagadores ({payers.length})
          </h4>
          <div className="space-y-2">
            {payers.map((payer) => (
              <div key={payer.id} className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 space-y-2">
                <div className="flex items-center gap-2">
                  <span className={`w-3 h-3 rounded-full shrink-0 ${payer.dot}`} />
                  <input
                    type="text"
                    value={payer.name}
                    onChange={(e) =>
                      setPayers((prev) => prev.map((p) => (p.id === payer.id ? { ...p, name: e.target.value } : p)))
                    }
                    className="flex-1 bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-semibold min-w-0"
                  />
                  {payers.length > 1 && (
                    <button
                      onClick={() => setPayers((prev) => prev.filter((p) => p.id !== payer.id))}
                      className="p-1 text-slate-400 hover:text-rose-600"
                      title="Remover pagador"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  {PAYER_COLOR_OPTIONS.map((opt) => {
                    const active = payer.dot === opt.dot;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        title={opt.label}
                        onClick={() =>
                          setPayers((prev) =>
                            prev.map((p) =>
                              p.id === payer.id ? { ...p, dot: opt.dot, badge: opt.badge } : p
                            )
                          )
                        }
                        className={`w-4 h-4 rounded-full ${opt.dot} transition ${
                          active ? 'ring-2 ring-offset-1 ring-slate-900 scale-110' : 'opacity-70 hover:opacity-100'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddPayer} className="space-y-2 bg-slate-50/70 border border-dashed border-slate-300 rounded-xl p-2.5">
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Novo pagador (ex: Pai)"
                value={newPayerName}
                onChange={(e) => setNewPayerName(e.target.value)}
                className="flex-1 bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="bg-slate-900 text-white px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1"
              >
                <Plus className="w-4 h-4" /> Adicionar
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-slate-500 mr-1">Cor:</span>
              {PAYER_COLOR_OPTIONS.map((opt, idx) => (
                <button
                  key={opt.id}
                  type="button"
                  title={opt.label}
                  onClick={() => setNewPayerStyleIdx(idx)}
                  className={`w-4 h-4 rounded-full ${opt.dot} transition ${
                    newPayerStyleIdx === idx ? 'ring-2 ring-offset-1 ring-slate-900 scale-110' : 'opacity-70'
                  }`}
                />
              ))}
            </div>
          </form>
        </div>

        {/* Gerenciamento local */}
        <div className="border-t border-slate-100 pt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onClearAll}
            className="flex-1 py-2.5 px-3 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" /> Limpar Lançamentos
          </button>
          <button
            type="button"
            onClick={onResetAll}
            className="flex-1 py-2.5 px-3 rounded-xl border border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-50 flex items-center justify-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Zerar Tudo
          </button>
        </div>
      </div>
    </div>
  );
}
