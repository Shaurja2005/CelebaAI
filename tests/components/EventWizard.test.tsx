/**
 * Component tests — EventWizard.
 * Tests form validation, step navigation, and brief assembly.
 */
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EventWizard } from '@/components/EventWizard';
import { PlanProvider } from '@/context/plan-context';

function renderWizard(onComplete = vi.fn()) {
  return render(
    <PlanProvider>
      <EventWizard onComplete={onComplete} />
    </PlanProvider>,
  );
}

describe('EventWizard — Step 1', () => {
  it('renders all event type cards', () => {
    renderWizard();
    expect(screen.getByLabelText(/wedding/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/birthday/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/community/i)).toBeInTheDocument();
  });

  it('renders title, date, and location fields', () => {
    renderWizard();
    expect(screen.getByLabelText(/event title/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/event date/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/location/i)).toBeInTheDocument();
  });

  it('shows error when title is empty on continue', async () => {
    const user = userEvent.setup();
    renderWizard();
    await user.click(screen.getByRole('button', { name: /continue/i }));
    const alerts = await screen.findAllByRole('alert');
    expect(alerts.length).toBeGreaterThan(0);
    expect(screen.getAllByText(/event title is required/i).length).toBeGreaterThan(0);
  });

  it('shows error when date is missing', async () => {
    const user = userEvent.setup();
    renderWizard();
    await user.type(screen.getByLabelText(/event title/i), 'My Party');
    await user.click(screen.getByRole('button', { name: /continue/i }));
    expect(screen.getAllByText(/event date is required/i).length).toBeGreaterThan(0);
  });

  it('advances to step 2 with valid step 1 data', async () => {
    const user = userEvent.setup();
    renderWizard();
    await user.type(screen.getByLabelText(/event title/i), 'My Wedding');
    await user.type(screen.getByLabelText(/event date/i), '2027-06-15');
    await user.type(screen.getByLabelText(/location/i), 'Mumbai');
    await user.click(screen.getByRole('button', { name: /continue/i }));
    expect(screen.getByText(/budget & guests/i)).toBeInTheDocument();
  });
});

describe('EventWizard — Step 2', () => {
  async function reachStep2() {
    const user = userEvent.setup();
    renderWizard();
    await user.type(screen.getByLabelText(/event title/i), 'My Wedding');
    await user.type(screen.getByLabelText(/event date/i), '2027-06-15');
    await user.type(screen.getByLabelText(/location/i), 'Mumbai');
    await user.click(screen.getByRole('button', { name: /continue/i }));
    return user;
  }

  it('shows guest count and budget fields', async () => {
    await reachStep2();
    expect(screen.getByLabelText(/expected guests/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/total budget/i)).toBeInTheDocument();
  });

  it('shows error for invalid guest count', async () => {
    const user = await reachStep2();
    await user.type(screen.getByLabelText(/expected guests/i), '-5');
    await user.click(screen.getByRole('button', { name: /continue/i }));
    expect(screen.getAllByText(/at least 1 guest/i).length).toBeGreaterThan(0);
  });

  it('back button returns to step 1', async () => {
    const user = await reachStep2();
    await user.click(screen.getByRole('button', { name: /back/i }));
    expect(screen.getByLabelText(/event title/i)).toBeInTheDocument();
  });
});

describe('EventWizard — Step 3 & Submit', () => {
  async function reachStep3(onComplete = vi.fn()) {
    const user = userEvent.setup();
    renderWizard(onComplete);
    // Step 1
    await user.type(screen.getByLabelText(/event title/i), 'My Wedding');
    await user.type(screen.getByLabelText(/event date/i), '2027-06-15');
    await user.type(screen.getByLabelText(/location/i), 'Mumbai');
    await user.click(screen.getByRole('button', { name: /continue/i }));
    // Step 2
    await user.type(screen.getByLabelText(/expected guests/i), '100');
    await user.type(screen.getByLabelText(/total budget/i), '500000');
    await user.click(screen.getByRole('button', { name: /continue/i }));
    return { user, onComplete };
  }

  it('renders vibe tags on step 3', async () => {
    await reachStep3();
    // The vibe tags section should contain buttons
    const tagButtons = screen.getAllByRole('checkbox');
    expect(tagButtons.length).toBeGreaterThan(0);
  });

  it('calls onComplete with valid brief', async () => {
    const { user, onComplete } = await reachStep3();
    await user.click(screen.getByRole('button', { name: /create my plan/i }));
    expect(onComplete).toHaveBeenCalledOnce();
    const brief = onComplete.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(brief?.['title']).toBe('My Wedding');
    expect(brief?.['guestCount']).toBe(100);
    expect(brief?.['eventType']).toBe('wedding');
  });

  it('vibe tag appears on page and is clickable', async () => {
    const { user } = await reachStep3();
    // All vibe tags render as role="checkbox" (aria buttons)
    const checkboxes = screen.getAllByRole('checkbox');
    const firstTag = checkboxes[0];
    if (firstTag) {
      await user.click(firstTag);
      expect(firstTag).toHaveAttribute('aria-checked', 'true');
    }
  });

  it('renders error summary links to invalid fields and rejects past dates', async () => {
    const user = userEvent.setup();
    renderWizard();
    await user.type(screen.getByLabelText(/event title/i), 'Past Event');
    await user.type(screen.getByLabelText(/event date/i), '2020-01-01');
    await user.type(screen.getByLabelText(/location/i), 'Mumbai');
    await user.click(screen.getByRole('button', { name: /continue/i }));
    const link = screen.getByRole('link', { name: /must be today or in the future/i });
    expect(link).toHaveAttribute('href');
  });

  it('shows honoreeAge field only when Birthday is selected', async () => {
    const user = userEvent.setup();
    renderWizard();
    await user.click(screen.getByLabelText(/birthday/i));
    await user.type(screen.getByLabelText(/event title/i), 'Birthday Bash');
    await user.type(screen.getByLabelText(/event date/i), '2028-06-15');
    await user.type(screen.getByLabelText(/location/i), 'Delhi');
    await user.click(screen.getByRole('button', { name: /continue/i }));
    expect(screen.getByLabelText(/honoree's age/i)).toBeInTheDocument();
  });

  it('max 5 vibe tags enforced', async () => {
    const { user } = await reachStep3();
    const checkboxes = screen.getAllByRole('checkbox');
    // Pick vibe tags (skip priority checkboxes at top; check vibes section)
    const elegantIdx = checkboxes.findIndex((c) => c.textContent === 'elegant');
    expect(elegantIdx).toBeGreaterThan(-1);
    for (let i = elegantIdx; i < elegantIdx + 5; i++) {
      await user.click(checkboxes[i]!);
    }
    expect(checkboxes[elegantIdx + 5]).toBeDisabled();
  });

  it('allows selecting up to 3 budget priorities on step 3', async () => {
    const { user, onComplete } = await reachStep3();
    await user.click(screen.getByRole('checkbox', { name: 'Catering' }));
    await user.click(screen.getByRole('checkbox', { name: 'Venue' }));
    await user.click(screen.getByRole('button', { name: /create my plan/i }));
    const brief = onComplete.mock.calls[0]?.[0] as { priorities: string[] };
    expect(brief.priorities).toEqual(['catering', 'venue']);
  });
});
