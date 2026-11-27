/**
 * VendorPanel component tests — FR-4.1 to FR-4.6.
 */
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React, { useEffect } from 'react';
import { VendorPanel } from '@/components/VendorPanel';
import { PlanProvider, usePlan } from '@/context/plan-context';
import { createPlan } from '@/lib/domain/plan';
import { makeCommunityBrief, makeIdGen, FIXED_NOW, FIXED_TODAY } from '../fixtures/briefs';
import { addDays } from '@/lib/domain/dates';

function LoadedVendorPanel() {
  const { dispatch } = usePlan();
  useEffect(() => {
    const plan = createPlan(
      makeCommunityBrief({ eventDate: addDays(FIXED_TODAY, 120) }),
      FIXED_NOW,
      makeIdGen(),
    );
    dispatch({ type: 'LOAD', plan });
  }, [dispatch]);
  return <VendorPanel />;
}

describe('VendorPanel', () => {
  it('updates booked summary count when vendor status changes to booked', async () => {
    const user = userEvent.setup();
    render(
      <PlanProvider>
        <LoadedVendorPanel />
      </PlanProvider>,
    );

    expect(screen.getByText(/^0\/\d+ booked$/i)).toBeInTheDocument();
    const firstSelect = screen.getAllByRole('combobox')[0]!;
    await user.selectOptions(firstSelect, 'booked');
    expect(screen.getByText(/^1\/\d+ booked$/i)).toBeInTheDocument();
  });

  it('expands checklist, toggles contract check, sets deposit date and notes', async () => {
    const user = userEvent.setup();
    render(
      <PlanProvider>
        <LoadedVendorPanel />
      </PlanProvider>,
    );

    const expandBtn = screen.getAllByRole('button', { name: /view checklist/i })[0]!;
    await user.click(expandBtn);

    expect(screen.getByText(/questions to ask/i)).toBeInTheDocument();
    expect(screen.getByText(/contract checklist/i)).toBeInTheDocument();

    const firstCheck = screen.getAllByRole('checkbox')[0]!;
    await user.click(firstCheck);
    expect(firstCheck).toBeChecked();

    const depositBtn = screen.getAllByRole('button', { name: /set deposit due date/i })[0]!;
    await user.click(depositBtn);
    const dateInput = screen.getByLabelText(/deposit due date for venue/i);
    await user.type(dateInput, '2027-02-01');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByText(/Deposit:/)).toBeInTheDocument();

    const notesBtn = screen.getByRole('button', { name: /edit notes for/i });
    await user.click(notesBtn);
    await user.type(screen.getByLabelText(/notes for/i), 'Confirm noise permit');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByText('Confirm noise permit')).toBeInTheDocument();
  });
});
