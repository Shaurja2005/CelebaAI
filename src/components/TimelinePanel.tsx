/**
 * Timeline panel — milestone list with phase grouping, completion toggle, ICS export.
 * FR-3.1 to FR-3.5.
 */
'use client';

import React, { useState } from 'react';
import type { Milestone } from '@/lib/domain/types';
import { usePlan } from '@/context/plan-context';
import { isOverdue, PHASE_LABELS } from '@/lib/domain/timeline';
import { buildIcs } from '@/lib/domain/ics';
import { downloadIcs } from '@/lib/storage/plan-storage';
import { todayLocalISO } from '@/lib/domain/dates';

export function TimelinePanel(): React.JSX.Element {
  const { plan, dispatch } = usePlan();
  if (!plan) return <p>No plan loaded.</p>;

  const today = todayLocalISO(new Date());
  const phases = Array.from(new Set(plan.timeline.map((m) => m.phase)));
  const overdueCount = plan.timeline.filter((m) => isOverdue(m, today)).length;

  function handleExport(): void {
    const ics = buildIcs(plan!, new Date());
    downloadIcs(ics, `jashn-${plan!.id.slice(0, 8)}.ics`);
  }

  const done = plan.timeline.filter((m) => m.done).length;
  const total = plan.timeline.length;

  return (
    <section aria-labelledby="timeline-heading">
      <div className="section-header">
        <div>
          <h2 id="timeline-heading">Timeline</h2>
          {plan.compressedTimeline && (
            <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-warning)', marginTop: 'var(--space-1)' }}>
              ⚡ Schedule compressed — your event is close. All tasks adjusted to fit.
            </p>
          )}
        </div>
        <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap', alignItems: 'center' }}>
          {overdueCount > 0 && (
            <span className="badge badge-error">{overdueCount} overdue</span>
          )}
          <span className="badge badge-neutral">{done}/{total} done</span>
          <button className="btn btn-secondary btn-sm" onClick={handleExport}>
            📅 Export .ics
          </button>
        </div>
      </div>

      {/* Progress bar */}
      <div style={{ marginBottom: 'var(--space-8)' }}>
        <div className="progress-bar" aria-label={`${done} of ${total} milestones completed`}>
          <div className="progress-bar-fill" style={{ width: `${total > 0 ? (done / total) * 100 : 0}%` }} />
        </div>
        <p style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)', marginTop: 'var(--space-2)' }}>
          {total > 0 ? Math.round((done / total) * 100) : 0}% complete
        </p>
      </div>

      {phases.map((phase) => {
        const items = plan.timeline.filter((m) => m.phase === phase);
        return (
          <PhaseGroup
            key={phase}
            phase={phase}
            milestones={items}
            today={today}
            dispatch={dispatch}
          />
        );
      })}
    </section>
  );
}

function PhaseGroup({ phase, milestones, today, dispatch }: {
  phase: Milestone['phase'];
  milestones: Milestone[];
  today: string;
  dispatch: ReturnType<typeof usePlan>['dispatch'];
}): React.JSX.Element {
  const done = milestones.filter((m) => m.done).length;

  return (
    <div style={{ marginBottom: 'var(--space-8)' }}>
      <h3 style={{
        fontSize: 'var(--font-size-sm)',
        fontWeight: 700,
        textTransform: 'uppercase',
        letterSpacing: '0.08em',
        color: 'var(--color-text-muted)',
        marginBottom: 'var(--space-4)',
        display: 'flex',
        alignItems: 'center',
        gap: 'var(--space-3)',
      }}>
        {PHASE_LABELS[phase]}
        <span className="badge badge-neutral" style={{ textTransform: 'none', fontWeight: 600 }}>
          {done}/{milestones.length}
        </span>
      </h3>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
        {milestones.map((m) => (
          <MilestoneRow key={m.id} milestone={m} today={today} dispatch={dispatch} />
        ))}
      </div>
    </div>
  );
}

function MilestoneRow({ milestone, today, dispatch }: {
  milestone: Milestone;
  today: string;
  dispatch: ReturnType<typeof usePlan>['dispatch'];
}): React.JSX.Element {
  const overdue = isOverdue(milestone, today);
  const isEventDay = milestone.dueDate === today;
  const [editingOwner, setEditingOwner] = useState(false);
  const [ownerInput, setOwnerInput] = useState(milestone.owner);

  function saveOwner(): void {
    dispatch({ type: 'SET_MILESTONE_OWNER', id: milestone.id, owner: ownerInput.slice(0, 40) });
    setEditingOwner(false);
  }

  return (
    <div
      className="card"
      style={{
        padding: 'var(--space-4) var(--space-5)',
        opacity: milestone.done ? 0.6 : 1,
        borderLeft: `4px solid ${overdue ? 'var(--color-error)' : milestone.done ? 'var(--color-success)' : 'var(--color-border)'}`,
        transition: 'all var(--transition-base)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--space-4)' }}>
        <input
          type="checkbox"
          className="checkbox"
          checked={milestone.done}
          onChange={() => dispatch({ type: 'TOGGLE_MILESTONE', id: milestone.id })}
          aria-label={`Mark "${milestone.title}" as ${milestone.done ? 'incomplete' : 'complete'}`}
          style={{ marginTop: '2px', flexShrink: 0 }}
        />
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{
            fontWeight: 600,
            textDecoration: milestone.done ? 'line-through' : 'none',
            color: milestone.done ? 'var(--color-text-muted)' : 'var(--color-text)',
            marginBottom: 'var(--space-2)',
          }}>
            {milestone.title}
          </p>
          <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{
              fontSize: 'var(--font-size-xs)',
              fontWeight: 600,
              color: overdue ? 'var(--color-error)' : isEventDay ? 'var(--color-primary)' : 'var(--color-text-muted)',
            }}>
              {overdue && '⚠ '}
              {new Date(milestone.dueDate + 'T00:00:00Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
              {isEventDay && ' — Today!'}
            </span>
            {milestone.compressed && (
              <span className="badge badge-warning" style={{ fontSize: 'var(--font-size-xs)' }}>Compressed</span>
            )}
            {milestone.source === 'assistant' && (
              <span className="badge badge-neutral" style={{ fontSize: 'var(--font-size-xs)' }}>AI suggested</span>
            )}
            {/* Owner */}
            {editingOwner ? (
              <span style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
                <input
                  className="input"
                  style={{ width: '120px', minHeight: '28px', padding: 'var(--space-1) var(--space-2)', fontSize: 'var(--font-size-xs)' }}
                  value={ownerInput}
                  onChange={(e) => setOwnerInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') saveOwner(); if (e.key === 'Escape') setEditingOwner(false); }}
                  placeholder="Owner name"
                  maxLength={40}
                  aria-label="Task owner name"
                />
                <button className="btn btn-primary btn-sm" onClick={saveOwner}>✓</button>
                <button className="btn btn-ghost btn-sm" onClick={() => setEditingOwner(false)}>×</button>
              </span>
            ) : (
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => setEditingOwner(true)}
                style={{ padding: 'var(--space-1) var(--space-2)', fontSize: 'var(--font-size-xs)', minHeight: '28px' }}
                aria-label={`Set owner for ${milestone.title}`}
              >
                {milestone.owner ? `👤 ${milestone.owner}` : '+ Owner'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
