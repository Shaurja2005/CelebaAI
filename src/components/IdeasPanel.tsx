/**
 * Ideas panel — AI-generated and curated event ideas.
 * FR-5.1 to FR-5.5.
 */
'use client';

import React, { useState, useCallback } from 'react';
import type { Idea, RefineOption } from '@/lib/domain/types';
import { usePlan } from '@/context/plan-context';

const REFINE_OPTIONS: { value: RefineOption; label: string }[] = [
  { value: 'cheaper', label: 'More affordable' },
  { value: 'more-premium', label: 'More premium' },
  { value: 'more-traditional', label: 'More traditional' },
  { value: 'more-modern', label: 'More modern' },
  { value: 'more-eco-friendly', label: 'More eco-friendly' },
  { value: 'kid-friendly', label: 'Kid-friendly' },
  { value: 'lower-effort', label: 'Lower effort' },
];

const COST_TIER_COLORS: Record<Idea['costTier'], string> = {
  low: 'var(--color-success)',
  medium: 'var(--color-warning)',
  high: 'var(--color-error)',
};

export function IdeasPanel(): React.JSX.Element {
  const { plan, dispatch } = usePlan();
  const [loading, setLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiUnavailable, setAiUnavailable] = useState(false);
  const [refine, setRefine] = useState<RefineOption | ''>('');
  const [filter, setFilter] = useState<Idea['costTier'] | 'all'>('all');

  const fetchIdeas = useCallback(
    async (refineOpt?: RefineOption): Promise<void> => {
      if (!plan) return;
      setLoading(true);
      setAiError(null);
      try {
        const excludeTitles = plan.ideas.map((i) => i.title).slice(0, 20);
        const response = await fetch('/api/ideas', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            brief: plan.brief,
            refine: refineOpt || undefined,
            excludeTitles,
            count: 8,
          }),
        });

        if (!response.ok) {
          const data: unknown = await response.json();
          throw new Error(
            typeof data === 'object' && data !== null && 'error' in data
              ? String((data as { error: unknown }).error)
              : 'Failed to load ideas',
          );
        }

        const data: unknown = await response.json();
        if (typeof data !== 'object' || data === null || !('ideas' in data))
          throw new Error('Invalid response');

        const { ideas: newIdeas, aiUnavailable: unavail } = data as {
          ideas: Idea[];
          aiUnavailable?: boolean;
        };
        setAiUnavailable(!!unavail);
        dispatch({ type: 'SET_IDEAS', ideas: newIdeas });
      } catch (err) {
        setAiError(err instanceof Error ? err.message : 'Failed to load ideas');
      } finally {
        setLoading(false);
      }
    },
    [plan, dispatch],
  );

  if (!plan) return <p>No plan loaded.</p>;

  const pinned = plan.pinnedIdeaIds;
  const ideas = plan.ideas;
  const filtered = filter === 'all' ? ideas : ideas.filter((i) => i.costTier === filter);
  const pinnedIdeas = filtered.filter((i) => pinned.includes(i.id));
  const unpinnedIdeas = filtered.filter((i) => !pinned.includes(i.id));

  return (
    <section aria-labelledby="ideas-heading">
      <div className="section-header">
        <div>
          <h2 id="ideas-heading">Event Ideas</h2>
          <p className="ai-label" aria-live="polite">
            {aiUnavailable
              ? 'Showing curated suggestions (AI unavailable)'
              : ideas.length > 0
                ? 'AI-generated suggestion — verify before booking.'
                : 'Get personalised ideas for your event.'}
          </p>
        </div>
        <div
          style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap', alignItems: 'center' }}
        >
          <select
            className="select"
            style={{
              width: 'auto',
              minHeight: '36px',
              padding: 'var(--space-2) var(--space-3)',
              fontSize: 'var(--font-size-sm)',
            }}
            value={refine}
            onChange={(e) => setRefine(e.target.value as RefineOption | '')}
            aria-label="Refine ideas preference"
          >
            <option value="">No preference</option>
            {REFINE_OPTIONS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
          <button
            className="btn btn-primary"
            onClick={() => fetchIdeas((refine as RefineOption | undefined) || undefined)}
            disabled={loading}
            aria-busy={loading}
          >
            {loading ? (
              <>
                <span className="spinner" aria-hidden="true" /> Generating…
              </>
            ) : ideas.length === 0 ? (
              '✨ Generate Ideas'
            ) : (
              '🔄 Refresh Ideas'
            )}
          </button>
        </div>
      </div>

      {loading && (
        <div
          className="alert alert-info"
          role="status"
          aria-live="polite"
          style={{ marginBottom: 'var(--space-5)' }}
        >
          <span className="spinner" aria-hidden="true" />
          <span>Generating personalized ideas for your event…</span>
        </div>
      )}

      {aiError && (
        <div className="alert alert-error" role="alert" style={{ marginBottom: 'var(--space-5)' }}>
          <span aria-hidden="true">⚠️</span>
          <span>{aiError}</span>
        </div>
      )}

      {aiUnavailable && (
        <div
          className="alert alert-warning"
          role="status"
          style={{ marginBottom: 'var(--space-5)' }}
        >
          <span aria-hidden="true">ℹ️</span>
          <span>
            AI is currently unavailable. Showing curated suggestions.{' '}
            <strong>These are examples only — not personalised to your event.</strong>
          </span>
        </div>
      )}

      {ideas.length > 0 && (
        <div
          style={{
            display: 'flex',
            gap: 'var(--space-3)',
            marginBottom: 'var(--space-6)',
            flexWrap: 'wrap',
          }}
        >
          {(['all', 'low', 'medium', 'high'] as const).map((tier) => (
            <button
              key={tier}
              className={`btn btn-ghost btn-sm ${filter === tier ? 'btn-secondary' : ''}`}
              onClick={() => setFilter(tier)}
              aria-pressed={filter === tier}
            >
              {tier === 'all' ? 'All' : `${tier.charAt(0).toUpperCase() + tier.slice(1)} cost`}
            </button>
          ))}
        </div>
      )}

      {pinnedIdeas.length > 0 && (
        <div style={{ marginBottom: 'var(--space-8)' }}>
          <h3
            style={{
              fontSize: 'var(--font-size-sm)',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              color: 'var(--color-text-muted)',
              marginBottom: 'var(--space-4)',
            }}
          >
            📌 Pinned Ideas
          </h3>
          <div className="grid-3">
            {pinnedIdeas.map((idea) => (
              <IdeaCard key={idea.id} idea={idea} pinned dispatch={dispatch} />
            ))}
          </div>
        </div>
      )}

      {unpinnedIdeas.length > 0 ? (
        <div className="grid-3">
          {unpinnedIdeas.map((idea) => (
            <IdeaCard key={idea.id} idea={idea} pinned={false} dispatch={dispatch} />
          ))}
        </div>
      ) : ideas.length === 0 && !loading ? (
        <div className="empty-state">
          <span className="empty-state-icon" aria-hidden="true">
            💡
          </span>
          <h3>No ideas yet</h3>
          <p>
            Click &ldquo;Generate Ideas&rdquo; to get AI-powered suggestions tailored to your event.
          </p>
        </div>
      ) : null}
    </section>
  );
}

