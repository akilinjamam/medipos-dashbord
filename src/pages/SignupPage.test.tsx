import { describe, it, expect } from 'vitest';
import { configureStore } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { render, screen, fireEvent } from '@testing-library/react';
import { api } from '@/services/api';
import authReducer from '@/features/auth/authSlice';
import { SignupPage } from './SignupPage';

// SignupPage uses useSignupMutation, so unlike the gating tests the store needs
// the real RTK Query reducer + middleware; the router provides <Link>/navigate.
function renderSignup() {
  const store = configureStore({
    reducer: { [api.reducerPath]: api.reducer, auth: authReducer },
    middleware: (getDefault) => getDefault().concat(api.middleware),
  });
  return render(
    <Provider store={store}>
      <MemoryRouter initialEntries={['/signup']}>
        <SignupPage />
      </MemoryRouter>
    </Provider>,
  );
}

describe('SignupPage', () => {
  it('renders all signup fields and the three plan cards', () => {
    renderSignup();
    expect(screen.getByLabelText(/pharmacy name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/your name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/phone/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^password$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/confirm password/i)).toBeInTheDocument();
    expect(screen.getByText('Silver')).toBeInTheDocument();
    expect(screen.getByText('Gold')).toBeInTheDocument();
    expect(screen.getByText('Platinum')).toBeInTheDocument();
  });

  it('selects silver by default and switches plan on card click', () => {
    renderSignup();
    const initiallyPressed = screen.getAllByRole('button', { pressed: true });
    expect(initiallyPressed).toHaveLength(1);
    expect(initiallyPressed[0]).toHaveTextContent('Silver');

    fireEvent.click(screen.getByRole('button', { name: /gold/i }));
    const selected = screen.getAllByRole('button', { pressed: true });
    expect(selected).toHaveLength(1);
    expect(selected[0]).toHaveTextContent('Gold');
  });

  it('shows validation errors on empty submit', async () => {
    renderSignup();
    fireEvent.click(screen.getByRole('button', { name: /start .*free trial/i }));
    expect(await screen.findByText('Pharmacy name is required')).toBeInTheDocument();
    expect(screen.getByText('Your name is required')).toBeInTheDocument();
    expect(screen.getByText('Phone is required')).toBeInTheDocument();
    expect(screen.getByText('At least 6 characters')).toBeInTheDocument();
  });

  it('rejects mismatched passwords', async () => {
    renderSignup();
    fireEvent.change(screen.getByLabelText(/pharmacy name/i), {
      target: { value: 'Lazz Pharma' },
    });
    fireEvent.change(screen.getByLabelText(/your name/i), { target: { value: 'Owner' } });
    fireEvent.change(screen.getByLabelText(/phone/i), { target: { value: '01700000001' } });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: 'secret1' } });
    fireEvent.change(screen.getByLabelText(/confirm password/i), {
      target: { value: 'secret2' },
    });
    fireEvent.click(screen.getByRole('button', { name: /start .*free trial/i }));
    expect(await screen.findByText('Passwords do not match')).toBeInTheDocument();
  });

  it('links back to the login page', () => {
    renderSignup();
    expect(screen.getByRole('link', { name: /sign in/i })).toHaveAttribute('href', '/login');
  });
});
