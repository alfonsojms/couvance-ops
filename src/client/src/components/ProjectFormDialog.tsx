import React, { useState } from 'react';
import type { ClientRef, ProjectFormData } from '../lib/types';
import { useProjectForm } from '../hooks/useProjectForm';
import { Button, Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from './ui';
import { ClientFormDialog, ClientFormItem } from './ClientFormDialog';
import { ProjectBasicInfoSection } from './projects/ProjectBasicInfoSection';
import { ProjectLinksSection } from './projects/ProjectLinksSection';
import { ProjectRecurringSection } from './projects/ProjectRecurringSection';
import { BudgetPricingFields } from './projects/BudgetPricingFields';

export type { ProjectFormData };
export type ProjectClientItem = ClientRef;

export interface ProjectFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: 'create' | 'edit';
  initial?: ProjectFormData | null;
  clients: ProjectClientItem[];
  onRefreshClients?: () => Promise<void> | void;
  onSuccess?: (project: ProjectFormData) => void;
}

export const ProjectFormDialog: React.FC<ProjectFormDialogProps> = ({
  open,
  onOpenChange,
  mode,
  initial,
  clients,
  onRefreshClients,
  onSuccess,
}) => {
  const {
    values,
    setField,
    submitting,
    submit,
    selectedClient,
    budgetTotalInput,
    setBudgetTotalInput,
    budgetTotal,
    budgetCurrency,
    setBudgetCurrency,
    preset,
    setPreset,
    calculatedMilestones,
    percentageSum,
    approveImmediately,
    setApproveImmediately,
    formErrors,
    updateMilestoneDraft,
    addMilestoneDraft,
    removeMilestoneDraft,
    balanceMilestonesEqually,
    fixLastMilestonePercentage,
  } = useProjectForm({
    open,
    onOpenChange,
    mode,
    initial,
    clients,
    onSuccess,
  });
  const [showClientModal, setShowClientModal] = useState(false);

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="w-[calc(100%-1.5rem)] max-w-xl max-h-[90vh] overflow-y-auto p-4 sm:p-6">
          <DialogHeader>
            <DialogTitle>
              {mode === 'create' ? 'Crear Nuevo Proyecto' : `Editar Proyecto — ${initial?.title}`}
            </DialogTitle>
            <DialogDescription>
              {mode === 'create'
                ? 'Crea el proyecto con su cotización e hitos en un solo paso.'
                : 'Modifica metadatos, repositorios y servicios de hosting/mantenimiento.'}
            </DialogDescription>
          </DialogHeader>

          <form
            noValidate={mode === 'create'}
            onSubmit={(e) => {
              e.preventDefault();
              void submit();
            }}
            className="space-y-5"
          >
            <ProjectBasicInfoSection
              mode={mode}
              values={values}
              onFieldChange={setField}
              clients={clients}
              selectedClientName={selectedClient?.name}
              onRequestNewClient={() => setShowClientModal(true)}
              titleError={mode === 'create' ? formErrors.title : undefined}
              clientError={mode === 'create' ? formErrors.clientId : undefined}
            />

            {mode === 'create' ? (
              <div className="pt-3 border-t border-neutral-800/80">
                <BudgetPricingFields
                  idPrefix="create-project-budget"
                  totalInput={budgetTotalInput}
                  total={budgetTotal}
                  currency={budgetCurrency}
                  preset={preset}
                  milestones={calculatedMilestones}
                  percentageSum={percentageSum}
                  errors={formErrors}
                  onTotalInputChange={setBudgetTotalInput}
                  onCurrencyChange={setBudgetCurrency}
                  onPresetChange={setPreset}
                  onUpdateMilestone={updateMilestoneDraft}
                  onAddMilestone={addMilestoneDraft}
                  onRemoveMilestone={removeMilestoneDraft}
                  onBalanceEqually={balanceMilestonesEqually}
                  onFixLastMilestone={fixLastMilestonePercentage}
                  showApproveSwitch
                  approveImmediately={approveImmediately}
                  onApproveImmediatelyChange={setApproveImmediately}
                />
              </div>
            ) : (
              <>
                <ProjectLinksSection values={values} onFieldChange={setField} />

                <div>
                  <label htmlFor="project-notes-input" className="block text-xs font-medium text-neutral-300 mb-1.5">
                    Notas operativas (opcional)
                  </label>
                  <textarea
                    id="project-notes-input"
                    rows={2}
                    maxLength={2000}
                    value={values.notes}
                    onChange={(e) => setField('notes', e.target.value)}
                    placeholder="Alcance, acuerdos con el cliente, pendientes de entrega..."
                    className="w-full rounded-md bg-neutral-950 border border-neutral-800 px-3 py-2 text-xs text-neutral-100 placeholder:text-neutral-600 focus:outline-none focus:border-neutral-600 resize-y"
                  />
                </div>

                <ProjectRecurringSection values={values} onFieldChange={setField} />
              </>
            )}

            <DialogFooter className="flex-col-reverse xs:flex-row gap-2 xs:gap-0 pt-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                touchFriendly
                onClick={() => onOpenChange(false)}
                className="w-full xs:w-auto"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                touchFriendly
                isLoading={submitting}
                className="w-full xs:w-auto"
              >
                {mode === 'create'
                  ? approveImmediately
                    ? 'Crear y activar cobros'
                    : 'Guardar en borrador'
                  : 'Guardar Cambios'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal de Alta Rápida de Cliente Inline */}
      <ClientFormDialog
        open={showClientModal}
        onOpenChange={setShowClientModal}
        mode="create"
        onSuccess={async (newClient: ClientFormItem) => {
          if (onRefreshClients) {
            await onRefreshClients();
          }
          setField('clientId', newClient.id);
        }}
      />
    </>
  );
};
