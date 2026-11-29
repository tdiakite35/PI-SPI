/** Modèle de données SmartPOS Vortex — XOF / UEMOA / PI-SPI (brief v2). */

export type CurrencyCode = 'XOF';
export const XOF_NUMERIC = '952' as const;

export type AccountCategory = 'BUSINESS' | 'PERSONAL';
export type AccountProviderType = 'BANK' | 'EME' | 'SFD' | 'PSP';

export type SyncStatus =
  | 'SYNCED'
  | 'SYNCING'
  | 'CONSENT_EXPIRED'
  | 'REVOKED'
  | 'ERROR';

export type AliasStatus = 'ACTIVE' | 'REVOKED';
export type ConsentStatus = 'ACTIVE' | 'EXPIRED' | 'REVOKED' | 'PENDING';

export type QrMode = 'DYNAMIC_MPM' | 'STATIC_MPM';
export type QrStandard = 'EMVCO_CONOBAFI_1503';

export type TransactionStatus =
  | 'INITIATED'
  | 'AWAITING_MERCHANT_VALIDATION'
  | 'PENDING_SETTLEMENT'
  | 'CONFIRMED'
  | 'REJECTED'
  | 'FAILED'
  | 'EXPIRED';

export type SourceChannel =
  | 'QR_DYNAMIC'
  | 'QR_STATIC'
  | 'MANUAL'
  | 'WEBHOOK';

export type WebhookEventType =
  | 'VERIFICATION_REQUESTED'
  | 'DEBIT_CONFIRMED'
  | 'CREDIT_CONFIRMED'
  | 'SETTLEMENT_COMPLETED'
  | 'SETTLEMENT_FAILED'
  | 'CONSENT_REVOKED';

export type WebhookDeliveryStatus = 'QUEUED' | 'DELIVERED' | 'FAILED';

export type StaffRole = 'CAISSIER' | 'GERANT';

export type CaPeriod = 'DAY' | 'MONTH' | 'YEAR';

export interface MoneyAmount {
  /** Entier FCFA, sans décimales. */
  value: number;
  currency: CurrencyCode;
}

export interface AliasInfo {
  id: string;
  /** Alias PI-SPI (jamais de N° compte brut). */
  value: string;
  label: string;
  status: AliasStatus;
  createdAt: string;
}

export interface LinkConsent {
  id: string;
  status: ConsentStatus;
  grantedAt: string;
  /** Fenêtre ~90 jours renouvelables. */
  expiresAt: string;
  scopes: ReadonlyArray<'PAYMENT_INITIATION' | 'ACCOUNT_INFO' | 'BALANCE'>;
  /** Jeton technique opaque mock — pas de secret réel. */
  technicalTokenRef: string;
}

export interface MerchantAccount {
  id: string;
  category: AccountCategory;
  providerType: AccountProviderType;
  label: string;
  /** Masqué uniquement (ex. CI93 **** 4821). */
  accountMasked: string;
  providerName: string;
  country: 'CI' | 'SN';
  currency: CurrencyCode;
  /** Solde XOF mock. */
  balanceXof: number;
  alias: AliasInfo | null;
  consent: LinkConsent | null;
  syncStatus: SyncStatus;
}

export interface PiQrPayload {
  mode: QrMode;
  standard: QrStandard;
  currency: CurrencyCode;
  currencyNumeric: typeof XOF_NUMERIC;
  /** Obligatoire en dynamique ; optionnel en statique. */
  amount?: MoneyAmount;
  merchantName: string;
  merchantCity: string;
  country: 'CI' | 'SN';
  mcc: string;
  aliasValue: string;
  payloadId: string;
  label?: string;
  integrityCode: string;
  expiresAt?: string;
  createdAt: string;
}

export interface QrEncodingResult {
  ok: true;
  emvcoString: string;
  payload: PiQrPayload;
}

export interface QrEncodingError {
  ok: false;
  reason: string;
}

export type QrEncodeOutcome = QrEncodingResult | QrEncodingError;

export interface QrDecodingResult {
  ok: true;
  payload: PiQrPayload;
  emvcoString: string;
}

export interface QrDecodingError {
  ok: false;
  reason: string;
}

export type QrDecodeOutcome = QrDecodingResult | QrDecodingError;

export interface WebhookHistoryEntry {
  id: string;
  type: WebhookEventType;
  status: WebhookDeliveryStatus;
  at: string;
  detail?: string;
}

export interface PosTransaction {
  id: string;
  endToEndId: string;
  status: TransactionStatus;
  mode: QrMode;
  sourceChannel: SourceChannel;
  amount: MoneyAmount;
  label: string;
  accountId: string;
  aliasValue: string;
  merchantName: string;
  terminalId: string;
  idempotencyKey: string;
  createdAt: string;
  updatedAt: string;
  confirmedAt?: string;
  failureReason?: string;
  qrPayloadId?: string;
  emvcoSnapshot?: string;
  webhookHistory: WebhookHistoryEntry[];
  receiptId?: string;
}

export interface PosReceipt {
  id: string;
  transactionId: string;
  endToEndId: string;
  amount: MoneyAmount;
  label: string;
  merchantName: string;
  aliasValue: string;
  status: Extract<
    TransactionStatus,
    'CONFIRMED' | 'REJECTED' | 'FAILED' | 'EXPIRED'
  >;
  issuedAt: string;
}

export interface PosTerminal {
  id: string;
  name: string;
  location: string;
  country: 'CI' | 'SN';
  active: boolean;
}

export interface MerchantStaffMember {
  id: string;
  displayName: string;
  role: StaffRole;
  terminalId: string;
  active: boolean;
}

export interface SupplierBill {
  id: string;
  supplierName: string;
  amount: MoneyAmount;
  dueDate: string;
  status: 'OPEN' | 'PAID' | 'OVERDUE';
}

export interface StockItem {
  id: string;
  sku: string;
  name: string;
  quantity: number;
  unitPriceXof: number;
}

export interface SubscriptionPlanSummary {
  planId: string;
  name: string;
  model: 'PAY_AS_YOU_SELL';
  /** CA agrégé par terminal et période. */
  caByTerminal: Array<{
    terminalId: string;
    period: CaPeriod;
    amountXof: number;
  }>;
}

export interface MerchantProfile {
  id: string;
  legalName: string;
  tradeName: string;
  brand: 'T-LIA PAY';
  platform: 'IKL PAYMENT SERVICES';
  mcc: string;
  country: 'CI' | 'SN';
  city: string;
}

export const PERSONAL_ACCOUNT_BLOCK_MESSAGE =
  'Encaissement refusé : seuls les comptes professionnels (BUSINESS) sont autorisés. Un compte PERSONAL ne peut pas recevoir de paiements PI-SPI via SmartPOS Vortex.';

export const TRANSACTION_STATUS_LABELS_FR: Record<TransactionStatus, string> = {
  INITIATED: 'Initié',
  AWAITING_MERCHANT_VALIDATION: 'Validation marchand',
  PENDING_SETTLEMENT: 'Règlement en cours',
  CONFIRMED: 'Confirmé',
  REJECTED: 'Rejeté',
  FAILED: 'Échec',
  EXPIRED: 'Expiré',
};
