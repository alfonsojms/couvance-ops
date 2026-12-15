import { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { CheckCircle2 } from 'lucide-react';
import type { PaymentDetailsInput, PaymentMethod } from '../../lib/types';
import { formatCurrency } from '../../lib/utils';
import { Button, Input } from '../ui';
import { PAYMENT_METHOD_LABELS } from './helpers';

export type PaymentConfirmTarget =
  | { kind: 'milestone'; id: string; title: string; subtitle: string; amount: number; currency: string }
  | { kind: 'recurring'; projectId: string; title: string; subtitle: string; amount: number; currency: string };

interface PaymentConfirmDialogProps {
  target: PaymentConfirmTarget | null;
  isProcessing: boolean;
  onClose: () => void;
  onConfirm: (details: PaymentDetailsInput) => void;
}

export function PaymentConfirmDialog({ target, isProcessing, onClose, onConfirm }: PaymentConfirmDialogProps) {
  const [paymentMethod, setPaymentMethod] = useState<string>('');
  const [paymentNote, setPaymentNote] = useState('');

  const handleConfirm = () => {
    const details: PaymentDetailsInput = {
      paymentMethod: paymentMethod ? (paymentMethod as PaymentMethod) : null,
      paymentNote: paymentNote.trim() || null,
    };
    onConfirm(details);
    setPaymentMethod('');
    setPaymentNote('');
  };

  return (
    <Dialog.Root
      open={Boolean(target)}
      onOpenChange={(open) => {
        if (!open && !isProcessing) {
          setPaymentMethod('');
          setPaymentNote('');
          onClose();
        }
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50" />
        <Dialog.Content className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[92vw] max-w-md bg-neutral-900 border border-neutral-800 rounded-xl p-6 shadow-2xl z-50">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-full bg-emerald-950/60 border border-[#BDEF00]/30 text-[#BDEF00] shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div className="space-y-1 min-w-0">
              <Dialog.Title className="text-base font-semibold text-neutral-100">
                {target?.kind === 'recurring' ? 'Confirmar renovación' : 'Confirmar cobro'}
              </Dialog.Title>
              <Dialog.Description className="text-xs text-neutral-400">
                {target?.title} · {target?.subtitle} —{' '}
                <strong className="text-[#BDEF00] font-mono">
                  {target ? formatCurrency(target.amount, target.currency) : ''}
                </strong>
              </Dialog.Description>
            </div>
          </div>

          <div className="space-y-3 mt-4">
            <div>
              <label htmlFor="payment-method-select" className="block text-xs font-medium text-neutral-300 mb-1">
                Medio de pago (opcional)
              </label>
              <select
                id="payment-method-select"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full h-9 rounded-md bg-neutral-950 border border-neutral-800 px-2.5 text-xs text-neutral-100 focus:outline-none focus:border-neutral-600"
              >
                <option value="">Sin especificar</option>
                {Object.entries(PAYMENT_METHOD_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="payment-note-input" className="block text-xs font-medium text-neutral-300 mb-1">
                Referencia / Nota (opcional)
              </label>
              <Input
                id="payment-note-input"
                type="text"
                maxLength={200}
                placeholder="Ej: Comprobante #4821"
                value={paymentNote}
                onChange={(e) => setPaymentNote(e.target.value)}
                className="text-xs h-9 bg-neutral-950 border-neutral-800"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 mt-6">
            <Button type="button" variant="ghost" onClick={onClose} disabled={isProcessing}>
              Cancelar
            </Button>
            <Button type="button" variant="primary" isLoading={isProcessing} onClick={handleConfirm}>
              Confirmar cobro
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
