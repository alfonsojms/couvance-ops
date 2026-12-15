import React from 'react';
import { ArrowLeft, LayoutDashboard, FolderKanban, Users, Sparkles, Lock } from 'lucide-react';
import type { NavTab } from '../components/Navbar';
import { Button } from '../components/ui';

interface NotFoundProps {
  onNavigate?: (tab: NavTab) => void;
  onGoToUnlock?: () => void;
  isStandalone?: boolean;
  requestedPath?: string;
}

export const NotFound: React.FC<NotFoundProps> = ({
  onNavigate,
  onGoToUnlock,
  isStandalone = false,
  requestedPath,
}) => {
  const pathToDisplay =
    requestedPath || (typeof window !== 'undefined' ? window.location.pathname : '/ruta-desconocida');

  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 py-12 text-center select-none">
      <div className="w-full max-w-md space-y-5 bg-neutral-900/50 border border-neutral-800 rounded-xl p-6 sm:p-8">
        <div className="space-y-2">
          <div className="text-6xl font-black font-mono tracking-tighter text-neutral-100">404</div>
          <h1 className="text-lg font-bold text-neutral-100">Página o recurso inexistente</h1>
          <p className="text-xs font-mono text-neutral-400 break-all">{pathToDisplay}</p>
        </div>

        <div className="pt-2 border-t border-neutral-800">
          {isStandalone && onGoToUnlock ? (
            <Button type="button" variant="primary" size="lg" onClick={onGoToUnlock} className="w-full">
              <Lock className="w-4 h-4 mr-2" />
              Acceder a Couvance Ops (Ingresar PIN)
            </Button>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" variant="primary" size="sm" onClick={() => onNavigate?.('dashboard')}>
                <LayoutDashboard className="w-3.5 h-3.5 mr-1.5" />
                Radar de Cobros
              </Button>
              <Button type="button" variant="secondary" size="sm" onClick={() => onNavigate?.('projects')}>
                <FolderKanban className="w-3.5 h-3.5 mr-1.5" />
                Proyectos
              </Button>
              <Button type="button" variant="secondary" size="sm" onClick={() => onNavigate?.('clients')}>
                <Users className="w-3.5 h-3.5 mr-1.5" />
                Clientes
              </Button>
              <Button type="button" variant="secondary" size="sm" onClick={() => onNavigate?.('showcase')}>
                <Sparkles className="w-3.5 h-3.5 mr-1.5" />
                Showcase
              </Button>
            </div>
          )}
        </div>

        {!isStandalone ? (
          <button
            type="button"
            onClick={() => window.history.back()}
            className="inline-flex items-center gap-1.5 text-xs text-neutral-500 hover:text-neutral-300 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Volver atrás
          </button>
        ) : null}
      </div>
    </div>
  );
};
