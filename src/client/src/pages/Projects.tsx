import React, { useEffect, useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { toast } from 'sonner';
import type { ProjectListItem as ProjectItem } from '../lib/types';
import { useProjectsData } from '../hooks/useProjectsData';
import { useProjectBudgets } from '../hooks/useProjectBudgets';
import { ProjectFormDialog } from '../components/ProjectFormDialog';
import { ClientFormDialog } from '../components/ClientFormDialog';
import { ProjectsHeader } from '../components/projects/ProjectsHeader';
import { ProjectStatusFilters, type ProjectStatusFilter } from '../components/projects/ProjectStatusFilters';
import { ProjectList } from '../components/projects/ProjectList';
import { BudgetsDialog } from '../components/projects/BudgetsDialog';
import { BudgetHistory } from '../components/projects/BudgetHistory';
import { BudgetPresetForm } from '../components/projects/BudgetPresetForm';
import { CancelProjectDialog } from '../components/projects/CancelProjectDialog';
import { CompleteProjectDialog } from '../components/projects/CompleteProjectDialog';
import { DeleteProjectDialog } from '../components/projects/DeleteProjectDialog';
import { Input } from '../components/ui';

interface ProjectsProps {
  clientFilter?: { id: string; name: string } | null;
  onClearClientFilter?: () => void;
  targetProject?: { projectId: string; openBudgets?: boolean } | null;
  onClearTargetProject?: () => void;
}

export const Projects: React.FC<ProjectsProps> = ({
  clientFilter = null,
  onClearClientFilter,
  targetProject = null,
  onClearTargetProject,
}) => {
  const {
    projects,
    clients,
    loading,
    loadProjects,
    completeProject,
    reopenProject,
    projectToCancel,
    setProjectToCancel,
    cancelling,
    confirmCancelProject,
    projectToDelete,
    setProjectToDelete,
    deleting,
    confirmDeleteProject,
  } = useProjectsData();
  const budgets = useProjectBudgets(loadProjects);
  const [statusFilter, setStatusFilter] = useState<ProjectStatusFilter>('ALL');
  const [search, setSearch] = useState('');
  const [projectToComplete, setProjectToComplete] = useState<ProjectItem | null>(null);

  // Modales de creación y edición de proyecto
  const [createProjectOpen, setCreateProjectOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectItem | null>(null);
  const [emptyStateClientModalOpen, setEmptyStateClientModalOpen] = useState(false);

  useEffect(() => {
    if (!targetProject || loading || projects.length === 0) return;
    const match = projects.find((p) => p.id === targetProject.projectId);
    queueMicrotask(() => {
      if (match) {
        setStatusFilter('ALL');
        if (targetProject.openBudgets) {
          budgets.openBudgets(match);
        } else {
          setEditingProject(match);
        }
      }
      onClearTargetProject?.();
    });
  }, [targetProject, loading, projects, budgets, onClearTargetProject]);

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      if (statusFilter !== 'ALL' && p.status !== statusFilter) return false;
      if (clientFilter && p.clientId !== clientFilter.id) return false;
      if (q) {
        const matchesTitle = p.title.toLowerCase().includes(q);
        const matchesClient = p.client?.name?.toLowerCase().includes(q) ?? false;
        if (!matchesTitle && !matchesClient) return false;
      }
      return true;
    });
  }, [projects, statusFilter, clientFilter, search]);

  const handleRequestCompleteProject = (projectId: string) => {
    const target = projects.find((p) => p.id === projectId);
    if (target && (target.status === 'PROSPECT' || target.totalPending > 0)) {
      setProjectToComplete(target);
      return;
    }
    completeProject(projectId);
  };

  const handleOpenCreateProject = () => {
    if (clients.length === 0) {
      toast.info('Primero registra un cliente para poder asociarlo al proyecto');
      setEmptyStateClientModalOpen(true);
      return;
    }
    setCreateProjectOpen(true);
  };

  const handleProjectCreated = () => {
    loadProjects();
  };

  return (
    <div className="space-y-5 sm:space-y-6 max-w-7xl mx-auto">
      {/* Cabecera y Acciones Rápidas */}
      <ProjectsHeader loading={loading} onRefresh={loadProjects} onCreateProject={handleOpenCreateProject} />

      {/* Barra de Filtros por Estado y Buscador */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <ProjectStatusFilters value={statusFilter} onChange={setStatusFilter} />

        <div className="flex items-center gap-2 flex-wrap">
          {clientFilter ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs bg-[#004BFF]/15 text-neutral-100 border border-[#004BFF]/40">
              <span>Cliente: {clientFilter.name}</span>
              <button
                type="button"
                onClick={onClearClientFilter}
                aria-label="Quitar filtro de cliente"
                className="text-neutral-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          ) : null}

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <Input
              type="text"
              placeholder="Buscar por proyecto o cliente..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 text-xs h-8 bg-neutral-900/80 border-neutral-800 focus:border-neutral-700"
            />
            {search ? (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-neutral-500 hover:text-neutral-300 font-mono"
              >
                ✕
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Listado de Proyectos */}
      <ProjectList
        projects={filteredProjects}
        loading={loading}
        isFiltered={statusFilter !== 'ALL' || Boolean(clientFilter) || Boolean(search.trim())}
        onOpenBudgets={budgets.openBudgets}
        onEditProject={setEditingProject}
        onCompleteProject={handleRequestCompleteProject}
        onReopenProject={reopenProject}
        onSelectCancel={setProjectToCancel}
        onSelectDelete={setProjectToDelete}
      />

      {/* Modal Crear Proyecto */}
      <ProjectFormDialog
        open={createProjectOpen}
        onOpenChange={setCreateProjectOpen}
        mode="create"
        clients={clients}
        onRefreshClients={loadProjects}
        onSuccess={handleProjectCreated}
      />

      {/* Modal Editar Proyecto */}
      <ProjectFormDialog
        open={Boolean(editingProject)}
        onOpenChange={(open) => {
          if (!open) setEditingProject(null);
        }}
        mode="edit"
        initial={editingProject}
        clients={clients}
        onRefreshClients={loadProjects}
        onSuccess={() => loadProjects()}
      />

      {/* Modal Cliente cuando no hay clientes registrados (Empty State) */}
      <ClientFormDialog
        open={emptyStateClientModalOpen}
        onOpenChange={setEmptyStateClientModalOpen}
        mode="create"
        onSuccess={async () => {
          await loadProjects();
          setCreateProjectOpen(true);
        }}
      />

      {/* Modal Presupuestos y Cotizaciones con Pestañas Accesibles */}
      <BudgetsDialog
        open={budgets.budgetModalOpen}
        onOpenChange={budgets.setBudgetModalOpen}
        projectTitle={budgets.selectedProject?.title}
        activeTab={budgets.activeTab}
        onTabChange={budgets.setActiveTab}
        budgetsCount={budgets.projectBudgets.length}
        isEditing={Boolean(budgets.editingBudgetId)}
        loading={budgets.loadingBudgets}
        historyPanel={
          <BudgetHistory
            budgets={budgets.projectBudgets}
            approvingBudgetId={budgets.approvingBudgetId}
            actionBudgetId={budgets.actionBudgetId}
            busyMilestoneId={budgets.busyMilestoneId}
            onCopySummary={budgets.copyBudgetSummary}
            onEdit={budgets.startEditBudget}
            onSend={budgets.sendBudget}
            onReject={budgets.rejectBudget}
            onDelete={budgets.deleteBudget}
            onApprove={budgets.approveBudget}
            onUpdateMilestoneDueDate={budgets.updateMilestoneDueDate}
            onUnpayMilestone={budgets.unpayMilestone}
            onCreateNew={() => budgets.setActiveTab('form')}
          />
        }
        formPanel={
          <BudgetPresetForm
            isEditing={Boolean(budgets.editingBudgetId)}
            title={budgets.budgetTitle}
            totalInput={budgets.budgetTotalInput}
            total={budgets.budgetTotal}
            currency={budgets.budgetCurrency}
            preset={budgets.preset}
            milestones={budgets.calculatedMilestones}
            percentageSum={budgets.percentageSum}
            errors={budgets.formErrors}
            submitting={budgets.submittingBudget}
            canApproveOnSave={budgets.canApproveOnSave}
            approveOnSave={budgets.approveOnSave}
            onApproveOnSaveChange={budgets.setApproveOnSave}
            onTitleChange={budgets.setBudgetTitle}
            onTotalInputChange={budgets.setBudgetTotalInput}
            onCurrencyChange={budgets.setBudgetCurrency}
            onPresetChange={budgets.setPreset}
            onUpdateMilestone={budgets.updateMilestoneDraft}
            onAddMilestone={budgets.addMilestoneDraft}
            onRemoveMilestone={budgets.removeMilestoneDraft}
            onBalanceEqually={budgets.balanceMilestonesEqually}
            onFixLastMilestone={budgets.fixLastMilestonePercentage}
            onCancelEdit={budgets.cancelEditBudget}
            onSubmit={budgets.saveBudget}
            onClose={() => budgets.setBudgetModalOpen(false)}
          />
        }
      />

      {/* Modal de Confirmación para Cancelar Proyecto */}
      <CancelProjectDialog
        project={projectToCancel}
        cancelling={cancelling}
        onDismiss={() => setProjectToCancel(null)}
        onConfirm={confirmCancelProject}
      />

      {/* Modal de Confirmación para Completar Proyecto */}
      <CompleteProjectDialog
        project={projectToComplete}
        onDismiss={() => setProjectToComplete(null)}
        onConfirm={() => {
          if (projectToComplete) {
            completeProject(projectToComplete.id);
            setProjectToComplete(null);
          }
        }}
      />

      {/* Modal de Confirmación para Eliminar Proyecto Prospecto */}
      <DeleteProjectDialog
        project={projectToDelete}
        deleting={deleting}
        onDismiss={() => setProjectToDelete(null)}
        onConfirm={confirmDeleteProject}
      />
    </div>
  );
};
