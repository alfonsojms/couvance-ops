import { budgets, clients, milestones, projects, recurringPayments, type AppDatabase } from '../../db';
import { runAtomic } from '../../db/atomic';
import type { BackupImportInput } from './schemas';

/** Lectura y restauración de las tablas de negocio. `auth_config` queda fuera a propósito (RN-10). */
export function createBackupRepository(db: AppDatabase) {
  return {
    async loadBusinessData() {
      return {
        clients: await db.select().from(clients).all(),
        projects: await db.select().from(projects).all(),
        budgets: await db.select().from(budgets).all(),
        milestones: await db.select().from(milestones).all(),
        recurringPayments: await db.select().from(recurringPayments).all(),
      };
    },

    async restoreBusinessData(data: BackupImportInput['data']): Promise<void> {
      await runAtomic(db, [
        db.delete(milestones),
        db.delete(budgets),
        db.delete(recurringPayments),
        db.delete(projects),
        db.delete(clients),
        ...data.clients.map((row) => db.insert(clients).values(row)),
        ...data.projects.map((row) => db.insert(projects).values(row)),
        ...data.budgets.map((row) => db.insert(budgets).values(row)),
        ...data.milestones.map((row) => db.insert(milestones).values(row)),
        ...data.recurringPayments.map((row) => db.insert(recurringPayments).values(row)),
      ]);
    },
  };
}

export type BackupRepository = ReturnType<typeof createBackupRepository>;
