/**
 * Vendor checklist panel — FR-4.1 to FR-4.6.
 */
'use client';

import React, { useState } from 'react';
import type { VendorCategory } from '@/lib/domain/types';
import { usePlan } from '@/context/plan-context';

const STATUS_LABELS: Record<VendorCategory['status'], string> = {
  todo: 'To Do',
  researching: 'Researching',
  contacted: 'Contacted',
  booked: 'Booked',
  paid: 'Paid',
};

const STATUS_COLORS: Record<VendorCategory['status'], string> = {
  todo: 'var(--color-text-muted)',
  researching: 'var(--color-info)',
  contacted: 'var(--color-warning)',
  booked: 'var(--color-primary)',
  paid: 'var(--color-success)',
};

export function VendorPanel(): React.JSX.Element {
  const { plan, dispatch } = usePlan();
  if (!plan) return <p>No plan loaded.</p>;

  const booked = plan.vendors.filter((v) => v.status === 'booked' || v.status === 'paid').length;
  const total = plan.vendors.length;

  return (
    <section aria-labelledby="vendors-heading">
      <div className="section-header">
        <h2 id="vendors-heading">Vendor Checklist</h2>
        <span className="badge badge-neutral">
          {booked}/{total} booked
        </span>
      </div>

      <div className="alert alert-info" style={{ marginBottom: 'var(--space-6)' }}>
        <span aria-hidden="true">ℹ️</span>
        <span>
          These are category checklists to guide your vendor search — not endorsements of specific
          businesses. Always verify credentials, insurance, and references independently.
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }}>
        {plan.vendors.map((vendor) => (
          <VendorCard key={vendor.id} vendor={vendor} dispatch={dispatch} />
        ))}
      </div>
    </section>
  );
}

