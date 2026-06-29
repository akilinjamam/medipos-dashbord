import { describe, it, expect } from 'vitest';
import { screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { FeatureGate } from './FeatureGate';
import { renderWithStore } from '@/test/utils';

describe('FeatureGate (inline children)', () => {
  it('renders children when the plan enables the feature', () => {
    // gold enables smsAlerts
    renderWithStore(
      <FeatureGate feature="smsAlerts">
        <span>sms panel</span>
      </FeatureGate>,
      { role: 'owner', plan: 'gold' },
    );
    expect(screen.getByText('sms panel')).toBeInTheDocument();
  });

  it('hides children (shows fallback) when the plan lacks the feature', () => {
    // silver does not enable smsAlerts
    renderWithStore(
      <FeatureGate feature="smsAlerts" fallback={<span>upgrade needed</span>}>
        <span>sms panel</span>
      </FeatureGate>,
      { role: 'owner', plan: 'silver' },
    );
    expect(screen.queryByText('sms panel')).not.toBeInTheDocument();
    expect(screen.getByText('upgrade needed')).toBeInTheDocument();
  });

  it('defaults to enabled when the tenant/plan is unknown (server still enforces)', () => {
    renderWithStore(
      <FeatureGate feature="apiAccess">
        <span>tokens</span>
      </FeatureGate>,
      { role: 'owner' }, // no plan provided → tenant is null
    );
    expect(screen.getByText('tokens')).toBeInTheDocument();
  });
});

describe('FeatureGate (route guard)', () => {
  it('redirects to /upgrade when the feature is gated off', () => {
    renderWithStore(
      <MemoryRouter initialEntries={['/api-tokens']}>
        <Routes>
          <Route element={<FeatureGate feature="apiAccess" />}>
            <Route path="/api-tokens" element={<div>token manager</div>} />
          </Route>
          <Route path="/upgrade" element={<div>upgrade page</div>} />
        </Routes>
      </MemoryRouter>,
      { role: 'owner', plan: 'gold' }, // gold lacks apiAccess
    );
    expect(screen.queryByText('token manager')).not.toBeInTheDocument();
    expect(screen.getByText('upgrade page')).toBeInTheDocument();
  });
});
