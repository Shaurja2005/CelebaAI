/**
 * Budget panel — displays and edits budget lines.
 * FR-2.1 to FR-2.5.
 */
'use client';

import React, { useState } from 'react';
import type { BudgetLine, CurrencyCode } from '@/lib/domain/types';
import { formatMoney } from '@/lib/domain/money';
import { summarizeBudget } from '@/lib/domain/budget';
import { usePlan } from '@/context/plan-context';

export function BudgetPanel(): React.JSX.Element {
  const { plan, dispatch } = usePlan();
  if (!plan) return <p>No plan loaded.</p>;

  const { budget, brief } = plan;
  const summary = summarizeBudget(budget, brief.totalBudgetMinor, brief.guestCount);
  const currency = brief.currency;
  const locale = 'en-IN';

  const pct = (minor: number): string =>
    summary.allocatedMinor > 0
      ? `${Math.round((minor / summary.allocatedMinor) * 100)}%`
      : '0%';

  return (
    <section aria-labelledby="budget-heading">
      <div className="section-header">
        <h2 id="budget-heading">Budget Tracker</h2>
        <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
          <span className={`badge ${summary.overAllocated ? 'badge-error' : 'badge-success'}`}>
            {summary.overAllocated ? 'Over-allocated' : 'Within budget'}
          </span>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid-3" style={{ marginBottom: 'var(--space-8)' }}>
        <SummaryCard
          label="Total Budget"
          value={formatMoney(brief.totalBudgetMinor, currency, locale)}
          color="var(--color-primary)"
        />
        <SummaryCard
          label="Spent"
          value={formatMoney(summary.spentMinor, currency, locale)}
          color="var(--color-warning)"
          sub={summary.spentMinor > 0 ? `${Math.round((summary.spentMinor / brief.totalBudgetMinor) * 100)}% of budget` : undefined}
        />
        <SummaryCard
          label="Remaining"
          value={formatMoney(summary.remainingMinor, currency, locale)}
          color={summary.remainingMinor < 0 ? 'var(--color-error)' : 'var(--color-success)'}
          sub={`${formatMoney(summary.perGuestMinor, currency, locale)} per guest`}
        />
      </div>

      {/* Budget table */}
      <div className="table-wrap" style={{ marginBottom: 'var(--space-6)' }}>
        <table className="table" aria-label="Budget line items">
          <caption className="sr-only">Budget breakdown by category</caption>
          <thead>
            <tr>
              <th scope="col">Category</th>
              <th scope="col">Planned</th>
              <th scope="col">Actual</th>
              <th scope="col">Share</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {budget.map((line) => (
              <BudgetRow
                key={line.id}
                line={line}
                currency={currency}
                locale={locale}
                pct={pct(line.plannedMinor)}
                isOver={summary.overBudgetLineIds.includes(line.id)}
                dispatch={dispatch}
              />
            ))}
          </tbody>
        </table>
      </div>

      {/* Distribution bar chart with data table companion (accessibility) */}
      <BudgetChart budget={budget} total={brief.totalBudgetMinor} currency={currency} locale={locale} />

      {summary.overAllocated && (
        <div className="alert alert-warning" role="alert">
          <span aria-hidden="true">⚠️</span>
          <span>The total allocation exceeds your budget. Adjust planned amounts to stay within budget.</span>
        </div>
      )}
    </section>
  );
}

function SummaryCard({ label, value, color, sub }: {
  label: string; value: string; color: string; sub?: string;
}): React.JSX.Element {
  return (
    <div className="card" style={{ borderTop: `4px solid ${color}` }}>
      <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-muted)', marginBottom: 'var(--space-2)' }}>{label}</p>
      <p style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 800, color }}>{value}</p>
      {sub && <p style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)', marginTop: 'var(--space-1)' }}>{sub}</p>}
    </div>
  );
}

