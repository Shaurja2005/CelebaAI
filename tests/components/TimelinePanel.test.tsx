/**
 * TimelinePanel component tests — FR-3.1 to FR-3.6.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React, { useEffect } from 'react';
import { TimelinePanel } from '@/components/TimelinePanel';
import { PlanProvider, usePlan } from '@/context/plan-context';
import { createPlan } from '@/lib/domain/plan';
import { makeBirthdayBrief, makeIdGen, FIXED_NOW } from '../fixtures/briefs';

vi.mock('@/lib/storage/plan-storage', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/storage/plan-storage')>();
  return {
    ...actual,
    savePlan: vi.fn(() => true),
    downloadIcs: vi.fn(),
  };
});

import { downloadIcs } from '@/lib/storage/plan-storage';

function LoadedTimeline({ daysAhead = 10 }: { daysAhead?: number }) {
  const { dispatch } = usePlan();
  useEffect(() => {
    const dt = new Date(Date.now() + daysAhead * 86_400_000);
    const iso = dt.toISOString().slice(0, 10);
    const plan = createPlan(makeBirthdayBrief({ eventDate: iso }), new Date(), makeIdGen());
    dispatch({ type: 'LOAD', plan });
  }, [dispatch, daysAhead]);
  return <TimelinePanel />;
}

describe('TimelinePanel', () => {
  beforeEach(() => vi.clearAllMocks());

  it('renders Timeline heading, compressed notice for short-notice events, and Day-of Run of Show', () => {
    render(
      <PlanProvider>
        <LoadedTimeline daysAhead={10} />
      </PlanProvider>,
    );
    expect(screen.getByRole('heading', { name: 'Timeline' })).toBeInTheDocument();
    expect(screen.getByText(/schedule compressed/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /day-of run of show/i })).toBeInTheDocument();
  });

  it('toggles milestone completion and updates progress summary', async () => {
    const user = userEvent.setup();
    render(
      <PlanProvider>
        <LoadedTimeline daysAhead={90} />
      </PlanProvider>,
    );
    expect(screen.getByText(/0 of \d+ done/i)).toBeInTheDocument();
    const firstCheckbox = screen.getAllByRole('checkbox')[0]!;
    await user.click(firstCheckbox);
    expect(screen.getByText(/1 of \d+ done/i)).toBeInTheDocument();
  });

  it('adds, edits, and deletes a milestone', async () => {
    const user = userEvent.setup();
    render(
      <PlanProvider>
        <LoadedTimeline daysAhead={90} />
      </PlanProvider>,
    );

    await user.click(screen.getByRole('button', { name: /\+ add milestone/i }));
    await user.type(screen.getByLabelText(/milestone title/i), 'Confirm DJ playlist');
    await user.click(screen.getByRole('button', { name: /save milestone/i }));
    expect(screen.getByText('Confirm DJ playlist')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Edit "Confirm DJ playlist"' }));
    const titleEdit = screen.getByLabelText(/edit milestone title/i);
    await user.clear(titleEdit);
    await user.type(titleEdit, 'Finalize DJ setlist');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByText('Finalize DJ setlist')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Delete "Finalize DJ setlist"' }));
    expect(screen.queryByText('Finalize DJ setlist')).not.toBeInTheDocument();
  });

  it('edits milestone owner and exports ICS', async () => {
    const user = userEvent.setup();
    render(
      <PlanProvider>
        <LoadedTimeline daysAhead={90} />
      </PlanProvider>,
    );

    const ownerBtn = screen.getAllByRole('button', { name: /set owner for/i })[0]!;
    await user.click(ownerBtn);
    await user.type(screen.getByLabelText(/task owner name/i), 'Meera');
    await user.click(screen.getByRole('button', { name: /save owner/i }));
    expect(screen.getByText(/Meera/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /export \.ics/i }));
    expect(downloadIcs).toHaveBeenCalledOnce();
  });
});
