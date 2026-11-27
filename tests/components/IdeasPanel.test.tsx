/**
 * IdeasPanel component tests — FR-5.1 to FR-5.7.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React, { useEffect } from 'react';
import { IdeasPanel } from '@/components/IdeasPanel';
import { PlanProvider, usePlan } from '@/context/plan-context';
import { createPlan } from '@/lib/domain/plan';
import { makeWeddingBrief, makeIdGen, FIXED_NOW, FIXED_TODAY } from '../fixtures/briefs';
import { addDays } from '@/lib/domain/dates';

function LoadedIdeasPanel() {
  const { dispatch } = usePlan();
  useEffect(() => {
    const plan = createPlan(
      makeWeddingBrief({ eventDate: addDays(FIXED_TODAY, 180) }),
      FIXED_NOW,
      makeIdGen(),
    );
    dispatch({ type: 'LOAD', plan });
  }, [dispatch]);
  return <IdeasPanel />;
}

const MOCK_IDEAS = [
  {
    id: 'ai-1',
    category: 'theme',
    title: 'Marigold courtyard welcome',
    description: 'Drape marigold garlands around the entrance arch.',
    whyItFits: 'Matches your traditional outdoor wedding vibe.',
    costTier: 'low',
    effort: 'low',
    budgetCategoryId: 'decor-flowers',
    source: 'ai',
  },
  {
    id: 'ai-2',
    category: 'menu',
    title: 'Regional street-food counter',
    description: 'Set up a dedicated vegetarian chaat station.',
    whyItFits: 'Fits your vegetarian dietary preference.',
    costTier: 'high',
    effort: 'medium',
    budgetCategoryId: 'catering',
    source: 'ai',
  },
];

describe('IdeasPanel', () => {
  beforeEach(() => vi.restoreAllMocks());
  afterEach(() => vi.unstubAllGlobals());

  it('fetches AI ideas, labels them, pins/unpins, and filters by cost tier', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ideas: MOCK_IDEAS, source: 'ai', aiUnavailable: false }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const user = userEvent.setup();
    render(
      <PlanProvider>
        <LoadedIdeasPanel />
      </PlanProvider>,
    );

    await user.click(screen.getByRole('button', { name: /generate ideas/i }));
    expect(await screen.findByText('Marigold courtyard welcome')).toBeInTheDocument();
    expect(screen.getAllByText(/AI-generated suggestion/i).length).toBeGreaterThan(0);

    // Pin first idea
    const pinBtn = screen.getByRole('button', { name: 'Pin "Marigold courtyard welcome"' });
    await user.click(pinBtn);
    expect(screen.getByText(/pinned ideas/i)).toBeInTheDocument();

    // Filter by high cost
    await user.click(screen.getByRole('button', { name: 'High cost' }));
    expect(screen.getByText('Regional street-food counter')).toBeInTheDocument();
    expect(screen.queryByText('Marigold courtyard welcome')).not.toBeInTheDocument();
  });

  it('shows fallback notice when aiUnavailable is true and passes refine option', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        ideas: [{ ...MOCK_IDEAS[0], source: 'curated' }],
        source: 'curated',
        aiUnavailable: true,
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const user = userEvent.setup();
    render(
      <PlanProvider>
        <LoadedIdeasPanel />
      </PlanProvider>,
    );

    await user.selectOptions(screen.getByLabelText(/refine ideas preference/i), 'cheaper');
    await user.click(screen.getByRole('button', { name: /generate ideas/i }));

    expect(await screen.findByText(/AI is currently unavailable/i)).toBeInTheDocument();
    const bodyArg = JSON.parse((fetchMock.mock.calls[0]?.[1] as RequestInit).body as string) as {
      refine?: string;
    };
    expect(bodyArg.refine).toBe('cheaper');
  });
});
