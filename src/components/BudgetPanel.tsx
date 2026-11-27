/**
 * Budget panel — displays and edits planned & actual budget lines,
 * supports resetting to template suggestions, and renders an accessible chart + data table.
 * FR-2.1 to FR-2.7.
 */
'use client';

import React, { useState } from 'react';
import type { BudgetLine, CurrencyCode } from '@/lib/domain/types';
import { formatMoney } from '@/lib/domain/money';
import { allocateBudget, summarizeBudget } from '@/lib/domain/budget';
import { usePlan } from '@/context/plan-context';
import { ConfirmDialog } from './ConfirmDialog';
import { BudgetChart } from './BudgetChart';

function createIdGen(): () => string {
  let n = 0;
  return () => `b-${Date.now().toString(36)}-${++n}`;
}

export function BudgetPanel(): React.JSX.Element {
  const { plan, dispatch } = usePlan();
  const [confirmReset, setConfirmReset] = useState(false);
  const [announcement, setAnnouncement] = useState('');

  if (!plan) return <p>No plan loaded.</p>;

  const { budget, brief } = plan;
  const summary = summarizeBudget(budget, brief.totalBudgetMinor, brief.guestCount);
  const currency = brief.currency;

  const pct = (minor: number): string =>
    summary.allocatedMinor > 0 ? `${Math.round((minor / summary.allocatedMinor) * 100)}%` : '0%';

  function handleResetBudget(): void {
    if (!plan) return;
    const suggested = allocateBudget(plan.brief, createIdGen());
    dispatch({ type: 'RESET_BUDGET', lines: suggested });
    setConfirmReset(false);
    setAnnouncement('Budget reset to suggested allocations.');
  }

  return (
    <section aria-labelledby="budget-heading">
      <div className="section-header">
        <h2 id="budget-heading">Budget Tracker</h2>
        <div
          style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap', alignItems: 'center' }}
        >
          <span className={`badge ${summary.overAllocated ? 'badge-error' : 'badge-success'}`}>
            <span aria-hidden="true">{summary.overAllocated ? '⚠ ' : '✓ '}</span>
            {summary.overAllocated ? 'Over-allocated' : 'Within budget'}
          </span>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setConfirmReset(true)}
          >
            Reset to suggested
          </button>
        </div>
      </div>

      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </p>

      <p className="ai-label" style={{ marginBottom: 'var(--space-4)' }}>
        All figures are estimates — verify quotes directly with vendors.
      </p>

      {/* Summary cards */}
      <div className="grid-3" style={{ marginBottom: 'var(--space-8)' }}>
        <SummaryCard
          label="Total Budget"
          value={formatMoney(brief.totalBudgetMinor, currency)}
          color="var(--color-primary)"
          sub={`Planned: ${formatMoney(summary.allocatedMinor, currency)}`}
        />
        <SummaryCard
          label="Spent"
          value={formatMoney(summary.spentMinor, currency)}
          color="var(--color-warning)"
          sub={
            summary.spentMinor > 0
              ? `${Math.round((summary.spentMinor / brief.totalBudgetMinor) * 100)}% of budget`
              : undefined
          }
        />
        <SummaryCard
          label="Remaining"
          value={formatMoney(summary.remainingMinor, currency)}
          color={summary.remainingMinor < 0 ? 'var(--color-error)' : 'var(--color-success)'}
          sub={`${formatMoney(summary.perGuestMinor, currency)} per guest`}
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
                pct={pct(line.plannedMinor)}
                isOver={summary.overBudgetLineIds.includes(line.id)}
                onUpdate={(updated) => {
                  dispatch({ type: 'UPDATE_BUDGET_LINE', line: updated });
                  setAnnouncement(`Updated ${updated.label}.`);
                }}
              />
            ))}
          </tbody>
        </table>
      </div>

      {/* Distribution bar chart with data table companion (accessibility) */}
      <BudgetChart
        budget={budget}
        total={summary.allocatedMinor || brief.totalBudgetMinor}
        currency={currency}
      />

      {summary.overAllocated && (
        <div className="alert alert-warning" role="alert">
          <span aria-hidden="true">⚠️</span>
          <span>
            The total allocation exceeds your budget. Adjust planned amounts to stay within budget.
          </span>
        </div>
      )}

      <ConfirmDialog
        open={confirmReset}
        title="Reset budget allocations?"
        message="This will restore the suggested category amounts for your event brief and clear any entered actuals."
        confirmLabel="Reset budget"
        danger
        onConfirm={handleResetBudget}
        onCancel={() => setConfirmReset(false)}
      />
    </section>
  );
}

