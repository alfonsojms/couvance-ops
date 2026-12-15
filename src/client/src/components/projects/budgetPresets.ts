import type { BudgetWithMilestones } from '../../lib/types';
import { formatCurrency } from '../../lib/utils';

export type BudgetPreset = '50-50' | '40-30-30' | '100';
export type BudgetPresetSelection = BudgetPreset | 'custom';

export interface PresetMilestone {
  title: string;
  percentage: number;
  amount: number;
}

export interface MilestoneDraftItem {
  id: string;
  title: string;
  percentageInput: string;
  dueDate: string;
}

export interface ComputedDraftMilestone extends MilestoneDraftItem {
  percentage: number;
  amount: number;
}

let milestoneSeq = 0;

export function createMilestoneId(): string {
  milestoneSeq += 1;
  return `ms-${milestoneSeq}`;
}

const PRESET_MILESTONES: Record<BudgetPreset, { title: string; percentage: number }[]> = {
  '50-50': [
    { title: '50% Anticipo de inicio', percentage: 50 },
    { title: '50% Entrega y lanzamiento final', percentage: 50 },
  ],
  '40-30-30': [
    { title: '40% Anticipo inicial', percentage: 40 },
    { title: '30% Aprobación de diseño y maquetación', percentage: 30 },
    { title: '30% Entrega final y pase a producción', percentage: 30 },
  ],
  '100': [{ title: '100% Pago único total', percentage: 100 }],
};

/**
 * Hitos del preset con montos enteros (RN-01): cada hito redondea su porcentaje
 * y el último absorbe el residuo para que la suma sea exactamente el total.
 */
export function calculatePresetMilestones(preset: BudgetPreset, budgetTotal: number): PresetMilestone[] {
  const total = Math.max(0, Math.round(budgetTotal || 0));
  const raw = PRESET_MILESTONES[preset];

  let sum = 0;
  return raw.map((item, index) => {
    let amount = Math.round((total * item.percentage) / 100);
    if (index === raw.length - 1) {
      amount = total - sum; // El último hito absorbe la diferencia exacta
    } else {
      sum += amount;
    }
    return { ...item, amount };
  });
}

export function getPresetDraftItems(preset: BudgetPreset): MilestoneDraftItem[] {
  return PRESET_MILESTONES[preset].map((item) => ({
    id: createMilestoneId(),
    title: item.title,
    percentageInput: String(item.percentage),
    dueDate: '',
  }));
}

export function parsePercentageInput(value: string | number | undefined): number {
  if (typeof value === 'number') {
    return Math.min(100, Math.max(0, Math.round(value || 0)));
  }
  const digits = (value ?? '').replace(/[^0-9]/g, '');
  if (!digits) return 0;
  return Math.min(100, parseInt(digits, 10));
}

/**
 * Hitos editables con montos enteros (RN-01): el último hito absorbe el residuo.
 */
export function calculateCustomMilestones(items: MilestoneDraftItem[], budgetTotal: number): ComputedDraftMilestone[] {
  const total = Math.max(0, Math.round(budgetTotal || 0));
  let sum = 0;

  return items.map((item, index) => {
    const pct = parsePercentageInput(item.percentageInput ?? (item as unknown as { percentage?: number }).percentage);
    let amount = Math.round((total * pct) / 100);
    if (index === items.length - 1) {
      amount = total - sum;
    } else {
      sum += amount;
    }
    return { ...item, percentage: pct, amount };
  });
}

/** Reparte 100% equitativamente entre todos los hitos (el último absorbe el residuo). */
export function distributeEqually(items: MilestoneDraftItem[]): MilestoneDraftItem[] {
  if (items.length === 0) return items;
  const base = Math.floor(100 / items.length);
  const remainder = 100 - base * items.length;
  return items.map((item, index) => ({
    ...item,
    percentageInput: String(index === items.length - 1 ? base + remainder : base),
  }));
}

/** Ajusta el último hito para que la suma sea 100%; devuelve null si el último quedaría < 1%. */
export function adjustLastMilestoneTo100(items: MilestoneDraftItem[]): MilestoneDraftItem[] | null {
  if (items.length === 0) return null;
  const prefixSum = items.slice(0, -1).reduce((acc, item) => acc + parsePercentageInput(item.percentageInput), 0);
  const remaining = 100 - prefixSum;
  if (remaining < 1 || remaining > 100) return null;
  return items.map((item, index) =>
    index === items.length - 1 ? { ...item, percentageInput: String(remaining) } : item,
  );
}

/** Texto del resumen de la cotización que se copia para enviar al cliente. */
export function buildBudgetSummary(budget: BudgetWithMilestones, projectTitle: string): string {
  const lines = [
    `*Cotización: ${budget.title}*`,
    `Proyecto: ${projectTitle}`,
    `Total: ${formatCurrency(budget.totalAmount, budget.currency)}`,
    '',
    '*Distribución de pagos acordada:*',
  ];

  if (budget.milestones && budget.milestones.length > 0) {
    for (const m of budget.milestones) {
      lines.push(`• ${m.title} (${m.percentage}%): ${formatCurrency(m.amount, budget.currency)}`);
    }
  }

  lines.push('');
  lines.push('¡Quedamos a tu disposición para dar inicio!');
  return lines.join('\n');
}
