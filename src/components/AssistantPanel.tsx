/**
 * Planning assistant chat panel — FR-6.1 to FR-6.5.
 */
'use client';

import React, { useState, useRef, useEffect, useId } from 'react';
import type { AssistResponse } from '@/lib/domain/types';

type SuggestedTask = AssistResponse['suggestedTasks'][number];

function makeAssistTaskId(): string {
  return `assist-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}
import { usePlan } from '@/context/plan-context';
import { buildDigest } from '@/lib/domain/digest';
import { todayLocalISO } from '@/lib/domain/dates';
import { weeksToDueDate } from '@/lib/domain/timeline';
import { ASSISTANT_MAX_HISTORY } from '@/lib/constants';

interface HistoryTurn {
  role: 'user' | 'assistant';
  text: string;
  suggestedTasks?: SuggestedTask[];
  addedTaskIndices?: number[];
}

const STARTER_QUESTIONS = [
  'What should I prioritize this week?',
  'How can I stay within my budget if catering quotes are high?',
  'What logistics do people often forget before the event day?',
] as const;

export function AssistantPanel(): React.JSX.Element {
  const { plan, dispatch } = usePlan();
  const [history, setHistory] = useState<HistoryTurn[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const uid = useId();

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView?.({ behavior: 'smooth' });
  }, [history]);

  if (!plan) return <p>No plan loaded.</p>;

  async function sendText(rawText: string): Promise<void> {
    if (!rawText.trim() || loading || !plan) return;
    const message = rawText.trim();
    setInput('');
    setError(null);

    const today = todayLocalISO(new Date());
    const userTurn: HistoryTurn = { role: 'user', text: message };
    const nextHistory = [...history, userTurn].slice(-ASSISTANT_MAX_HISTORY);

    setHistory((h) => [...h, userTurn]);
    setLoading(true);

    try {
      const digest = buildDigest(plan, today);
      const { title: _t, ...briefLite } = plan.brief;

      const response = await fetch('/api/assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message,
          history: nextHistory
            .slice(0, -1)
            .map((t) => ({ role: t.role, text: t.text.slice(0, 1000) })),
          digest,
          brief: briefLite,
        }),
      });

      if (!response.ok) {
        throw new Error('Assistant is temporarily unavailable.');
      }

      const data: unknown = await response.json();
      if (typeof data !== 'object' || data === null) throw new Error('Invalid response');

      const { reply, suggestedTasks } = data as AssistResponse & { source?: string };
      const asTurn: HistoryTurn = {
        role: 'assistant',
        text: reply,
        suggestedTasks: Array.isArray(suggestedTasks) ? suggestedTasks : [],
        addedTaskIndices: [],
      };
      setHistory((h) => [...h, asTurn]);
      setAnnouncement('Assistant replied.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Assistant unavailable. Please try again.';
      setError(msg);
      setHistory((h) => [
        ...h,
        {
          role: 'assistant',
          text: "I'm having trouble connecting right now. Please try again in a moment.",
        },
      ]);
    } finally {
      setLoading(false);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }

  function addSuggestedTask(turnIndex: number, taskIndex: number, task: SuggestedTask): void {
    if (!plan) return;
    const dueDate = weeksToDueDate(task.weeksBeforeEvent, plan.brief.eventDate);
    dispatch({
      type: 'ADD_MILESTONE',
      milestone: {
        id: makeAssistTaskId(),
        title: task.title,
        dueDate,
        phase: 'prepare',
        done: false,
        owner: '',
        source: 'assistant',
        compressed: false,
      },
    });
    setHistory((prev) =>
      prev.map((turn, i) =>
        i === turnIndex
          ? { ...turn, addedTaskIndices: [...(turn.addedTaskIndices ?? []), taskIndex] }
          : turn,
      ),
    );
    setAnnouncement(`Added "${task.title}" to your timeline.`);
  }

  function handleKeyDown(e: React.KeyboardEvent): void {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendText(input);
    }
  }

  return (
    <section aria-labelledby="assistant-heading">
      <div className="section-header">
        <div>
          <h2 id="assistant-heading">Planning Assistant</h2>
          <p className="ai-label">
            AI-powered planning help — always verify vendor and financial advice independently.
          </p>
        </div>
      </div>

      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </p>

      {/* Chat messages */}
      <div
        role="log"
        aria-live="polite"
        aria-label="Conversation with planning assistant"
        style={{
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-lg)',
          minHeight: '320px',
          maxHeight: '480px',
          overflowY: 'auto',
          padding: 'var(--space-5)',
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--space-4)',
          background: 'var(--color-bg-subtle)',
          marginBottom: 'var(--space-4)',
        }}
      >
        {history.length === 0 && (
          <div
            style={{
              textAlign: 'center',
              color: 'var(--color-text-muted)',
              margin: 'auto',
              padding: 'var(--space-6)',
            }}
          >
            <span
              style={{ fontSize: '2rem', display: 'block', marginBottom: 'var(--space-3)' }}
              aria-hidden="true"
            >
              🤖
            </span>
            <p style={{ fontWeight: 600, marginBottom: 'var(--space-2)' }}>Jashn Assistant</p>
            <p style={{ fontSize: 'var(--font-size-sm)', marginBottom: 'var(--space-4)' }}>
              Ask me about your event timeline, budget, vendors, or ideas.
            </p>
            <div
              style={{
                display: 'flex',
                gap: 'var(--space-2)',
                flexWrap: 'wrap',
                justifyContent: 'center',
              }}
            >
              {STARTER_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => void sendText(q)}
                  style={{ whiteSpace: 'normal', textAlign: 'left' }}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {history.map((turn, i) => (
          <div
            key={i}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: turn.role === 'user' ? 'flex-end' : 'flex-start',
              gap: 'var(--space-2)',
            }}
          >
            <div
              style={{
                maxWidth: '80%',
                padding: 'var(--space-3) var(--space-4)',
                borderRadius:
                  turn.role === 'user'
                    ? 'var(--radius-lg) var(--radius-lg) var(--radius-sm) var(--radius-lg)'
                    : 'var(--radius-lg) var(--radius-lg) var(--radius-lg) var(--radius-sm)',
                background: turn.role === 'user' ? 'var(--color-primary)' : 'var(--color-bg-card)',
                color: turn.role === 'user' ? 'white' : 'var(--color-text)',
                border: turn.role === 'user' ? 'none' : '1px solid var(--color-border)',
                fontSize: 'var(--font-size-sm)',
                lineHeight: 'var(--line-height-relaxed)',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
              }}
              aria-label={`${turn.role === 'user' ? 'You' : 'Assistant'}: ${turn.text}`}
            >
              {turn.text}
            </div>

            {turn.role === 'assistant' && turn.suggestedTasks && turn.suggestedTasks.length > 0 && (
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 'var(--space-2)',
                  maxWidth: '80%',
                }}
              >
                {turn.suggestedTasks.map((task, ti) => {
                  const added = turn.addedTaskIndices?.includes(ti) ?? false;
                  return (
                    <button
                      key={ti}
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={added}
                      onClick={() => addSuggestedTask(i, ti, task)}
                    >
                      {added ? `✓ Added: ${task.title}` : `+ Add to timeline: ${task.title}`}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div
            style={{
              display: 'flex',
              gap: 'var(--space-2)',
              alignItems: 'center',
              color: 'var(--color-text-muted)',
            }}
          >
            <span
              className="spinner"
              aria-hidden="true"
              style={{ width: '16px', height: '16px' }}
            />
            <span aria-live="assertive" className="sr-only">
              Assistant is typing…
            </span>
            <span aria-hidden="true" style={{ fontSize: 'var(--font-size-sm)' }}>
              Thinking…
            </span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {error && (
        <div className="alert alert-error" role="alert" style={{ marginBottom: 'var(--space-4)' }}>
          <span aria-hidden="true">⚠️</span>
          <span>{error}</span>
        </div>
      )}

      {/* Input area */}
      <div style={{ display: 'flex', gap: 'var(--space-3)', alignItems: 'flex-end' }}>
        <div className="field" style={{ flex: 1 }}>
          <label htmlFor={`${uid}-chat-input`} className="sr-only">
            Message to assistant
          </label>
          <textarea
            id={`${uid}-chat-input`}
            ref={inputRef}
            className="textarea"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={2}
            maxLength={1000}
            placeholder="Ask about timeline, budget, vendors… (Enter to send, Shift+Enter for newline)"
            disabled={loading}
            aria-describedby={`${uid}-chat-hint`}
          />
          <span id={`${uid}-chat-hint`} className="ai-label">
            {input.length}/1,000 · Press Enter to send
          </span>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => void sendText(input)}
          disabled={loading || !input.trim()}
          aria-label="Send message"
          style={{ marginBottom: 'var(--space-8)', flexShrink: 0 }}
        >
          {loading ? <span className="spinner" aria-hidden="true" /> : '→'}
        </button>
      </div>

      <p className="ai-label" style={{ textAlign: 'center', marginTop: 'var(--space-4)' }}>
        AI-generated suggestion · Jashn does not provide financial, legal, or safety advice · Always
        verify independently
      </p>
    </section>
  );
}
