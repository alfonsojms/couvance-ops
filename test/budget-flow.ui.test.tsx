// @vitest-environment jsdom
import React, { useState } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { BudgetsDialog } from '../src/client/src/components/projects/BudgetsDialog';
import { BudgetPresetForm } from '../src/client/src/components/projects/BudgetPresetForm';
import { BudgetHistory } from '../src/client/src/components/projects/BudgetHistory';
import {
  adjustLastMilestoneTo100,
  calculateCustomMilestones,
  createMilestoneId,
  distributeEqually,
  getPresetDraftItems,
  type BudgetPreset,
  type BudgetPresetSelection,
  type MilestoneDraftItem,
} from '../src/client/src/components/projects/budgetPresets';
import type { BudgetFormErrors, BudgetModalTab } from '../src/client/src/hooks/useProjectBudgets';

function TestBudgetFlowHarness({ initialTab = 'form' }: { initialTab?: BudgetModalTab }) {
  const [open, setOpen] = useState(true);
  const [activeTab, setActiveTab] = useState<BudgetModalTab>(initialTab);
  const [title, setTitle] = useState('Landing Corporativa');
  const [totalInput, setTotalInput] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [preset, setPreset] = useState<BudgetPresetSelection>('50-50');
  const [drafts, setDrafts] = useState<MilestoneDraftItem[]>(() => getPresetDraftItems('50-50'));
  const [errors, setErrors] = useState<BudgetFormErrors>({});

  const total = totalInput ? parseInt(totalInput, 10) : 0;
  const calculated = calculateCustomMilestones(drafts, total);
  const percentageSum = calculated.reduce((acc, m) => acc + m.percentage, 0);

  const handlePresetChange = (next: BudgetPreset) => {
    setPreset(next);
    setDrafts(getPresetDraftItems(next));
    setErrors({});
  };

  const handleSubmit = async (): Promise<BudgetFormErrors | null> => {
    const nextErrors: BudgetFormErrors = {};
    if (!title.trim()) nextErrors.title = 'Ingresa un concepto para la cotización.';
    if (!total || total < 1) nextErrors.total = 'Ingresa un monto entero mayor a 0.';
    if (percentageSum !== 100) nextErrors.percentageSum = `La suma actual es ${percentageSum}%.`;
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return nextErrors;
    }
    setErrors({});
    return null;
  };

  return (
    <BudgetsDialog
      open={open}
      onOpenChange={setOpen}
      projectTitle="Landing Corporativa"
      activeTab={activeTab}
      onTabChange={setActiveTab}
      budgetsCount={0}
      isEditing={false}
      historyPanel={
        <BudgetHistory
          budgets={[]}
          approvingBudgetId={null}
          actionBudgetId={null}
          busyMilestoneId={null}
          onCopySummary={vi.fn()}
          onEdit={vi.fn()}
          onSend={vi.fn()}
          onReject={vi.fn()}
          onApprove={vi.fn()}
          onUpdateMilestoneDueDate={vi.fn()}
          onUnpayMilestone={vi.fn()}
          onCreateNew={() => setActiveTab('form')}
        />
      }
      formPanel={
        <BudgetPresetForm
          isEditing={false}
          title={title}
          totalInput={totalInput}
          total={total}
          currency={currency}
          preset={preset}
          milestones={calculated}
          percentageSum={percentageSum}
          errors={errors}
          submitting={false}
          onTitleChange={(v) => {
            setTitle(v);
            setErrors((p) => ({ ...p, title: undefined }));
          }}
          onTotalInputChange={(v) => {
            setTotalInput(v.replace(/[^0-9]/g, ''));
            setErrors((p) => ({ ...p, total: undefined }));
          }}
          onCurrencyChange={setCurrency}
          onPresetChange={handlePresetChange}
          onUpdateMilestone={(idx, patch) => {
            setDrafts((prev) => prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
            if (patch.percentageInput !== undefined) setPreset('custom');
          }}
          onAddMilestone={() => {
            setPreset('custom');
            setDrafts((prev) => [
              ...prev,
              { id: createMilestoneId(), title: `Hito ${prev.length + 1}`, percentageInput: '', dueDate: '' },
            ]);
          }}
          onRemoveMilestone={(idx) => {
            setPreset('custom');
            setDrafts((prev) => (prev.length <= 1 ? prev : prev.filter((_, i) => i !== idx)));
          }}
          onBalanceEqually={() => {
            setPreset('custom');
            setDrafts((prev) => distributeEqually(prev));
          }}
          onFixLastMilestone={() => {
            const fixed = adjustLastMilestoneTo100(drafts);
            if (fixed) {
              setPreset('custom');
              setDrafts(fixed);
            }
          }}
          onCancelEdit={vi.fn()}
          onSubmit={handleSubmit}
          onClose={() => setOpen(false)}
        />
      }
    />
  );
}

