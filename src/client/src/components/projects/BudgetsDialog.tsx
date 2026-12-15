import React, { useRef } from 'react';
import { Loader2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '../ui';
import type { BudgetModalTab } from '../../hooks/useProjectBudgets';

interface BudgetsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectTitle?: string;
  activeTab: BudgetModalTab;
  onTabChange: (tab: BudgetModalTab) => void;
  budgetsCount: number;
  isEditing: boolean;
  loading?: boolean;
  formPanel: React.ReactNode;
  historyPanel: React.ReactNode;
}

/** Modal de cotizaciones con pestañas accesibles (WAI-ARIA tablist) entre formulario e historial. */
export const BudgetsDialog: React.FC<BudgetsDialogProps> = ({
  open,
  onOpenChange,
  projectTitle,
  activeTab,
  onTabChange,
  budgetsCount,
  isEditing,
  loading = false,
  formPanel,
  historyPanel,
}) => {
  const formTabRef = useRef<HTMLButtonElement>(null);
  const historyTabRef = useRef<HTMLButtonElement>(null);

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, current: BudgetModalTab) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const next: BudgetModalTab = current === 'form' ? 'history' : 'form';
      onTabChange(next);
      (next === 'form' ? formTabRef : historyTabRef).current?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      onTabChange('form');
      formTabRef.current?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      onTabChange('history');
      historyTabRef.current?.focus();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100%-1.5rem)] max-w-2xl max-h-[88vh] overflow-y-auto p-4 sm:p-6">
        <DialogHeader className="mb-3">
          <DialogTitle>Cotizaciones — {projectTitle}</DialogTitle>
          <DialogDescription>
            Crea presupuestos con presets automáticos y apruébalos con un solo clic.
          </DialogDescription>
        </DialogHeader>

        {/* Navegación por pestañas WAI-ARIA */}
        <div
          role="tablist"
          aria-label="Secciones de cotizaciones"
          className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-neutral-950 border border-neutral-800 mb-4"
        >
          <button
            ref={formTabRef}
            id="budgets-tab-form"
            role="tab"
            type="button"
            aria-selected={activeTab === 'form'}
            aria-controls="budgets-panel-form"
            tabIndex={activeTab === 'form' ? 0 : -1}
            onClick={() => onTabChange('form')}
            onKeyDown={(e) => handleTabKeyDown(e, 'form')}
            className={`min-h-[40px] px-3 py-2 rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#004BFF] ${
              activeTab === 'form'
                ? 'bg-neutral-800 text-white shadow-sm'
                : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-900/60'
            }`}
          >
            {isEditing ? 'Editar borrador' : 'Nueva cotización'}
          </button>

          <button
            ref={historyTabRef}
            id="budgets-tab-history"
            role="tab"
            type="button"
            aria-selected={activeTab === 'history'}
            aria-controls="budgets-panel-history"
            tabIndex={activeTab === 'history' ? 0 : -1}
            onClick={() => onTabChange('history')}
            onKeyDown={(e) => handleTabKeyDown(e, 'history')}
            className={`min-h-[40px] px-3 py-2 rounded-md text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#004BFF] ${
              activeTab === 'history'
                ? 'bg-neutral-800 text-white shadow-sm'
                : 'text-neutral-400 hover:text-neutral-200 hover:bg-neutral-900/60'
            }`}
          >
            Historial ({budgetsCount})
          </button>
        </div>

        {loading ? (
          <div
            role="status"
            aria-live="polite"
            className="flex items-center justify-center gap-2 py-10 text-xs text-neutral-400"
          >
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            <span>Cargando cotizaciones...</span>
          </div>
        ) : (
          <>
            <div
              id="budgets-panel-form"
              role="tabpanel"
              aria-labelledby="budgets-tab-form"
              hidden={activeTab !== 'form'}
            >
              {activeTab === 'form' ? formPanel : null}
            </div>

            <div
              id="budgets-panel-history"
              role="tabpanel"
              aria-labelledby="budgets-tab-history"
              hidden={activeTab !== 'history'}
            >
              {activeTab === 'history' ? historyPanel : null}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};
