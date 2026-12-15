import React, { useEffect, useRef } from 'react';
import { AlertCircle, CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { formatCurrency } from '../../lib/utils';
import { Button, FormField, Input, Select } from '../ui';
import type { BudgetPreset, BudgetPresetSelection, ComputedDraftMilestone, MilestoneDraftItem } from './budgetPresets';

const PRESET_OPTIONS: { id: BudgetPreset; label: string; description: string }[] = [
  { id: '50-50', label: '50 / 50', description: 'Anticipo + Entrega' },
  { id: '40-30-30', label: '40 / 30 / 30', description: '3 Hitos de Avance' },
  { id: '100', label: '100%', description: 'Pago Único' },
];

const CURRENCY_OPTIONS = ['USD', 'ARS', 'EUR'];

export interface BudgetPricingErrors {
  total?: string;
  percentageSum?: string;
  milestones?: Record<string, { title?: string; percentage?: string }>;
}

interface BudgetPricingFieldsProps {
  idPrefix?: string;
  totalInput: string;
  total: number;
  currency: string;
  preset: BudgetPresetSelection;
  milestones: ComputedDraftMilestone[];
  percentageSum: number;
  errors: BudgetPricingErrors;
  totalInputRef?: React.RefObject<HTMLInputElement>;
  milestoneTitleRefs?: React.MutableRefObject<Record<string, HTMLInputElement | null>>;
  milestonePctRefs?: React.MutableRefObject<Record<string, HTMLInputElement | null>>;
  onTotalInputChange: (value: string) => void;
  onCurrencyChange: (currency: string) => void;
  onPresetChange: (preset: BudgetPreset) => void;
  onUpdateMilestone: (index: number, patch: Partial<MilestoneDraftItem>) => void;
  onAddMilestone: () => void;
  onRemoveMilestone: (index: number) => void;
  onBalanceEqually: () => void;
  onFixLastMilestone: () => void;
  showApproveSwitch?: boolean;
  approveImmediately?: boolean;
  onApproveImmediatelyChange?: (checked: boolean) => void;
  approveSwitchLabel?: string;
  approveSwitchHint?: string;
}

/** Campos reutilizables y accesibles de monto, moneda, presets, hitos y aprobación inmediata. */
export const BudgetPricingFields: React.FC<BudgetPricingFieldsProps> = ({
  idPrefix = 'budget',
  totalInput,
  total,
  currency,
  preset,
  milestones,
  percentageSum,
  errors,
  totalInputRef,
  milestoneTitleRefs: externalTitleRefs,
  milestonePctRefs: externalPctRefs,
  onTotalInputChange,
  onCurrencyChange,
  onPresetChange,
  onUpdateMilestone,
  onAddMilestone,
  onRemoveMilestone,
  onBalanceEqually,
  onFixLastMilestone,
  showApproveSwitch = false,
  approveImmediately = true,
  onApproveImmediatelyChange,
  approveSwitchLabel = 'Ya aprobado (activar cobros ahora)',
  approveSwitchHint = 'Si lo desactivas, se guarda como cotización en borrador para enviar al cliente.',
}) => {
  const isPercentageValid = percentageSum === 100;
  const addMilestoneBtnRef = useRef<HTMLButtonElement>(null);
  const internalTitleRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const internalPctRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const titleRefs = externalTitleRefs ?? internalTitleRefs;
  const pctRefs = externalPctRefs ?? internalPctRefs;
  const prevCountRef = useRef(milestones.length);

  // Al agregar un hito, enfocar el input de título del nuevo hito
  useEffect(() => {
    if (milestones.length > prevCountRef.current) {
      const last = milestones[milestones.length - 1];
      if (last) {
        titleRefs.current[last.id]?.focus();
      }
    }
    prevCountRef.current = milestones.length;
  }, [milestones, titleRefs]);

  const handleRemoveWithFocus = (index: number) => {
    const prevTarget = milestones[index - 1] ?? milestones[index + 1];
    onRemoveMilestone(index);
    queueMicrotask(() => {
      if (prevTarget && titleRefs.current[prevTarget.id]) {
        titleRefs.current[prevTarget.id]?.focus();
      } else {
        addMilestoneBtnRef.current?.focus();
      }
    });
  };

  const diffTo100 = 100 - percentageSum;
  const sumStatusText = isPercentageValid
    ? 'Suma: 100% — Listo para guardar'
    : diffTo100 > 0
      ? `Suma: ${percentageSum}% — Faltan ${diffTo100}% para llegar a 100%`
      : `Suma: ${percentageSum}% — Sobran ${Math.abs(diffTo100)}% sobre 100%`;

  const canFixLast =
    milestones.length > 0 && 100 - milestones.slice(0, -1).reduce((acc, m) => acc + m.percentage, 0) >= 1;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
        <div className="sm:col-span-8">
          <FormField
            id={`${idPrefix}-amount`}
            label="Monto total (entero)"
            required
            error={errors.total}
            hint={total > 0 ? `Vista previa: ${formatCurrency(total, currency)}` : 'Sin decimales'}
          >
            <Input
              ref={totalInputRef}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              value={totalInput}
              onChange={(e) => onTotalInputChange(e.target.value)}
              placeholder="Ej: 1500"
              className="font-mono"
            />
          </FormField>
        </div>

        <div className="sm:col-span-4">
          <FormField id={`${idPrefix}-currency`} label="Moneda">
            <Select
              id={`${idPrefix}-currency`}
              value={currency}
              onChange={(e) => onCurrencyChange(e.target.value)}
              className="font-mono h-[38px]"
            >
              {CURRENCY_OPTIONS.map((curr) => (
                <option key={curr} value={curr}>
                  {curr}
                </option>
              ))}
            </Select>
          </FormField>
        </div>
      </div>

      {/* Presets Rápidos */}
      <fieldset className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <legend className="text-xs font-medium text-neutral-300">Distribución de pagos</legend>
          {preset === 'custom' ? (
            <span className="text-[11px] font-mono text-neutral-300 bg-neutral-900 border border-neutral-800 px-2 py-0.5 rounded">
              Personalizado
            </span>
          ) : null}
        </div>
        <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
          {PRESET_OPTIONS.map((option) => {
            const selected = preset === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={selected}
                onClick={() => onPresetChange(option.id)}
                className={`min-h-[44px] p-2 sm:p-3 rounded-lg border text-xs font-medium transition-all text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#004BFF] touch-manipulation ${
                  selected
                    ? 'bg-neutral-900 text-white border-[#004BFF]/70 shadow-[0_0_12px_rgba(0,75,255,0.2)]'
                    : 'bg-neutral-950 text-neutral-300 border-neutral-800 hover:border-neutral-700'
                }`}
              >
                <span className="block font-bold text-xs sm:text-sm text-neutral-100">{option.label}</span>
                <span className="text-[11px] text-neutral-400 block leading-tight">{option.description}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Hitos editables */}
      <div className="p-3 rounded-lg bg-neutral-950 border border-neutral-800 space-y-3">
        <div
          role={errors.percentageSum ? 'alert' : 'status'}
          aria-live="polite"
          aria-atomic="true"
          className="flex flex-wrap items-center justify-between gap-2 text-xs"
        >
          <span
            className={`inline-flex items-center gap-1.5 font-mono ${
              isPercentageValid ? 'text-[#BDEF00]' : 'text-rose-400 font-semibold'
            }`}
          >
            {isPercentageValid ? (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>{sumStatusText}</span>
          </span>
          <span className="text-neutral-200 font-mono font-semibold">Total: {formatCurrency(total, currency)}</span>
        </div>

        {!isPercentageValid ? (
          <div className="flex flex-wrap items-center gap-2">
            {canFixLast ? (
              <button
                type="button"
                onClick={onFixLastMilestone}
                className="min-h-[32px] px-2.5 py-1 rounded-md text-[11px] font-medium bg-neutral-900 text-neutral-200 border border-neutral-700 hover:border-neutral-500 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#004BFF]"
              >
                Ajustar último hito a 100%
              </button>
            ) : null}
            <button
              type="button"
              onClick={onBalanceEqually}
              className="min-h-[32px] px-2.5 py-1 rounded-md text-[11px] font-medium bg-neutral-900 text-neutral-200 border border-neutral-700 hover:border-neutral-500 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#004BFF]"
            >
              Repartir igual
            </button>
          </div>
        ) : null}

        <div className="space-y-2.5">
          {milestones.map((m, idx) => {
            const titleId = `${idPrefix}-milestone-title-${m.id}`;
            const pctId = `${idPrefix}-milestone-pct-${m.id}`;
            const dateId = `${idPrefix}-milestone-date-${m.id}`;
            const mErr = errors.milestones?.[m.id];

            return (
              <div
                key={m.id}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-start sm:items-center bg-neutral-900/50 p-2.5 rounded-lg border border-neutral-800"
              >
                <div className="sm:col-span-5">
                  <label htmlFor={titleId} className="block sm:sr-only text-[11px] text-neutral-400 mb-1">
                    Nombre del hito {idx + 1}
                  </label>
                  <Input
                    ref={(el) => {
                      titleRefs.current[m.id] = el;
                    }}
                    id={titleId}
                    value={m.title}
                    hasError={Boolean(mErr?.title)}
                    aria-invalid={mErr?.title ? true : undefined}
                    onChange={(e) => onUpdateMilestone(idx, { title: e.target.value })}
                    placeholder="Nombre del hito"
                    className="h-9 text-xs"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor={pctId} className="block sm:sr-only text-[11px] text-neutral-400 mb-1">
                    Porcentaje del hito {idx + 1}
                  </label>
                  <div className="flex items-center gap-1">
                    <Input
                      ref={(el) => {
                        pctRefs.current[m.id] = el;
                      }}
                      id={pctId}
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      value={m.percentageInput}
                      hasError={Boolean(mErr?.percentage)}
                      aria-invalid={mErr?.percentage ? true : undefined}
                      onChange={(e) =>
                        onUpdateMilestone(idx, {
                          percentageInput: e.target.value.replace(/[^0-9]/g, ''),
                        })
                      }
                      placeholder="%"
                      className="h-9 text-xs font-mono"
                    />
                    <span className="text-xs text-neutral-400 font-mono" aria-hidden="true">
                      %
                    </span>
                  </div>
                </div>

                <div className="sm:col-span-3">
                  <label htmlFor={dateId} className="block sm:sr-only text-[11px] text-neutral-400 mb-1">
                    Fecha estimada del hito {idx + 1} (opcional)
                  </label>
                  <Input
                    id={dateId}
                    type="date"
                    value={m.dueDate}
                    onChange={(e) => onUpdateMilestone(idx, { dueDate: e.target.value })}
                    className="h-9 text-xs font-mono"
                  />
                </div>

                <div className="sm:col-span-2 flex items-center justify-between sm:justify-end gap-1.5">
                  <span className="text-xs font-mono text-[#BDEF00] font-semibold">
                    {formatCurrency(m.amount, currency)}
                  </span>
                  {milestones.length > 1 ? (
                    <button
                      type="button"
                      onClick={() => handleRemoveWithFocus(idx)}
                      aria-label={`Quitar hito ${m.title || idx + 1}`}
                      className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-md text-neutral-400 hover:text-rose-400 hover:bg-neutral-800/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#004BFF]"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>

        <Button
          ref={addMilestoneBtnRef}
          type="button"
          variant="ghost"
          size="sm"
          touchFriendly
          onClick={onAddMilestone}
          className="text-xs text-neutral-300"
        >
          <Plus className="w-3.5 h-3.5 mr-1" aria-hidden="true" />
          Agregar hito
        </Button>
      </div>

      {showApproveSwitch ? (
        <label
          htmlFor={`${idPrefix}-approve-immediately`}
          className="flex items-start gap-3 p-3 rounded-lg border border-neutral-800 bg-neutral-900/50 cursor-pointer min-h-[44px] hover:border-neutral-700 transition-colors"
        >
          <input
            id={`${idPrefix}-approve-immediately`}
            type="checkbox"
            checked={approveImmediately}
            onChange={(e) => onApproveImmediatelyChange?.(e.target.checked)}
            className="mt-0.5 w-4 h-4 rounded border-neutral-700 bg-neutral-950 text-[#004BFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#004BFF]"
          />
          <span className="space-y-0.5">
            <span className="block text-xs font-medium text-neutral-100">{approveSwitchLabel}</span>
            <span className="block text-[11px] text-neutral-400">{approveSwitchHint}</span>
          </span>
        </label>
      ) : null}
    </div>
  );
};
