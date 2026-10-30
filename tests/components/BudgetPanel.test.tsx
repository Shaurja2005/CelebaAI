/**
 * BudgetPanel component tests.
 */
import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BudgetPanel } from '@/components/BudgetPanel';
import { PlanProvider, usePlan } from '@/context/plan-context';
import { createPlan } from '@/lib/domain/plan';
import { makeWeddingBrief, makeIdGen, FIXED_NOW } from '../fixtures/briefs';
import React, { useEffect } from 'react';
import { addDays } from '@/lib/domain/dates';
import { FIXED_TODAY } from '../fixtures/briefs';

function LoadedBudgetPanel() {
  const { dispatch } = usePlan();
  useEffect(() => {
    const plan = createPlan(
      makeWeddingBrief({ eventDate: addDays(FIXED_TODAY, 180) }),
      FIXED_NOW,
      makeIdGen(),
    );
    dispatch({ type: 'LOAD', plan });
  }, [dispatch]);
  return <BudgetPanel />;
}

function renderBudget() {
  return render(
    <PlanProvider>
      <LoadedBudgetPanel />
    </PlanProvider>,
  );
}

describe('BudgetPanel', () => {
  it('renders Budget Tracker heading', () => {
    renderBudget();
    expect(screen.getByRole('heading', { name: /budget tracker/i })).toBeInTheDocument();
  });

  it('renders three summary cards', () => {
    renderBudget();
    expect(screen.getByText('Total Budget')).toBeInTheDocument();
    expect(screen.getByText('Spent')).toBeInTheDocument();
    expect(screen.getByText('Remaining')).toBeInTheDocument();
  });

  it('renders budget table with caption accessible', () => {
    renderBudget();
    expect(screen.getByRole('table', { name: /budget line items/i })).toBeInTheDocument();
  });

  it('each row has a category name', () => {
    renderBudget();
    // Venue appears in the table — multiple elements expected
    const venueElems = screen.getAllByText(/venue/i);
    expect(venueElems.length).toBeGreaterThan(0);
  });

  it('clicking "Enter actual" shows an input for that row', async () => {
    const user = userEvent.setup();
    renderBudget();
    const editBtns = screen.getAllByText(/enter actual/i);
    await user.click(editBtns[0]!);
    // After clicking, an input labelled "Actual amount for..." appears
    const inputs = screen.getAllByLabelText(/actual amount for/i);
    expect(inputs.length).toBeGreaterThan(0);
  });

  it('has a budget allocation chart section', () => {
    renderBudget();
    // The chart heading uses lowercase 'allocation'
    const headings = screen.getAllByText(/budget allocation/i);
    expect(headings.length).toBeGreaterThan(0);
  });

  it('accessible data table is available under chart', () => {
    renderBudget();
    expect(screen.getByRole('table', { name: /budget allocation data/i })).toBeInTheDocument();
  });

  it('within budget badge shown for new plan', () => {
    renderBudget();
    expect(screen.getByText(/within budget/i)).toBeInTheDocument();
  });
});
