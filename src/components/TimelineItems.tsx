/**
 * Timeline sub-components: MilestoneRow and RunOfShowSection.
 * Kept separate from TimelinePanel to preserve file size & complexity bounds.
 */
'use client';

import React, { useState } from 'react';
import type { Milestone, RunOfShowItem } from '@/lib/domain/types';
import { isOverdue } from '@/lib/domain/timeline';
import type { PlanAction } from '@/context/plan-context';

function OwnerEditor({
  milestone,
  dispatch,
}: {
  milestone: Milestone;
  dispatch: React.Dispatch<PlanAction>;
}): React.JSX.Element {
  const [editing, setEditing] = useState(false);
  const [ownerInput, setOwnerInput] = useState(milestone.owner);

  function saveOwner(): void {
    dispatch({
      type: 'SET_MILESTONE_OWNER',
      id: milestone.id,
      owner: ownerInput.trim().slice(0, 40),
    });
    setEditing(false);
  }

  if (editing) {
    return (
      <span style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
        <input
          className="input"
          style={{
            width: '120px',
            minHeight: '28px',
            padding: 'var(--space-1) var(--space-2)',
            fontSize: 'var(--font-size-xs)',
          }}
          value={ownerInput}
          onChange={(e) => setOwnerInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') saveOwner();
            if (e.key === 'Escape') setEditing(false);
          }}
          placeholder="Owner name"
          maxLength={40}
          aria-label="Task owner name"
        />
        <button
          type="button"
          className="btn btn-primary btn-sm"
          aria-label="Save owner"
          onClick={saveOwner}
        >
          ✓
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          aria-label="Cancel owner edit"
          onClick={() => setEditing(false)}
        >
          ×
        </button>
      </span>
    );
  }

  return (
    <button
      type="button"
      className="btn btn-ghost btn-sm"
      onClick={() => setEditing(true)}
      style={{
        padding: 'var(--space-1) var(--space-2)',
        fontSize: 'var(--font-size-xs)',
        minHeight: '28px',
      }}
      aria-label={`Set owner for ${milestone.title}`}
    >
      {milestone.owner ? `👤 ${milestone.owner}` : '+ Owner'}
    </button>
  );
}

