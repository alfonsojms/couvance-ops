import { useCallback, useMemo, useState } from 'react';
import type { PaidMilestone, PendingMilestone, RecurringAlert } from '../lib/types';
import {
  filterPaidByPeriod,
  filterPaidMilestones,
  filterPendingMilestones,
  filterRecurringAlerts,
  sumAmounts,
  type DashboardSubTab,
  type HistoryPeriodFilter,
} from '../components/dashboard/helpers';
import { useChanged } from './useChanged';

// Pestaña activa del Radar, sincronizada con la prop inicial y notificada al padre.
export function useDashboardSubTab(initialSubTab: DashboardSubTab, onSubTabChange?: (tab: DashboardSubTab) => void) {
  const [activeSubTab, setActiveSubTab] = useState<DashboardSubTab>(initialSubTab);

  const initialChanged = useChanged([initialSubTab]);
  if (initialChanged && initialSubTab && initialSubTab !== activeSubTab) {
    setActiveSubTab(initialSubTab);
  }

  const switchSubTab = useCallback(
    (tab: DashboardSubTab) => {
      setActiveSubTab(tab);
      onSubTabChange?.(tab);
    },
    [onSubTabChange],
  );

  return { activeSubTab, switchSubTab };
}

// Búsqueda y filtro por período del historial de cobros.
export function useDashboardHistorySearch(paidMilestones: PaidMilestone[]) {
  const [historySearch, setHistorySearch] = useState('');
  const [historyPeriod, setHistoryPeriod] = useState<HistoryPeriodFilter>('ALL');

  const filteredPaidMilestones = useMemo(() => {
    const byPeriod = filterPaidByPeriod(paidMilestones, historyPeriod);
    return filterPaidMilestones(byPeriod, historySearch);
  }, [paidMilestones, historyPeriod, historySearch]);

  const filteredTotalCollected = useMemo(() => sumAmounts(filteredPaidMilestones), [filteredPaidMilestones]);

  return {
    historySearch,
    setHistorySearch,
    historyPeriod,
    setHistoryPeriod,
    filteredPaidMilestones,
    filteredTotalCollected,
  };
}

// Búsqueda del radar pendiente (hitos pendientes y alertas recurrentes).
export function useDashboardPendingSearch(pendingMilestones: PendingMilestone[], recurringAlerts: RecurringAlert[]) {
  const [pendingSearch, setPendingSearch] = useState('');

  const filteredPendingMilestones = useMemo(
    () => filterPendingMilestones(pendingMilestones, pendingSearch),
    [pendingMilestones, pendingSearch],
  );

  const filteredRecurringAlerts = useMemo(
    () => filterRecurringAlerts(recurringAlerts, pendingSearch),
    [recurringAlerts, pendingSearch],
  );

  return { pendingSearch, setPendingSearch, filteredPendingMilestones, filteredRecurringAlerts };
}
