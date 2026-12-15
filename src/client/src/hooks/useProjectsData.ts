import { useCallback, useState } from 'react';
import { toast } from 'sonner';
import { clientsApi, projectsApi } from '../lib/resources';
import type { ClientWithTotals, ProjectListItem } from '../lib/types';
import { errorMessage } from '../lib/errors';
import { useAsyncData } from './useAsyncData';

interface ProjectsPageData {
  projects: ProjectListItem[];
  clients: ClientWithTotals[];
}

const emptyProjectsPageData: ProjectsPageData = { projects: [], clients: [] };

// Vercel React Best Practice: Promise.all to eliminate network waterfall
async function fetchProjectsPageData(): Promise<ProjectsPageData> {
  const [projects, clients] = await Promise.all([projectsApi.list(), clientsApi.list()]);
  return { projects, clients };
}

/** Listado de proyectos y clientes, con las acciones que cambian el estado de un proyecto. */
export function useProjectsData() {
  const {
    data: { projects, clients },
    loading,
    reload: loadProjects,
  } = useAsyncData(fetchProjectsPageData, emptyProjectsPageData, 'Error al cargar proyectos');

  // Confirmación de cancelación y eliminación de proyecto
  const [projectToCancel, setProjectToCancel] = useState<ProjectListItem | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [projectToDelete, setProjectToDelete] = useState<ProjectListItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Marcar como Completado
  const completeProject = useCallback(
    async (projectId: string) => {
      try {
        await projectsApi.setStatus(projectId, 'COMPLETED');
        toast.success('Proyecto marcado como completado');
        loadProjects();
      } catch (err) {
        toast.error(errorMessage(err, 'Error al completar proyecto'));
      }
    },
    [loadProjects],
  );

  // Reabrir proyecto completado a En Progreso
  const reopenProject = useCallback(
    async (projectId: string) => {
      try {
        await projectsApi.setStatus(projectId, 'IN_PROGRESS');
        toast.success('Proyecto reabierto en progreso');
        loadProjects();
      } catch (err) {
        toast.error(errorMessage(err, 'Error al reabrir proyecto'));
      }
    },
    [loadProjects],
  );

  // Confirmar Cancelación del Proyecto (No destructiva, preserva pagos cobrados)
  const confirmCancelProject = async () => {
    if (!projectToCancel) return;

    setCancelling(true);
    try {
      await projectsApi.setStatus(projectToCancel.id, 'CANCELLED');
      toast.success('Proyecto cancelado. Los pagos previos se mantuvieron intactos.');
      setProjectToCancel(null);
      loadProjects();
    } catch (err) {
      toast.error(errorMessage(err, 'Error al cancelar proyecto'));
    } finally {
      setCancelling(false);
    }
  };

  // Confirmar Eliminación de Proyecto Prospecto sin cobros
  const confirmDeleteProject = async () => {
    if (!projectToDelete) return;

    setDeleting(true);
    try {
      await projectsApi.remove(projectToDelete.id);
      toast.success('Proyecto eliminado exitosamente');
      setProjectToDelete(null);
      loadProjects();
    } catch (err) {
      toast.error(errorMessage(err, 'Error al eliminar proyecto'));
    } finally {
      setDeleting(false);
    }
  };

  return {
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
  };
}
