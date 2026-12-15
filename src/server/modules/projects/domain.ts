// Reglas de negocio puras de proyectos: sin Hono, sin Drizzle, sin reloj ni IDs propios.

export type ProjectStatus = 'PROSPECT' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
export type RecurringPeriod = 'MONTHLY' | 'ANNUALLY';

/** Campos editables de un proyecto, ya validados por Zod. */
export interface ProjectInput {
  title?: string;
  category?: string;
  status?: string;
  productionUrl?: string | null;
  productionStatus?: string;
  codeRepoUrl?: string | null;
  resourcesUrl?: string | null;
  notes?: string | null;
  hasRecurring?: number;
  recurringAmount?: number | null;
  recurringCurrency?: string;
  recurringPeriod?: string;
  recurringRenewalDate?: string | null;
}

/** Cambios a persistir sobre un proyecto existente. */
export interface ProjectChanges {
  updatedAt: string;
  title?: string;
  category?: string;
  status?: string;
  productionUrl?: string | null;
  productionStatus?: string;
  codeRepoUrl?: string | null;
  resourcesUrl?: string | null;
  notes?: string | null;
  hasRecurring?: number;
  recurringAmount?: number | null;
  recurringCurrency?: string;
  recurringPeriod?: string;
  recurringRenewalDate?: string | null;
}

export const RENEWAL_DATE_REQUIRED = 'La fecha de renovación es obligatoria cuando el servicio recurrente está activo';
export const RECURRING_AMOUNT_REQUIRED = 'El monto recurrente es obligatorio cuando el servicio recurrente está activo';

/**
 * Un servicio recurrente activo necesita fecha de renovación y monto mayor a 0.
 * Devuelve el mensaje de la primera regla incumplida, o null si es válido.
 */
export function recurringServiceViolation(
  hasRecurring: number | undefined,
  renewalDate: string | null | undefined,
  amount: number | null | undefined,
): string | null {
  if (hasRecurring !== 1) return null;
  if (!renewalDate || renewalDate.trim() === '') return RENEWAL_DATE_REQUIRED;
  if (amount === undefined || amount === null || amount <= 0) return RECURRING_AMOUNT_REQUIRED;
  return null;
}

/**
 * Traduce una edición parcial a los cambios a persistir. Desactivar el recurrente limpia monto y fecha;
 * el monto solo se guarda si el recurrente queda activo.
 */
export function buildProjectUpdate(
  data: ProjectInput,
  existing: { hasRecurring: number },
  nowIso: string,
): ProjectChanges {
  const updateData: ProjectChanges = {
    updatedAt: nowIso,
  };

  if (data.title !== undefined) updateData.title = data.title;
  if (data.category !== undefined) updateData.category = data.category;
  if (data.status !== undefined) updateData.status = data.status;
  if (data.productionUrl !== undefined) updateData.productionUrl = data.productionUrl || null;
  if (data.productionStatus !== undefined) updateData.productionStatus = data.productionStatus;
  if (data.codeRepoUrl !== undefined) updateData.codeRepoUrl = data.codeRepoUrl || null;
  if (data.resourcesUrl !== undefined) updateData.resourcesUrl = data.resourcesUrl || null;
  if (data.notes !== undefined) updateData.notes = data.notes || null;
  if (data.hasRecurring !== undefined) {
    updateData.hasRecurring = data.hasRecurring;
    if (data.hasRecurring === 0) {
      updateData.recurringAmount = null;
      updateData.recurringRenewalDate = null;
    }
  }
  if (data.recurringAmount !== undefined && (data.hasRecurring ?? existing.hasRecurring) === 1) {
    updateData.recurringAmount = data.recurringAmount;
  }
  if (data.recurringCurrency !== undefined) updateData.recurringCurrency = data.recurringCurrency;
  if (data.recurringPeriod !== undefined) updateData.recurringPeriod = data.recurringPeriod;
  if (data.recurringRenewalDate !== undefined) {
    updateData.recurringRenewalDate = data.recurringRenewalDate || null;
  }

  return updateData;
}

/** RN-08: siguiente fecha de renovación (YYYY-MM-DD) sumando un mes o un año, sin desbordar fin de mes. */
export function calculateNextRenewalDate(currentDateString: string, period: RecurringPeriod): string {
  const [year, month, day] = currentDateString.split('-').map(Number);
  const targetYear = period === 'MONTHLY' ? year + Math.floor(month / 12) : year + 1;
  const targetMonth = period === 'MONTHLY' ? (month % 12) + 1 : month; // 1-based
  const lastDayOfTargetMonth = new Date(targetYear, targetMonth, 0).getDate();
  const clampedDay = Math.min(day, lastDayOfTargetMonth);

  const m = String(targetMonth).padStart(2, '0');
  const d = String(clampedDay).padStart(2, '0');
  return `${targetYear}-${m}-${d}`;
}

export interface ProjectTotals {
  totalBudgeted: number;
  totalPaid: number;
  totalPending: number;
}

export interface MilestoneForTotals {
  status: string;
  amount: number;
}

export interface BudgetForTotals {
  status: string;
  totalAmount: number;
  milestones: MilestoneForTotals[];
}

/** Cobrado (hitos PAID) y pendiente (hitos PENDING); DRAFT y CANCELLED no suman. Única implementación de estos totales. */
export function sumMilestones(items: MilestoneForTotals[]): { totalPaid: number; totalPending: number } {
  let totalPaid = 0;
  let totalPending = 0;
  for (const m of items) {
    if (m.status === 'PAID') {
      totalPaid += m.amount;
    } else if (m.status === 'PENDING') {
      totalPending += m.amount;
    }
  }
  return { totalPaid, totalPending };
}

/**
 * Totales de un proyecto: presupuestado (solo presupuestos APPROVED),
 * cobrado y pendiente (hitos de todos sus presupuestos, ver `sumMilestones`).
 */
export function computeProjectTotals(projectBudgets: BudgetForTotals[]): ProjectTotals {
  const totalBudgeted = projectBudgets
    .filter((b) => b.status === 'APPROVED')
    .reduce((acc, b) => acc + b.totalAmount, 0);
  return { totalBudgeted, ...sumMilestones(projectBudgets.flatMap((b) => b.milestones)) };
}

/** RN-07: solo proyectos COMPLETED, en producción ACTIVE y con URL de producción no vacía. */
export function isShowcaseEligible(project: {
  status: string;
  productionStatus: string;
  productionUrl: string | null;
}): boolean {
  return (
    project.status === 'COMPLETED' &&
    project.productionStatus === 'ACTIVE' &&
    Boolean(project.productionUrl && project.productionUrl.trim().length > 0)
  );
}
