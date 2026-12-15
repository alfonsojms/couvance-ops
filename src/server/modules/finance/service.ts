import { systemClock, type ServiceClock } from '../../shared/clock';
import { sumMilestones } from '../projects/domain';
import {
  compareByDueDate,
  getDaysUntil,
  RENEWAL_ALERT_WINDOW_DAYS,
  summarizeByCurrency,
  summarizeRecurring,
} from './domain';
import type { FinanceRepository } from './repository';

/** Casos de uso de finanzas (radar, historial, métricas). Solo lectura. */
export function createFinanceService(repo: FinanceRepository, clock: ServiceClock = systemClock) {
  return {
    /** RN-08: hitos PENDING por vencimiento y recurrentes que vencen en 30 días o menos, más urgentes primero. */
    async getRadar() {
      const today = new Date(clock.now());
      const pendingMilestones = (await repo.listPendingMilestones()).sort(compareByDueDate);

      const recurringAlerts = (await repo.listRecurringProjects())
        .filter(
          (p) => p.recurringRenewalDate && getDaysUntil(p.recurringRenewalDate, today) <= RENEWAL_ALERT_WINDOW_DAYS,
        )
        .map((p) => {
          const daysRemaining = p.recurringRenewalDate ? getDaysUntil(p.recurringRenewalDate, today) : 0;
          return {
            projectId: p.projectId,
            projectTitle: p.projectTitle,
            clientName: p.clientName || 'Cliente sin nombre',
            clientPhone: p.clientPhone || null,
            recurringAmount: p.recurringAmount,
            recurringCurrency: p.recurringCurrency,
            recurringPeriod: p.recurringPeriod,
            recurringRenewalDate: p.recurringRenewalDate,
            daysRemaining,
            isOverdue: daysRemaining < 0,
          };
        })
        .sort((a, b) => a.daysRemaining - b.daysRemaining);

      return { pendingMilestones, recurringAlerts };
    },

    /** Historial de cobros (hitos PAID + renovaciones recurrentes) con totales por moneda. */
    async getHistory() {
      const [paidMilestones, paidRecurring] = await Promise.all([
        repo.listPaidMilestones(),
        repo.listPaidRecurringPayments(),
      ]);

      const milestoneItems = paidMilestones.map((m) => ({
        ...m,
        kind: 'MILESTONE' as const,
      }));

      const recurringItems = paidRecurring.map((r) => ({
        id: r.id,
        budgetId: '',
        projectId: r.projectId,
        projectTitle: r.projectTitle,
        projectCategory: r.projectCategory,
        clientId: r.clientId,
        clientName: r.clientName,
        clientPhone: r.clientPhone,
        milestoneTitle: r.period === 'MONTHLY' ? 'Renovación Mensual' : 'Renovación Anual',
        amount: r.amount,
        percentage: 100,
        currency: r.currency,
        paidAt: r.paidAt,
        dueDate: r.renewalDate,
        paymentMethod: r.paymentMethod,
        paymentNote: r.paymentNote,
        kind: 'RECURRING' as const,
      }));

      const history = [...milestoneItems, ...recurringItems].sort((a, b) =>
        String(b.paidAt).localeCompare(String(a.paidAt)),
      );
      const totalCollected = history.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
      const collectedByCurrency = summarizeByCurrency(history);
      return { history, totalCollected, collectedByCurrency, totalCount: history.length };
    },

    /** Métricas globales de caja: en la calle (PENDING), cobrado (PAID + renovaciones), recurrentes y proyectos. */
    async getMetrics() {
      const [allProjects, allMilestones, allRecurringPayments] = await Promise.all([
        repo.listAllProjects(),
        repo.listAllMilestonesWithCurrency(),
        repo.listAllRecurringPayments(),
      ]);
      const { totalPaid, totalPending } = sumMilestones(allMilestones);
      const recurringCollected = allRecurringPayments.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
      const pendingByCurrency = summarizeByCurrency(allMilestones.filter((m) => m.status === 'PENDING'));
      const collectedByCurrency = summarizeByCurrency([
        ...allMilestones.filter((m) => m.status === 'PAID'),
        ...allRecurringPayments,
      ]);

      return {
        totalInTheStreet: totalPending,
        totalCollected: Math.round((totalPaid + recurringCollected) * 100) / 100,
        pendingByCurrency,
        collectedByCurrency,
        ...summarizeRecurring(allProjects),
        activeProjectsCount: allProjects.filter((p) => p.status === 'IN_PROGRESS').length,
        totalProjectsCount: allProjects.length,
      };
    },
  };
}

export type FinanceService = ReturnType<typeof createFinanceService>;
