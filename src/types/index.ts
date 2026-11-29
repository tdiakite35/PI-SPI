/** Types métier SmartPOS Vortex — XOF / UEMOA / PI-SPI */

export type CurrencyCode = 'XOF';

export type AccountKind = 'BUSINESS' | 'PRO' | 'PERSONAL';

export type ConsentStatus = 'ACTIVE' | 'EXPIRED' | 'REVOKED' | 'PENDING';

export type PaymentStatus =
  | 'DRAFT'
  | 'QR_GENERATED'
  | 'PENDING'
  | 'AWAITING_SCA'
  | 'CONFIRMED'
  | 'FAILED'
  | 'EXPIRED'
  | 'CANCELLED';

export type QrMode = 'DYNAMIC' | 'STATIC';

export type AspSpCode =
  | 'ECOBANK_CI'
  | 'SGBCI'
  | 'BOA_SN'
  | 'ORABANK_CI'
  | 'WAVE_SN'
  | 'ORANGE_MONEY_CI';

export interface MoneyAmount {
  /** Montant entier en FCFA (sans décimales). */
  value: number;
  currency: CurrencyCode;
}

export interface MerchantProfile {
  id: string;
  legalName: string;
  tradeName: string;
  mcc: string;
  country: 'CI' | 'SN';
  city: string;
  brand: 'T-LIA PAY';
  platform: 'IKL PAYMENT SERVICES';
}

export interface PiSpiAlias {
  id: string;
  /** Alias PI-SPI (ex. tip.alias@psp). */
  value: string;
  label: string;
  accountId: string;
  status: 'ACTIVE' | 'REVOKED';
  createdAt: string;
}

export interface MerchantAccount {
  id: string;
  kind: AccountKind;
  label: string;
  ibanMasked: string;
  currency: CurrencyCode;
  aspsp: AspSpCode;
  aspspDisplayName: string;
  /** Solde consolidé mock (FCFA). */
  balance: number;
  aliases: PiSpiAlias[];
  consent: ConsentRecord | null;
}

export interface ConsentRecord {
  id: string;
  accountId: string;
  status: ConsentStatus;
  grantedAt: string;
  /** Consentement ~90 jours renouvelables. */
  expiresAt: string;
  scopes: ReadonlyArray<'PAYMENT_INITIATION' | 'ACCOUNT_INFO' | 'BALANCE'>;
  /** Jeton technique opaque — jamais de secret brut. */
  technicalTokenRef: string;
}

export interface DynamicQrPayload {
  payloadId: string;
  emvcoPayload: string;
  conobafiRef: string;
  amount: MoneyAmount;
  label: string;
  aliasId: string;
  accountId: string;
  expiresAt: string;
  createdAt: string;
}

export interface PaymentTransaction {
  id: string;
  endToEndId: string;
  mode: QrMode;
  status: PaymentStatus;
  amount: MoneyAmount;
  label: string;
  accountId: string;
  aliasId: string;
  aliasValue: string;
  merchantName: string;
  qrPayloadId?: string;
  createdAt: string;
  updatedAt: string;
  confirmedAt?: string;
  failureReason?: string;
  payerBank?: AspSpCode;
  receiptId?: string;
  idempotencyKey: string;
}

export interface PaymentReceipt {
  id: string;
  transactionId: string;
  endToEndId: string;
  amount: MoneyAmount;
  label: string;
  merchantName: string;
  aliasValue: string;
  status: Extract<PaymentStatus, 'CONFIRMED' | 'FAILED' | 'EXPIRED'>;
  issuedAt: string;
  payerBank?: AspSpCode;
}

export interface WebhookEvent {
  id: string;
  type:
    | 'PAYMENT_STATUS'
    | 'CONSENT_REVOKED'
    | 'ALIAS_REVOKED'
    | 'ASPSP_NOTIFICATION';
  transactionId?: string;
  consentId?: string;
  payload: Record<string, unknown>;
  receivedAt: string;
  source: 'PI_SPI_HUB' | 'ASPSP' | 'VORTEX_PLATFORM';
}

export interface RevokeConsentRequest {
  consentId: string;
  accountId: string;
  aliasIds: string[];
  reason: string;
}

export interface RevokeConsentResponse {
  success: boolean;
  revokedAt: string;
  webhookQueued: boolean;
}

export interface Iso20022Pain001Stub {
  msgId: string;
  creDtTm: string;
  nbOfTxs: number;
  ctrlSum: number;
  currency: CurrencyCode;
  endToEndId: string;
  debtorAgent?: AspSpCode;
  creditorAlias: string;
  remittanceInfo: string;
}

export type StatusLabelFr = {
  [K in PaymentStatus]: string;
};
