/**
 * AssistantPanel component tests — FR-6.1 to FR-6.5.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React, { useEffect } from 'react';
import { AssistantPanel } from '@/components/AssistantPanel';
import { PlanProvider, usePlan } from '@/context/plan-context';
import { createPlan } from '@/lib/domain/plan';
import { makeWeddingBrief, makeIdGen, FIXED_NOW, FIXED_TODAY } from '../fixtures/briefs';
import { addDays } from '@/lib/domain/dates';

function LoadedAssistantPanel() {
  const { plan, dispatch } = usePlan();
  useEffect(() => {
    const created = createPlan(
      makeWeddingBrief({ eventDate: addDays(FIXED_TODAY, 180) }),
      FIXED_NOW,
      makeIdGen(),
    );
    dispatch({ type: 'LOAD', plan: created });
  }, [dispatch]);
  return (
    <div>
      <span data-testid="timeline-count">{plan?.timeline.length ?? 0}</span>
      <AssistantPanel />
    </div>
  );
}

describe('AssistantPanel', () => {
  beforeEach(() => vi.restoreAllMocks());
  afterEach(() => vi.unstubAllGlobals());

  it('sends a message, displays reply in log region, and adds suggested task to timeline', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          inScope: true,
          reply: 'Prioritize finalizing your caterer tasting this month.',
          suggestedTasks: [{ title: 'Schedule caterer tasting', weeksBeforeEvent: 12 }],
          source: 'ai',
        }),
      }),
    );

    const user = userEvent.setup();
    render(
      <PlanProvider>
        <LoadedAssistantPanel />
      </PlanProvider>,
    );

    const beforeCount = Number(screen.getByTestId('timeline-count').textContent);
    const input = screen.getByLabelText(/message to assistant/i);
    await user.type(input, 'What should I prioritize?');
    await user.click(screen.getByRole('button', { name: /send message/i }));

    const log = screen.getByRole('log');
    expect(
      await screen.findByText(/Prioritize finalizing your caterer tasting/i),
    ).toBeInTheDocument();
    expect(log).toHaveTextContent('What should I prioritize?');

    const addTaskBtn = screen.getByRole('button', {
      name: /\+ Add to timeline: Schedule caterer tasting/i,
    });
    await user.click(addTaskBtn);

    expect(addTaskBtn).toBeDisabled();
    expect(Number(screen.getByTestId('timeline-count').textContent)).toBe(beforeCount + 1);
  });

  it('handles network error gracefully with error alert', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));

    const user = userEvent.setup();
    render(
      <PlanProvider>
        <LoadedAssistantPanel />
      </PlanProvider>,
    );

    await user.click(screen.getByRole('button', { name: /what should i prioritize this week\?/i }));
    expect(await screen.findByRole('alert')).toBeInTheDocument();
  });
});
