'use client';

import React from 'react';
import styles from './EventWizard.module.css';
import { VIBES, DIETARY_OPTIONS, getPriorityOptions, type FormState } from './wizard-types';

export function Step3({
  form,
  uid,
  update,
}: {
  form: FormState;
  uid: string;
  update: <K extends keyof FormState>(k: K, v: FormState[K]) => void;
}): React.JSX.Element {
  const priorityOptions = getPriorityOptions(form.eventType);

  function toggleVibe(tag: string): void {
    const next = form.vibe.includes(tag)
      ? form.vibe.filter((v) => v !== tag)
      : form.vibe.length < 5
        ? [...form.vibe, tag]
        : form.vibe;
    update('vibe', next);
  }

  function togglePriority(catId: string): void {
    const next = form.priorities.includes(catId)
      ? form.priorities.filter((p) => p !== catId)
      : form.priorities.length < 3
        ? [...form.priorities, catId]
        : form.priorities;
    update('priorities', next);
  }

  function toggleDietary(tag: string): void {
    const next = form.dietary.includes(tag)
      ? form.dietary.filter((d) => d !== tag)
      : [...form.dietary, tag];
    update('dietary', next);
  }

  return (
    <div className={styles.step}>
      <h2 className={styles.stepTitle}>Style & requirements</h2>

      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>
          Top budget priorities <span className="ai-label">(optional, pick up to 3)</span>
        </legend>
        <div className={styles.tagGrid} role="group">
          {priorityOptions.map((opt) => {
            const selected = form.priorities.includes(opt.id);
            return (
              <button
                key={opt.id}
                type="button"
                role="checkbox"
                aria-checked={selected}
                className={`${styles.tag} ${selected ? styles.tagSelected : ''}`}
                onClick={() => togglePriority(opt.id)}
                disabled={!selected && form.priorities.length >= 3}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>
          Event vibe <span className="ai-label">(pick up to 5)</span>
        </legend>
        <div className={styles.tagGrid} role="group">
          {VIBES.map((tag) => {
            const selected = form.vibe.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                role="checkbox"
                aria-checked={selected}
                className={`${styles.tag} ${selected ? styles.tagSelected : ''}`}
                onClick={() => toggleVibe(tag)}
                disabled={!selected && form.vibe.length >= 5}
              >
                {tag}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="field">
        <label htmlFor={`${uid}-style`} className="label">
          Style notes (optional)
        </label>
        <textarea
          id={`${uid}-style`}
          className="textarea"
          value={form.styleNotes}
          onChange={(e) => update('styleNotes', e.target.value.slice(0, 300))}
          rows={3}
          maxLength={300}
          aria-describedby={`${uid}-style-hint`}
          placeholder="Describe any specific themes, inspirations, or must-have elements..."
        />
        <span id={`${uid}-style-hint`} className="ai-label">
          {form.styleNotes.length}/300 characters
        </span>
      </div>

      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>Dietary requirements</legend>
        <div className={styles.tagGrid} role="group">
          {DIETARY_OPTIONS.map((tag) => {
            const selected = form.dietary.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                role="checkbox"
                aria-checked={selected}
                className={`${styles.tag} ${selected ? styles.tagSelected : ''}`}
                onClick={() => toggleDietary(tag)}
              >
                {tag}
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>Special requirements</legend>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
          <label className="checkbox-label" htmlFor={`${uid}-a11y`}>
            <input
              id={`${uid}-a11y`}
              type="checkbox"
              className="checkbox"
              checked={form.accessibilityNeeds}
              onChange={(e) => update('accessibilityNeeds', e.target.checked)}
            />
            Accessibility needs (wheelchair access, hearing loops, etc.)
          </label>
          <label className="checkbox-label" htmlFor={`${uid}-kids`}>
            <input
              id={`${uid}-kids`}
              type="checkbox"
              className="checkbox"
              checked={form.kidsPresent}
              onChange={(e) => update('kidsPresent', e.target.checked)}
            />
            Children will be attending
          </label>
        </div>
      </fieldset>

      <div className="field">
        <label htmlFor={`${uid}-cnotes`} className="label">
          Additional notes (optional)
        </label>
        <textarea
          id={`${uid}-cnotes`}
          className="textarea"
          value={form.constraintNotes}
          onChange={(e) => update('constraintNotes', e.target.value.slice(0, 300))}
          rows={2}
          maxLength={300}
          placeholder="Any other requirements or constraints..."
        />
      </div>
    </div>
  );
}
