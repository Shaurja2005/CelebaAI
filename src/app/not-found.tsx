import Link from 'next/link';
import { APP_NAME } from '@/lib/constants';

export default function NotFound(): React.JSX.Element {
  return (
    <div
      className="container"
      style={{ padding: 'var(--space-16) var(--space-4)', textAlign: 'center' }}
    >
      <h1 style={{ fontFamily: 'var(--font-display)', marginBottom: 'var(--space-4)' }}>
        Page not found
      </h1>
      <p
        style={{
          color: 'var(--color-text-muted)',
          marginBottom: 'var(--space-8)',
          maxWidth: '480px',
          marginInline: 'auto',
        }}
      >
        We couldn&apos;t find that page on {APP_NAME}. Your saved event plan stays safely in your
        browser.
      </p>
      <Link href="/" className="btn btn-primary">
        Back to {APP_NAME}
      </Link>
    </div>
  );
}
