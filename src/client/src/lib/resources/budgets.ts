import { api } from '../api';
import type {
  BudgetApproveResult,
  BudgetCreateInput,
  BudgetDecisionResult,
  BudgetWithMilestones,
  Milestone,
  OkMessage,
  PayAllResult,
  PaymentDetailsInput,
} from '../types';

export const budgetsApi = {
  listByProject: (projectId: string) => api.get<BudgetWithMilestones[]>(`/api/projects/${projectId}/budgets`),
  create: (projectId: string, input: BudgetCreateInput) =>
    api.post<BudgetWithMilestones>(`/api/projects/${projectId}/budgets`, input),
  update: (id: string, input: BudgetCreateInput) => api.put<BudgetWithMilestones>(`/api/budgets/${id}`, input),
  send: (id: string) => api.post<BudgetDecisionResult>(`/api/budgets/${id}/send`),
  approve: (id: string) => api.post<BudgetApproveResult>(`/api/budgets/${id}/approve`),
  reject: (id: string) => api.post<BudgetDecisionResult>(`/api/budgets/${id}/reject`),
  remove: (id: string) => api.del<OkMessage>(`/api/budgets/${id}`),
  payAll: (id: string, payment?: PaymentDetailsInput) =>
    payment
      ? api.post<PayAllResult>(`/api/budgets/${id}/pay-all`, payment)
      : api.post<PayAllResult>(`/api/budgets/${id}/pay-all`),
};

export const milestonesApi = {
  pay: (id: string, payment?: PaymentDetailsInput) =>
    payment
      ? api.patch<Milestone>(`/api/milestones/${id}/pay`, payment)
      : api.patch<Milestone>(`/api/milestones/${id}/pay`),
  unpay: (id: string) => api.patch<Milestone>(`/api/milestones/${id}/unpay`),
  updateDueDate: (id: string, dueDate: string | null) => api.patch<Milestone>(`/api/milestones/${id}`, { dueDate }),
};