describe('UI & Accessibility — Flujo de Cotizaciones', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('soporta navegación por teclado ArrowRight/ArrowLeft en el tablist', () => {
    render(<TestBudgetFlowHarness initialTab="form" />);

    const formTab = screen.getByRole('tab', { name: /Nueva cotización/i });
    const historyTab = screen.getByRole('tab', { name: /Historial \(0\)/i });

    expect(formTab).toHaveAttribute('aria-selected', 'true');
    expect(historyTab).toHaveAttribute('aria-selected', 'false');

    fireEvent.keyDown(formTab, { key: 'ArrowRight' });
    expect(historyTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText(/No hay presupuestos creados aún/i)).toBeInTheDocument();

    fireEvent.keyDown(historyTab, { key: 'ArrowLeft' });
    expect(formTab).toHaveAttribute('aria-selected', 'true');
  });

  it('todos los inputs principales tienen labels accesibles y el monto inicia vacío sin 0 pegajoso', () => {
    render(<TestBudgetFlowHarness />);

    const titleInput = screen.getByLabelText(/Concepto de la cotización/i) as HTMLInputElement;
    const amountInput = screen.getByLabelText(/Monto total \(entero\)/i) as HTMLInputElement;
    const currencySelect = screen.getByLabelText(/Moneda/i);
    const milestone1Title = screen.getByLabelText(/Nombre del hito 1/i);
    const milestone1Pct = screen.getByLabelText(/Porcentaje del hito 1/i);
    const milestone1Date = screen.getByLabelText(/Fecha estimada del hito 1/i);

    expect(titleInput.value).toBe('Landing Corporativa');
    expect(amountInput.value).toBe('');
    expect(currencySelect).toBeInTheDocument();
    expect(milestone1Title).toBeInTheDocument();
    expect(milestone1Pct).toBeInTheDocument();
    expect(milestone1Date).toBeInTheDocument();
  });

  it('permite balancear porcentajes con Repartir igual y Ajustar último hito a 100%', () => {
    render(<TestBudgetFlowHarness />);

    const pct1 = screen.getByLabelText(/Porcentaje del hito 1/i) as HTMLInputElement;
    fireEvent.change(pct1, { target: { value: '30' } });

    expect(screen.getByText(/Faltan 20% para llegar a 100%/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Ajustar último hito a 100%/i }));
    expect(screen.getByText(/Suma: 100% — Listo para guardar/i)).toBeInTheDocument();
    expect((screen.getByLabelText(/Porcentaje del hito 2/i) as HTMLInputElement).value).toBe('70');

    fireEvent.click(screen.getByRole('button', { name: /Agregar hito/i }));
    fireEvent.change(screen.getByLabelText(/Porcentaje del hito 3/i), { target: { value: '10' } });
    fireEvent.click(screen.getByRole('button', { name: /Repartir igual/i }));
    expect(screen.getByText(/Suma: 100% — Listo para guardar/i)).toBeInTheDocument();
    expect((screen.getByLabelText(/Porcentaje del hito 3/i) as HTMLInputElement).value).toBe('34');
  });

  it('muestra errores accesibles con role=alert y enfoca el primer campo inválido al enviar', async () => {
    render(<TestBudgetFlowHarness />);

    const amountInput = screen.getByLabelText(/Monto total \(entero\)/i);
    fireEvent.click(screen.getByRole('button', { name: /Guardar cotización/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/Ingresa un monto entero mayor a 0/i);
    });
    expect(amountInput).toHaveAttribute('aria-invalid', 'true');
    expect(document.activeElement).toBe(amountInput);
  });

  it('enfoca el nuevo hito al agregarlo y preserva el foco al quitarlo', async () => {
    render(<TestBudgetFlowHarness />);

    fireEvent.click(screen.getByRole('button', { name: /Agregar hito/i }));
    const milestone3Title = screen.getByLabelText(/Nombre del hito 3/i);
    expect(document.activeElement).toBe(milestone3Title);

    const removeBtn = screen.getByRole('button', { name: /Quitar hito Hito 3/i });
    fireEvent.click(removeBtn);

    expect(screen.queryByLabelText(/Nombre del hito 3/i)).not.toBeInTheDocument();
    await waitFor(() => {
      expect(document.activeElement).toBe(screen.getByLabelText(/Nombre del hito 2/i));
    });
  });
});
