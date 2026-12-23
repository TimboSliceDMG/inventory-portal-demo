import React from 'react';

interface StatusBadgeProps {
  status: string;
  size?: 'sm' | 'md';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'sm' }) => {
  const normalized = (status || '').trim().toLowerCase();

  let style = 'bg-slate-800 text-slate-300 border-slate-700';
  let label = status || 'Unknown';

  if (normalized === 'in' || normalized === 'delivered' || normalized === 'ok' || normalized === 'ready for deployment') {
    style = 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
    if (normalized === 'in') label = 'IN STOCK';
  } else if (
    normalized === 'out' ||
    normalized === 'low stock' ||
    normalized === 'checked out' ||
    normalized === 'label created' ||
    normalized.includes('dry cleaning')
  ) {
    style = 'bg-amber-500/15 text-amber-300 border-amber-500/30';
    if (normalized === 'out') label = 'CHECKED OUT';
  } else if (
    normalized.includes('transit') ||
    normalized.includes('picked up') ||
    normalized.includes('arrived') ||
    normalized.includes('departed')
  ) {
    style = 'bg-sky-500/15 text-sky-300 border-sky-500/30';
  } else if (
    normalized === 'out of stock' ||
    normalized === 'maintenance' ||
    normalized.includes('overdue') ||
    normalized.includes('exception') ||
    normalized.includes('delay')
  ) {
    style = 'bg-rose-500/15 text-rose-300 border-rose-500/30';
  }

  const sizeClass = size === 'sm' ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-semibold tracking-wide uppercase ${style} ${sizeClass}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
};