function IdeaCard({
  idea,
  pinned,
  dispatch,
}: {
  idea: Idea;
  pinned: boolean;
  dispatch: ReturnType<typeof usePlan>['dispatch'];
}): React.JSX.Element {
  return (
    <div
      className="card"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-3)',
        borderTop: `3px solid ${COST_TIER_COLORS[idea.costTier]}`,
        position: 'relative',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <span className="badge badge-neutral" style={{ fontSize: 'var(--font-size-xs)' }}>
          {idea.category}
        </span>
        <button
          className="btn btn-ghost btn-sm"
          onClick={() => dispatch({ type: 'TOGGLE_PIN_IDEA', id: idea.id })}
          aria-label={pinned ? `Unpin "${idea.title}"` : `Pin "${idea.title}"`}
          aria-pressed={pinned}
          style={{ padding: 'var(--space-1)', minHeight: 'unset', border: 'none' }}
        >
          {pinned ? '📌' : '📍'}
        </button>
      </div>

      <h3 style={{ fontSize: 'var(--font-size-base)', fontWeight: 700 }}>{idea.title}</h3>
      <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-muted)', flex: 1 }}>
        {idea.description}
      </p>

      <p
        style={{
          fontSize: 'var(--font-size-sm)',
          fontStyle: 'italic',
          color: 'var(--color-text-muted)',
          borderTop: '1px solid var(--color-border)',
          paddingTop: 'var(--space-3)',
        }}
      >
        💡 {idea.whyItFits}
      </p>

      <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
        <span
          className="badge"
          style={{
            background: COST_TIER_COLORS[idea.costTier],
            color: 'white',
            fontSize: 'var(--font-size-xs)',
          }}
        >
          {idea.costTier} cost
        </span>
        <span className="badge badge-neutral" style={{ fontSize: 'var(--font-size-xs)' }}>
          {idea.effort} effort
        </span>
        {idea.source === 'ai' && (
          <span className="badge badge-neutral" style={{ fontSize: 'var(--font-size-xs)' }}>
            AI generated
          </span>
        )}
      </div>

      {(idea.source === 'ai' || idea.source === 'curated') && (
        <p className="ai-label" style={{ fontSize: 'var(--font-size-xs)' }}>
          {idea.source === 'ai'
            ? 'AI-generated suggestion — verify before booking.'
            : 'Curated suggestion.'}
        </p>
      )}
    </div>
  );
}