function BudgetRow({ line, currency, locale, pct, isOver, dispatch }: {
  line: BudgetLine;
  currency: CurrencyCode;
  locale: string;
  pct: string;
  isOver: boolean;
  dispatch: ReturnType<typeof usePlan>['dispatch'];
}): React.JSX.Element {
  const [editing, setEditing] = useState(false);
  const [actualStr, setActualStr] = useState(
    line.actualMinor !== null ? String(line.actualMinor / 100) : '',
  );

  function saveActual(): void {
    const val = actualStr === '' ? null : Math.round(parseFloat(actualStr) * 100);
    if (val !== null && (isNaN(val) || val < 0)) return;
    dispatch({ type: 'UPDATE_BUDGET_LINE', line: { ...line, actualMinor: val } });
    setEditing(false);
  }

  return (
    <tr>
      <td style={{ fontWeight: 600 }}>{line.label}</td>
      <td>{formatMoney(line.plannedMinor, currency, locale)}</td>
      <td>
        {editing ? (
          <span style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
            <input
              type="number"
              className="input"
              style={{ width: '120px', minHeight: '36px', padding: 'var(--space-2)' }}
              value={actualStr}
              onChange={(e) => setActualStr(e.target.value)}
              aria-label={`Actual amount for ${line.label}`}
              min={0}
              step={0.01}
              onKeyDown={(e) => { if (e.key === 'Enter') saveActual(); if (e.key === 'Escape') setEditing(false); }}
            />
            <button className="btn btn-primary btn-sm" onClick={saveActual}>Save</button>
            <button className="btn btn-ghost btn-sm" onClick={() => setEditing(false)}>×</button>
          </span>
        ) : (
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => setEditing(true)}
            aria-label={`Edit actual amount for ${line.label}`}
          >
            {line.actualMinor !== null ? formatMoney(line.actualMinor, currency, locale) : '— Enter actual'}
          </button>
        )}
      </td>
      <td>
        <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>{pct}</span>
      </td>
      <td>
        {isOver
          ? <span className="badge badge-error">Over budget</span>
          : line.actualMinor !== null
          ? <span className="badge badge-success">On track</span>
          : <span className="badge badge-neutral">Not tracked</span>}
      </td>
    </tr>
  );
}

function BudgetChart({ budget, total, currency, locale }: {
  budget: BudgetLine[];
  total: number;
  currency: CurrencyCode;
  locale: string;
}): React.JSX.Element {
  const hues = [252, 284, 33, 168, 0, 210, 120, 300, 38, 60, 180, 330];

  return (
    <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
      <h3 style={{ marginBottom: 'var(--space-4)', fontSize: 'var(--font-size-base)', fontWeight: 700 }}>
        Budget allocation
      </h3>

      {/* Visual bar */}
      <div style={{ display: 'flex', height: '24px', borderRadius: 'var(--radius-full)', overflow: 'hidden', marginBottom: 'var(--space-5)' }} role="presentation">
        {budget.map((line, i) => {
          const share = total > 0 ? (line.plannedMinor / total) * 100 : 0;
          const hue = hues[i % hues.length] ?? 252;
          return (
            <div
              key={line.id}
              style={{ width: `${share}%`, background: `hsl(${hue}, 70%, 55%)`, transition: 'width var(--transition-slow)' }}
              title={`${line.label}: ${share.toFixed(1)}%`}
            />
          );
        })}
      </div>

      {/* Accessible data table companion (every chart has one per AGENTS.md) */}
      <div className="chart-table-companion">
        <details>
          <summary style={{ cursor: 'pointer', fontSize: 'var(--font-size-sm)', color: 'var(--color-text-muted)', marginBottom: 'var(--space-3)' }}>
            View data table
          </summary>
          <div className="table-wrap">
            <table className="table" aria-label="Budget allocation data">
              <caption className="sr-only">Budget allocation percentages by category</caption>
              <thead>
                <tr>
                  <th scope="col">Category</th>
                  <th scope="col">Planned amount</th>
                  <th scope="col">Share</th>
                </tr>
              </thead>
              <tbody>
                {budget.map((line) => (
                  <tr key={line.id}>
                    <td>{line.label}</td>
                    <td>{formatMoney(line.plannedMinor, currency, locale)}</td>
                    <td>{total > 0 ? `${((line.plannedMinor / total) * 100).toFixed(1)}%` : '0%'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </div>
    </div>
  );
}
