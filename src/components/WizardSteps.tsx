'use client';

import React from 'react';
import type { CurrencyCode } from '@/lib/domain/types';
import styles from './EventWizard.module.css';
import { EVENT_TYPES, CURRENCIES, type FormState } from './wizard-types';

export function Step1({
  form,
  errors,
  uid,
  update,
}: {
  form: FormState;
  errors: Record<string, string>;
  uid: string;
  update: <K extends keyof FormState>(k: K, v: FormState[K]) => void;
}): React.JSX.Element {
  return (
    <div className={styles.step}>
      <h2 className={styles.stepTitle}>Tell us about your event</h2>

      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>
          Event type{' '}
          <span aria-hidden="true" style={{ color: 'var(--color-error)' }}>
            *
          </span>
        </legend>
        <div className={styles.eventTypeGrid}>
          {EVENT_TYPES.map((et) => (
            <label
              key={et.value}
              className={`${styles.eventTypeCard} ${form.eventType === et.value ? styles.eventTypeCardActive : ''}`}
              htmlFor={`${uid}-et-${et.value}`}
            >
              <input
                id={`${uid}-et-${et.value}`}
                type="radio"
                name="eventType"
                value={et.value}
                checked={form.eventType === et.value}
                onChange={() => update('eventType', et.value)}
                className="sr-only"
              />
              <span className={styles.eventTypeEmoji} aria-hidden="true">
                {et.emoji}
              </span>
              <span className={styles.eventTypeLabel}>{et.label}</span>
              <span className={styles.eventTypeDesc}>{et.desc}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="field">
        <label htmlFor={`${uid}-title`} className="label">
          Event title{' '}
          <span aria-hidden="true" style={{ color: 'var(--color-error)' }}>
            *
          </span>
        </label>
        <input
          id={`${uid}-title`}
          type="text"
          className="input"
          value={form.title}
          onChange={(e) => update('title', e.target.value)}
          maxLength={80}
          aria-invalid={!!errors['title']}
          aria-describedby={errors['title'] ? `${uid}-title-err` : undefined}
          placeholder="e.g. Priya & Arjun's Wedding"
          required
        />
        {errors['title'] && (
          <span id={`${uid}-title-err`} className="field-error" role="alert">
            {errors['title']}
          </span>
        )}
      </div>

      <div className="grid-2">
        <div className="field">
          <label htmlFor={`${uid}-date`} className="label">
            Event date{' '}
            <span aria-hidden="true" style={{ color: 'var(--color-error)' }}>
              *
            </span>
          </label>
          <input
            id={`${uid}-date`}
            type="date"
            className="input"
            value={form.eventDate}
            onChange={(e) => update('eventDate', e.target.value)}
            aria-invalid={!!errors['eventDate']}
            aria-describedby={errors['eventDate'] ? `${uid}-date-err` : undefined}
            required
          />
          {errors['eventDate'] && (
            <span id={`${uid}-date-err`} className="field-error" role="alert">
              {errors['eventDate']}
            </span>
          )}
        </div>

        <div className="field">
          <label htmlFor={`${uid}-location`} className="label">
            Location / City{' '}
            <span aria-hidden="true" style={{ color: 'var(--color-error)' }}>
              *
            </span>
          </label>
          <input
            id={`${uid}-location`}
            type="text"
            className="input"
            value={form.location}
            onChange={(e) => update('location', e.target.value)}
            maxLength={100}
            aria-invalid={!!errors['location']}
            aria-describedby={errors['location'] ? `${uid}-location-err` : undefined}
            placeholder="e.g. Mumbai, India"
            required
          />
          {errors['location'] && (
            <span id={`${uid}-location-err`} className="field-error" role="alert">
              {errors['location']}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export function Step2({
  form,
  errors,
  uid,
  update,
}: {
  form: FormState;
  errors: Record<string, string>;
  uid: string;
  update: <K extends keyof FormState>(k: K, v: FormState[K]) => void;
}): React.JSX.Element {
  const selectedCurrency = CURRENCIES.find((c) => c.value === form.currency);

  return (
    <div className={styles.step}>
      <h2 className={styles.stepTitle}>Budget & guests</h2>

      <div className="grid-2">
        <div className="field">
          <label htmlFor={`${uid}-guests`} className="label">
            Expected guests{' '}
            <span aria-hidden="true" style={{ color: 'var(--color-error)' }}>
              *
            </span>
          </label>
          <input
            id={`${uid}-guests`}
            type="number"
            className="input"
            value={form.guestCount}
            onChange={(e) => update('guestCount', e.target.value)}
            min={1}
            max={5000}
            aria-invalid={!!errors['guestCount']}
            aria-describedby={errors['guestCount'] ? `${uid}-guests-err` : `${uid}-guests-hint`}
            required
          />
          <span id={`${uid}-guests-hint`} className="ai-label">
            1–5,000 guests
          </span>
          {errors['guestCount'] && (
            <span id={`${uid}-guests-err`} className="field-error" role="alert">
              {errors['guestCount']}
            </span>
          )}
        </div>

        <div className="field">
          <label htmlFor={`${uid}-currency`} className="label">
            Currency
          </label>
          <select
            id={`${uid}-currency`}
            className="select"
            value={form.currency}
            onChange={(e) => update('currency', e.target.value as CurrencyCode)}
          >
            {CURRENCIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.symbol} — {c.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="field">
        <label htmlFor={`${uid}-budget`} className="label">
          Total budget ({selectedCurrency?.symbol ?? form.currency}){' '}
          <span aria-hidden="true" style={{ color: 'var(--color-error)' }}>
            *
          </span>
        </label>
        <input
          id={`${uid}-budget`}
          type="number"
          className="input"
          value={form.totalBudgetMajor}
          onChange={(e) => update('totalBudgetMajor', e.target.value)}
          min={0.01}
          step={0.01}
          aria-invalid={!!errors['totalBudgetMajor']}
          aria-describedby={errors['totalBudgetMajor'] ? `${uid}-budget-err` : `${uid}-budget-hint`}
          required
        />
        <span id={`${uid}-budget-hint`} className="ai-label">
          We&apos;ll split this across all categories. You can adjust later.
        </span>
        {errors['totalBudgetMajor'] && (
          <span id={`${uid}-budget-err`} className="field-error" role="alert">
            {errors['totalBudgetMajor']}
          </span>
        )}
      </div>

      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>Venue type</legend>
        <div style={{ display: 'flex', gap: 'var(--space-4)', flexWrap: 'wrap' }}>
          {(['indoor', 'outdoor', 'either'] as const).map((v) => (
            <label key={v} className="checkbox-label" htmlFor={`${uid}-venue-${v}`}>
              <input
                id={`${uid}-venue-${v}`}
                type="radio"
                name="venueType"
                value={v}
                checked={form.venueType === v}
                onChange={() => update('venueType', v)}
              />
              {v.charAt(0).toUpperCase() + v.slice(1)}
            </label>
          ))}
        </div>
      </fieldset>

      {form.eventType === 'birthday' && (
        <div className="field">
          <label htmlFor={`${uid}-age`} className="label">
            Honoree&apos;s age (optional)
          </label>
          <input
            id={`${uid}-age`}
            type="number"
            className="input"
            value={form.honoreeAge}
            onChange={(e) => update('honoreeAge', e.target.value)}
            min={0}
            max={120}
            aria-invalid={!!errors['honoreeAge']}
            aria-describedby={errors['honoreeAge'] ? `${uid}-age-err` : `${uid}-age-hint`}
          />
          <span id={`${uid}-age-hint`} className="ai-label">
            Helps AI tailor ideas for the birthday person
          </span>
          {errors['honoreeAge'] && (
            <span id={`${uid}-age-err`} className="field-error" role="alert">
              {errors['honoreeAge']}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
