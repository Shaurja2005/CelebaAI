/**
 * Event brief wizard — multi-step form (FR-1.1 to FR-1.3).
 * Steps: 1. Event basics, 2. Budget & guests, 3. Vibe & constraints.
 * All validation is client-side with zod + custom messages.
 * WCAG 2.2 AA: labels, aria-invalid, aria-describedby, focus management.
 */
'use client';

import React, { useState, useId, useRef } from 'react';
import type { EventBrief } from '@/lib/domain/types';
import { EventBriefSchema } from '@/lib/domain/schemas';
import { PLAN_SCHEMA_VERSION } from '@/lib/constants';
import styles from './EventWizard.module.css';
import { Step1, Step2 } from './WizardSteps';
import { Step3 } from './WizardStep3';
import { type FormState, INITIAL_FORM_STATE } from './wizard-types';

interface Props {
  onComplete: (brief: EventBrief) => void;
}

type Step = 1 | 2 | 3;

export function EventWizard({ onComplete }: Props): React.JSX.Element {
  const [step, setStep] = useState<Step>(1);
  const [form, setForm] = useState<FormState>(INITIAL_FORM_STATE);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const errorSummaryRef = useRef<HTMLDivElement>(null);
  const uid = useId();

  function update<K extends keyof FormState>(key: K, value: FormState[K]): void {
    setForm((prev) => ({ ...prev, [key]: value }));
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
    if (!form.eventDate) errs['eventDate'] = 'Event date is required.';
    else {
      const [y, m, d] = form.eventDate.split('-').map(Number);
      if (y && m && d) {
        const dt = new Date(Date.UTC(y, m - 1, d));
        if (dt.getUTCMonth() !== m - 1) errs['eventDate'] = 'Please enter a valid calendar date.';
      }
    }
    if (!form.location.trim()) errs['location'] = 'Location is required.';
    return errs;
  }

  function validateStep2(): Record<string, string> {
    const errs: Record<string, string> = {};
    const guests = parseInt(form.guestCount, 10);
    if (!form.guestCount) errs['guestCount'] = 'Guest count is required.';
    else if (!Number.isInteger(guests) || guests < 1) errs['guestCount'] = 'Must be at least 1 guest.';
    else if (guests > 5000) errs['guestCount'] = 'Maximum 5,000 guests.';

    const budget = parseFloat(form.totalBudgetMajor);
    if (!form.totalBudgetMajor) errs['totalBudgetMajor'] = 'Budget is required.';
    else if (isNaN(budget) || budget <= 0) errs['totalBudgetMajor'] = 'Enter a positive budget amount.';
    else if (budget > 1_000_000_000) errs['totalBudgetMajor'] = 'Budget exceeds the maximum.';

    if (form.eventType === 'birthday' && form.honoreeAge) {
      const age = parseInt(form.honoreeAge, 10);
      if (isNaN(age) || age < 0 || age > 120) errs['honoreeAge'] = 'Age must be between 0 and 120.';
    }
    return errs;
  }

  function handleNext(): void {
    let errs: Record<string, string> = {};
    if (step === 1) errs = validateStep1();
    else if (step === 2) errs = validateStep2();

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
      priorities: [],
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

  const errCount = Object.keys(errors).length;

  return (
    <div className={styles.wizard}>
      {/* Progress indicator */}
      <div className={styles.progress} aria-label={`Step ${step} of 3`}>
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

      {/* Error summary */}
      {errCount > 0 && (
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
            <strong>Please fix {errCount} error{errCount > 1 ? 's' : ''}:</strong>
            <ul>
              {Object.values(errors).map((msg, i) => (
                <li key={i}>{msg}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        {step === 1 && (
          <Step1
            form={form}
            errors={errors}
            uid={uid}
            update={update}
          />
        )}
        {step === 2 && (
          <Step2
            form={form}
            errors={errors}
            uid={uid}
            update={update}
          />
        )}
        {step === 3 && (
          <Step3
            form={form}
            uid={uid}
            update={update}
          />
        )}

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
            <button type="button" className="btn btn-primary" onClick={handleNext}>
              Continue →
            </button>
          ) : (
            <button type="submit" className="btn btn-primary">
              ✨ Create My Plan
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
