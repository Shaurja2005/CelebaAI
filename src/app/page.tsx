/**
 * Main application page — home/landing + plan dashboard.
 * Renders the wizard if no plan exists; renders the tabbed plan view when a plan is loaded.
 * Loads plan from localStorage on mount with corrupt-data notice support.
 */
'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import type { EventBrief } from '@/lib/domain/types';
import { usePlan } from '@/context/plan-context';
import {
  loadPlanWithStatus,
  clearPlan,
  exportPlanJson,
  importPlanFromFile,
} from '@/lib/storage/plan-storage';
import { createPlan } from '@/lib/domain/plan';
import { daysBetween, todayLocalISO } from '@/lib/domain/dates';
import { LandingSection } from '@/components/LandingSection';
import { BudgetPanel } from '@/components/BudgetPanel';
import { TimelinePanel } from '@/components/TimelinePanel';
import { VendorPanel } from '@/components/VendorPanel';
import { IdeasPanel } from '@/components/IdeasPanel';
import { AssistantPanel } from '@/components/AssistantPanel';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { APP_NAME } from '@/lib/constants';
import styles from './page.module.css';

type Tab = 'budget' | 'timeline' | 'vendors' | 'ideas' | 'assistant';

const TABS: { id: Tab; label: string; emoji: string }[] = [
  { id: 'budget', label: 'Budget', emoji: '💰' },
  { id: 'timeline', label: 'Timeline', emoji: '📅' },
  { id: 'vendors', label: 'Vendors', emoji: '🤝' },
  { id: 'ideas', label: 'Ideas', emoji: '💡' },
  { id: 'assistant', label: 'Assistant', emoji: '🤖' },
];

