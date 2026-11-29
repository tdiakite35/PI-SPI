import type { Iso20022Pain001Stub, MoneyAmount } from '@/types';

/** Stub ISO 20022 pain.001 — initiation de paiement PI-SPI. */
export function buildPain001Stub(params: {
  amount: MoneyAmount;
  endToEndId: string;
  creditorAlias: string;
  remittanceInfo: string;
}): Iso20022Pain001Stub {
  const now = new Date().toISOString();
  return {
    msgId: `MSG${Date.now()}`,
    creDtTm: now,
    nbOfTxs: 1,
    ctrlSum: params.amount.value,
    currency: params.amount.currency,
    endToEndId: params.endToEndId,
    creditorAlias: params.creditorAlias,
    remittanceInfo: params.remittanceInfo.slice(0, 140),
  };
}

export function buildEndToEndId(country: 'CI' | 'SN' = 'CI'): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const seq = Math.floor(Math.random() * 9000 + 1000);
  return `E2E${y}${m}${day}${country}${seq}`;
}
