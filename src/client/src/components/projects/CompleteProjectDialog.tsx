import * as Dialog from '@radix-ui/react-dialog';
import { AlertTriangle } from 'lucide-react';
import type { ProjectListItem } from '../../lib/types';
import { formatCurrency } from '../../lib/utils';
import { Button } from '../ui';

interface CompleteProjectDialogProps {
  project: ProjectListItem | null;
  onDismiss: () => void;
  onConfirm: () => void;
}

// Confirmación al completar un proyecto que sigue en Prospecto o tiene saldo pendiente.
export function CompleteProjectDialog({ project, onDismiss, onConfirm }: CompleteProjectDialogProps) {
  const isProspect = project?.status === 'PROSPECT';
  const hasPending = (project?.totalPending ?? 0) > 0;

  return (
    <Dialog.Root
      open={Boolean(project)}
      onOpenChange={(open) => {
        if (!open) onDismiss();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50" />
        <Dialog.Content className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[92vw] max-w-md bg-neutral-900 border border-neutral-800 rounded-xl p-6 shadow-2xl z-50">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-full bg-amber-950/60 border border-amber-500/30 text-amber-400 shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="space-y-2">
              <Dialog.Title className="text-base font-semibold text-neutral-100">
                ¿Marcar proyecto como completado?
              </Dialog.Title>
              <Dialog.Description className="text-xs text-neutral-400 leading-relaxed space-y-1">
                <span className="block">
                  Estás por completar <strong className="text-neutral-200">{project?.title}</strong>.
                </span>
                {isProspect ? (
                  <span className="block text-amber-400">• Este proyecto aún está en estado Prospecto.</span>
                ) : null}
                {hasPending ? (
                  <span className="block text-amber-400">
                    • Tiene un saldo pendiente de {formatCurrency(project?.totalPending ?? 0)}.
                  </span>
                ) : null}
              </Dialog.Description>
            </div>
          </div>

          <div className="flex justify-end gap-2 mt-6">
            <Button type="button" variant="ghost" onClick={onDismiss}>
              Cancelar
            </Button>
            <Button type="button" variant="primary" onClick={onConfirm}>
              Confirmar y completar
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
