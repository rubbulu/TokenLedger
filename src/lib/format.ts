export function formatCurrency(amount: number): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safeAmount);
}

export function formatCompactCurrency(amount: number): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  if (Math.abs(safeAmount) >= 1_000_000) {
    return `$${(safeAmount / 1_000_000).toFixed(1)}M`;
  }
  if (Math.abs(safeAmount) >= 1_000) {
    const k = safeAmount / 1_000;
    return Number.isInteger(k) ? `$${k.toFixed(0)}k` : `$${k.toFixed(1)}k`;
  }
  if (safeAmount === 0) {
    return '$0';
  }
  return formatCurrency(safeAmount);
}

export function formatUsd(amount: number): string {
  if (amount >= 1000) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(amount);
  }
  if (amount >= 10) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  }).format(amount);
}

export function formatPer1MRate(rate: number | null | undefined): string {
  if (rate === null || rate === undefined) {
    return 'Not listed';
  }
  const fixed = rate.toFixed(4).replace(/0+$/, '');
  const parts = fixed.split('.');
  const decimals = parts[1] ?? '';
  if (decimals.length < 2) {
    return `$${rate.toFixed(2)}`;
  }
  return `$${parts[0]}.${decimals}`;
}

export function formatCompactNumber(value: number): string {
  if (value >= 1_000_000_000) {
    return `${(value / 1_000_000_000).toFixed(2)}B`;
  }
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(2)}M`;
  }
  if (value >= 1_000) {
    return `${(value / 1_000).toFixed(1)}k`;
  }
  return value.toLocaleString('en-US');
}
