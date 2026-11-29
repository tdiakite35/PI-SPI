import type { MoneyAmount } from '@/types/smartpos';

/** Format FCFA : `15 000 FCFA` — entier, espaces milliers, sans décimales. */
export function formatFcfa(value: number): string {
  if (!Number.isFinite(value)) {
    return '0 FCFA';
  }
  const rounded = Math.trunc(value);
  const sign = rounded < 0 ? '-' : '';
  const abs = Math.abs(rounded);
  const withSpaces = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${sign}${withSpaces} FCFA`;
}

export function formatMoney(amount: MoneyAmount): string {
  return formatFcfa(amount.value);
}

export const tabularNumsStyle = {
  fontVariant: ['tabular-nums'] as Array<'tabular-nums'>,
};

export function parseFcfaDigits(raw: string): number {
  const cleaned = raw.replace(/[^\d]/g, '');
  if (!cleaned) {
    return 0;
  }
  return Number.parseInt(cleaned, 10);
}

export function isValidCollectionAmount(value: number): boolean {
  return Number.isInteger(value) && value >= 100 && value <= 50_000_000;
}
