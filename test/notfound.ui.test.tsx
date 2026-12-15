// @vitest-environment jsdom
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { NotFound } from '../src/client/src/pages/NotFound';

describe('UI & Interaction Testing - Interfaz Página 404 (NotFound)', () => {
  const mockOnNavigate = vi.fn();
  const mockOnGoToUnlock = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('TC-404-01: Debe renderizar elementos clave de la interfaz 404', () => {
    render(<NotFound onNavigate={mockOnNavigate} requestedPath="/cotizaciones/inexistente-123" />);

    expect(screen.getByText('404')).toBeInTheDocument();
    expect(screen.getByText('Página o recurso inexistente')).toBeInTheDocument();
    expect(screen.getByText('/cotizaciones/inexistente-123')).toBeInTheDocument();

    expect(screen.getByText('Radar de Cobros')).toBeInTheDocument();
    expect(screen.getByText('Proyectos')).toBeInTheDocument();
    expect(screen.getByText('Clientes')).toBeInTheDocument();
    expect(screen.getByText('Showcase')).toBeInTheDocument();
  });

  it('TC-404-02: Debe llamar a onNavigate al pulsar las opciones de navegación', () => {
    render(<NotFound onNavigate={mockOnNavigate} />);

    fireEvent.click(screen.getByText('Radar de Cobros'));
    expect(mockOnNavigate).toHaveBeenCalledWith('dashboard');

    fireEvent.click(screen.getByText('Proyectos'));
    expect(mockOnNavigate).toHaveBeenCalledWith('projects');

    fireEvent.click(screen.getByText('Clientes'));
    expect(mockOnNavigate).toHaveBeenCalledWith('clients');

    fireEvent.click(screen.getByText('Showcase'));
    expect(mockOnNavigate).toHaveBeenCalledWith('showcase');
  });

  it('TC-404-03: En modo standalone con onGoToUnlock, debe mostrar botón para acceder con PIN', () => {
    render(<NotFound isStandalone={true} onGoToUnlock={mockOnGoToUnlock} requestedPath="/ruta-privada" />);

    const unlockBtn = screen.getByRole('button', {
      name: /Acceder a Couvance Ops \(Ingresar PIN\)/i,
    });
    expect(unlockBtn).toBeInTheDocument();

    fireEvent.click(unlockBtn);
    expect(mockOnGoToUnlock).toHaveBeenCalledTimes(1);
  });
});
