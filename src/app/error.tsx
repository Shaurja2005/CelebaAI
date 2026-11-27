'use client';

import React from 'react';
import Link from 'next/link';

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}): React.JSX.Element {
  return (
    <div
      className="container"
      style={{ padding: 'var(--space-16) var(--space-4)', textAlign: 'center' }}
    >
      <div
        className="alert alert-error"
        role="alert"
        style={{
          maxWidth: '520px',
          marginInline: 'auto',
          marginBottom: 'var(--space-6)',
          textAlign: 'left',
        }}
      >
        <span aria-hidden="true">⚠️</span>
        <div>
          <h1 style={{ fontSize: 'var(--font-size-xl)', marginBottom: 'var(--space-2)' }}>
            Something went wrong
          </h1>
          <p>
            An unexpected error occurred while rendering this page. Your saved plan in browser
            storage is unaffected.
          </p>
        </div>
      </div>
      <div
        style={{
          display: 'flex',
          gap: 'var(--space-4)',
          justifyContent: 'center',
          flexWrap: 'wrap',
        }}
      >
        <button type="button" className="btn btn-primary" onClick={reset}>
          Try again
        </button>
        <Link href="/" className="btn btn-ghost">
          Return home
        </Link>
      </div>
    </div>
  );
}
