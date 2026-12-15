import React from 'react';
import { Plus, Sparkles, Trash2 } from 'lucide-react';
import { formatCurrency } from '../../lib/utils';
import { Button, DialogFooter, FormField, Input } from '../ui';
import type { BudgetPreset, ComputedDraftMilestone, MilestoneDraftItem } from './budgetPresets';

const PRESET_OPTIONS: { id: BudgetPreset; label: string; description: string }[] = [
  { id: '50-50', label: '50 / 50', description: 'Anticipo + Entrega' },
  { id: '40-30-30', label: '40/30/30', description: '3 Hitos de Avance' },
  { id: '100', label: '100%', description: 'Pago Único' },
];

const CURRENCY_OPTIONS = ['USD', 'ARS', 'EUR'];

interface BudgetPresetFormProps {
  isEditing: boolean;
  title: string;
  total: number;
  currency: string;
  preset: BudgetPreset;
  milestones: ComputedDraftMilestone[];
  percentageSum: number;
  submitting: boolean;
  onTitleChange: (title: string) => void;
  onTotalChange: (total: number) => void;
  onCurrencyChange: (currency: string) => void;
  onPresetChange: (preset: BudgetPreset) => void;
  onUpdateMilestone: (index: number, patch: Partial<MilestoneDraftItem>) => void;
  onAddMilestone: () => void;
  onRemoveMilestone: (index: number) => void;
  onCancelEdit: () => void;
  onSubmit: () => void;
  onClose: () => void;
}

/** Formulario de cotización (crear/editar) con presets, porcentajes custom, moneda y vencimientos. */
export const BudgetPresetForm: React.FC<BudgetPresetFormProps> = ({
  isEditing,
  title,
  total,
  currency,
  preset,
  milestones,
  percentageSum,
  submitting,
  onTitleChange,
  onTotalChange,
  onCurrencyChange,
  onPresetChange,
  onUpdateMilestone,
  onAddMilestone,
  onRemoveMilestone,
  onCancelEdit,
  onSubmit,
  onClose,
}) => {
  const isPercentageValid = percentageSum === 100;

  return (
    <div className="border-t border-neutral-800 pt-5">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-neutral-300" />
          <h4 className="text-xs font-semibold text-neutral-200 uppercase tracking-wider">
            {isEditing ? 'Editar Cotización en Borrador' : 'Nueva Cotización con Presets'}
          </h4>
        </div>
        {isEditing ? (
          <button
            type="button"
            onClick={onCancelEdit}
            className="text-xs text-neutral-400 hover:text-neutral-200 underline"
          >
            Cancelar edición
          </button>
        ) : null}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
        className="space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-6">
            <FormField id="budget-title" label="Concepto de la Cotización" required>
              <Input required value={title} onChange={(e) => onTitleChange(e.target.value)} />
            </FormField>
          </div>

          <div className="sm:col-span-4">
            <FormField id="budget-amount" label="Monto Total Entero" required>
              <Input
                type="number"
                required
                step="1"
                min="1"
                value={total}
                onChange={(e) => onTotalChange(Number(e.target.value))}
                className="font-mono"
              />
            </FormField>
          </div>

          <div className="sm:col-span-2">
            <FormField id="budget-currency" label="Moneda">
              <select
                id="budget-currency"
                value={currency}
                onChange={(e) => onCurrencyChange(e.target.value)}
                className="w-full h-10 rounded-md bg-neutral-900 border border-neutral-800 px-2.5 text-xs font-mono text-neutral-100 focus:outline-none focus:border-neutral-600"
              >
                {CURRENCY_OPTIONS.map((curr) => (
                  <option key={curr} value={curr}>
                    {curr}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
        </div>

        {/* Presets Rápidos */}
        <div>
          <label className="block text-xs font-medium text-neutral-300 mb-1.5">
            Distribución predefinida de hitos (o personaliza abajo)
          </label>
          <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
            {PRESET_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => onPresetChange(option.id)}
                className={`p-2 sm:p-3 rounded-lg border text-xs font-medium transition-all text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#004BFF] touch-manipulation ${
                  preset === option.id
                    ? 'bg-neutral-900 text-white border-[#004BFF]/60 shadow-[0_0_12px_rgba(0,75,255,0.2)]'
                    : 'bg-neutral-950 text-neutral-400 border-neutral-800 hover:border-neutral-700'
                }`}
              >
                <span className="block font-bold text-xs sm:text-sm text-neutral-100">{option.label}</span>
                <span className="text-[10px] sm:text-[11px] text-neutral-400 block leading-tight">
                  {option.description}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Hitos editables (título, %, vencimiento y monto calculado) */}
        <div className="p-3 rounded-lg bg-neutral-950 border border-neutral-850 space-y-2.5">
          <div className="flex items-center justify-between text-[11px] font-mono">
            <span className={isPercentageValid ? 'text-[#BDEF00]' : 'text-rose-400 font-semibold'}>
              Suma de hitos: {percentageSum}% {!isPercentageValid ? '(debe ser 100%)' : '✓'}
            </span>
            <span className="text-neutral-200 font-semibold">Total: {formatCurrency(total, currency)}</span>
          </div>

          <div className="space-y-2">
            {milestones.map((m, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center bg-neutral-900/50 p-2 rounded border border-neutral-850"
              >
                <Input
                  required
                  value={m.title}
                  onChange={(e) => onUpdateMilestone(idx, { title: e.target.value })}
                  placeholder="Nombre del hito"
                  className="sm:col-span-5 h-8 text-xs"
                />
                <div className="sm:col-span-2 flex items-center gap-1">
                  <Input
                    type="number"
                    required
                    min={1}
                    max={100}
                    step={1}
                    value={m.percentage}
                    onChange={(e) => onUpdateMilestone(idx, { percentage: Number(e.target.value) })}
                    className="h-8 text-xs font-mono"
                  />
                  <span className="text-xs text-neutral-500 font-mono">%</span>
                </div>
                <Input
                  type="date"
                  value={m.dueDate}
                  onChange={(e) => onUpdateMilestone(idx, { dueDate: e.target.value })}
                  aria-label={`Fecha límite de ${m.title}`}
                  className="sm:col-span-3 h-8 text-xs font-mono"
                />
                <div className="sm:col-span-2 flex items-center justify-between sm:justify-end gap-1.5">
                  <span className="text-xs font-mono text-[#BDEF00] font-semibold">
                    {formatCurrency(m.amount, currency)}
                  </span>
                  {milestones.length > 1 ? (
                    <button
                      type="button"
                      onClick={() => onRemoveMilestone(idx)}
                      aria-label={`Quitar hito ${m.title}`}
                      className="p-1 text-neutral-500 hover:text-rose-400 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>

          <Button type="button" variant="ghost" size="sm" onClick={onAddMilestone} className="text-xs text-neutral-300">
            <Plus className="w-3.5 h-3.5 mr-1" />
            Agregar hito
          </Button>
        </div>

        <DialogFooter className="flex-col-reverse xs:flex-row gap-2 xs:gap-0">
          <Button type="button" variant="ghost" size="sm" touchFriendly onClick={onClose} className="w-full xs:w-auto">
            Cerrar
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="sm"
            touchFriendly
            isLoading={submitting}
            disabled={!isPercentageValid}
            className="w-full xs:w-auto"
          >
            {isEditing ? 'Actualizar Cotización' : 'Guardar Cotización'}
          </Button>
        </DialogFooter>
      </form>
    </div>
  );
};
