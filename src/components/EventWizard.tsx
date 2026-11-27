/**
 * Event brief wizard — multi-step form (FR-1.1 to FR-1.5).
 * Steps: 1. Event basics, 2. Budget & guests, 3. Vibe, priorities & constraints.
 * All validation is client-side with zod + custom messages.
 * WCAG 2.2 AA: labels, aria-invalid, aria-describedby, focus management, linked error summary.
 */
'use client';

import React, { useState, useId, useRef } from 'react';
import type { EventBrief } from '@/lib/domain/types';
import { EventBriefSchema } from '@/lib/domain/schemas';
import { addDays, daysBetween, todayLocalISO } from '@/lib/domain/dates';
import { PLAN_SCHEMA_VERSION } from '@/lib/constants';
import styles from './EventWizard.module.css';
import { Step1, Step2 } from './WizardSteps';
import { Step3 } from './WizardStep3';
import { type FormState, INITIAL_FORM_STATE } from './wizard-types';

interface Props {
  onComplete: (brief: EventBrief) => void;
}

type Step = 1 | 2 | 3;

const FIELD_SUFFIX: Record<string, string> = {
  title: 'title',
  eventDate: 'date',
  location: 'location',
  guestCount: 'guests',
  totalBudgetMajor: 'budget',
  honoreeAge: 'age',
};

