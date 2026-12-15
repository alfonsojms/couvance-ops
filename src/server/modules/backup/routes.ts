import { Hono } from 'hono';
import { getDb } from '../../db';
import { parseBody } from '../../shared/http';
import { createBackupRepository } from './repository';
import { backupImportSchema } from './schemas';
import { createBackupService } from './service';

const backupRoutes = new Hono();

// GET /api/backup/export — Exportación estructurada JSON como descarga (excluye estrictamente AUTH_CONFIG) (RN-10)
backupRoutes.get('/export', async (c) => {
  const { filenameDate, backup } = await createBackupService(createBackupRepository(getDb(c))).exportBackup();
  c.header('Content-Disposition', `attachment; filename="couvance-ops-backup-${filenameDate}.json"`);
  return c.body(JSON.stringify(backup, null, 2), 200, {
    'Content-Type': 'application/json',
  });
});

// POST /api/backup/import — Restauración atómica de datos de negocio (nunca toca AUTH_CONFIG)
backupRoutes.post('/import', async (c) => {
  const input = await parseBody(c, backupImportSchema);
  return c.json(await createBackupService(createBackupRepository(getDb(c))).importBackup(input));
});

export default backupRoutes;