function SummaryCard({
  label,
  value,
  color,
  sub,
}: {
  label: string;
  value: string;
  color: string;
  sub?: string;
}): React.JSX.Element {
  return (
    <div className="card" style={{ borderTop: `4px solid ${color}` }}>
      <p
        style={{
          fontSize: 'var(--font-size-sm)',
          color: 'var(--color-text-muted)',
          marginBottom: 'var(--space-2)',
        }}
      >
        {label}
      </p>
      <p style={{ fontSize: 'var(--font-size-2xl)', fontWeight: 800, color }}>{value}</p>
      {sub && (
        <p
          style={{
            fontSize: 'var(--font-size-xs)',
            color: 'var(--color-text-muted)',
            marginTop: 'var(--space-1)',
          }}
        >
          {sub}
        </p>
      )}
    </div>
  );
}

function AmountCellEditor({
  label,
  valueMinor,
  currency,
  allowEmpty,
  emptyLabel,
  onSave,
}: {
  label: string;
  valueMinor: number | null;
  currency: CurrencyCode;
  allowEmpty: boolean;
  emptyLabel: string;
  onSave: (nextMinor: number | null) => void;
}): React.JSX.Element {
  const [editing, setEditing] = useState(false);
  const [inputVal, setInputVal] = useState(valueMinor !== null ? String(valueMinor / 100) : '');

  function handleSave(): void {
    if (allowEmpty && inputVal.trim() === '') {
      onSave(null);
      setEditing(false);
      return;
    }
    const parsed = Math.round(parseFloat(inputVal) * 100);
    if (isNaN(parsed) || parsed < 0) return;
    onSave(parsed);
    setEditing(false);
  }

  if (!editing) {
    return (
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        onClick={() => {
          setInputVal(valueMinor !== null ? String(valueMinor / 100) : '');
          setEditing(true);
        }}
      >
        {valueMinor !== null ? formatMoney(valueMinor, currency) : emptyLabel}
        <span className="sr-only"> ({label})</span>
      </button>
    );
  }

  return (
    <span style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
      <input
        type="number"
        className="input"
        style={{ width: '120px', minHeight: '36px', padding: 'var(--space-2)' }}
        value={inputVal}
        onChange={(e) => setInputVal(e.target.value)}
        aria-label={label}
        min={0}
        step={0.01}
        onKeyDown={(e) => {
          if (e.key === 'Enter') handleSave();
          if (e.key === 'Escape') setEditing(false);
        }}
      />
      <button type="button" className="btn btn-primary btn-sm" onClick={handleSave}>
        Save
      </button>
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        aria-label="Cancel edit"
        onClick={() => setEditing(false)}
      >
        ×
      </button>
    </span>
  );
}

function BudgetRow({
  line,
  currency,
  pct,
  isOver,
  onUpdate,
}: {
  line: BudgetLine;
  currency: CurrencyCode;
  pct: string;
  isOver: boolean;
  onUpdate: (updated: BudgetLine) => void;
}): React.JSX.Element {
  return (
    <tr>
      <td style={{ fontWeight: 600 }}>{line.label}</td>
      <td>
        <AmountCellEditor
          label={`Edit planned amount for ${line.label}`}
          valueMinor={line.plannedMinor}
          currency={currency}
          allowEmpty={false}
          emptyLabel="0"
          onSave={(val) => onUpdate({ ...line, plannedMinor: val ?? 0 })}
        />
      </td>
      <td>
        <AmountCellEditor
          label={`Edit actual amount for ${line.label}`}
          valueMinor={line.actualMinor}
          currency={currency}
          allowEmpty
          emptyLabel="— Enter actual"
          onSave={(val) => onUpdate({ ...line, actualMinor: val })}
        />
      </td>
      <td>
        <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>
          {pct}
        </span>
      </td>
      <td>
        {isOver ? (
          <span className="badge badge-error">
            <span aria-hidden="true">⚠ </span>Over budget
          </span>
        ) : line.actualMinor !== null ? (
          <span className="badge badge-success">
            <span aria-hidden="true">✓ </span>On track
          </span>
        ) : (
          <span className="badge badge-neutral">Not tracked</span>
        )}
      </td>
    </tr>
  );
}