function VendorCard({
  vendor,
  dispatch,
}: {
  vendor: VendorCategory;
  dispatch: ReturnType<typeof usePlan>['dispatch'];
}): React.JSX.Element {
  const [expanded, setExpanded] = useState(false);
  const [editingDeposit, setEditingDeposit] = useState(false);
  const [depositInput, setDepositInput] = useState(vendor.depositDueDate ?? '');
  const [editingNotes, setEditingNotes] = useState(false);
  const [notesInput, setNotesInput] = useState(vendor.notes);

  const checkedCount = vendor.contractChecks.filter((c) => c.checked).length;

  function saveDeposit(): void {
    dispatch({ type: 'SET_DEPOSIT_DUE_DATE', vendorId: vendor.id, date: depositInput || null });
    setEditingDeposit(false);
  }

  function saveNotes(): void {
    dispatch({ type: 'UPDATE_VENDOR_NOTES', vendorId: vendor.id, notes: notesInput.slice(0, 300) });
    setEditingNotes(false);
  }

  return (
    <div className="card" style={{ borderLeft: `4px solid ${STATUS_COLORS[vendor.status]}` }}>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 'var(--space-4)',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <h3 style={{ fontSize: 'var(--font-size-lg)', marginBottom: 'var(--space-2)' }}>
            {vendor.label}
          </h3>
          <div
            style={{
              display: 'flex',
              gap: 'var(--space-3)',
              flexWrap: 'wrap',
              alignItems: 'center',
            }}
          >
            {/* Status selector */}
            <select
              className="select"
              style={{
                width: 'auto',
                minHeight: '34px',
                padding: 'var(--space-1) var(--space-3)',
                fontSize: 'var(--font-size-sm)',
              }}
              value={vendor.status}
              onChange={(e) =>
                dispatch({
                  type: 'TOGGLE_VENDOR_STATUS',
                  id: vendor.id,
                  status: e.target.value as VendorCategory['status'],
                })
              }
              aria-label={`Status for ${vendor.label}`}
            >
              {(Object.keys(STATUS_LABELS) as VendorCategory['status'][]).map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>

            {/* Deposit due date */}
            {editingDeposit ? (
              <span style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
                <input
                  type="date"
                  className="input"
                  style={{
                    width: '160px',
                    minHeight: '34px',
                    padding: 'var(--space-1) var(--space-2)',
                    fontSize: 'var(--font-size-sm)',
                  }}
                  value={depositInput}
                  onChange={(e) => setDepositInput(e.target.value)}
                  aria-label={`Deposit due date for ${vendor.label}`}
                />
                <button className="btn btn-primary btn-sm" onClick={saveDeposit}>
                  Save
                </button>
                <button className="btn btn-ghost btn-sm" onClick={() => setEditingDeposit(false)}>
                  ×
                </button>
              </span>
            ) : (
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => setEditingDeposit(true)}
                aria-label={`Set deposit due date for ${vendor.label}`}
              >
                💰{' '}
                {vendor.depositDueDate
                  ? `Deposit: ${new Date(vendor.depositDueDate + 'T00:00:00Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`
                  : '+ Deposit date'}
              </button>
            )}

            <span className="badge badge-neutral">
              {checkedCount}/{vendor.contractChecks.length} checks
            </span>
          </div>
        </div>

        <button
          className="btn btn-ghost btn-sm"
          onClick={() => setExpanded((e) => !e)}
          aria-expanded={expanded}
          aria-controls={`vendor-detail-${vendor.id}`}
        >
          {expanded ? '▲ Collapse' : '▼ View checklist'}
        </button>
      </div>

      {/* Expanded detail */}
      {expanded && (
        <div
          id={`vendor-detail-${vendor.id}`}
          style={{
            marginTop: 'var(--space-6)',
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-6)',
          }}
        >
          {/* Questions */}
          <div>
            <h4
              style={{
                fontSize: 'var(--font-size-sm)',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                color: 'var(--color-text-muted)',
                marginBottom: 'var(--space-3)',
              }}
            >
              Questions to ask
            </h4>
            <ul
              style={{
                listStyle: 'none',
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--space-2)',
              }}
            >
              {vendor.questions.map((q, i) => (
                <li
                  key={i}
                  style={{
                    fontSize: 'var(--font-size-sm)',
                    padding: 'var(--space-2) var(--space-3)',
                    background: 'var(--color-bg-subtle)',
                    borderRadius: 'var(--radius-sm)',
                  }}
                >
                  {i + 1}. {q}
                </li>
              ))}
            </ul>
          </div>

          {/* Contract checks */}
          <div>
            <h4
              style={{
                fontSize: 'var(--font-size-sm)',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                color: 'var(--color-text-muted)',
                marginBottom: 'var(--space-3)',
              }}
            >
              Contract checklist
            </h4>
            <ul
              style={{
                listStyle: 'none',
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--space-2)',
              }}
            >
              {vendor.contractChecks.map((check, i) => (
                <li key={i}>
                  <label className="checkbox-label" htmlFor={`check-${vendor.id}-${i}`}>
                    <input
                      id={`check-${vendor.id}-${i}`}
                      type="checkbox"
                      className="checkbox"
                      checked={check.checked}
                      onChange={() =>
                        dispatch({
                          type: 'TOGGLE_CONTRACT_CHECK',
                          vendorId: vendor.id,
                          checkIndex: i,
                        })
                      }
                    />
                    <span
                      style={{
                        textDecoration: check.checked ? 'line-through' : 'none',
                        color: check.checked ? 'var(--color-text-muted)' : 'var(--color-text)',
                      }}
                    >
                      {check.text}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </div>

          {/* Notes */}
          <div>
            <h4
              style={{
                fontSize: 'var(--font-size-sm)',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                color: 'var(--color-text-muted)',
                marginBottom: 'var(--space-3)',
              }}
            >
              Notes
            </h4>
            {editingNotes ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                <textarea
                  className="textarea"
                  value={notesInput}
                  onChange={(e) => setNotesInput(e.target.value)}
                  maxLength={300}
                  rows={3}
                  aria-label={`Notes for ${vendor.label}`}
                />
                <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                  <button className="btn btn-primary btn-sm" onClick={saveNotes}>
                    Save
                  </button>
                  <button className="btn btn-ghost btn-sm" onClick={() => setEditingNotes(false)}>
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                className="btn btn-ghost btn-sm"
                onClick={() => setEditingNotes(true)}
                style={{ textAlign: 'left', width: '100%' }}
                aria-label={`Edit notes for ${vendor.label}`}
              >
                {vendor.notes || '+ Add notes...'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
