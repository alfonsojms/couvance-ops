import React from 'react';
import { CheckCircle, Copy, Pencil, RotateCcw, Send, Trash2, XCircle } from 'lucide-react';
import type { BudgetWithMilestones } from '../../lib/types';
import { formatCurrency } from '../../lib/utils';
import { Button, Badge, BadgeStatus } from '../ui';

interface BudgetHistoryProps {
  budgets: BudgetWithMilestones[];
  approvingBudgetId: string | null;
  actionBudgetId: string | null;
  busyMilestoneId: string | null;
  onCopySummary: (budget: BudgetWithMilestones) => void;
  onEdit: (budget: BudgetWithMilestones) => void;
  onSend: (budgetId: string) => void;
  onReject: (budgetId: string) => void;
  onDelete?: (budgetId: string) => void;
  onApprove: (budgetId: string) => void;
  onUpdateMilestoneDueDate: (milestoneId: string, dueDate: string | null) => void;
  onUnpayMilestone: (milestoneId: string) => void;
}

/** Historial de presupuestos del proyecto con sus hitos y acciones. */
export const BudgetHistory: React.FC<BudgetHistoryProps> = ({
  budgets,
  approvingBudgetId,
  actionBudgetId,
  busyMilestoneId,
  onCopySummary,
  onEdit,
  onSend,
  onReject,
  onDelete,
  onApprove,
  onUpdateMilestoneDueDate,
  onUnpayMilestone,
}) => (
  <div className="space-y-3 mb-5">
    <h4 className="text-xs font-semibold text-neutral-300 uppercase tracking-wider">Historial de Presupuestos</h4>

    {budgets.length === 0 ? (
      <p className="text-xs text-neutral-500 italic p-3 rounded-lg bg-neutral-950/40 border border-neutral-850">
        No hay presupuestos creados aún para este proyecto.
      </p>
    ) : (
      <div className="space-y-3">
        {budgets.map((b) => {
          const isDecidable = b.status === 'DRAFT' || b.status === 'SENT';
          const isBusy = actionBudgetId === b.id;

          return (
            <div key={b.id} className="p-3.5 sm:p-4 rounded-xl bg-neutral-950/80 border border-neutral-800 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-sm font-semibold text-neutral-100 block sm:inline truncate">{b.title}</span>
                  <span className="text-xs text-neutral-400 font-mono sm:ml-2 block sm:inline">
                    {formatCurrency(b.totalAmount, b.currency)}
                  </span>
                </div>
                <Badge status={b.status as BadgeStatus} />
              </div>

              {/* Hitos */}
              {b.milestones && b.milestones.length > 0 ? (
                <div className="space-y-1.5 text-xs font-mono">
                  {b.milestones.map((m) => (
                    <div
                      key={m.id}
                      className="flex flex-wrap items-center justify-between text-neutral-400 bg-neutral-900/60 px-3 py-1.5 rounded border border-neutral-850 gap-2"
                    >
                      <span className="truncate">
                        {m.title} ({m.percentage}%)
                      </span>
                      <div className="flex items-center gap-2 shrink-0 flex-wrap">
                        {m.status === 'PENDING' ? (
                          <input
                            type="date"
                            value={m.dueDate || ''}
                            disabled={busyMilestoneId === m.id}
                            onChange={(e) => onUpdateMilestoneDueDate(m.id, e.target.value || null)}
                            aria-label={`Vencimiento de ${m.title}`}
                            className="h-6 px-1.5 rounded bg-neutral-950 border border-neutral-800 text-[11px] text-neutral-300"
                          />
                        ) : null}
                        <span className="text-neutral-200 font-semibold">{formatCurrency(m.amount, b.currency)}</span>
                        <Badge status={m.status as BadgeStatus} />
                        {m.status === 'PAID' ? (
                          <button
                            type="button"
                            disabled={busyMilestoneId === m.id}
                            onClick={() => onUnpayMilestone(m.id)}
                            title="Revertir cobro a pendiente"
                            className="inline-flex items-center gap-1 text-[11px] text-neutral-400 hover:text-amber-400 transition-colors"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Deshacer</span>
                          </button>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}

              {/* Botones de acción del presupuesto */}
              <div className="flex flex-wrap items-center justify-between pt-2 border-t border-neutral-800/60 gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  touchFriendly
                  onClick={() => onCopySummary(b)}
                  className="text-xs text-neutral-300 hover:text-neutral-100"
                >
                  <Copy className="w-3.5 h-3.5 mr-1 text-neutral-400 shrink-0" />
                  <span>Copiar resumen</span>
                </Button>

                <div className="flex flex-wrap items-center gap-1.5">
                  {b.status === 'REJECTED' && onDelete ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      touchFriendly
                      disabled={isBusy}
                      onClick={() => onDelete(b.id)}
                      className="text-xs text-neutral-400 hover:text-rose-400"
                    >
                      <Trash2 className="w-3.5 h-3.5 mr-1 shrink-0" />
                      <span>Eliminar</span>
                    </Button>
                  ) : null}

                  {isDecidable ? (
                    <>
                      {b.status === 'DRAFT' ? (
                        <>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            touchFriendly
                            disabled={isBusy}
                            onClick={() => onEdit(b)}
                            className="text-xs text-neutral-300 hover:text-amber-400"
                          >
                            <Pencil className="w-3.5 h-3.5 mr-1 shrink-0" />
                            <span>Editar</span>
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            touchFriendly
                            disabled={isBusy}
                            onClick={() => onSend(b.id)}
                            className="text-xs text-neutral-300 hover:text-sky-400"
                          >
                            <Send className="w-3.5 h-3.5 mr-1 shrink-0" />
                            <span>Marcar enviado</span>
                          </Button>
                          {onDelete ? (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              touchFriendly
                              disabled={isBusy}
                              onClick={() => onDelete(b.id)}
                              className="text-xs text-neutral-400 hover:text-rose-400"
                            >
                              <Trash2 className="w-3.5 h-3.5 mr-1 shrink-0" />
                              <span>Eliminar</span>
                            </Button>
                          ) : null}
                        </>
                      ) : null}

                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        touchFriendly
                        disabled={isBusy}
                        onClick={() => onReject(b.id)}
                        className="text-xs text-neutral-400 hover:text-rose-400"
                      >
                        <XCircle className="w-3.5 h-3.5 mr-1 shrink-0" />
                        <span>Rechazar</span>
                      </Button>

                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        touchFriendly
                        isLoading={approvingBudgetId === b.id}
                        onClick={() => onApprove(b.id)}
                        className="bg-[#BDEF00] hover:bg-[#cbff00] text-neutral-950 font-semibold shadow-[0_0_12px_rgba(189,239,0,0.25)] border-[#BDEF00]/40 justify-center"
                      >
                        <CheckCircle className="w-3.5 h-3.5 mr-1 shrink-0" />
                        <span>Aprobar Presupuesto</span>
                      </Button>
                    </>
                  ) : null}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    )}
  </div>
);
