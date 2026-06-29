import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Breadcrumbs } from './Breadcrumbs';

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Breadcrumbs />
    </MemoryRouter>,
  );
}

describe('Breadcrumbs', () => {
  it('renders nothing on the home dashboard', () => {
    const { container } = renderAt('/');
    expect(container).toBeEmptyDOMElement();
  });

  it('shows Dashboard + the nav label for a known section', () => {
    renderAt('/batches');
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Batches & Stock')).toBeInTheDocument();
  });

  it('maps account routes that are not in the sidebar', () => {
    renderAt('/branding');
    expect(screen.getByText('Branding')).toBeInTheDocument();
  });

  it('humanises an unknown segment as a fallback', () => {
    renderAt('/api-tokens');
    expect(screen.getByText('API Tokens')).toBeInTheDocument();
  });
});
