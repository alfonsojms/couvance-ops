import { systemClock, type ServiceClock } from '../../shared/clock';
import type { BackupRepository } from './repository';
import type { BackupImportInput } from './schemas';

/** Exportación e importación de respaldo: solo datos de negocio, nunca credenciales ni hashes (RN-10). */
export function createBackupService(repo: BackupRepository, clock: ServiceClock = systemClock) {
  return {
    async exportBackup() {
      const exportedAt = clock.now();
      return {
        filenameDate: exportedAt.split('T')[0],
        backup: { version: '1.0', exportedAt, data: await repo.loadBusinessData() },
      };
    },

    async importBackup(input: BackupImportInput) {
      await repo.restoreBusinessData(input.data);
      return {
        ok: true,
        message: 'Respaldo restaurado exitosamente.',
        counts: {
          clients: input.data.clients.length,
          projects: input.data.projects.length,
          budgets: input.data.budgets.length,
          milestones: input.data.milestones.length,
          recurringPayments: input.data.recurringPayments.length,
        },
      };
    },
  };
}
