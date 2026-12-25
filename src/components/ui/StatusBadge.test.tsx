import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StatusBadge } from './StatusBadge';

describe('StatusBadge', () => {
  it('maps "in" to IN STOCK with emerald styling', () => {
    render(<StatusBadge status="in" />);
    const badge = screen.getByText('IN STOCK');
    expect(badge).toBeInTheDocument();
    expect(badge.className).toContain('emerald');
  });

  it('maps "out" to CHECKED OUT with amber styling', () => {
    render(<StatusBadge status="out" />);
    const badge = screen.getByText('CHECKED OUT');
    expect(badge).toBeInTheDocument();
    expect(badge.className).toContain('amber');
  });

  it('falls back to Unknown for empty status and supports md size', () => {
    render(<StatusBadge status="" size="md" />);
    const badge = screen.getByText('Unknown');
    expect(badge).toBeInTheDocument();
    expect(badge.className).toContain('px-3');
  });
});