export function MilestoneRow({
  milestone,
  today,
  dispatch,
  onAnnounce,
}: {
  milestone: Milestone;
  today: string;
  dispatch: React.Dispatch<PlanAction>;
  onAnnounce: (msg: string) => void;
}): React.JSX.Element {
  const overdue = isOverdue(milestone, today);
  const isEventDay = milestone.dueDate === today;
  const [editingItem, setEditingItem] = useState(false);
  const [titleInput, setTitleInput] = useState(milestone.title);
  const [dateInput, setDateInput] = useState(milestone.dueDate);

  function saveEdit(): void {
    const trimmed = titleInput.trim();
    if (!trimmed || !/^\d{4}-\d{2}-\d{2}$/.test(dateInput)) return;
    dispatch({
      type: 'UPDATE_MILESTONE',
      id: milestone.id,
      title: trimmed.slice(0, 200),
      dueDate: dateInput,
    });
    setEditingItem(false);
    onAnnounce(`Updated milestone "${trimmed}".`);
  }

  const borderColor = overdue
    ? 'var(--color-error)'
    : milestone.done
      ? 'var(--color-success)'
      : 'var(--color-border)';
  const dateColor = overdue
    ? 'var(--color-error)'
    : isEventDay
      ? 'var(--color-primary)'
      : 'var(--color-text-muted)';

  return (
    <div
      className="card"
      style={{
        padding: 'var(--space-4) var(--space-5)',
        opacity: milestone.done ? 0.65 : 1,
        borderLeft: `4px solid ${borderColor}`,
        transition: 'all var(--transition-base)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--space-4)' }}>
        <input
          type="checkbox"
          className="checkbox"
          checked={milestone.done}
          onChange={() => {
            dispatch({ type: 'TOGGLE_MILESTONE', id: milestone.id });
            onAnnounce(
              `Marked "${milestone.title}" as ${milestone.done ? 'incomplete' : 'complete'}.`,
            );
          }}
          aria-label={`Mark "${milestone.title}" as ${milestone.done ? 'incomplete' : 'complete'}`}
          style={{ marginTop: '2px', flexShrink: 0 }}
        />
        <div style={{ flex: 1, minWidth: 0 }}>
          {editingItem ? (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--space-2)',
                marginBottom: 'var(--space-2)',
              }}
            >
              <input
                type="text"
                className="input"
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                maxLength={200}
                aria-label="Edit milestone title"
              />
              <div
                style={{
                  display: 'flex',
                  gap: 'var(--space-2)',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                }}
              >
                <input
                  type="date"
                  className="input"
                  style={{ width: '170px', minHeight: '36px' }}
                  value={dateInput}
                  onChange={(e) => setDateInput(e.target.value)}
                  aria-label="Edit milestone due date"
                />
                <button type="button" className="btn btn-primary btn-sm" onClick={saveEdit}>
                  Save
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => setEditingItem(false)}
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <p
              style={{
                fontWeight: 600,
                textDecoration: milestone.done ? 'line-through' : 'none',
                color: milestone.done ? 'var(--color-text-muted)' : 'var(--color-text)',
                marginBottom: 'var(--space-2)',
              }}
            >
              {milestone.title}
            </p>
          )}

          <div
            style={{
              display: 'flex',
              gap: 'var(--space-3)',
              flexWrap: 'wrap',
              alignItems: 'center',
            }}
          >
            <span style={{ fontSize: 'var(--font-size-xs)', fontWeight: 600, color: dateColor }}>
              {overdue && (
                <span className="badge badge-error" style={{ marginRight: 'var(--space-2)' }}>
                  ⚠ Overdue
                </span>
              )}
              {new Date(milestone.dueDate + 'T00:00:00Z').toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
              {isEventDay && ' — Today!'}
            </span>
            {milestone.compressed && <span className="badge badge-warning">Compressed</span>}
            {milestone.source === 'assistant' && (
              <span className="badge badge-neutral">AI suggested</span>
            )}

            <OwnerEditor milestone={milestone} dispatch={dispatch} />

            {!editingItem && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                style={{
                  padding: 'var(--space-1) var(--space-2)',
                  fontSize: 'var(--font-size-xs)',
                  minHeight: '28px',
                }}
                onClick={() => {
                  setTitleInput(milestone.title);
                  setDateInput(milestone.dueDate);
                  setEditingItem(true);
                }}
                aria-label={`Edit "${milestone.title}"`}
              >
                Edit
              </button>
            )}

            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{
                padding: 'var(--space-1) var(--space-2)',
                fontSize: 'var(--font-size-xs)',
                minHeight: '28px',
                color: 'var(--color-error)',
              }}
              onClick={() => {
                dispatch({ type: 'DELETE_MILESTONE', id: milestone.id });
                onAnnounce(`Deleted milestone "${milestone.title}".`);
              }}
              aria-label={`Delete "${milestone.title}"`}
            >
              Delete
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function RunOfShowSection({ items }: { items: RunOfShowItem[] }): React.JSX.Element {
  return (
    <div className="card" style={{ marginTop: 'var(--space-8)' }}>
      <h3 style={{ fontSize: 'var(--font-size-lg)', marginBottom: 'var(--space-4)' }}>
        Day-of Run of Show
      </h3>
      <div className="table-wrap">
        <table className="table" aria-label="Day-of run of show schedule">
          <caption className="sr-only">Timed event-day schedule</caption>
          <thead>
            <tr>
              <th scope="col">Time</th>
              <th scope="col">Activity</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                <td style={{ fontWeight: 700, whiteSpace: 'nowrap', width: '90px' }}>
                  {item.time}
                </td>
                <td>{item.title}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
