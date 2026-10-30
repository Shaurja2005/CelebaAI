/**
 * Main application page — home/landing + plan view.
 * Renders the wizard if no plan exists; renders the tabbed plan view when a plan is loaded.
 * Loads plan from localStorage on mount.
 */
'use client';

import React, { useEffect, useState } from 'react';
import type { EventBrief } from '@/lib/domain/types';
import { usePlan } from '@/context/plan-context';
import { loadPlan, clearPlan, exportPlanJson, importPlanFromFile } from '@/lib/storage/plan-storage';
import { createPlan } from '@/lib/domain/plan';
import { EventWizard } from '@/components/EventWizard';
import { BudgetPanel } from '@/components/BudgetPanel';
import { TimelinePanel } from '@/components/TimelinePanel';
import { VendorPanel } from '@/components/VendorPanel';
import { IdeasPanel } from '@/components/IdeasPanel';
import { AssistantPanel } from '@/components/AssistantPanel';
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
  return React.useSyncExternalStore(emptySubscribe, () => true, () => false);
}

export default function HomePage(): React.JSX.Element {
  const { plan, dispatch } = usePlan();
  const [activeTab, setActiveTab] = useState<Tab>('budget');
  const hydrated = useHydrated();
  const importRef = React.useRef<HTMLInputElement>(null);

  // Load plan from localStorage on first render
  useEffect(() => {
    const saved = loadPlan();
    if (saved) dispatch({ type: 'LOAD', plan: saved });
  }, [dispatch]);

  function handleWizardComplete(brief: EventBrief): void {
    const newPlan = createPlan(brief, new Date(), idGen);
    dispatch({ type: 'LOAD', plan: newPlan });
    setActiveTab('budget');
    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleReset(): void {
    if (!window.confirm('Start over? This will clear your current plan.')) return;
    clearPlan();
    dispatch({ type: 'CLEAR' });
  }

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = e.target.files?.[0];
    if (!file) return;
    const imported = await importPlanFromFile(file);
    if (imported) {
      dispatch({ type: 'LOAD', plan: imported });
    } else {
      window.alert('Could not import this file. Please make sure it is a valid Jashn plan JSON file.');
    }
    if (importRef.current) importRef.current.value = '';
  }

  if (!hydrated) {
    return (
      <div className={styles.loading} aria-busy="true">
        <span className="spinner" aria-hidden="true" style={{ width: '40px', height: '40px', borderWidth: '3px' }} />
        <p className="sr-only">Loading…</p>
      </div>
    );
  }

  return (
    <>
      {/* Navigation header */}
      <header className={styles.header}>
        <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '64px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
            <span style={{ fontSize: '1.5rem' }} aria-hidden="true">🎉</span>
            <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 'var(--font-size-xl)', color: 'var(--color-primary)' }}>
              {APP_NAME}
            </span>
          </div>
          {plan && (
            <div style={{ display: 'flex', gap: 'var(--space-3)', alignItems: 'center' }}>
              <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-muted)', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {plan.brief.title}
              </span>
              <button className="btn btn-ghost btn-sm" onClick={() => exportPlanJson(plan)} aria-label="Export plan as JSON">
                ⬇ Export
              </button>
              <label className="btn btn-ghost btn-sm" style={{ cursor: 'pointer' }}>
                ⬆ Import
                <input
                  ref={importRef}
                  type="file"
                  accept="application/json,.json"
                  className="sr-only"
                  onChange={(e) => void handleImport(e)}
                  aria-label="Import plan from JSON file"
                />
              </label>
              <button className="btn btn-ghost btn-sm" onClick={handleReset} aria-label="Start over with a new plan">
                ✕ New Plan
              </button>
            </div>
          )}
        </div>
      </header>

      {!plan ? (
        /* ── Landing / Wizard ── */
        <div className={styles.landingWrap}>
          {/* Hero */}
          <div className={`${styles.hero} hero-gradient`}>
            <div className="container" style={{ textAlign: 'center', color: 'white', padding: 'var(--space-16) var(--space-4)' }}>
              <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(2rem, 5vw, 3.5rem)', marginBottom: 'var(--space-4)', lineHeight: 1.15 }}>
                Plan Your Perfect Celebration
              </h1>
              <p style={{ fontSize: 'var(--font-size-lg)', opacity: 0.9, maxWidth: '600px', margin: '0 auto var(--space-8)', lineHeight: 'var(--line-height-relaxed)' }}>
                Weddings, birthdays, community events — {APP_NAME} gives you AI-powered ideas, smart budget tracking,
                automated timelines and vendor checklists. All in one place.
              </p>
              <div style={{ display: 'flex', gap: 'var(--space-4)', justifyContent: 'center', flexWrap: 'wrap' }}>
                {['Budget tracker', 'Timeline planner', 'Vendor checklists', 'AI ideas'].map((feat) => (
                  <span key={feat} className="badge" style={{ background: 'rgba(255,255,255,0.2)', color: 'white', fontSize: 'var(--font-size-sm)', padding: 'var(--space-2) var(--space-5)' }}>
                    ✓ {feat}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Wizard card */}
          <div className="container" style={{ marginTop: '-var(--space-8)', paddingBottom: 'var(--space-16)' }}>
            <div className="card" style={{ boxShadow: 'var(--shadow-xl)', marginTop: '-32px' }}>
              <EventWizard onComplete={handleWizardComplete} />
            </div>
          </div>

          {/* Import option */}
          <div style={{ textAlign: 'center', paddingBottom: 'var(--space-10)' }}>
            <label className="btn btn-ghost" style={{ cursor: 'pointer' }}>
              📁 Import existing plan
              <input
                type="file"
                accept="application/json,.json"
                className="sr-only"
                onChange={(e) => void handleImport(e)}
                aria-label="Import existing plan from JSON file"
              />
            </label>
          </div>
        </div>
      ) : (
        /* ── Plan view with tabs ── */
        <div className="container" style={{ paddingTop: 'var(--space-8)', paddingBottom: 'var(--space-16)' }}>
          {/* Event summary bar */}
          <div className="card" style={{ marginBottom: 'var(--space-8)', background: 'linear-gradient(135deg, var(--color-primary) 0%, var(--color-primary-dark) 100%)', color: 'white', border: 'none' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--space-4)' }}>
              <div>
                <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--font-size-2xl)', color: 'white', marginBottom: 'var(--space-1)' }}>
                  {plan.brief.title}
                </h1>
                <p style={{ opacity: 0.85, fontSize: 'var(--font-size-sm)' }}>
                  {plan.brief.eventType.charAt(0).toUpperCase() + plan.brief.eventType.slice(1)} ·{' '}
                  {plan.brief.location} ·{' '}
                  {new Date(plan.brief.eventDate + 'T00:00:00Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })} ·{' '}
                  {plan.brief.guestCount.toLocaleString('en-IN')} guests
                </p>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <nav aria-label="Plan sections">
            <div className="tabs" role="tablist">
              {TABS.map((tab) => (
                <button
                  key={tab.id}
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
        <div className="container" style={{ textAlign: 'center', color: 'var(--color-text-muted)', fontSize: 'var(--font-size-xs)' }}>
          <p>
            {APP_NAME} · AI-generated content is labelled as such and should be verified independently ·{' '}
            <span aria-label="not financial or legal advice">Not financial or legal advice</span>
          </p>
        </div>
      </footer>
    </>
  );
}
