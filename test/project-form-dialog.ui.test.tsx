// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { ProjectFormDialog, ProjectFormData } from '../src/client/src/components/ProjectFormDialog';
import { ClientFormDialog } from '../src/client/src/components/ClientFormDialog';
import { api } from '../src/client/src/lib/api';

vi.mock('../src/client/src/lib/api', () => ({
  api: {
    post: vi.fn(),
    patch: vi.fn(),
    put: vi.fn(),
  },
}));

describe('UI Testing — ProjectFormDialog & ClientFormDialog', () => {
  const mockClients = [
    { id: 'client-1', name: 'Acme Corporation' },
    { id: 'client-2', name: 'Globex Inc' },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('ProjectFormDialog en modo create (flujo unificado)', () => {
    it('TC-PFD-03: Oculta enlaces, notas y recurrencia, y crea + aprueba en 1 paso por defecto', async () => {
      const mockSuccess = vi.fn();
      const mockOpenChange = vi.fn();

      vi.mocked(api.post)
        .mockResolvedValueOnce({ id: 'proj-new', title: 'Landing Express', clientId: 'client-1' })
        .mockResolvedValueOnce({
          id: 'bud-new',
          title: 'Landing Express',
          totalAmount: 1500,
          currency: 'USD',
          milestones: [],
        })
        .mockResolvedValueOnce({ ok: true });

      render(
        <ProjectFormDialog
          open={true}
          onOpenChange={mockOpenChange}
          mode="create"
          clients={mockClients}
          onSuccess={mockSuccess}
        />,
      );

      expect(screen.queryByLabelText(/URL de Producción/i)).not.toBeInTheDocument();
      expect(screen.queryByLabelText(/Repositorio de Código/i)).not.toBeInTheDocument();
      expect(screen.queryByLabelText(/Carpeta de Recursos/i)).not.toBeInTheDocument();
      expect(screen.queryByLabelText(/Notas operativas/i)).not.toBeInTheDocument();
      expect(screen.queryByText(/Servicio Recurrente Activo/i)).not.toBeInTheDocument();

      fireEvent.change(screen.getByLabelText(/Nombre del Proyecto/i), { target: { value: 'Landing Express' } });
      fireEvent.change(screen.getByLabelText(/Monto total \(entero\)/i), { target: { value: '1500' } });
      fireEvent.click(screen.getByRole('button', { name: /Crear y activar cobros/i }));

      await waitFor(() => {
        expect(api.post).toHaveBeenNthCalledWith(
          1,
          '/api/projects',
          expect.objectContaining({ title: 'Landing Express', clientId: 'client-1' }),
        );
        expect(api.post).toHaveBeenNthCalledWith(
          2,
          '/api/projects/proj-new/budgets',
          expect.objectContaining({ title: 'Landing Express', totalAmount: 1500, currency: 'USD' }),
        );
        expect(api.post).toHaveBeenNthCalledWith(3, '/api/budgets/bud-new/approve');
        expect(mockSuccess).toHaveBeenCalled();
        expect(mockOpenChange).toHaveBeenCalledWith(false);
      });
    });

    it('TC-PFD-04: Si se desactiva "Ya aprobado", guarda en borrador sin llamar a /approve', async () => {
      const mockSuccess = vi.fn();
      const mockOpenChange = vi.fn();

      vi.mocked(api.post)
        .mockResolvedValueOnce({ id: 'proj-draft', title: 'Web Draft', clientId: 'client-1' })
        .mockResolvedValueOnce({
          id: 'bud-draft',
          title: 'Web Draft',
          totalAmount: 800,
          currency: 'USD',
          milestones: [],
        });

      render(
        <ProjectFormDialog
          open={true}
          onOpenChange={mockOpenChange}
          mode="create"
          clients={mockClients}
          onSuccess={mockSuccess}
        />,
      );

      fireEvent.change(screen.getByLabelText(/Nombre del Proyecto/i), { target: { value: 'Web Draft' } });
      fireEvent.change(screen.getByLabelText(/Monto total \(entero\)/i), { target: { value: '800' } });
      fireEvent.click(screen.getByLabelText(/Ya aprobado \(activar cobros ahora\)/i));
      fireEvent.click(screen.getByRole('button', { name: /Guardar en borrador/i }));

      await waitFor(() => {
        expect(api.post).toHaveBeenCalledTimes(2);
        expect(mockSuccess).toHaveBeenCalled();
        expect(mockOpenChange).toHaveBeenCalledWith(false);
      });
    });
  });

  describe('ProjectFormDialog en modo edit', () => {
    const initialProject: ProjectFormData = {
      id: 'proj-123',
      clientId: 'client-1',
      title: 'Rediseño Web Corporativa',
      category: 'CORPORATE',
      status: 'IN_PROGRESS',
      productionUrl: 'https://acme.com',
      productionStatus: 'ACTIVE',
      codeRepoUrl: 'https://github.com/acme/web',
      resourcesUrl: 'https://drive.google.com/acme',
      hasRecurring: 0,
      client: { id: 'client-1', name: 'Acme Corporation' },
    };

    it('TC-PFD-01: Debe precargar los valores existentes y deshabilitar el selector de cliente', () => {
      render(
        <ProjectFormDialog
          open={true}
          onOpenChange={vi.fn()}
          mode="edit"
          initial={initialProject}
          clients={mockClients}
        />,
      );

      // Verificamos precarga del título
      const titleInput = screen.getByLabelText(/Nombre del Proyecto/i);
      expect(titleInput).toHaveValue('Rediseño Web Corporativa');

      // Verificamos que el cliente esté deshabilitado en edición
      const clientInput = screen.getByLabelText(/Cliente Asociado/i);
      expect(clientInput).toBeDisabled();
      expect(clientInput).toHaveValue('Acme Corporation');

      // Verificamos precarga de URLs
      expect(screen.getByLabelText(/URL de Producción/i)).toHaveValue('https://acme.com');
      expect(screen.getByLabelText(/Repositorio de Código/i)).toHaveValue('https://github.com/acme/web');
      expect(screen.getByLabelText(/Carpeta de Recursos/i)).toHaveValue('https://drive.google.com/acme');
    });

    it('TC-PFD-02: Debe enviar solo los campos modificados (diff) vía PATCH al guardar', async () => {
      const mockSuccess = vi.fn();
      const mockOpenChange = vi.fn();

      vi.mocked(api.patch).mockResolvedValue({
        ...initialProject,
        productionUrl: 'https://nueva-acme.com',
      });

      render(
        <ProjectFormDialog
          open={true}
          onOpenChange={mockOpenChange}
          mode="edit"
          initial={initialProject}
          clients={mockClients}
          onSuccess={mockSuccess}
        />,
      );

      // Modificamos únicamente la URL de producción
      const prodUrlInput = screen.getByLabelText(/URL de Producción/i);
      fireEvent.change(prodUrlInput, { target: { value: 'https://nueva-acme.com' } });

      // Enviamos el formulario
      const saveButton = screen.getByRole('button', { name: /Guardar Cambios/i });
      fireEvent.click(saveButton);

      await waitFor(() => {
        // api.patch debe haberse llamado con el ID y ÚNICAMENTE el campo modificado
        expect(api.patch).toHaveBeenCalledTimes(1);
        expect(api.patch).toHaveBeenCalledWith('/api/projects/proj-123', {
          productionUrl: 'https://nueva-acme.com',
        });
        expect(mockSuccess).toHaveBeenCalled();
        expect(mockOpenChange).toHaveBeenCalledWith(false);
      });
    });
  });

  describe('ClientFormDialog en modo edit', () => {
    it('TC-CFD-01: Debe precargar datos de cliente y llamar a api.put al editar', async () => {
      const mockSuccess = vi.fn();
      const mockOpenChange = vi.fn();

      const initialClient = {
        id: 'client-1',
        name: 'Carlos Gómez',
        contactName: 'Carlos',
        phone: '+18095551234',
        email: 'carlos@acme.com',
        notes: 'Cliente preferencial',
      };

      vi.mocked(api.put).mockResolvedValue({
        ...initialClient,
        phone: '+18095559999',
      });

      render(
        <ClientFormDialog
          open={true}
          onOpenChange={mockOpenChange}
          mode="edit"
          initial={initialClient}
          onSuccess={mockSuccess}
        />,
      );

      expect(screen.getByLabelText(/Nombre o Empresa/i)).toHaveValue('Carlos Gómez');
      const phoneInput = screen.getByLabelText(/Teléfono \/ WhatsApp/i);
      expect(phoneInput).toHaveValue('+18095551234');

      // Modificamos teléfono
      fireEvent.change(phoneInput, { target: { value: '+18095559999' } });

      const submitButton = screen.getByRole('button', { name: /Guardar Cambios/i });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(api.put).toHaveBeenCalledWith('/api/clients/client-1', {
          name: 'Carlos Gómez',
          contactName: 'Carlos',
          phone: '+18095559999',
          email: 'carlos@acme.com',
          notes: 'Cliente preferencial',
        });
        expect(mockSuccess).toHaveBeenCalled();
        expect(mockOpenChange).toHaveBeenCalledWith(false);
      });
    });
  });
});
