import * as Dialog from '@radix-ui/react-dialog';
import { Trash2 } from 'lucide-react';
import type { ProjectListItem } from '../../lib/types';
import { Button } from '../ui';

interface DeleteProjectDialogProps {
  project: ProjectListItem | null;
  deleting: boolean;
  onDismiss: () => void;
  onConfirm: () => void;
}

// Confirmación para eliminar un proyecto en estado Prospecto sin cobros.
export function DeleteProjectDialog({ project, deleting, onDismiss, onConfirm }: DeleteProjectDialogProps) {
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
            <div className="p-2 rounded-full bg-rose-950/60 border border-rose-500/30 text-rose-400 shrink-0">
              <Trash2 className="w-5 h-5" />
            </div>
            <div className="space-y-2">
              <Dialog.Title className="text-base font-semibold text-neutral-100">
                ¿Eliminar proyecto en Prospecto?
              </Dialog.Title>
              <Dialog.Description className="text-xs text-neutral-400 leading-relaxed">
                Se eliminará permanentemente <strong className="text-neutral-200">{project?.title}</strong> junto con
                sus presupuestos en borrador. Esta acción no se puede deshacer.
              </Dialog.Description>
            </div>
          </div>

          <div className="flex justify-end gap-2 mt-6">
            <Button type="button" variant="ghost" onClick={onDismiss} disabled={deleting}>
              Cancelar
            </Button>
            <Button type="button" variant="danger" isLoading={deleting} onClick={onConfirm}>
              Eliminar proyecto
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
