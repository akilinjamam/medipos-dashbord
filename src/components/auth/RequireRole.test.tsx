import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { RequireRole } from './RequireRole';
import { renderWithStore } from '@/test/utils';

describe('RequireRole (inline children)', () => {
  it('renders children when the role is allowed', () => {
    renderWithStore(
      <RequireRole roles={['owner', 'manager']}>
        <span>secret content</span>
      </RequireRole>,
      { role: 'owner' },
    );
    expect(screen.getByText('secret content')).toBeInTheDocument();
  });

  it('renders the fallback (not the children) when the role is not allowed', () => {
    renderWithStore(
      <RequireRole roles={['owner']} fallback={<span>no access</span>}>
        <span>secret content</span>
      </RequireRole>,
      { role: 'manager' },
    );
    expect(screen.queryByText('secret content')).not.toBeInTheDocument();
    expect(screen.getByText('no access')).toBeInTheDocument();
  });
});

describe('RequireRole (route guard)', () => {
  function renderGuardedRoute(role: 'owner' | 'manager') {
    return renderWithStore(
      <MemoryRouter initialEntries={['/secret']}>
        <Routes>
          <Route element={<RequireRole roles={['owner']} />}>
            <Route path="/secret" element={<div>owner area</div>} />
          </Route>
          <Route path="/403" element={<div>forbidden page</div>} />
        </Routes>
      </MemoryRouter>,
      { role },
    );
  }

  it('renders the protected outlet for an allowed role', () => {
    renderGuardedRoute('owner');
    expect(screen.getByText('owner area')).toBeInTheDocument();
  });

  it('redirects to /403 for a disallowed role', () => {
    renderGuardedRoute('manager');
    expect(screen.queryByText('owner area')).not.toBeInTheDocument();
    expect(screen.getByText('forbidden page')).toBeInTheDocument();
  });
});
