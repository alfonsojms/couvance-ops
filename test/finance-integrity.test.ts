import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { calculateNextRenewalDate, computeProjectTotals } from '../src/server/modules/projects/domain';
import { summarizeByCurrency, summarizeRecurring } from '../src/server/modules/finance/domain';
import { createContractHarness } from './helpers/contract';

describe('Fase 3 — Integridad Financiera y Renovaciones', () => {
  it('calculateNextRenewalDate no desborda en fin de mes (2026-01-31 -> 2026-02-28, bisiesto -> 2024-02-29)', () => {
    expect(calculateNextRenewalDate('2026-01-31', 'MONTHLY')).toBe('2026-02-28');
    expect(calculateNextRenewalDate('2024-01-31', 'MONTHLY')).toBe('2024-02-29');
    expect(calculateNextRenewalDate('2024-02-29', 'ANNUALLY')).toBe('2025-02-28');
    expect(calculateNextRenewalDate('2026-12-15', 'MONTHLY')).toBe('2027-01-15');
  });

  it('computeProjectTotals solo suma presupuestos APPROVED en totalBudgeted', () => {
    const totals = computeProjectTotals([
      { status: 'DRAFT', totalAmount: 5000, milestones: [{ status: 'DRAFT', amount: 5000 }] },
      { status: 'SENT', totalAmount: 3000, milestones: [{ status: 'DRAFT', amount: 3000 }] },
      {
        status: 'APPROVED',
        totalAmount: 1200,
        milestones: [
          { status: 'PAID', amount: 600 },
          { status: 'PENDING', amount: 600 },
        ],
      },
    ]);
    expect(totals.totalBudgeted).toBe(1200);
    expect(totals.totalPaid).toBe(600);
    expect(totals.totalPending).toBe(600);
  });

  it('summarizeByCurrency y summarizeRecurring separan montos por moneda', () => {
    expect(
      summarizeByCurrency([
        { currency: 'USD', amount: 1000 },
        { currency: 'ARS', amount: 250000 },
        { currency: 'USD', amount: 500 },
      ]),
    ).toEqual({ USD: 1500, ARS: 250000 });

    const rec = summarizeRecurring([
      {
        hasRecurring: 1,
        status: 'COMPLETED',
        recurringAmount: 50,
        recurringCurrency: 'USD',
        recurringPeriod: 'MONTHLY',
      },
      {
        hasRecurring: 1,
        status: 'IN_PROGRESS',
        recurringAmount: 15000,
        recurringCurrency: 'ARS',
        recurringPeriod: 'MONTHLY',
      },
      {
        hasRecurring: 1,
        status: 'COMPLETED',
        recurringAmount: 300,
        recurringCurrency: 'USD',
        recurringPeriod: 'ANNUALLY',
      },
    ]);
    expect(rec.monthlyRecurringByCurrency).toEqual({ USD: 50, ARS: 15000 });
    expect(rec.annuallyRecurringByCurrency).toEqual({ USD: 300 });
  });
});

describe('Ledger de renovaciones recurrentes [sqlite]', () => {
  let h: Awaited<ReturnType<typeof createContractHarness>>;

  beforeAll(async () => {
    h = await createContractHarness('sqlite');
    await h.unlock();
  }, 60_000);

  afterAll(() => h.dispose());

  it('POST /api/projects/:id/renew registra el cobro en /api/finance/history y suma a /api/finance/metrics', async () => {
    const client = await h.raw('POST', '/api/clients', { name: 'Cliente Hosting' });
    const project = await h.raw('POST', '/api/projects', {
      clientId: client.body.id,
      title: 'Web Corporativa',
      category: 'CORPORATE',
      status: 'COMPLETED',
      hasRecurring: 1,
      recurringAmount: 49.99,
      recurringCurrency: 'USD',
      recurringPeriod: 'MONTHLY',
      recurringRenewalDate: '2026-01-31',
    });

    const renewRes = await h.raw('POST', `/api/projects/${project.body.id}/renew`);
    expect(renewRes.status).toBe(200);
    expect(renewRes.body.nextRenewalDate).toBe('2026-02-28');

    const historyRes = await h.raw('GET', '/api/finance/history');
    expect(historyRes.status).toBe(200);
    expect(historyRes.body.history).toHaveLength(1);
    expect(historyRes.body.history[0].kind).toBe('RECURRING');
    expect(historyRes.body.history[0].amount).toBe(49.99);
    expect(historyRes.body.collectedByCurrency).toEqual({ USD: 49.99 });

    const metricsRes = await h.raw('GET', '/api/finance/metrics');
    expect(metricsRes.status).toBe(200);
    expect(metricsRes.body.totalCollected).toBe(49.99);
    expect(metricsRes.body.collectedByCurrency).toEqual({ USD: 49.99 });
  });

  it('PUT /api/projects/:id valida recurringServiceViolation al activar recurrencia sin fecha o monto', async () => {
    const client = await h.raw('POST', '/api/clients', { name: 'Cliente PutRec' });
    const project = await h.raw('POST', '/api/projects', {
      clientId: client.body.id,
      title: 'Web PutRec',
      category: 'LANDING',
    });

    const bad = await h.raw('PUT', `/api/projects/${project.body.id}`, {
      hasRecurring: 1,
    });
    expect(bad.status).toBe(400);
  });

  it('paymentMethod/paymentNote se guardan al cobrar, se limpian con unpay, y projects.notes persiste', async () => {
    const client = await h.raw('POST', '/api/clients', { name: 'Cliente Meta' });
    const project = await h.raw('POST', '/api/projects', {
      clientId: client.body.id,
      title: 'Proyecto Meta',
      category: 'WEBAPP',
      notes: 'Alcance inicial acordado',
    });
    expect(project.status).toBe(201);
    expect(project.body.notes).toBe('Alcance inicial acordado');

    const patched = await h.raw('PATCH', `/api/projects/${project.body.id}`, {
      notes: 'Sumado módulo de reportes',
    });
    expect(patched.status).toBe(200);
    expect(patched.body.notes).toBe('Sumado módulo de reportes');

    const budget = await h.raw('POST', `/api/projects/${project.body.id}/budgets`, {
      title: 'Cotización Meta',
      totalAmount: 1000,
      currency: 'USD',
      milestones: [{ title: '100%', percentage: 100 }],
    });
    await h.raw('POST', `/api/budgets/${budget.body.id}/approve`);
    const milestoneId = budget.body.milestones[0].id;

    const paid = await h.raw('PATCH', `/api/milestones/${milestoneId}/pay`, {
      paymentMethod: 'TRANSFER',
      paymentNote: 'Comprobante #991',
    });
    expect(paid.status).toBe(200);
    expect(paid.body.paymentMethod).toBe('TRANSFER');
    expect(paid.body.paymentNote).toBe('Comprobante #991');

    const unpaid = await h.raw('PATCH', `/api/milestones/${milestoneId}/unpay`);
    expect(unpaid.status).toBe(200);
    expect(unpaid.body.paymentMethod).toBeNull();
    expect(unpaid.body.paymentNote).toBeNull();
  });
});
