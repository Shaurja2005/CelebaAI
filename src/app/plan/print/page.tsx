/**
 * Print-optimized one-document plan view — FR-7.3.
 * Renders all sections linearly and hides navigation under @media print.
 */
'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { usePlan } from '@/context/plan-context';
import { loadPlan } from '@/lib/storage/plan-storage';
import { formatMoney } from '@/lib/domain/money';
import { summarizeBudget } from '@/lib/domain/budget';
import { APP_NAME } from '@/lib/constants';

const emptySubscribe = () => () => {};
function useHydrated(): boolean {
  return React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}

export default function PrintPlanPage(): React.JSX.Element {
  const { plan, dispatch } = usePlan();
  const hydrated = useHydrated();

  useEffect(() => {
    if (!plan) {
      const saved = loadPlan();
      if (saved) dispatch({ type: 'LOAD', plan: saved });
    }
  }, [plan, dispatch]);

  if (!hydrated) {
    return (
      <div className="container" style={{ padding: 'var(--space-8)' }}>
        <p>Loading plan…</p>
      </div>
    );
  }

  if (!plan) {
    return (
      <div
        className="container"
        style={{ padding: 'var(--space-16) var(--space-4)', textAlign: 'center' }}
      >
        <h1>No active plan to print</h1>
        <p style={{ color: 'var(--color-text-muted)', marginBlock: 'var(--space-4)' }}>
          Create an event plan first on {APP_NAME}.
        </p>
        <Link href="/" className="btn btn-primary">
          Go to {APP_NAME}
        </Link>
      </div>
    );
  }

  const summary = summarizeBudget(plan.budget, plan.brief.totalBudgetMinor, plan.brief.guestCount);
  const pinnedIdeas = plan.ideas.filter((i) => plan.pinnedIdeaIds.includes(i.id));

  return (
    <div className="container" style={{ paddingBlock: 'var(--space-8)' }}>
      <div
        className="no-print"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 'var(--space-6)',
          gap: 'var(--space-4)',
          flexWrap: 'wrap',
        }}
      >
        <Link href="/" className="btn btn-ghost btn-sm">
          ← Back to Plan
        </Link>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => window.print()}>
          🖨 Print / Save PDF
        </button>
      </div>

      <h1 style={{ fontFamily: 'var(--font-display)', marginBottom: 'var(--space-2)' }}>
        {plan.brief.title}
      </h1>
      <p style={{ color: 'var(--color-text-muted)', marginBottom: 'var(--space-8)' }}>
        {plan.brief.eventType.toUpperCase()} · {plan.brief.location} · {plan.brief.eventDate} ·{' '}
        {plan.brief.guestCount} guests
      </p>

      <section aria-labelledby="print-budget" style={{ marginBottom: 'var(--space-8)' }}>
        <h2 id="print-budget" style={{ marginBottom: 'var(--space-3)' }}>
          Budget Summary
        </h2>
        <p style={{ marginBottom: 'var(--space-3)', fontSize: 'var(--font-size-sm)' }}>
          Total: {formatMoney(plan.brief.totalBudgetMinor, plan.brief.currency)} · Spent:{' '}
          {formatMoney(summary.spentMinor, plan.brief.currency)} · Per guest:{' '}
          {formatMoney(summary.perGuestMinor, plan.brief.currency)}
        </p>
        <table className="table" aria-label="Budget summary table">
          <thead>
            <tr>
              <th scope="col">Category</th>
              <th scope="col">Planned</th>
              <th scope="col">Actual</th>
            </tr>
          </thead>
          <tbody>
            {plan.budget.map((l) => (
              <tr key={l.id}>
                <td>{l.label}</td>
                <td>{formatMoney(l.plannedMinor, plan.brief.currency)}</td>
                <td>
                  {l.actualMinor !== null ? formatMoney(l.actualMinor, plan.brief.currency) : '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section aria-labelledby="print-timeline" style={{ marginBottom: 'var(--space-8)' }}>
        <h2 id="print-timeline" style={{ marginBottom: 'var(--space-3)' }}>
          Timeline
        </h2>
        <ul
          style={{
            listStyle: 'none',
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-2)',
          }}
        >
          {plan.timeline.map((m) => (
            <li key={m.id}>
              [{m.done ? 'x' : ' '}] <strong>{m.dueDate}</strong> — {m.title}
              {m.owner ? ` (${m.owner})` : ''}
            </li>
          ))}
        </ul>
      </section>

      {plan.runOfShow.length > 0 && (
        <section aria-labelledby="print-ros" style={{ marginBottom: 'var(--space-8)' }}>
          <h2 id="print-ros" style={{ marginBottom: 'var(--space-3)' }}>
            Day-of Run of Show
          </h2>
          <ul
            style={{
              listStyle: 'none',
              display: 'flex',
              flexDirection: 'column',
              gap: 'var(--space-1)',
            }}
          >
            {plan.runOfShow.map((item) => (
              <li key={item.id}>
                <strong>{item.time}</strong> — {item.title}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="print-vendors" style={{ marginBottom: 'var(--space-8)' }}>
        <h2 id="print-vendors" style={{ marginBottom: 'var(--space-3)' }}>
          Vendor Checklist
        </h2>
        <ul
          style={{
            listStyle: 'none',
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-2)',
          }}
        >
          {plan.vendors.map((v) => (
            <li key={v.id}>
              <strong>{v.label}</strong> — Status: {v.status}
              {v.depositDueDate ? ` (Deposit due: ${v.depositDueDate})` : ''}
            </li>
          ))}
        </ul>
      </section>

      {pinnedIdeas.length > 0 && (
        <section aria-labelledby="print-ideas">
          <h2 id="print-ideas" style={{ marginBottom: 'var(--space-3)' }}>
            Pinned Ideas
          </h2>
          <ul
            style={{
              listStyle: 'none',
              display: 'flex',
              flexDirection: 'column',
              gap: 'var(--space-2)',
            }}
          >
            {pinnedIdeas.map((idea) => (
              <li key={idea.id}>
                <strong>{idea.title}</strong> ({idea.costTier} cost): {idea.description}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
