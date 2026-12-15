import { Hono, type Context } from 'hono';
import { getDb } from '../../db';
import { parseBody, requireId } from '../../shared/http';
import { createBudgetsRepository } from './repository';
import { budgetCreateSchema, milestoneUpdateSchema, paymentDetailsSchema, type PaymentDetailsInput } from './schemas';
import { createBudgetsService } from './service';

const INVALID_PROJECT_ID = 'Identificador de proyecto inválido o malformado.';
const INVALID_BUDGET_ID = 'Identificador de presupuesto inválido o malformado.';
const INVALID_MILESTONE_ID = 'Identificador de hito inválido o malformado.';

const serviceFor = (c: Context) => createBudgetsService(createBudgetsRepository(getDb(c)));

// Montado en /api: expone /projects/:projectId/budgets, /budgets/:id/* y /milestones/:id/pay.
const budgetsRoutes = new Hono();

// POST /api/projects/:projectId/budgets — Crea presupuesto e hitos en estado DRAFT
budgetsRoutes.post('/projects/:projectId/budgets', async (c) => {
  const projectId = requireId(c.req.param('projectId'), INVALID_PROJECT_ID);
  const input = await parseBody(c, budgetCreateSchema);
  return c.json(await serviceFor(c).createBudget(projectId, input), 201);
});

// GET /api/projects/:projectId/budgets — Historial de presupuestos del proyecto
budgetsRoutes.get('/projects/:projectId/budgets', async (c) => {
  const projectId = requireId(c.req.param('projectId'), INVALID_PROJECT_ID);
  return c.json(await serviceFor(c).listProjectBudgets(projectId));
});

// PUT /api/budgets/:id — Edición de presupuesto (solo en estado DRAFT)
budgetsRoutes.put('/budgets/:id', async (c) => {
  const id = requireId(c.req.param('id'), INVALID_BUDGET_ID);
  const input = await parseBody(c, budgetCreateSchema);
  return c.json(await serviceFor(c).updateBudget(id, input));
});

// GET /api/budgets/:id — Detalle del presupuesto con sus hitos
budgetsRoutes.get('/budgets/:id', async (c) => {
  const id = requireId(c.req.param('id'), INVALID_BUDGET_ID);
  return c.json(await serviceFor(c).getBudget(id));
});

// POST /api/budgets/:id/approve — Aprobación en 1 clic (RN-03)
budgetsRoutes.post('/budgets/:id/approve', async (c) => {
  const id = requireId(c.req.param('id'), INVALID_BUDGET_ID);
  const { milestones, ...budget } = await serviceFor(c).approveBudget(id);
  return c.json({
    ok: true,
    message: 'Presupuesto aprobado y proyecto activado exitosamente.',
    budget,
    milestones,
  });
});

// POST /api/budgets/:id/send — Marca el presupuesto DRAFT como SENT
budgetsRoutes.post('/budgets/:id/send', async (c) => {
  const id = requireId(c.req.param('id'), INVALID_BUDGET_ID);
  return c.json({ ok: true, message: 'Presupuesto marcado como enviado.', budget: await serviceFor(c).sendBudget(id) });
});

// POST /api/budgets/:id/reject — Marca el presupuesto como REJECTED
budgetsRoutes.post('/budgets/:id/reject', async (c) => {
  const id = requireId(c.req.param('id'), INVALID_BUDGET_ID);
  return c.json({ ok: true, message: 'Presupuesto rechazado.', budget: await serviceFor(c).rejectBudget(id) });
});

// DELETE /api/budgets/:id — Elimina presupuesto en estado DRAFT o REJECTED
budgetsRoutes.delete('/budgets/:id', async (c) => {
  const id = requireId(c.req.param('id'), INVALID_BUDGET_ID);
  await serviceFor(c).deleteBudget(id);
  return c.json({ ok: true, message: 'Presupuesto eliminado.' });
});

// PATCH /api/milestones/:id — Actualiza fecha de vencimiento del hito
budgetsRoutes.patch('/milestones/:id', async (c) => {
  const id = requireId(c.req.param('id'), INVALID_MILESTONE_ID);
  const input = await parseBody(c, milestoneUpdateSchema);
  return c.json(await serviceFor(c).updateMilestone(id, input));
});

async function parseOptionalPaymentBody(c: Context): Promise<PaymentDetailsInput | undefined> {
  const raw = await c.req.text();
  if (!raw || raw.trim() === '') return undefined;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return undefined;
  }
  const result = paymentDetailsSchema.safeParse(parsed);
  if (!result.success) {
    throw new Error(result.error.issues[0]?.message || 'Datos de pago inválidos');
  }
  return result.data;
}

// PATCH /api/milestones/:id/pay — Cobra un hito individual
budgetsRoutes.patch('/milestones/:id/pay', async (c) => {
  const id = requireId(c.req.param('id'), INVALID_MILESTONE_ID);
  const payment = await parseOptionalPaymentBody(c);
  return c.json(await serviceFor(c).payMilestone(id, payment));
});

// PATCH /api/milestones/:id/unpay — Revierte el cobro de un hito a PENDING
budgetsRoutes.patch('/milestones/:id/unpay', async (c) => {
  const id = requireId(c.req.param('id'), INVALID_MILESTONE_ID);
  return c.json(await serviceFor(c).unpayMilestone(id));
});

// POST /api/budgets/:id/pay-all — Cobro express "Cobrar Todo" (RN-04)
budgetsRoutes.post('/budgets/:id/pay-all', async (c) => {
  const id = requireId(c.req.param('id'), INVALID_BUDGET_ID);
  const payment = await parseOptionalPaymentBody(c);
  return c.json({
    ok: true,
    message: 'Todos los hitos pendientes fueron cobrados exitosamente.',
    milestones: await serviceFor(c).payAllPending(id, payment),
  });
});

export default budgetsRoutes;
