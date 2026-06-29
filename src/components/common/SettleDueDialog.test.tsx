import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { SettleDueDialog } from './SettleDueDialog';

function setup(onSubmit = vi.fn(), currentDue = 500) {
  render(
    <SettleDueDialog
      open
      onOpenChange={() => {}}
      title="Settle due"
      partyName="Acme Pharma"
      currentDue={currentDue}
      onSubmit={onSubmit}
    />,
  );
  return { onSubmit };
}

const amountInput = () => screen.getByRole('spinbutton');
const recordButton = () => screen.getByRole('button', { name: /record payment/i });

describe('SettleDueDialog', () => {
  it('prefills the amount with the full outstanding due', () => {
    setup();
    expect((amountInput() as HTMLInputElement).value).toBe('500');
  });

  it('rejects an amount greater than the outstanding due', () => {
    const { onSubmit } = setup();
    fireEvent.change(amountInput(), { target: { value: '600' } });
    fireEvent.click(recordButton());
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText(/cannot exceed/i)).toBeInTheDocument();
  });

  it('rejects a zero / empty amount', () => {
    const { onSubmit } = setup();
    fireEvent.change(amountInput(), { target: { value: '0' } });
    fireEvent.click(recordButton());
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText(/greater than 0/i)).toBeInTheDocument();
  });

  it('submits a valid partial payment', () => {
    const { onSubmit } = setup();
    fireEvent.change(amountInput(), { target: { value: '200' } });
    fireEvent.click(recordButton());
    expect(onSubmit).toHaveBeenCalledWith(200);
  });

  it('disables the action entirely when nothing is owed', () => {
    setup(vi.fn(), 0);
    expect(recordButton()).toBeDisabled();
  });
});
