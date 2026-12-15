import { api } from '../api';
import type {
  OkMessage,
  PaymentDetailsInput,
  Project,
  ProjectCreateInput,
  ProjectListItem,
  ProjectPatch,
  RenewResult,
} from '../types';

export const projectsApi = {
  list: () => api.get<ProjectListItem[]>('/api/projects'),
  create: (input: ProjectCreateInput) => api.post<Project>('/api/projects', input),
  /** Edición parcial: envía solo los campos modificados. */
  softEdit: (id: string, diff: ProjectPatch) => api.patch<Project>(`/api/projects/${id}`, diff),
  /** Completar o cancelar (RN-05: cancelar preserva los hitos cobrados). */
  setStatus: (id: string, status: 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED') =>
    api.put<Project>(`/api/projects/${id}`, { status }),
  renew: (id: string, payment?: PaymentDetailsInput) =>
    payment
      ? api.post<RenewResult>(`/api/projects/${id}/renew`, payment)
      : api.post<RenewResult>(`/api/projects/${id}/renew`),
  remove: (id: string) => api.del<OkMessage>(`/api/projects/${id}`),
};
