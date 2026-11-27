/**
 * Landing hero and onboarding wizard wrapper rendered when no plan is loaded.
 */
'use client';

import React from 'react';
import type { EventBrief } from '@/lib/domain/types';
import { EventWizard } from '@/components/EventWizard';
import { APP_NAME } from '@/lib/constants';
import styles from '@/app/page.module.css';

export function LandingSection({
  onComplete,
  onImport,
}: {
  onComplete: (brief: EventBrief) => void;
  onImport: (e: React.ChangeEvent<HTMLInputElement>) => Promise<void>;
}): React.JSX.Element {
  return (
    <div className={styles.landingWrap}>
      <div className={`${styles.hero} hero-gradient`}>
        <div
          className="container"
          style={{
            textAlign: 'center',
            color: 'white',
            padding: 'var(--space-16) var(--space-4)',
          }}
        >
          <h1
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'clamp(2rem, 5vw, 3.5rem)',
              marginBottom: 'var(--space-4)',
              lineHeight: 1.15,
            }}
          >
            Plan Your Perfect Celebration
          </h1>
          <p
            style={{
              fontSize: 'var(--font-size-lg)',
              opacity: 0.95,
              maxWidth: '600px',
              margin: '0 auto var(--space-8)',
              lineHeight: 'var(--line-height-relaxed)',
            }}
          >
            Weddings, birthdays, community events — {APP_NAME} gives you AI-powered ideas, smart
            budget tracking, automated timelines and vendor checklists. All in one place.
          </p>
          <div
            style={{
              display: 'flex',
              gap: 'var(--space-4)',
              justifyContent: 'center',
              flexWrap: 'wrap',
            }}
          >
            {['Budget tracker', 'Timeline planner', 'Vendor checklists', 'AI ideas'].map((feat) => (
              <span
                key={feat}
                className="badge"
                style={{
                  background: 'rgba(255,255,255,0.2)',
                  color: 'white',
                  fontSize: 'var(--font-size-sm)',
                  padding: 'var(--space-2) var(--space-5)',
                }}
              >
                ✓ {feat}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div
        className="container"
        style={{ marginTop: '-var(--space-8)', paddingBottom: 'var(--space-16)' }}
      >
        <div className="card" style={{ boxShadow: 'var(--shadow-xl)', marginTop: '-32px' }}>
          <EventWizard onComplete={onComplete} />
        </div>
      </div>

      <div style={{ textAlign: 'center', paddingBottom: 'var(--space-10)' }}>
        <label className="btn btn-ghost" style={{ cursor: 'pointer' }}>
          📁 Import existing plan
          <input
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(e) => void onImport(e)}
            aria-label="Import existing plan from JSON file"
          />
        </label>
      </div>
    </div>
  );
}
