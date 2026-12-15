import { api } from '../api';

export const backupApi = {
  async exportFile(): Promise<Blob> {
    const res = await fetch('/api/backup/export', { credentials: 'include' });
    if (!res.ok) throw new Error('Error al generar respaldo');
    return res.blob();
  },
  importData: (payload: unknown) =>
    api.post<{ ok: boolean; message: string; counts: Record<string, number> }>('/api/backup/import', payload),
};
