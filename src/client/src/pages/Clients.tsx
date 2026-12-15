import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { ClientWithTotals } from '../lib/types';
import { useClientDeletion, useClientsList } from '../hooks/useClients';
import { ClientFormDialog } from '../components/ClientFormDialog';
import { ClientCard } from '../components/clients/ClientCard';
import { ClientsEmptyState, ClientsHeader } from '../components/clients/ClientsHeader';
import { DeleteClientDialog } from '../components/clients/DeleteClientDialog';
import { Card, Input } from '../components/ui';

interface ClientsProps {
  onViewClientProjects?: (client: { id: string; name: string }) => void;
}

export const Clients: React.FC<ClientsProps> = ({ onViewClientProjects }) => {
  const { clients, loading, loadClients } = useClientsList();
  const deletion = useClientDeletion(loadClients);
  const [search, setSearch] = useState('');

  // Modales de alta y edición de cliente
  const [openModal, setOpenModal] = useState(false);
  const [editingClient, setEditingClient] = useState<ClientWithTotals | null>(null);

  const filteredClients = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.contactName && c.contactName.toLowerCase().includes(q)) ||
        (c.email && c.email.toLowerCase().includes(q)) ||
        (c.phone && c.phone.toLowerCase().includes(q)),
    );
  }, [clients, search]);

  return (
    <div className="space-y-5 sm:space-y-6 max-w-7xl mx-auto">
      <ClientsHeader loading={loading} onRefresh={loadClients} onCreate={() => setOpenModal(true)} />

      {clients.length > 0 ? (
        <div className="relative w-full sm:w-80">
          <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <Input
            type="text"
            placeholder="Buscar por nombre, contacto, email o teléfono..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 text-xs h-8 bg-neutral-900/80 border-neutral-800 focus:border-neutral-700"
          />
          {search ? (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-neutral-500 hover:text-neutral-300 font-mono"
            >
              ✕
            </button>
          ) : null}
        </div>
      ) : null}

      {/* Grid de Clientes */}
      {clients.length === 0 && !loading ? (
        <ClientsEmptyState />
      ) : filteredClients.length === 0 && !loading ? (
        <Card className="p-8 text-center bg-neutral-900/30 border-neutral-800/80">
          <p className="text-sm text-neutral-300 font-medium">Sin clientes para "{search.trim()}"</p>
          <p className="text-xs text-neutral-500 mt-1">Prueba con otro término de búsqueda.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
          {filteredClients.map((c) => (
            <ClientCard
              key={c.id}
              c={c}
              onOpenEdit={setEditingClient}
              onOpenDelete={deletion.openDeleteConfirmation}
              onViewProjects={onViewClientProjects}
            />
          ))}
        </div>
      )}

      {/* Modal Alta Rápida de Cliente */}
      <ClientFormDialog open={openModal} onOpenChange={setOpenModal} mode="create" onSuccess={loadClients} />

      {/* Modal Edición de Cliente */}
      <ClientFormDialog
        open={Boolean(editingClient)}
        onOpenChange={(open) => {
          if (!open) setEditingClient(null);
        }}
        mode="edit"
        initial={editingClient}
        onSuccess={loadClients}
      />

      <DeleteClientDialog
        client={deletion.clientToDelete}
        deleting={deletion.deleting}
        conflictMessage={deletion.conflictMessage}
        onClose={deletion.closeDeleteConfirmation}
        onConfirm={deletion.confirmDelete}
      />
    </div>
  );
};
