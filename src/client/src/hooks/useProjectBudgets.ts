import { useCallback, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { budgetsApi, milestonesApi } from '../lib/resources';
import type { BudgetWithMilestones, ProjectListItem } from '../lib/types';
import { copyToClipboard } from '../lib/utils';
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

export type BudgetModalTab = 'form' | 'history';

export interface BudgetFormErrors {
  title?: string;
  total?: string;
  percentageSum?: string;
  milestones?: Record<string, { title?: string; percentage?: string }>;
}

/**
 * Modal de cotizaciones de un proyecto: pestañas accesibles, borrador con presets/custom,
 * edición de DRAFT, envío, rechazo, aprobación y gestión de hitos.
 */
export function useProjectBudgets(onBudgetsChanged: () => void) {
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<BudgetModalTab>('form');
  const [loadingBudgets, setLoadingBudgets] = useState(false);
  const [selectedProject, setSelectedProject] = useState<ProjectListItem | null>(null);
  const [projectBudgets, setProjectBudgets] = useState<BudgetWithMilestones[]>([]);
  const [editingBudgetId, setEditingBudgetId] = useState<string | null>(null);
  const [budgetTitle, setBudgetTitle] = useState('');
  const [budgetTotalInput, setBudgetTotalInput] = useState('');
  const [budgetCurrency, setBudgetCurrency] = useState<string>('USD');
  const [preset, setPresetState] = useState<BudgetPresetSelection>('50-50');
  const [milestoneDrafts, setMilestoneDrafts] = useState<MilestoneDraftItem[]>(() => getPresetDraftItems('50-50'));
  const [formErrors, setFormErrors] = useState<BudgetFormErrors>({});
  const [approveOnSave, setApproveOnSave] = useState(true);
  const [submittingBudget, setSubmittingBudget] = useState(false);
  const [approvingBudgetId, setApprovingBudgetId] = useState<string | null>(null);
  const [actionBudgetId, setActionBudgetId] = useState<string | null>(null);
  const [busyMilestoneId, setBusyMilestoneId] = useState<string | null>(null);

  const canApproveOnSave =
    !editingBudgetId && selectedProject?.status !== 'COMPLETED' && selectedProject?.status !== 'CANCELLED';

  const budgetTotal = useMemo(() => {
    const digits = budgetTotalInput.replace(/[^0-9]/g, '');
    return digits ? parseInt(digits, 10) : 0;
  }, [budgetTotalInput]);

  const resetForm = useCallback((defaultTitle = '') => {
    setEditingBudgetId(null);
    setBudgetTitle(defaultTitle);
    setBudgetTotalInput('');
    setBudgetCurrency('USD');
    setPresetState('50-50');
    setMilestoneDrafts(getPresetDraftItems('50-50'));
    setApproveOnSave(true);
    setFormErrors({});
  }, []);

  const setPreset = useCallback((nextPreset: BudgetPreset) => {
    setPresetState(nextPreset);
    setMilestoneDrafts(getPresetDraftItems(nextPreset));
    setFormErrors((prev) => ({ ...prev, percentageSum: undefined, milestones: undefined }));
  }, []);

  const handleTitleChange = useCallback((value: string) => {
    setBudgetTitle(value);
    setFormErrors((prev) => (prev.title ? { ...prev, title: undefined } : prev));
  }, []);

  const handleTotalInputChange = useCallback((value: string) => {
    const digitsOnly = value.replace(/[^0-9]/g, '');
    setBudgetTotalInput(digitsOnly);
    setFormErrors((prev) => (prev.total ? { ...prev, total: undefined } : prev));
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

  const openBudgets = useCallback(
    async (project: ProjectListItem) => {
      setSelectedProject(project);
      setBudgetModalOpen(true);
      setLoadingBudgets(true);
      resetForm(project.title);
      try {
        const data = await budgetsApi.listByProject(project.id);
        setProjectBudgets(data);
        setActiveTab(data.length === 0 ? 'form' : 'history');
      } catch (err) {
        toast.error(errorMessage(err, 'Error al cargar presupuestos del proyecto'));
        setActiveTab('form');
      } finally {
        setLoadingBudgets(false);
      }
    },
    [resetForm],
  );

  const startEditBudget = useCallback((budget: BudgetWithMilestones) => {
    setEditingBudgetId(budget.id);
    setBudgetTitle(budget.title);
    setBudgetTotalInput(String(budget.totalAmount));
    setBudgetCurrency(budget.currency || 'USD');
    setPresetState('custom');
    setMilestoneDrafts(
      budget.milestones.map((m) => ({
        id: createMilestoneId(),
        title: m.title,
        percentageInput: String(m.percentage),
        dueDate: m.dueDate || '',
      })),
    );
    setFormErrors({});
    setActiveTab('form');
  }, []);

  const cancelEditBudget = useCallback(() => {
    resetForm(selectedProject?.title || '');
    if (projectBudgets.length > 0) {
      setActiveTab('history');
    }
  }, [resetForm, selectedProject?.title, projectBudgets.length]);

  const calculatedMilestones = useMemo(
    () => calculateCustomMilestones(milestoneDrafts, budgetTotal),
    [milestoneDrafts, budgetTotal],
  );

  const percentageSum = useMemo(
    () => calculatedMilestones.reduce((acc, m) => acc + m.percentage, 0),
    [calculatedMilestones],
  );

  const reloadBudgets = useCallback(async () => {
    if (!selectedProject) return;
    const data = await budgetsApi.listByProject(selectedProject.id);
    setProjectBudgets(data);
    onBudgetsChanged();
  }, [selectedProject, onBudgetsChanged]);

  const validateForm = useCallback((): BudgetFormErrors => {
    const errors: BudgetFormErrors = {};
    if (!budgetTitle.trim()) {
      errors.title = 'Ingresa un concepto para la cotización.';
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
  }, [budgetTitle, budgetTotal, calculatedMilestones, percentageSum]);

  const saveBudget = async (): Promise<BudgetFormErrors | null> => {
    if (!selectedProject) return null;
    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return errors;
    }

    setSubmittingBudget(true);
    try {
      const payload = {
        title: budgetTitle.trim(),
        totalAmount: Math.round(budgetTotal),
        currency: budgetCurrency,
        milestones: calculatedMilestones.map((m) => ({
          title: m.title.trim(),
          percentage: m.percentage,
          dueDate: m.dueDate ? m.dueDate : null,
        })),
      };

      if (editingBudgetId) {
        await budgetsApi.update(editingBudgetId, payload);
        toast.success('Presupuesto actualizado');
      } else {
        const created = await budgetsApi.create(selectedProject.id, payload);
        if (approveOnSave && canApproveOnSave) {
          await budgetsApi.approve(created.id);
          toast.success('Cotización creada y aprobada. Los hitos están listos para cobro.');
        } else {
          toast.success('Presupuesto guardado en borrador');
        }
      }
      resetForm(selectedProject.title);
      await reloadBudgets();
      setActiveTab('history');
      return null;
    } catch (err) {
      toast.error(
        errorMessage(err, editingBudgetId ? 'Error al actualizar presupuesto' : 'Error al crear presupuesto'),
      );
      return null;
    } finally {
      setSubmittingBudget(false);
    }
  };

  const approveBudget = async (budgetId: string) => {
    try {
      setApprovingBudgetId(budgetId);
      await budgetsApi.approve(budgetId);
      toast.success('¡Presupuesto aprobado! El proyecto pasó a "En Progreso" y los hitos están listos para cobro.');
      await reloadBudgets();
    } catch (err) {
      toast.error(errorMessage(err, 'Error al aprobar presupuesto'));
    } finally {
      setApprovingBudgetId(null);
    }
  };

  const sendBudget = async (budgetId: string) => {
    try {
      setActionBudgetId(budgetId);
      await budgetsApi.send(budgetId);
      toast.success('Presupuesto marcado como enviado');
      await reloadBudgets();
    } catch (err) {
      toast.error(errorMessage(err, 'Error al marcar presupuesto como enviado'));
    } finally {
      setActionBudgetId(null);
    }
  };

  const rejectBudget = async (budgetId: string) => {
    try {
      setActionBudgetId(budgetId);
      await budgetsApi.reject(budgetId);
      toast.success('Presupuesto rechazado');
      if (editingBudgetId === budgetId) resetForm(selectedProject?.title || '');
      await reloadBudgets();
    } catch (err) {
      toast.error(errorMessage(err, 'Error al rechazar presupuesto'));
    } finally {
      setActionBudgetId(null);
    }
  };

  const deleteBudget = async (budgetId: string) => {
    try {
      setActionBudgetId(budgetId);
      await budgetsApi.remove(budgetId);
      toast.success('Presupuesto eliminado');
      if (editingBudgetId === budgetId) resetForm(selectedProject?.title || '');
      await reloadBudgets();
    } catch (err) {
      toast.error(errorMessage(err, 'Error al eliminar presupuesto'));
    } finally {
      setActionBudgetId(null);
    }
  };

  const updateMilestoneDueDate = async (milestoneId: string, dueDate: string | null) => {
    try {
      setBusyMilestoneId(milestoneId);
      await milestonesApi.updateDueDate(milestoneId, dueDate);
      toast.success('Fecha de vencimiento actualizada');
      await reloadBudgets();
    } catch (err) {
      toast.error(errorMessage(err, 'Error al actualizar fecha del hito'));
    } finally {
      setBusyMilestoneId(null);
    }
  };

  const unpayMilestone = async (milestoneId: string) => {
    try {
      setBusyMilestoneId(milestoneId);
      await milestonesApi.unpay(milestoneId);
      toast.success('Cobro revertido a pendiente');
      await reloadBudgets();
    } catch (err) {
      toast.error(errorMessage(err, 'Error al revertir cobro'));
    } finally {
      setBusyMilestoneId(null);
    }
  };

  const copyBudgetSummary = (budget: BudgetWithMilestones) => {
    copyToClipboard(buildBudgetSummary(budget, selectedProject?.title || ''), 'Resumen copiado para el cliente');
  };

  return {
    budgetModalOpen,
    setBudgetModalOpen,
    activeTab,
    setActiveTab,
    loadingBudgets,
    selectedProject,
    projectBudgets,
    editingBudgetId,
    budgetTitle,
    setBudgetTitle: handleTitleChange,
    budgetTotalInput,
    setBudgetTotalInput: handleTotalInputChange,
    budgetTotal,
    budgetCurrency,
    setBudgetCurrency,
    preset,
    setPreset,
    calculatedMilestones,
    percentageSum,
    formErrors,
    approveOnSave,
    setApproveOnSave,
    canApproveOnSave,
    submittingBudget,
    approvingBudgetId,
    actionBudgetId,
    busyMilestoneId,
    openBudgets,
    startEditBudget,
    cancelEditBudget,
    updateMilestoneDraft,
    addMilestoneDraft,
    removeMilestoneDraft,
    balanceMilestonesEqually,
    fixLastMilestonePercentage,
    saveBudget,
    approveBudget,
    sendBudget,
    rejectBudget,
    deleteBudget,
    updateMilestoneDueDate,
    unpayMilestone,
    copyBudgetSummary,
  };
}