function idGen(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

const emptySubscribe = () => () => {};
function useHydrated(): boolean {
  return React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}

export default function HomePage(): React.JSX.Element {
  const { plan, corruptStorage, dispatch } = usePlan();
  const [activeTab, setActiveTab] = useState<Tab>('budget');
  const [importError, setImportError] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const hydrated = useHydrated();
  const importRef = React.useRef<HTMLInputElement>(null);

  // Load plan from localStorage on first render
  useEffect(() => {
    const res = loadPlanWithStatus();
    if (res.status === 'ok') {
      dispatch({ type: 'LOAD', plan: res.plan });
    } else if (res.status === 'corrupt') {
      dispatch({ type: 'MARK_CORRUPT' });
    }
  }, [dispatch]);

  function handleWizardComplete(brief: EventBrief): void {
    const newPlan = createPlan(brief, new Date(), idGen);
    dispatch({ type: 'LOAD', plan: newPlan });
    setActiveTab('budget');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleConfirmClear(): void {
    clearPlan();
    dispatch({ type: 'CLEAR' });
    setConfirmClear(false);
  }

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    const imported = await importPlanFromFile(file);
    if (imported) {
      dispatch({ type: 'LOAD', plan: imported });
    } else {
      setImportError('Could not import this file. Please select a valid Jashn plan JSON file.');
    }
    if (importRef.current) importRef.current.value = '';
  }

  if (!hydrated) {
    return (
      <div className={styles.loading} aria-busy="true">
        <span
          className="spinner"
          aria-hidden="true"
          style={{ width: '40px', height: '40px', borderWidth: '3px' }}
        />
        <p className="sr-only">Loading…</p>
      </div>
    );
  }

  const daysLeft = plan ? daysBetween(todayLocalISO(new Date()), plan.brief.eventDate) : 0;
  const pinnedIdeas = plan ? plan.ideas.filter((i) => plan.pinnedIdeaIds.includes(i.id)) : [];

  return (
    <>
      <header className={styles.header}>
        <div
          className="container"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            height: '64px',
            gap: 'var(--space-3)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
            <span style={{ fontSize: '1.5rem' }} aria-hidden="true">
              🎉
            </span>
            <span
              style={{
                fontFamily: 'var(--font-display)',
                fontWeight: 700,
                fontSize: 'var(--font-size-xl)',
                color: 'var(--color-primary)',
              }}
            >
              {APP_NAME}
            </span>
          </div>
          {plan && (
            <div
              style={{
                display: 'flex',
                gap: 'var(--space-2)',
                alignItems: 'center',
                flexWrap: 'wrap',
              }}
            >
              <Link href="/plan/print" className="btn btn-ghost btn-sm">
                <span aria-hidden="true">🖨 </span>Print<span className="sr-only"> plan</span>
              </Link>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => exportPlanJson(plan)}
              >
                <span aria-hidden="true">⬇ </span>Export
                <span className="sr-only"> plan as JSON</span>
              </button>
              <label className="btn btn-ghost btn-sm" style={{ cursor: 'pointer' }}>
                <span aria-hidden="true">⬆ </span>Import
                <span className="sr-only"> plan from JSON file</span>
                <input
                  ref={importRef}
                  type="file"
                  accept="application/json,.json"
                  className="sr-only"
                  onChange={(e) => void handleImport(e)}
                  aria-label="Import plan from JSON file"
                />
              </label>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setConfirmClear(true)}
              >
                <span aria-hidden="true">✕ </span>Clear Data
                <span className="sr-only"> and start over</span>
              </button>
            </div>
          )}
        </div>
      </header>

      <div className="container">
        {corruptStorage && (
          <div className="alert alert-warning" role="alert" style={{ marginTop: 'var(--space-4)' }}>
            <span aria-hidden="true">⚠️</span>
            <span style={{ flex: 1 }}>
              Saved plan data in browser storage was unreadable and has been cleared safely.
            </span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                clearPlan();
                dispatch({ type: 'DISMISS_CORRUPT' });
              }}
              aria-label="Dismiss storage notice"
            >
              Dismiss
            </button>
          </div>
        )}
        {importError && (
          <div className="alert alert-error" role="alert" style={{ marginTop: 'var(--space-4)' }}>
            <span aria-hidden="true">⚠️</span>
            <span style={{ flex: 1 }}>{importError}</span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setImportError(null)}
              aria-label="Dismiss import error"
            >
              Dismiss
            </button>
          </div>
        )}
      </div>

      {!plan ? (
        <LandingSection onComplete={handleWizardComplete} onImport={handleImport} />
      ) : (
        <div
          className="container"
          style={{ paddingTop: 'var(--space-8)', paddingBottom: 'var(--space-16)' }}
        >
          {/* Event summary bar */}
          <div
            className="card"
            style={{
              marginBottom: 'var(--space-6)',
              background:
                'linear-gradient(135deg, var(--color-primary) 0%, var(--color-primary-dark) 100%)',
              color: 'white',
              border: 'none',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 'var(--space-4)',
              }}
            >
              <div>
                <h1
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: 'var(--font-size-2xl)',
                    color: 'white',
                    marginBottom: 'var(--space-1)',
                  }}
                >
                  {plan.brief.title}
                </h1>
                <p style={{ opacity: 0.9, fontSize: 'var(--font-size-sm)' }}>
                  {plan.brief.eventType.charAt(0).toUpperCase() + plan.brief.eventType.slice(1)} ·{' '}
                  {plan.brief.location} ·{' '}
                  {new Date(plan.brief.eventDate + 'T00:00:00Z').toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}{' '}
                  · {plan.brief.guestCount.toLocaleString('en-IN')} guests
                </p>
              </div>
              <span
                className="badge"
                style={{
                  background: 'rgba(255,255,255,0.2)',
                  color: 'white',
                  fontSize: 'var(--font-size-sm)',
                  padding: 'var(--space-2) var(--space-4)',
                }}
              >
                {daysLeft >= 0 ? `${daysLeft} days to go` : 'Event completed'}
              </span>
            </div>
          </div>

          {pinnedIdeas.length > 0 && (
            <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
              <h2 style={{ fontSize: 'var(--font-size-base)', marginBottom: 'var(--space-3)' }}>
                📌 Pinned Ideas ({pinnedIdeas.length})
              </h2>
              <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
                {pinnedIdeas.map((idea) => (
                  <span key={idea.id} className="badge badge-neutral">
                    {idea.title} ({idea.costTier})
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Tabs */}
          <nav aria-label="Plan sections">
            <div className="tabs" role="tablist">
              {TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  className="tab"
                  aria-selected={activeTab === tab.id}
                  aria-controls={`panel-${tab.id}`}
                  id={`tab-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                >
                  <span aria-hidden="true">{tab.emoji}</span> {tab.label}
                </button>
              ))}
            </div>
          </nav>

          {/* Tab panels */}
          <div style={{ paddingTop: 'var(--space-8)' }}>
            {TABS.map((tab) => (
              <div
                key={tab.id}
                id={`panel-${tab.id}`}
                role="tabpanel"
                aria-labelledby={`tab-${tab.id}`}
                hidden={activeTab !== tab.id}
              >
                {activeTab === tab.id && (
                  <>
                    {tab.id === 'budget' && <BudgetPanel />}
                    {tab.id === 'timeline' && <TimelinePanel />}
                    {tab.id === 'vendors' && <VendorPanel />}
                    {tab.id === 'ideas' && <IdeasPanel />}
                    {tab.id === 'assistant' && <AssistantPanel />}
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <footer className={styles.footer}>
        <div
          className="container"
          style={{
            textAlign: 'center',
            color: 'var(--color-text-muted)',
            fontSize: 'var(--font-size-xs)',
          }}
        >
          <p>
            {APP_NAME} · Privacy: your plan stays in your browser; only your brief (excluding event
            title) and chat messages are sent to Google Gemini when AI features are used ·{' '}
            <span>Not financial, legal, or safety advice</span>
          </p>
        </div>
      </footer>

      <ConfirmDialog
        open={confirmClear}
        title="Clear your saved plan?"
        message="This removes your current event plan from browser storage. Export JSON first if you want a backup."
        confirmLabel="Clear my data"
        danger
        onConfirm={handleConfirmClear}
        onCancel={() => setConfirmClear(false)}
      />
    </>
  );
}
