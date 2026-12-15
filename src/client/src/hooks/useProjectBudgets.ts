import { useCallback, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { budgetsApi, milestonesApi } from '../lib/resources';
import type { BudgetWithMilestones, ProjectListItem } from '../lib/types';
import { copyToClipboard } from '../lib/utils';
import {
  buildBudgetSummary,
  calculateCustomMilestones,
  getPresetDraftItems,
  type BudgetPreset,
  type MilestoneDraftItem,
} from '../components/projects/budgetPresets';
import { errorMessage } from '../lib/errors';

/**
 * Modal de cotizaciones de un proyecto: presupuestos existentes, borrador con presets/custom,
 * edición de DRAFT, envío, rechazo, aprobación y gestión de hitos.
 */
export function useProjectBudgets(onBudgetsChanged: () => void) {
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [selectedProject, setSelectedProject] = useState<ProjectListItem | null>(null);
  const [projectBudgets, setProjectBudgets] = useState<BudgetWithMilestones[]>([]);
  const [editingBudgetId, setEditingBudgetId] = useState<string | null>(null);
  const [budgetTitle, setBudgetTitle] = useState('Desarrollo Web Integral');
  const [budgetTotal, setBudgetTotal] = useState<number>(1000);
  const [budgetCurrency, setBudgetCurrency] = useState<string>('USD');
  const [preset, setPresetState] = useState<BudgetPreset>('50-50');
  const [milestoneDrafts, setMilestoneDrafts] = useState<MilestoneDraftItem[]>(() => getPresetDraftItems('50-50'));
  const [submittingBudget, setSubmittingBudget] = useState(false);
  const [approvingBudgetId, setApprovingBudgetId] = useState<string | null>(null);
  const [actionBudgetId, setActionBudgetId] = useState<string | null>(null);
  const [busyMilestoneId, setBusyMilestoneId] = useState<string | null>(null);

  const resetForm = useCallback(() => {
    setEditingBudgetId(null);
    setBudgetTitle('Desarrollo Web Integral');
    setBudgetTotal(1000);
    setBudgetCurrency('USD');
    setPresetState('50-50');
    setMilestoneDrafts(getPresetDraftItems('50-50'));
  }, []);

  const setPreset = useCallback((nextPreset: BudgetPreset) => {
    setPresetState(nextPreset);
    setMilestoneDrafts(getPresetDraftItems(nextPreset));
  }, []);

  const updateMilestoneDraft = useCallback((index: number, patch: Partial<MilestoneDraftItem>) => {
    setMilestoneDrafts((prev) => prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item)));
  }, []);

  const addMilestoneDraft = useCallback(() => {
    setMilestoneDrafts((prev) => [...prev, { title: `Hito ${prev.length + 1}`, percentage: 0, dueDate: '' }]);
  }, []);

  const removeMilestoneDraft = useCallback((index: number) => {
    setMilestoneDrafts((prev) => (prev.length <= 1 ? prev : prev.filter((_, idx) => idx !== index)));
  }, []);

  const openBudgets = useCallback(
    async (project: ProjectListItem) => {
      setSelectedProject(project);
      setBudgetModalOpen(true);
      resetForm();
      try {
        const data = await budgetsApi.listByProject(project.id);
        setProjectBudgets(data);
      } catch (err) {
        toast.error(errorMessage(err, 'Error al cargar presupuestos del proyecto'));
      }
    },
    [resetForm],
  );

  const startEditBudget = useCallback((budget: BudgetWithMilestones) => {
    setEditingBudgetId(budget.id);
    setBudgetTitle(budget.title);
    setBudgetTotal(budget.totalAmount);
    setBudgetCurrency(budget.currency || 'USD');
    setMilestoneDrafts(
      budget.milestones.map((m) => ({
        title: m.title,
        percentage: m.percentage,
        dueDate: m.dueDate || '',
      })),
    );
  }, []);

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

  const saveBudget = async () => {
    if (!selectedProject) return;
    if (percentageSum !== 100) {
      toast.error('La suma de los porcentajes debe ser exactamente 100%.');
      return;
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
        resetForm();
      } else {
        await budgetsApi.create(selectedProject.id, payload);
        toast.success('Presupuesto guardado en borrador');
        resetForm();
      }
      await reloadBudgets();
    } catch (err) {
      toast.error(
        errorMessage(err, editingBudgetId ? 'Error al actualizar presupuesto' : 'Error al crear presupuesto'),
      );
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
      if (editingBudgetId === budgetId) resetForm();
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
      if (editingBudgetId === budgetId) resetForm();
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
    selectedProject,
    projectBudgets,
    editingBudgetId,
    budgetTitle,
    setBudgetTitle,
    budgetTotal,
    setBudgetTotal,
    budgetCurrency,
    setBudgetCurrency,
    preset,
    setPreset,
    calculatedMilestones,
    percentageSum,
    submittingBudget,
    approvingBudgetId,
    actionBudgetId,
    busyMilestoneId,
    openBudgets,
    startEditBudget,
    cancelEditBudget: resetForm,
    updateMilestoneDraft,
    addMilestoneDraft,
    removeMilestoneDraft,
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