export function EventWizard({ onComplete }: Props): React.JSX.Element {
  const [step, setStep] = useState<Step>(1);
  const [form, setForm] = useState<FormState>(INITIAL_FORM_STATE);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const errorSummaryRef = useRef<HTMLDivElement>(null);
  const uid = useId();

  function update<K extends keyof FormState>(key: K, value: FormState[K]): void {
    setForm((prev) => {
      // Clear priorities if eventType changed so invalid category ids aren't carried over
      if (key === 'eventType' && value !== prev.eventType) {
        return { ...prev, [key]: value, priorities: [] };
      }
      return { ...prev, [key]: value };
    });
    setErrors((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }

  function validateStep1(): Record<string, string> {
    const errs: Record<string, string> = {};
    if (!form.title.trim()) errs['title'] = 'Event title is required.';
    else if (form.title.length > 80) errs['title'] = 'Title must be 80 characters or fewer.';

    if (!form.eventDate) {
      errs['eventDate'] = 'Event date is required.';
    } else {
      const [y, m, d] = form.eventDate.split('-').map(Number);
      const dt = y && m && d ? new Date(Date.UTC(y, m - 1, d)) : null;
      if (!dt || dt.getUTCMonth() !== (m ?? 0) - 1 || dt.getUTCDate() !== d) {
        errs['eventDate'] = 'Please enter a valid calendar date.';
      } else {
        const today = todayLocalISO(new Date());
        const maxDate = addDays(today, 365 * 3 + 1);
        if (daysBetween(today, form.eventDate) < 0) {
          errs['eventDate'] = 'Event date must be today or in the future.';
        } else if (daysBetween(maxDate, form.eventDate) > 0) {
          errs['eventDate'] = 'Event date must be within 3 years from today.';
        }
      }
    }

    if (!form.location.trim()) errs['location'] = 'Location is required.';
    return errs;
  }

  function validateStep2(): Record<string, string> {
    const errs: Record<string, string> = {};
    const guests = Number(form.guestCount);
    if (!form.guestCount) errs['guestCount'] = 'Guest count is required.';
    else if (!Number.isInteger(guests) || guests < 1)
      errs['guestCount'] = 'Must be at least 1 guest.';
    else if (guests > 5000) errs['guestCount'] = 'Maximum 5,000 guests.';

    const budget = parseFloat(form.totalBudgetMajor);
    if (!form.totalBudgetMajor) errs['totalBudgetMajor'] = 'Budget is required.';
    else if (isNaN(budget) || budget <= 0)
      errs['totalBudgetMajor'] = 'Enter a positive budget amount.';
    else if (budget > 1_000_000_000) errs['totalBudgetMajor'] = 'Budget exceeds the maximum.';

    if (form.eventType === 'birthday' && form.honoreeAge) {
      const age = parseInt(form.honoreeAge, 10);
      if (isNaN(age) || age < 0 || age > 120) errs['honoreeAge'] = 'Age must be between 0 and 120.';
    }
    return errs;
  }

  function handleNext(): void {
    const errs = step === 1 ? validateStep1() : step === 2 ? validateStep2() : {};
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      setTimeout(() => errorSummaryRef.current?.focus(), 50);
      return;
    }
    setStep((s) => (s + 1) as Step);
  }

  function handleSubmit(e: React.FormEvent): void {
    e.preventDefault();

    const budgetMinor = Math.round(parseFloat(form.totalBudgetMajor) * 100);
    const brief: EventBrief = {
      schemaVersion: PLAN_SCHEMA_VERSION,
      eventType: form.eventType,
      title: form.title.trim(),
      eventDate: form.eventDate,
      guestCount: parseInt(form.guestCount, 10),
      currency: form.currency,
      totalBudgetMinor: budgetMinor,
      location: form.location.trim(),
      venueType: form.venueType,
      vibe: form.vibe as EventBrief['vibe'],
      styleNotes: form.styleNotes.slice(0, 300),
      priorities: form.priorities as EventBrief['priorities'],
      constraints: {
        dietary: form.dietary as EventBrief['constraints']['dietary'],
        accessibilityNeeds: form.accessibilityNeeds,
        kidsPresent: form.kidsPresent,
        notes: form.constraintNotes.slice(0, 300),
      },
      ...(form.eventType === 'birthday' && form.honoreeAge
        ? { honoreeAge: parseInt(form.honoreeAge, 10) }
        : {}),
    };

    const result = EventBriefSchema.safeParse(brief);
    if (!result.success) {
      const errs: Record<string, string> = {};
      result.error.issues.forEach((issue) => {
        const key = issue.path[0]?.toString() ?? 'form';
        errs[key] = issue.message;
      });
      setErrors(errs);
      setTimeout(() => errorSummaryRef.current?.focus(), 50);
      return;
    }

    onComplete(result.data);
  }

  const errEntries = Object.entries(errors);

  return (
    <div className={styles.wizard}>
      {/* Progress indicator */}
      <p className="sr-only" aria-live="polite">
        Step {step} of 3
      </p>
      <div className={styles.progress} aria-hidden="true">
        {([1, 2, 3] as Step[]).map((s) => (
          <div
            key={s}
            className={`${styles.progressStep} ${step >= s ? styles.progressStepActive : ''}`}
            aria-hidden="true"
          >
            <span className={styles.progressDot}>{step > s ? '✓' : s}</span>
            <span className={styles.progressLabel}>
              {s === 1 ? 'Basics' : s === 2 ? 'Budget' : 'Style'}
            </span>
          </div>
        ))}
      </div>

      {/* Error summary with links to fields (FR-1.3) */}
      {errEntries.length > 0 && (
        <div
          ref={errorSummaryRef}
          role="alert"
          aria-live="assertive"
          tabIndex={-1}
          className="alert alert-error"
          id={`${uid}-errors`}
        >
          <span aria-hidden="true">⚠️</span>
          <div>
            <strong>
              Please fix {errEntries.length} error{errEntries.length > 1 ? 's' : ''}:
            </strong>
            <ul style={{ marginTop: 'var(--space-2)', paddingLeft: 'var(--space-5)' }}>
              {errEntries.map(([fieldKey, msg]) => {
                const targetSuffix = FIELD_SUFFIX[fieldKey];
                return (
                  <li key={fieldKey}>
                    {targetSuffix ? (
                      <a
                        href={`#${uid}-${targetSuffix}`}
                        style={{ color: 'inherit', textDecoration: 'underline' }}
                      >
                        {msg}
                      </a>
                    ) : (
                      msg
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        {step === 1 && <Step1 form={form} errors={errors} uid={uid} update={update} />}
        {step === 2 && <Step2 form={form} errors={errors} uid={uid} update={update} />}
        {step === 3 && <Step3 form={form} uid={uid} update={update} />}

        <div className={styles.actions}>
          {step > 1 && (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setStep((s) => (s - 1) as Step)}
            >
              ← Back
            </button>
          )}
          {step < 3 ? (
            <button
              key="wizard-next"
              type="button"
              className="btn btn-primary"
              onClick={handleNext}
            >
              Continue →
            </button>
          ) : (
            <button key="wizard-submit" type="submit" className="btn btn-primary">
              ✨ Create My Plan
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
