import React, { useState } from 'react';
import { AlertTriangle, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { backupApi } from '../../lib/resources';
import { errorMessage } from '../../lib/errors';
import { Button } from '../ui';

interface BackupPreview {
  raw: unknown;
  clients: number;
  projects: number;
  budgets: number;
  milestones: number;
  recurringPayments: number;
}

interface BackupRestoreFormProps {
  onCancel: () => void;
}

export const BackupRestoreForm: React.FC<BackupRestoreFormProps> = ({ onCancel }) => {
  const [preview, setPreview] = useState<BackupPreview | null>(null);
  const [restoring, setRestoring] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as { data?: Record<string, unknown[]> };
      const data = parsed?.data;
      if (
        !data ||
        !Array.isArray(data.clients) ||
        !Array.isArray(data.projects) ||
        !Array.isArray(data.budgets) ||
        !Array.isArray(data.milestones)
      ) {
        toast.error('El archivo JSON no tiene la estructura de respaldo de Couvance Ops.');
        setPreview(null);
        return;
      }

      setPreview({
        raw: parsed,
        clients: data.clients.length,
        projects: data.projects.length,
        budgets: data.budgets.length,
        milestones: data.milestones.length,
        recurringPayments: Array.isArray(data.recurringPayments) ? data.recurringPayments.length : 0,
      });
    } catch {
      toast.error('No se pudo leer el archivo JSON seleccionado.');
      setPreview(null);
    }
  };

  const handleRestore = async () => {
    if (!preview) return;
    setRestoring(true);
    try {
      const res = await backupApi.importData(preview.raw);
      toast.success(res.message || 'Respaldo restaurado exitosamente.');
      window.location.reload();
    } catch (err) {
      toast.error(errorMessage(err, 'Error al restaurar respaldo'));
    } finally {
      setRestoring(false);
    }
  };

  return (
    <div className="space-y-4 pt-2">
      <div className="p-3 rounded-lg bg-amber-950/30 border border-amber-500/30 text-xs text-amber-300 flex items-start gap-2">
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
        <span>
          Restaurar un respaldo reemplaza todos los clientes, proyectos, presupuestos e hitos actuales. Tu PIN y
          preguntas secretas se mantienen intactos.
        </span>
      </div>

      <div>
        <label className="block text-xs font-medium text-neutral-300 mb-1.5" htmlFor="backup-file-input">
          Archivo de respaldo (.json)
        </label>
        <input
          id="backup-file-input"
          type="file"
          accept=".json,application/json"
          onChange={handleFileChange}
          className="block w-full text-xs text-neutral-400 file:mr-3 file:py-2 file:px-3 file:rounded-md file:border file:border-neutral-700 file:text-xs file:font-medium file:bg-neutral-800 file:text-neutral-200 hover:file:bg-neutral-700"
        />
      </div>

      {preview ? (
        <div className="p-3 rounded-lg bg-neutral-950 border border-neutral-800 text-xs font-mono text-neutral-300 space-y-1">
          <div className="text-neutral-400">Contenido detectado:</div>
          <div>• Clientes: {preview.clients}</div>
          <div>• Proyectos: {preview.projects}</div>
          <div>• Presupuestos: {preview.budgets}</div>
          <div>• Hitos: {preview.milestones}</div>
          <div>• Renovaciones: {preview.recurringPayments}</div>
        </div>
      ) : null}

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={restoring}>
          Cancelar
        </Button>
        <Button type="button" variant="primary" disabled={!preview} isLoading={restoring} onClick={handleRestore}>
          <Upload className="w-3.5 h-3.5 mr-1.5" />
          Restaurar respaldo
        </Button>
      </div>
    </div>
  );
};
