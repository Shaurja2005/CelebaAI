/**
 * Plan context — provides the active plan and mutation actions to all components.
 * All state is in React (no external state library).
 * localStorage sync on every plan change.
 */
'use client';

import React, { createContext, useContext, useEffect, useReducer, type Dispatch } from 'react';
import type {
  Plan,
  BudgetLine,
  Milestone,
  Idea,
  VendorCategory,
  RunOfShowItem,
} from '@/lib/domain/types';
import { savePlan } from '@/lib/storage/plan-storage';
import { todayLocalISO } from '@/lib/domain/dates';

// ─────────────────────────────────────────────
// Action types
// ─────────────────────────────────────────────

export type PlanAction =
  | { type: 'LOAD'; plan: Plan }
  | { type: 'CLEAR' }
  | { type: 'MARK_CORRUPT' }
  | { type: 'DISMISS_CORRUPT' }
  | { type: 'UPDATE_BUDGET_LINE'; line: BudgetLine }
  | { type: 'RESET_BUDGET'; lines: BudgetLine[] }
  | { type: 'TOGGLE_MILESTONE'; id: string }
  | { type: 'ADD_MILESTONE'; milestone: Milestone }
  | { type: 'UPDATE_MILESTONE'; id: string; title: string; dueDate: string }
  | { type: 'DELETE_MILESTONE'; id: string }
  | { type: 'TOGGLE_VENDOR_STATUS'; id: string; status: VendorCategory['status'] }
  | { type: 'TOGGLE_CONTRACT_CHECK'; vendorId: string; checkIndex: number }
  | { type: 'SET_DEPOSIT_DUE_DATE'; vendorId: string; date: string | null }
  | { type: 'UPDATE_VENDOR_NOTES'; vendorId: string; notes: string }
  | { type: 'SET_IDEAS'; ideas: Idea[] }
  | { type: 'TOGGLE_PIN_IDEA'; id: string }
  | { type: 'UPDATE_RUN_OF_SHOW'; items: RunOfShowItem[] }
  | { type: 'SET_MILESTONE_OWNER'; id: string; owner: string };

// ─────────────────────────────────────────────
// Reducer helpers
// ─────────────────────────────────────────────

function updateMilestones(plan: Plan, action: PlanAction): Plan {
  switch (action.type) {
    case 'TOGGLE_MILESTONE':
      return {
        ...plan,
        timeline: plan.timeline.map((m) => (m.id === action.id ? { ...m, done: !m.done } : m)),
      };
    case 'ADD_MILESTONE':
      return {
        ...plan,
        timeline: [...plan.timeline, action.milestone].sort((a, b) =>
          a.dueDate.localeCompare(b.dueDate),
        ),
      };
    case 'UPDATE_MILESTONE':
      return {
        ...plan,
        timeline: plan.timeline
          .map((m) =>
            m.id === action.id ? { ...m, title: action.title, dueDate: action.dueDate } : m,
          )
          .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
      };
    case 'DELETE_MILESTONE':
      return {
        ...plan,
        timeline: plan.timeline.filter((m) => m.id !== action.id),
      };
    case 'SET_MILESTONE_OWNER':
      return {
        ...plan,
        timeline: plan.timeline.map((m) =>
          m.id === action.id ? { ...m, owner: action.owner } : m,
        ),
      };
    default:
      return plan;
  }
}

function updateVendors(plan: Plan, action: PlanAction): Plan {
  switch (action.type) {
    case 'TOGGLE_VENDOR_STATUS':
      return {
        ...plan,
        vendors: plan.vendors.map((v) =>
          v.id === action.id ? { ...v, status: action.status } : v,
        ),
      };
    case 'TOGGLE_CONTRACT_CHECK':
      return {
        ...plan,
        vendors: plan.vendors.map((v) => {
          if (v.id !== action.vendorId) return v;
          const contractChecks = v.contractChecks.map((ch, i) =>
            i === action.checkIndex ? { ...ch, checked: !ch.checked } : ch,
          );
          return { ...v, contractChecks };
        }),
      };
    case 'SET_DEPOSIT_DUE_DATE':
      return {
        ...plan,
        vendors: plan.vendors.map((v) =>
          v.id === action.vendorId ? { ...v, depositDueDate: action.date } : v,
        ),
      };
    case 'UPDATE_VENDOR_NOTES':
      return {
        ...plan,
        vendors: plan.vendors.map((v) =>
          v.id === action.vendorId ? { ...v, notes: action.notes } : v,
        ),
      };
    default:
      return plan;
  }
}

function updateContent(plan: Plan, action: PlanAction): Plan {
  switch (action.type) {
    case 'SET_IDEAS':
      return { ...plan, ideas: action.ideas };
    case 'TOGGLE_PIN_IDEA': {
      const pinned = plan.pinnedIdeaIds.includes(action.id)
        ? plan.pinnedIdeaIds.filter((id) => id !== action.id)
        : [...plan.pinnedIdeaIds, action.id];
      return { ...plan, pinnedIdeaIds: pinned };
    }
    case 'UPDATE_RUN_OF_SHOW':
      return { ...plan, runOfShow: action.items };
    default:
      return plan;
  }
}

/** Pure plan state reducer (exported for unit testing). */
export function planReducer(state: Plan | null, action: PlanAction): Plan | null {
  if (action.type === 'LOAD') return action.plan;
  if (action.type === 'CLEAR') return null;
  if (!state) return null;

  const next: Plan = { ...state, updatedAt: new Date().toISOString() };

  if (action.type === 'UPDATE_BUDGET_LINE') {
    return {
      ...next,
      budget: next.budget.map((l) => (l.id === action.line.id ? action.line : l)),
    };
  }

  if (action.type === 'RESET_BUDGET') {
    return {
      ...next,
      budget: action.lines,
    };
  }

  const withMilestones = updateMilestones(next, action);
  if (withMilestones !== next) return withMilestones;

  const withVendors = updateVendors(next, action);
  if (withVendors !== next) return withVendors;

  return updateContent(next, action);
}

// ─────────────────────────────────────────────
// Context
// ─────────────────────────────────────────────

interface PlanContextValue {
  plan: Plan | null;
  corruptStorage: boolean;
  dispatch: Dispatch<PlanAction>;
  today: string;
}

const PlanContext = createContext<PlanContextValue | null>(null);

interface ContextState {
  plan: Plan | null;
  corruptStorage: boolean;
}

function contextReducer(state: ContextState, action: PlanAction): ContextState {
  if (action.type === 'MARK_CORRUPT') return { ...state, corruptStorage: true };
  if (action.type === 'DISMISS_CORRUPT') return { ...state, corruptStorage: false };
  if (action.type === 'LOAD') return { plan: action.plan, corruptStorage: false };
  return { ...state, plan: planReducer(state.plan, action) };
}

export function PlanProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
  const [state, dispatch] = useReducer(contextReducer, { plan: null, corruptStorage: false });
  const today = todayLocalISO(new Date());

  // Persist to localStorage on every plan change
  useEffect(() => {
    if (state.plan) savePlan(state.plan);
  }, [state.plan]);

  const contextValue: PlanContextValue = {
    plan: state.plan,
    corruptStorage: state.corruptStorage,
    dispatch,
    today,
  };

  return <PlanContext.Provider value={contextValue}>{children}</PlanContext.Provider>;
}

/**
 * Hook to access the plan context.
 * Throws if used outside of PlanProvider.
 */
export function usePlan(): PlanContextValue {
  const ctx = useContext(PlanContext);
  if (!ctx) throw new Error('usePlan must be used within PlanProvider');
  return ctx;
}
