/**
 * Accessible budget allocation bar chart paired with an equivalent data table.
 */
'use client';

import React from 'react';
import type { BudgetLine, CurrencyCode } from '@/lib/domain/types';
import { formatMoney } from '@/lib/domain/money';

export function BudgetChart({
  budget,
  total,
  currency,
}: {
  budget: BudgetLine[];
  total: number;
  currency: CurrencyCode;
}): React.JSX.Element {
  const hues = [252, 284, 33, 168, 0, 210, 120, 300, 38, 60, 180, 330];

  return (
    <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
      <h3
        id="budget-chart-heading"
        style={{
          marginBottom: 'var(--space-4)',
          fontSize: 'var(--font-size-base)',
          fontWeight: 700,
        }}
      >
        Budget allocation
      </h3>

      <div
        style={{
          display: 'flex',
          height: '24px',
          borderRadius: 'var(--radius-full)',
          overflow: 'hidden',
          marginBottom: 'var(--space-5)',
        }}
        role="img"
        aria-labelledby="budget-chart-heading"
      >
        {budget.map((line, i) => {
          const share = total > 0 ? (line.plannedMinor / total) * 100 : 0;
          const hue = hues[i % hues.length] ?? 252;
          return (
            <div
              key={line.id}
              style={{
                width: `${share}%`,
                background: `hsl(${hue}, 70%, 55%)`,
                transition: 'width var(--transition-slow)',
              }}
              title={`${line.label}: ${share.toFixed(1)}%`}
            />
          );
        })}
      </div>

      <div className="chart-table-companion">
        <div className="table-wrap">
          <table className="table" aria-label="Budget allocation data">
            <caption className="sr-only">Budget allocation percentages by category</caption>
            <thead>
              <tr>
                <th scope="col">Category</th>
                <th scope="col">Planned amount</th>
                <th scope="col">Share</th>
              </tr>
            </thead>
            <tbody>
              {budget.map((line) => (
                <tr key={line.id}>
                  <td>{line.label}</td>
                  <td>{formatMoney(line.plannedMinor, currency)}</td>
                  <td>{total > 0 ? `${((line.plannedMinor / total) * 100).toFixed(1)}%` : '0%'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
