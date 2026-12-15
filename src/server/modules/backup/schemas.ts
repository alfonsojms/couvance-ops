import { z } from 'zod';

const clientBackupRow = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  contactName: z.string().nullable().optional(),
  phone: z.string().nullable().optional(),
  email: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

const projectBackupRow = z.object({
  id: z.string().min(1),
  clientId: z.string().min(1),
  title: z.string().min(1),
  category: z.string().min(1),
  status: z.string().min(1),
  productionUrl: z.string().nullable().optional(),
  productionStatus: z.string().min(1),
  codeRepoUrl: z.string().nullable().optional(),
  resourcesUrl: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
  hasRecurring: z.number().int(),
  recurringAmount: z.number().nullable().optional(),
  recurringCurrency: z.string().min(1),
  recurringPeriod: z.string().min(1),
  recurringRenewalDate: z.string().nullable().optional(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

const budgetBackupRow = z.object({
  id: z.string().min(1),
  projectId: z.string().min(1),
  title: z.string().min(1),
  totalAmount: z.number().int(),
  currency: z.string().min(1),
  status: z.string().min(1),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

const milestoneBackupRow = z.object({
  id: z.string().min(1),
  budgetId: z.string().min(1),
  title: z.string().min(1),
  percentage: z.number().int(),
  amount: z.number().int(),
  dueDate: z.string().nullable().optional(),
  status: z.string().min(1),
  paidAt: z.string().nullable().optional(),
  paymentMethod: z.string().nullable().optional(),
  paymentNote: z.string().nullable().optional(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

const recurringPaymentBackupRow = z.object({
  id: z.string().min(1),
  projectId: z.string().min(1),
  amount: z.number(),
  currency: z.string().min(1),
  period: z.string().min(1),
  renewalDate: z.string().min(1),
  paidAt: z.string().min(1),
  paymentMethod: z.string().nullable().optional(),
  paymentNote: z.string().nullable().optional(),
  createdAt: z.string().min(1),
});

export const backupImportSchema = z.object({
  version: z.string().optional(),
  exportedAt: z.string().optional(),
  data: z.object({
    clients: z.array(clientBackupRow),
    projects: z.array(projectBackupRow),
    budgets: z.array(budgetBackupRow),
    milestones: z.array(milestoneBackupRow),
    recurringPayments: z.array(recurringPaymentBackupRow).optional().default([]),
  }),
});

export type BackupImportInput = z.infer<typeof backupImportSchema>;
