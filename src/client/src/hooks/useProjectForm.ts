import { useCallback, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { budgetsApi, projectsApi } from '../lib/resources';
import type { ClientRef, ProjectFormData } from '../lib/types';
import {
  buildProjectCreateInput,
  buildProjectPatch,
  emptyProjectFormValues,
  projectFormValuesFrom,
  validateProjectForm,
  type ProjectFormFieldSetter,
  type ProjectFormValues,
} from '../components/projects/projectFormModel';
import {
  adjustLastMilestoneTo100,
  buildBudgetSummary,
  calculateCustomMilestones,
  createMilestoneId,
  distributeEqually,
  getPresetDraftItems,
  type BudgetPreset,
  type BudgetPresetSelection,
  type MilestoneDraftItem,
} from '../components/projects/budgetPresets';
import { errorMessage } from '../lib/errors';
import { copyToClipboard } from '../lib/utils';
import { useChanged } from './useChanged';

export interface ProjectCreateFormErrors {
  title?: string;
  clientId?: string;
  total?: string;
  percentageSum?: string;
  milestones?: Record<string, { title?: string; percentage?: string }>;
}

interface UseProjectFormOptions {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: 'create' | 'edit';
  initial?: ProjectFormData | null;
  clients: ClientRef[];
  onSuccess?: (project: ProjectFormData) => void;
}

/** Estado y envío del formulario de proyecto: alta unificada (proyecto + cotización) o soft-edit. */
export function useProjectForm({ open, onOpenChange, mode, initial, clients, onSuccess }: UseProjectFormOptions) {
  const [values, setValues] = useState<ProjectFormValues>(() => emptyProjectFormValues([]));
  const [submitting, setSubmitting] = useState(false);

  // Estado de cotización integrado (solo usado en mode === 'create')
  const [budgetTotalInput, setBudgetTotalInputState] = useState('');
  const [budgetCurrency, setBudgetCurrency] = useState('USD');
  const [preset, setPresetState] = useState<BudgetPresetSelection>('50-50');
  const [milestoneDrafts, setMilestoneDrafts] = useState<MilestoneDraftItem[]>(() => getPresetDraftItems('50-50'));
  const [approveImmediately, setApproveImmediately] = useState(true);
  const [formErrors, setFormErrors] = useState<ProjectCreateFormErrors>({});

  const budgetTotal = useMemo(() => {
    const digits = budgetTotalInput.replace(/[^0-9]/g, '');
    return digits ? parseInt(digits, 10) : 0;
  }, [budgetTotalInput]);

  const calculatedMilestones = useMemo(
    () => calculateCustomMilestones(milestoneDrafts, budgetTotal),
    [milestoneDrafts, budgetTotal],
  );

  const percentageSum = useMemo(
    () => calculatedMilestones.reduce((acc, m) => acc + m.percentage, 0),
    [calculatedMilestones],
  );

  const setField = useCallback<ProjectFormFieldSetter>((key, value) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    if (key === 'title' || key === 'clientId') {
      setFormErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  }, []);

  const setBudgetTotalInput = useCallback((value: string) => {
    setBudgetTotalInputState(value.replace(/[^0-9]/g, ''));
    setFormErrors((prev) => (prev.total ? { ...prev, total: undefined } : prev));
  }, []);

  const setPreset = useCallback((nextPreset: BudgetPreset) => {
    setPresetState(nextPreset);
    setMilestoneDrafts(getPresetDraftItems(nextPreset));
    setFormErrors((prev) => ({ ...prev, percentageSum: undefined, milestones: undefined }));
  }, []);

  const updateMilestoneDraft = useCallback((index: number, patch: Partial<MilestoneDraftItem>) => {
    setMilestoneDrafts((prev) => prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item)));
    if (patch.percentageInput !== undefined) {
      setPresetState('custom');
    }
    setFormErrors((prev) => ({ ...prev, percentageSum: undefined, milestones: undefined }));
  }, []);

  const addMilestoneDraft = useCallback(() => {
    setPresetState('custom');
    setMilestoneDrafts((prev) => [
      ...prev,
      { id: createMilestoneId(), title: `Hito ${prev.length + 1}`, percentageInput: '', dueDate: '' },
    ]);
    setFormErrors((prev) => ({ ...prev, percentageSum: undefined }));
  }, []);

  const removeMilestoneDraft = useCallback((index: number) => {
    setPresetState('custom');
    setMilestoneDrafts((prev) => (prev.length <= 1 ? prev : prev.filter((_, idx) => idx !== index)));
    setFormErrors((prev) => ({ ...prev, percentageSum: undefined, milestones: undefined }));
  }, []);

  const balanceMilestonesEqually = useCallback(() => {
    setPresetState('custom');
    setMilestoneDrafts((prev) => distributeEqually(prev));
    setFormErrors((prev) => ({ ...prev, percentageSum: undefined, milestones: undefined }));
  }, []);

  const fixLastMilestonePercentage = useCallback(() => {
    setMilestoneDrafts((prev) => {
      const adjusted = adjustLastMilestoneTo100(prev);
      if (!adjusted) {
        toast.error('Los hitos anteriores ya suman 100% o más. Ajusta alguno manualmente.');
        return prev;
      }
      setPresetState('custom');
      return adjusted;
    });
    setFormErrors((prev) => ({ ...prev, percentageSum: undefined, milestones: undefined }));
  }, []);

  // Cada apertura precarga el proyecto (edición) o reinicia el formulario (creación)
  const formInputsChanged = useChanged([open, mode, initial, clients]);
  if (formInputsChanged && open) {
    setValues(mode === 'edit' && initial ? projectFormValuesFrom(initial) : emptyProjectFormValues(clients));
    setFormErrors({});
    if (mode === 'create') {
      setBudgetTotalInputState('');
      setBudgetCurrency('USD');
      setPresetState('50-50');
      setMilestoneDrafts(getPresetDraftItems('50-50'));
      setApproveImmediately(true);
    }
  }

  const validateCreate = useCallback((): ProjectCreateFormErrors => {
    const errors: ProjectCreateFormErrors = {};
    if (!values.title.trim()) {
      errors.title = 'El nombre del proyecto es obligatorio.';
    }
    if (!values.clientId) {
      errors.clientId = 'Selecciona o registra un cliente.';
    }
    if (!budgetTotal || budgetTotal < 1) {
      errors.total = 'Ingresa un monto entero mayor a 0.';
    }
    const milestoneErrors: Record<string, { title?: string; percentage?: string }> = {};
    for (const m of calculatedMilestones) {
      const mErr: { title?: string; percentage?: string } = {};
      if (!m.title.trim()) {
        mErr.title = 'El nombre del hito es obligatorio.';
      }
      if (m.percentage < 1 || m.percentage > 100) {
        mErr.percentage = 'Debe ser entre 1% y 100%.';
      }
      if (mErr.title || mErr.percentage) {
        milestoneErrors[m.id] = mErr;
      }
    }
    if (Object.keys(milestoneErrors).length > 0) {
      errors.milestones = milestoneErrors;
    }
    if (percentageSum !== 100) {
      errors.percentageSum = `La suma actual es ${percentageSum}%. Debe ser exactamente 100%.`;
    }
    return errors;
  }, [values.title, values.clientId, budgetTotal, calculatedMilestones, percentageSum]);

  const submit = async (): Promise<ProjectCreateFormErrors | null> => {
    if (mode === 'create') {
      const errors = validateCreate();
      if (Object.keys(errors).length > 0) {
        setFormErrors(errors);
        return errors;
      }

      setSubmitting(true);
      let created: ProjectFormData | null = null;
      try {
        created = await projectsApi.create(buildProjectCreateInput(values));
        const createdBudget = await budgetsApi.create(created.id!, {
          title: values.title.trim(),
          totalAmount: Math.round(budgetTotal),
          currency: budgetCurrency,
          milestones: calculatedMilestones.map((m) => ({
            title: m.title.trim(),
            percentage: m.percentage,
            dueDate: m.dueDate ? m.dueDate : null,
          })),
        });

        if (approveImmediately) {
          await budgetsApi.approve(createdBudget.id);
          toast.success('Proyecto creado y aprobado. Los hitos ya están en el Radar.');
        } else {
          toast.success('Proyecto y cotización guardados en borrador', {
            action: {
              label: 'Copiar resumen',
              onClick: () =>
                copyToClipboard(
                  buildBudgetSummary(createdBudget, created?.title || values.title.trim()),
                  'Resumen copiado para el cliente',
                ),
            },
          });
        }

        onSuccess?.(created);
        onOpenChange(false);
        return null;
      } catch (err) {
        if (created) {
          onSuccess?.(created);
        }
        toast.error(errorMessage(err, 'Error al guardar proyecto y cotización'));
        return null;
      } finally {
        setSubmitting(false);
      }
    }

    // mode === 'edit'
    const validationError = validateProjectForm(values, mode);
    if (validationError) {
      toast.error(validationError);
      return null;
    }

    setSubmitting(true);
    try {
      if (initial) {
        const diff = buildProjectPatch(values, initial);

        if (Object.keys(diff).length === 0) {
          toast.info('No se detectaron cambios en el proyecto');
          onOpenChange(false);
          return null;
        }

        const updated = await projectsApi.softEdit(initial.id!, diff);
        toast.success('Proyecto actualizado exitosamente');
        onSuccess?.(updated);
        onOpenChange(false);
      }
      return null;
    } catch (err) {
      toast.error(errorMessage(err, 'Error al guardar proyecto'));
      return null;
    } finally {
      setSubmitting(false);
    }
  };

  const selectedClient = clients.find((c) => c.id === values.clientId) || initial?.client;

  return {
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
  };
}
