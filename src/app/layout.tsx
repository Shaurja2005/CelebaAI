import type { Metadata, Viewport } from 'next';
import './globals.css';
import { PlanProvider } from '@/context/plan-context';
import { APP_NAME } from '@/lib/constants';

export const metadata: Metadata = {
  title: {
    default: `${APP_NAME} — GenAI Celebration & Event Planner`,
    template: `%s | ${APP_NAME}`,
  },
  description:
    'Plan your perfect wedding, birthday, or community event with AI-powered ideas, budget tracking, timeline management, and vendor checklists.',
  keywords: [
    'event planner',
    'wedding planner',
    'birthday party',
    'AI event planning',
    'budget tracker',
  ],
  authors: [{ name: 'Jashn Project' }],
  robots: { index: true, follow: true },
  openGraph: {
    type: 'website',
    title: `${APP_NAME} — GenAI Celebration & Event Planner`,
    description: 'Plan your perfect event with AI-powered ideas and smart checklists.',
    siteName: APP_NAME,
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: 'hsl(248, 25%, 98%)' },
    { media: '(prefers-color-scheme: dark)', color: 'hsl(248, 25%, 8%)' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body>
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <PlanProvider>
          <main id="main-content" tabIndex={-1}>
            {children}
          </main>
        </PlanProvider>
      </body>
    </html>
  );
}
