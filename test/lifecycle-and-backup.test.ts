import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createContractHarness } from './helpers/contract';

describe('Fase 4 — Borrado seguro y Backup Import [sqlite]', () => {
  let h: Awaited<ReturnType<typeof createContractHarness>>;

  beforeAll(async () => {
    h = await createContractHarness('sqlite');
    await h.unlock();
  }, 60_000);

  afterAll(() => h.dispose());

  it('DELETE /api/budgets/:id elimina DRAFT y REJECTED, y rechaza 409 en APPROVED y SENT', async () => {
    const client = await h.raw('POST', '/api/clients', { name: 'Cliente DelBudget' });
    const project = await h.raw('POST', '/api/projects', {
      clientId: client.body.id,
      title: 'Proyecto DelBudget',
      category: 'LANDING',
    });

    const draft = await h.raw('POST', `/api/projects/${project.body.id}/budgets`, {
      title: 'Borrador',
      totalAmount: 500,
      currency: 'USD',
      milestones: [{ title: '100%', percentage: 100 }],
    });
    expect((await h.raw('DELETE', `/api/budgets/${draft.body.id}`)).status).toBe(200);
    expect((await h.raw('GET', `/api/budgets/${draft.body.id}`)).status).toBe(404);

    const rejected = await h.raw('POST', `/api/projects/${project.body.id}/budgets`, {
      title: 'Rechazado',
      totalAmount: 500,
      currency: 'USD',
      milestones: [{ title: '100%', percentage: 100 }],
    });
    await h.raw('POST', `/api/budgets/${rejected.body.id}/reject`);
    expect((await h.raw('DELETE', `/api/budgets/${rejected.body.id}`)).status).toBe(200);

    const sent = await h.raw('POST', `/api/projects/${project.body.id}/budgets`, {
      title: 'Enviado',
      totalAmount: 500,
      currency: 'USD',
      milestones: [{ title: '100%', percentage: 100 }],
    });
    await h.raw('POST', `/api/budgets/${sent.body.id}/send`);
    expect((await h.raw('DELETE', `/api/budgets/${sent.body.id}`)).status).toBe(409);

    await h.raw('POST', `/api/budgets/${sent.body.id}/approve`);
    expect((await h.raw('DELETE', `/api/budgets/${sent.body.id}`)).status).toBe(409);
  });

  it('DELETE /api/projects/:id elimina PROSPECT sin cobros y rechaza 409 en IN_PROGRESS', async () => {
    const client = await h.raw('POST', '/api/clients', { name: 'Cliente DelProj' });
    const prospect = await h.raw('POST', '/api/projects', {
      clientId: client.body.id,
      title: 'Prospecto Borrable',
      category: 'LANDING',
      status: 'PROSPECT',
    });
    expect((await h.raw('DELETE', `/api/projects/${prospect.body.id}`)).status).toBe(200);
    expect((await h.raw('GET', `/api/projects/${prospect.body.id}`)).status).toBe(404);

    const active = await h.raw('POST', '/api/projects', {
      clientId: client.body.id,
      title: 'En Progreso',
      category: 'WEBAPP',
      status: 'IN_PROGRESS',
    });
    expect((await h.raw('DELETE', `/api/projects/${active.body.id}`)).status).toBe(409);
  });

  it('GET /api/backup/export -> POST /api/backup/import restaura todas las tablas de negocio y rechaza 400 si es inválido', async () => {
    const exported = await h.raw('GET', '/api/backup/export');
    expect(exported.status).toBe(200);
    expect(Array.isArray(exported.body.data.recurringPayments)).toBe(true);

    // Crear un cliente extra que no estaba en el snapshot exportado
    const extra = await h.raw('POST', '/api/clients', { name: 'Cliente Temporal' });
    expect(extra.status).toBe(201);

    // Payload inválido -> 400
    const bad = await h.raw('POST', '/api/backup/import', { data: { clients: 'invalid' } });
    expect(bad.status).toBe(400);

    // Restaurar -> desaparece el cliente extra
    const restored = await h.raw('POST', '/api/backup/import', exported.body);
    expect(restored.status).toBe(200);
    expect(restored.body.ok).toBe(true);

    const clientsAfter = await h.raw('GET', '/api/clients');
    expect(clientsAfter.body.some((c: { id: string }) => c.id === extra.body.id)).toBe(false);
  });
});
