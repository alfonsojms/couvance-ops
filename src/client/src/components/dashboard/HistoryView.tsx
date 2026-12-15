import { Receipt } from 'lucide-react';
import type { PaidMilestone } from '../../lib/types';
import { cn, formatCurrency } from '../../lib/utils';
import { Card } from '../ui';
import { PaidMilestoneCard } from './PaidMilestoneCard';
import type { HistoryPeriodFilter } from './helpers';

const PERIOD_OPTIONS: { id: HistoryPeriodFilter; label: string }[] = [
  { id: 'ALL', label: 'Todo' },
  { id: 'THIS_MONTH', label: 'Este mes' },
  { id: 'LAST_MONTH', label: 'Mes anterior' },
  { id: 'THIS_YEAR', label: 'Este año' },
];

interface HistoryViewProps {
  milestones: PaidMilestone[];
  totalAmount: number;
  historySearch: string;
  historyPeriod?: HistoryPeriodFilter;
  onPeriodChange?: (period: HistoryPeriodFilter) => void;
}

// Formatea el total filtrado respetando múltiples monedas cuando existen.
function formatFilteredTotals(milestones: PaidMilestone[], fallbackAmount: number): string {
  const byCurrency: Record<string, number> = {};
  for (const m of milestones) {
    const curr = m.currency || 'USD';
    byCurrency[curr] = (byCurrency[curr] || 0) + (Number(m.amount) || 0);
  }
  const entries = Object.entries(byCurrency).filter(([, amount]) => amount !== 0);
  if (entries.length === 0) return formatCurrency(fallbackAmount);
  return entries.map(([curr, amount]) => formatCurrency(amount, curr)).join(' · ');
}

// Vista 2: Historial de Cobros (Desglose de Ganancias)
export function HistoryView({
  milestones,
  totalAmount,
  historySearch,
  historyPeriod = 'ALL',
  onPeriodChange,
}: HistoryViewProps) {
  const isFiltered = Boolean(historySearch) || historyPeriod !== 'ALL';

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <Receipt className="w-4 h-4 text-[#BDEF00]" />
          <h2 className="text-sm font-semibold text-neutral-200">
            Historial de Cobros Registrados ({milestones.length})
          </h2>
          {onPeriodChange ? (
            <div className="flex items-center gap-1 ml-1" role="group" aria-label="Filtrar por período">
              {PERIOD_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onPeriodChange(opt.id)}
                  className={cn(
                    'px-2 py-0.5 rounded text-[11px] font-medium transition-colors border',
                    historyPeriod === opt.id
                      ? 'bg-neutral-800 text-[#d4ff33] border-[#BDEF00]/40'
                      : 'bg-neutral-900/60 text-neutral-400 border-neutral-800 hover:text-neutral-200',
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          ) : null}
        </div>
        {isFiltered ? (
          <span className="text-[11px] text-neutral-400 font-mono">
            Filtrado: {formatFilteredTotals(milestones, totalAmount)} ({milestones.length} hitos)
          </span>
        ) : (
          <span className="text-[11px] text-neutral-500 font-mono">Ordenados por fecha de cobro más reciente</span>
        )}
      </div>

      {milestones.length === 0 ? (
        <Card className="p-8 text-center bg-neutral-900/30 border-neutral-800/80">
          <Receipt className="w-8 h-8 text-neutral-600 mx-auto mb-2" />
          <p className="text-sm text-neutral-300 font-medium">
            {historySearch ? 'No se encontraron cobros con ese filtro' : 'Aún no hay cobros registrados'}
          </p>
          <p className="text-xs text-neutral-500 mt-1">
            {historySearch
              ? 'Probá buscando con otro nombre de cliente o proyecto.'
              : 'Cuando marques un hito como cobrado aparecerá detallado acá con su fecha e importe.'}
          </p>
        </Card>
      ) : (
        <div className="space-y-2.5 sm:space-y-3">
          {milestones.map((m) => (
            <PaidMilestoneCard key={m.id} m={m} />
          ))}
        </div>
      )}
    </div>
  );
}
