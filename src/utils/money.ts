import type { MoneyAmount } from '@/types';

/** Format FCFA / XOF : entier, séparateur de milliers, sans décimales. */
export function formatFcfa(value: number): string {
  if (!Number.isFinite(value)) {
    return '0 FCFA';
  }
  const rounded = Math.trunc(value);
  const sign = rounded < 0 ? '-' : '';
  const abs = Math.abs(rounded);
  const withSpaces = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
  return `${sign}${withSpaces}\u00a0FCFA`;
}

export function formatMoney(amount: MoneyAmount): string {
  return formatFcfa(amount.value);
}

/** Style typographique recommandé pour les montants. */
export const tabularNumsStyle = {
  fontVariant: ['tabular-nums'] as Array<'tabular-nums'>,
};

export function parseFcfaInput(raw: string): number | null {
  const cleaned = raw.replace(/[^\d]/g, '');
  if (!cleaned) {
    return null;
  }
  const value = Number.parseInt(cleaned, 10);
  if (!Number.isFinite(value) || value < 0) {
    return null;
  }
  return value;
}

export function isValidCollectionAmount(value: number): boolean {
  return Number.isInteger(value) && value >= 100 && value <= 50_000_000;
}
