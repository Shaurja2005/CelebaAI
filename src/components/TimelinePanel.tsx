/**
 * Timeline panel — milestone list with phase grouping, add/edit/delete,
 * run-of-show schedule, and ICS export.
 * FR-3.1 to FR-3.6.
 */
'use client';

import React, { useState, useId } from 'react';
import type { Milestone } from '@/lib/domain/types';
import { usePlan } from '@/context/plan-context';
import { isOverdue, PHASE_LABELS } from '@/lib/domain/timeline';
import { buildIcs } from '@/lib/domain/ics';
import { downloadIcs } from '@/lib/storage/plan-storage';
import { todayLocalISO } from '@/lib/domain/dates';
import { MilestoneRow, RunOfShowSection } from './TimelineItems';

const PHASES: Milestone['phase'][] = ['plan', 'book', 'prepare', 'confirm', 'event', 'wrapup'];

export function TimelinePanel(): React.JSX.Element {
  const { plan, dispatch } = usePlan();
  const [showAdd, setShowAdd] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState('');
  const [newPhase, setNewPhase] = useState<Milestone['phase']>('prepare');
  const [announcement, setAnnouncement] = useState('');
  const uid = useId();

  if (!plan) return <p>No plan loaded.</p>;

  const today = todayLocalISO(new Date());
  const phases = Array.from(new Set(plan.timeline.map((m) => m.phase)));
  const overdueCount = plan.timeline.filter((m) => isOverdue(m, today)).length;
  const done = plan.timeline.filter((m) => m.done).length;
  const total = plan.timeline.length;

  function handleExport(): void {
    const ics = buildIcs(plan!, new Date());
    downloadIcs(ics, `jashn-${plan!.id.slice(0, 8)}.ics`);
    setAnnouncement('Exported milestones to iCalendar file.');
  }

  function handleAddMilestone(e: React.FormEvent): void {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(newDate)) return;
    dispatch({
      type: 'ADD_MILESTONE',
      milestone: {
        id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: title.slice(0, 200),
        dueDate: newDate,
        phase: newPhase,
        done: false,
        owner: '',
        source: 'user',
        compressed: false,
      },
    });
    setAnnouncement(`Added milestone "${title}".`);
    setNewTitle('');
    setNewDate('');
    setShowAdd(false);
  }

  return (
    <section aria-labelledby="timeline-heading">
      <div className="section-header">
        <div>
          <h2 id="timeline-heading">Timeline</h2>
          {plan.compressedTimeline && (
            <p
              style={{
                fontSize: 'var(--font-size-sm)',
                color: 'var(--color-warning)',
                marginTop: 'var(--space-1)',
              }}
            >
              ⚡ Schedule compressed — your event is close. All tasks adjusted to fit.
            </p>
          )}
        </div>
        <div
          style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap', alignItems: 'center' }}
        >
          {overdueCount > 0 && <span className="badge badge-error">{overdueCount} overdue</span>}
          <span className="badge badge-neutral" aria-live="polite" aria-atomic="true">
            {done} of {total} done
          </span>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              setNewDate(plan.brief.eventDate);
              setShowAdd((s) => !s);
            }}
          >
            + Add milestone
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleExport}>
            📅 Export .ics
          </button>
        </div>
      </div>

      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </p>

      {showAdd && (
        <form
          onSubmit={handleAddMilestone}
          className="card"
          style={{ marginBottom: 'var(--space-6)' }}
        >
          <h3 style={{ fontSize: 'var(--font-size-base)', marginBottom: 'var(--space-4)' }}>
            Add custom milestone
          </h3>
          <div className="grid-2" style={{ marginBottom: 'var(--space-4)' }}>
            <div className="field">
              <label htmlFor={`${uid}-title`} className="label">
                Milestone title
              </label>
              <input
                id={`${uid}-title`}
                type="text"
                className="input"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                maxLength={200}
                required
              />
            </div>
            <div className="field">
              <label htmlFor={`${uid}-date`} className="label">
                Due date
              </label>
              <input
                id={`${uid}-date`}
                type="date"
                className="input"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                required
              />
            </div>
          </div>
          <div className="field" style={{ marginBottom: 'var(--space-4)' }}>
            <label htmlFor={`${uid}-phase`} className="label">
              Phase
            </label>
            <select
              id={`${uid}-phase`}
              className="select"
              value={newPhase}
              onChange={(e) => setNewPhase(e.target.value as Milestone['phase'])}
            >
              {PHASES.map((p) => (
                <option key={p} value={p}>
                  {PHASE_LABELS[p]}
                </option>
              ))}
            </select>
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
            <button type="submit" className="btn btn-primary btn-sm">
              Save milestone
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setShowAdd(false)}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Progress bar */}
      <div style={{ marginBottom: 'var(--space-8)' }}>
        <div
          className="progress-bar"
          role="progressbar"
          aria-valuenow={done}
          aria-valuemin={0}
          aria-valuemax={total}
          aria-label={`${done} of ${total} milestones completed`}
        >
          <div
            className="progress-bar-fill"
            style={{ width: `${total > 0 ? (done / total) * 100 : 0}%` }}
          />
        </div>
        <p
          style={{
            fontSize: 'var(--font-size-xs)',
            color: 'var(--color-text-muted)',
            marginTop: 'var(--space-2)',
          }}
        >
          {total > 0 ? Math.round((done / total) * 100) : 0}% complete
        </p>
      </div>

      {phases.map((phase) => {
        const items = plan.timeline.filter((m) => m.phase === phase);
        return (
          <div key={phase} style={{ marginBottom: 'var(--space-8)' }}>
            <h3
              style={{
                fontSize: 'var(--font-size-sm)',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                color: 'var(--color-text-muted)',
                marginBottom: 'var(--space-4)',
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-3)',
              }}
            >
              {PHASE_LABELS[phase]}
              <span
                className="badge badge-neutral"
                style={{ textTransform: 'none', fontWeight: 600 }}
              >
                {items.filter((m) => m.done).length}/{items.length}
              </span>
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              {items.map((m) => (
                <MilestoneRow
                  key={m.id}
                  milestone={m}
                  today={today}
                  dispatch={dispatch}
                  onAnnounce={setAnnouncement}
                />
              ))}
            </div>
          </div>
        );
      })}

      {plan.runOfShow.length > 0 && <RunOfShowSection items={plan.runOfShow} />}
    </section>
  );
}
