# Feature: system-flow-and-features
Branch: `feat/system-flow-and-features`
Status: `done`

## Specs

- **S1 — Fase 1 (Flujo, Navegación y Visibilidad, sin migraciones de BD):**
  - Unificar navegación Radar / Cobros dejando un solo `<Dashboard>` montado (sin remount por `key` en `App.tsx`) y quitar la duplicación entre `Navbar` y `SubTabBar`.
  - Búsqueda rápida en `Clients`, `Projects` y `Radar` pendiente; navegación cruzada desde `ClientCard` a sus proyectos y desde tarjetas del Radar al proyecto/presupuesto.
  - Visibilidad operativa: badge + fecha de renovación en `ProjectCard`, `totalPaid` en `ClientCard`, y métricas recurrentes (`monthlyRecurring` / `annuallyRecurring`) en `MetricsRow`.
  - Red de seguridad en UI: confirmación en 2 pasos al marcar un hito como cobrado y confirmación al completar un proyecto `PROSPECT` o con saldo pendiente.
  - Simplificar `NotFound.tsx` a un fallback limpio.

- **S2 — Fase 2 (Presupuestos e Hitos Completos):**
  - Exponer `PUT /api/budgets/:id` (editar DRAFT) y `POST /api/budgets/:id/reject` en `BudgetHistory`.
  - Renovar `BudgetPresetForm` manteniendo presets en 1 clic pero habilitando `dueDate` por hito, porcentajes custom y selector de moneda (RN-01, RN-02).
  - Gestión de hitos en curso (`dueDate` en `PENDING`, deshacer pago por error), definir utilidad real o remoción de `SENT`, y transiciones de proyecto seguras.

- **S3 — Fase 3 (Integridad Financiera y Renovaciones Recurrentes):**
  - Corregir `computeProjectTotals` para no mezclar `DRAFT` en `totalBudgeted`, arreglar `calculateNextRenewalDate` para fin de mes, separar sumatorias multi-moneda, y persistir historial de renovaciones en BD (D1 + SQLite).

- **S4 — Fase 4 (Borrado Seguro y Backup Recuperable):**
  - `DELETE /api/budgets/:id` (solo `DRAFT`/`REJECTED`), `DELETE /api/projects/:id` (solo `PROSPECT` o sin hitos `PAID`), alinear reasignación/bloqueo de clientes, y `POST /api/backup/import` (Zod + `runAtomic`, sin tocar `auth_config`).

- **S5 — Fase 5 (Higiene de API y Contrato):**
  - Consistencia de validación (`recurringServiceViolation` en `PUT /api/projects/:id`, `requireId` en todas las rutas con `:id`), eliminar aliases duplicados, actualizar snapshots de `api-contract.test.ts` y pasar gate completo.

## Tasks

- [x] T1 (S1, route: inline, commit: `1993cae`) — Fase 1: Flujo, navegación unificada, búsqueda, visibilidad y confirmaciones UI
- [x] T2 (S2, route: inline, commit: `b1037d7`) — Fase 2: Presupuestos e hitos completos (editar/rechazar DRAFT, dueDate/moneda/custom splits, SENT, transiciones)
- [x] T3 (S3, route: inline, commit: `570cca4`) — Fase 3: Integridad financiera (totalBudgeted, fin de mes, multi-moneda, ledger de renovaciones)
- [x] T4 (S4, route: inline, commit: `6e0359c`) — Fase 4: Borrado seguro de borradores/prospectos, reasignación cliente y backup import
- [x] T5 (S5, route: inline, commit: `4414a0d`) — Fase 5: Higiene de API, validación uniforme y actualización de contrato
- [x] T6 (route: inline, commit: `826c880`) — Post-entrevista: medio de pago + nota al cobrar, notas operativas en proyectos y filtro por período en historial (sin CSV)

## Log

- **L1:** `ayudame a mejorar este sistema, tanto el flujo como las funciones (añadir, renovar o borrar) lanza el viewer primero`
- **L2:** `general`
- **L3:** `arma el roadmap para todo`
- **L4:** `dale empieza`
- **L5:** `implementa todo menos el exportar csv`
