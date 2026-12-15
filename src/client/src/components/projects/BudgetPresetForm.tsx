import React, { useRef } from 'react';
import { Sparkles } from 'lucide-react';
import { Button, DialogFooter, FormField, Input } from '../ui';
import type { BudgetFormErrors } from '../../hooks/useProjectBudgets';
import type { BudgetPreset, BudgetPresetSelection, ComputedDraftMilestone, MilestoneDraftItem } from './budgetPresets';
import { BudgetPricingFields } from './BudgetPricingFields';

interface BudgetPresetFormProps {
  isEditing: boolean;
  title: string;
  totalInput: string;
  total: number;
  currency: string;
  preset: BudgetPresetSelection;
  milestones: ComputedDraftMilestone[];
  percentageSum: number;
  errors: BudgetFormErrors;
  submitting: boolean;
  canApproveOnSave?: boolean;
  approveOnSave?: boolean;
  onApproveOnSaveChange?: (checked: boolean) => void;
  onTitleChange: (title: string) => void;
  onTotalInputChange: (value: string) => void;
  onCurrencyChange: (currency: string) => void;
  onPresetChange: (preset: BudgetPreset) => void;
  onUpdateMilestone: (index: number, patch: Partial<MilestoneDraftItem>) => void;
  onAddMilestone: () => void;
  onRemoveMilestone: (index: number) => void;
  onBalanceEqually: () => void;
  onFixLastMilestone: () => void;
  onCancelEdit: () => void;
  onSubmit: () => Promise<BudgetFormErrors | null>;
  onClose: () => void;
}

/** Formulario accesible de cotización (crear/editar) con presets, porcentajes custom y validación enfocable. */
export const BudgetPresetForm: React.FC<BudgetPresetFormProps> = ({
  isEditing,
  title,
  totalInput,
  total,
  currency,
  preset,
  milestones,
  percentageSum,
  errors,
  submitting,
  canApproveOnSave = false,
  approveOnSave = false,
  onApproveOnSaveChange,
  onTitleChange,
  onTotalInputChange,
  onCurrencyChange,
  onPresetChange,
  onUpdateMilestone,
  onAddMilestone,
  onRemoveMilestone,
  onBalanceEqually,
  onFixLastMilestone,
  onCancelEdit,
  onSubmit,
  onClose,
}) => {
  const titleInputRef = useRef<HTMLInputElement>(null);
  const totalInputRef = useRef<HTMLInputElement>(null);
  const milestoneTitleRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const milestonePctRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const resultErrors = await onSubmit();
    if (!resultErrors) return;

    if (resultErrors.title) {
      titleInputRef.current?.focus();
      return;
    }
    if (resultErrors.total) {
      totalInputRef.current?.focus();
      return;
    }
    if (resultErrors.milestones) {
      for (const m of milestones) {
        const mErr = resultErrors.milestones[m.id];
        if (mErr?.title) {
          milestoneTitleRefs.current[m.id]?.focus();
          return;
        }
        if (mErr?.percentage) {
          milestonePctRefs.current[m.id]?.focus();
          return;
        }
      }
    }
    if (resultErrors.percentageSum && milestones[0]) {
      milestonePctRefs.current[milestones[0].id]?.focus();
    }
  };

  const submitLabel = isEditing
    ? 'Actualizar cotización'
    : canApproveOnSave && approveOnSave
      ? 'Guardar y aprobar'
      : 'Guardar cotización';

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-neutral-300" aria-hidden="true" />
          <h3 className="text-xs font-semibold text-neutral-200 uppercase tracking-wider">
            {isEditing ? 'Editar cotización en borrador' : 'Nueva cotización'}
          </h3>
        </div>
        {isEditing ? (
          <button
            type="button"
            onClick={onCancelEdit}
            className="text-xs text-neutral-300 hover:text-white underline min-h-[32px] px-2 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#004BFF]"
          >
            Cancelar edición
          </button>
        ) : null}
      </div>

      <form noValidate onSubmit={handleFormSubmit} className="space-y-4">
        <FormField id="budget-title" label="Concepto de la cotización" required error={errors.title}>
          <Input
            ref={titleInputRef}
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
            placeholder="Ej: Desarrollo Web Integral"
          />
        </FormField>

        <BudgetPricingFields
          idPrefix="budget"
          totalInput={totalInput}
          total={total}
          currency={currency}
          preset={preset}
          milestones={milestones}
          percentageSum={percentageSum}
          errors={errors}
          totalInputRef={totalInputRef}
          milestoneTitleRefs={milestoneTitleRefs}
          milestonePctRefs={milestonePctRefs}
          onTotalInputChange={onTotalInputChange}
          onCurrencyChange={onCurrencyChange}
          onPresetChange={onPresetChange}
          onUpdateMilestone={onUpdateMilestone}
          onAddMilestone={onAddMilestone}
          onRemoveMilestone={onRemoveMilestone}
          onBalanceEqually={onBalanceEqually}
          onFixLastMilestone={onFixLastMilestone}
          showApproveSwitch={canApproveOnSave}
          approveImmediately={approveOnSave}
          onApproveImmediatelyChange={onApproveOnSaveChange}
          approveSwitchLabel="Aprobar al guardar (activar cobros ahora)"
          approveSwitchHint="Si lo desactivas, se guarda como borrador para enviar al cliente."
        />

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
            className="w-full xs:w-auto"
          >
            {submitLabel}
          </Button>
        </DialogFooter>
      </form>
    </div>
  );
};
