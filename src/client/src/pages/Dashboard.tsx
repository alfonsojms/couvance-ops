import React from 'react';
import type { PaidMilestone } from '../lib/types';
import { useDashboardData } from '../hooks/useDashboardData';
import { useDashboardHistorySearch, useDashboardPendingSearch, useDashboardSubTab } from '../hooks/useDashboardView';
import { DashboardHeader } from '../components/dashboard/DashboardHeader';
import { MetricsRow } from '../components/dashboard/MetricsRow';
import { SubTabBar } from '../components/dashboard/SubTabBar';
import { PendingView } from '../components/dashboard/PendingView';
import { HistoryView } from '../components/dashboard/HistoryView';
import { PayAllDialog } from '../components/dashboard/PayAllDialog';
import { PaymentConfirmDialog } from '../components/dashboard/PaymentConfirmDialog';

export type PaidMilestoneDTO = PaidMilestone;

export interface DashboardProps {
  initialSubTab?: 'pending' | 'history';
  onSubTabChange?: (tab: 'pending' | 'history') => void;
  onOpenProject?: (projectId: string, openBudgets?: boolean) => void;
}

// Contenedor del Radar: conecta los hooks de datos y de vista con los componentes presentacionales.
export const Dashboard: React.FC<DashboardProps> = ({ initialSubTab = 'pending', onSubTabChange, onOpenProject }) => {
  const { activeSubTab, switchSubTab } = useDashboardSubTab(initialSubTab, onSubTabChange);
  const data = useDashboardData();
  const { pendingSearch, setPendingSearch, filteredPendingMilestones, filteredRecurringAlerts } =
    useDashboardPendingSearch(data.pendingMilestones, data.recurringAlerts);
  const {
    historySearch,
    setHistorySearch,
    historyPeriod,
    setHistoryPeriod,
    filteredPaidMilestones,
    filteredTotalCollected,
  } = useDashboardHistorySearch(data.paidMilestones);

  return (
    <div className="space-y-5 sm:space-y-6 max-w-7xl mx-auto">
      <DashboardHeader loading={data.loading} onRefresh={data.reload} />

      <MetricsRow metrics={data.metrics} activeSubTab={activeSubTab} onSwitchSubTab={switchSubTab} />

      <SubTabBar
        activeSubTab={activeSubTab}
        pendingCount={data.pendingMilestones.length}
        recurringCount={data.recurringAlerts.length}
        paidCount={data.paidMilestones.length}
        onSwitchSubTab={switchSubTab}
        pendingSearch={pendingSearch}
        onPendingSearchChange={setPendingSearch}
        historySearch={historySearch}
        onHistorySearchChange={setHistorySearch}
      />

      {activeSubTab === 'pending' ? (
        <PendingView
          recurringAlerts={filteredRecurringAlerts}
          pendingMilestones={filteredPendingMilestones}
          pendingSearch={pendingSearch}
          processingId={data.processingId}
          onRenew={data.openPaymentConfirm}
          onPay={data.openPaymentConfirm}
          onOpenPayAll={data.openPayAll}
          onOpenProject={onOpenProject}
        />
      ) : null}

      {activeSubTab === 'history' ? (
        <HistoryView
          milestones={filteredPaidMilestones}
          totalAmount={filteredTotalCollected}
          historySearch={historySearch}
          historyPeriod={historyPeriod}
          onPeriodChange={setHistoryPeriod}
        />
      ) : null}

      <PaymentConfirmDialog
        target={data.paymentTarget}
        isProcessing={Boolean(data.processingId && !data.processingId.startsWith('budget-'))}
        onClose={data.closePaymentConfirm}
        onConfirm={data.confirmPayment}
      />

      <PayAllDialog
        target={data.payAllTarget}
        isProcessing={data.processingId?.startsWith('budget-')}
        onClose={data.closePayAll}
        onConfirm={data.confirmPayAll}
      />
    </div>
  );
};
