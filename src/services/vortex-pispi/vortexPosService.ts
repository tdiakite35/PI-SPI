import { mockAccounts, merchantProfile } from '@/mocks/smartposMocks';
import { secureStore } from '@/services/secure-store';
import type {
  MerchantAccount,
  MoneyAmount,
  PosReceipt,
  PosTransaction,
  QrMode,
  WebhookHistoryEntry,
  WebhookEventType,
} from '@/types/smartpos';
import { PERSONAL_ACCOUNT_BLOCK_MESSAGE } from '@/types/smartpos';
import { encodeQr, validatePayload } from './qrCodec';
import { makeIdempotencyKey, withIdempotency } from './idempotency';

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

type TxListener = (tx: PosTransaction) => void;
const txListeners = new Set<TxListener>();

export function subscribeTransactions(listener: TxListener): () => void {
  txListeners.add(listener);
  return () => {
    txListeners.delete(listener);
  };
}

function emitTx(tx: PosTransaction): void {
  txListeners.forEach((l) => l(tx));
}

function pushWebhook(
  tx: PosTransaction,
  type: WebhookEventType,
  detail?: string,
): PosTransaction {
  const entry: WebhookHistoryEntry = {
    id: `wh_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    type,
    status: 'DELIVERED',
    at: new Date().toISOString(),
    detail,
  };
  return {
    ...tx,
    webhookHistory: [...tx.webhookHistory, entry],
    updatedAt: new Date().toISOString(),
  };
}

function buildEndToEndId(country: 'CI' | 'SN' = 'CI'): string {
  const d = new Date();
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  return `E2E${stamp}${country}${Math.floor(Math.random() * 9000 + 1000)}`;
}

export function assertBusinessAccount(account: MerchantAccount): void {
  if (account.category === 'PERSONAL') {
    throw new Error(PERSONAL_ACCOUNT_BLOCK_MESSAGE);
  }
  if (account.category !== 'BUSINESS') {
    throw new Error(PERSONAL_ACCOUNT_BLOCK_MESSAGE);
  }
  if (!account.consent || account.consent.status !== 'ACTIVE') {
    throw new Error(
      'Consentement manquant ou inactif. Renouvelez le consentement (~90 jours).',
    );
  }
  if (!account.alias || account.alias.status !== 'ACTIVE') {
    throw new Error('Aucun alias PI-SPI actif sur ce compte.');
  }
  if (
    account.syncStatus === 'REVOKED' ||
    account.syncStatus === 'CONSENT_EXPIRED'
  ) {
    throw new Error('Compte non synchronisé — consentement révoqué ou expiré.');
  }
}

export function listBusinessAccounts(
  accounts: MerchantAccount[],
): MerchantAccount[] {
  return accounts.filter((a) => a.category === 'BUSINESS');
}

export async function fetchAccounts(): Promise<MerchantAccount[]> {
  await delay(180);
  return structuredClone(mockAccounts);
}

export async function linkAccountAttempt(
  accountId: string,
): Promise<{ ok: true; account: MerchantAccount } | { ok: false; reason: string }> {
  await delay(250);
  const account = mockAccounts.find((a) => a.id === accountId);
  if (!account) {
    return { ok: false, reason: 'Compte introuvable.' };
  }
  if (account.category === 'PERSONAL') {
    return { ok: false, reason: PERSONAL_ACCOUNT_BLOCK_MESSAGE };
  }
  try {
    assertBusinessAccount(account);
    return { ok: true, account: structuredClone(account) };
  } catch (e) {
    return {
      ok: false,
      reason: e instanceof Error ? e.message : 'Liaison refusée',
    };
  }
}

export async function createDynamicPayment(params: {
  amount: MoneyAmount;
  label: string;
  accountId: string;
  terminalId: string;
  idempotencyKey?: string;
}): Promise<{ transaction: PosTransaction; emvcoString: string }> {
  const account = mockAccounts.find((a) => a.id === params.accountId);
  if (!account) {
    throw new Error('Compte introuvable.');
  }
  assertBusinessAccount(account);
  const alias = account.alias!;
  const key = params.idempotencyKey ?? makeIdempotencyKey('dyn');

  return withIdempotency(key, async () => {
    await delay(320);
    const encoded = encodeQr({
      mode: 'DYNAMIC_MPM',
      aliasValue: alias.value,
      amount: params.amount,
      label: params.label,
    });
    if (!encoded.ok) {
      throw new Error(encoded.reason);
    }
    const valid = validatePayload(encoded.payload);
    if (!valid.ok) {
      throw new Error(valid.reason);
    }

    if (account.consent) {
      await secureStore.setItem(
        `consent.token.${account.id}`,
        account.consent.technicalTokenRef,
      );
    }

    const now = new Date().toISOString();
    let tx: PosTransaction = {
      id: `tx_${Date.now().toString(36)}`,
      endToEndId: buildEndToEndId(merchantProfile.country),
      status: 'INITIATED',
      mode: 'DYNAMIC_MPM',
      sourceChannel: 'QR_DYNAMIC',
      amount: params.amount,
      label: params.label,
      accountId: account.id,
      aliasValue: alias.value,
      merchantName: merchantProfile.tradeName,
      terminalId: params.terminalId,
      idempotencyKey: key,
      createdAt: now,
      updatedAt: now,
      qrPayloadId: encoded.payload.payloadId,
      emvcoSnapshot: encoded.emvcoString,
      webhookHistory: [],
    };
    tx = pushWebhook(tx, 'VERIFICATION_REQUESTED', 'QR dynamique publié');
    emitTx(tx);
    return { transaction: tx, emvcoString: encoded.emvcoString };
  });
}

export type DynamicOutcome = 'CONFIRMED' | 'FAILED' | 'EXPIRED';

/** Simulation parcours payeur (SCA) + webhooks Hub PI-SPI. */
export async function simulateDynamicPayerFlow(params: {
  transaction: PosTransaction;
  outcome: DynamicOutcome;
}): Promise<{ transaction: PosTransaction; receipt: PosReceipt }> {
  let tx = { ...params.transaction, webhookHistory: [...params.transaction.webhookHistory] };
  await delay(500);
  tx = {
    ...tx,
    status: 'PENDING_SETTLEMENT',
    updatedAt: new Date().toISOString(),
  };
  tx = pushWebhook(tx, 'DEBIT_CONFIRMED', 'SCA payeur en cours');
  emitTx(tx);

  await delay(700);

  if (params.outcome === 'CONFIRMED') {
    tx = pushWebhook(tx, 'CREDIT_CONFIRMED');
    await delay(400);
    tx = pushWebhook(tx, 'SETTLEMENT_COMPLETED');
    tx = {
      ...tx,
      status: 'CONFIRMED',
      confirmedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } else if (params.outcome === 'FAILED') {
    tx = pushWebhook(tx, 'SETTLEMENT_FAILED', 'SCA refusée');
    tx = {
      ...tx,
      status: 'FAILED',
      failureReason: 'SCA refusée par le payeur',
      updatedAt: new Date().toISOString(),
    };
  } else {
    tx = pushWebhook(tx, 'SETTLEMENT_FAILED', 'TTL QR dépassé');
    tx = {
      ...tx,
      status: 'EXPIRED',
      failureReason: 'TTL QR dépassé',
      updatedAt: new Date().toISOString(),
    };
  }

  const receipt = buildReceipt(tx);
  tx = { ...tx, receiptId: receipt.id };
  emitTx(tx);
  return { transaction: tx, receipt };
}

/** QR Statique : payload sans montant → file validation marchand. */
export async function createStaticPaymentRequest(params: {
  accountId: string;
  terminalId: string;
  payerAmount: MoneyAmount;
  label: string;
  idempotencyKey?: string;
}): Promise<{ transaction: PosTransaction; emvcoString: string }> {
  const account = mockAccounts.find((a) => a.id === params.accountId);
  if (!account) {
    throw new Error('Compte introuvable.');
  }
  assertBusinessAccount(account);
  const alias = account.alias!;
  const key = params.idempotencyKey ?? makeIdempotencyKey('sta');

  return withIdempotency(key, async () => {
    await delay(280);
    const encoded = encodeQr({
      mode: 'STATIC_MPM',
      aliasValue: alias.value,
      label: params.label,
    });
    if (!encoded.ok) {
      throw new Error(encoded.reason);
    }

    const now = new Date().toISOString();
    let tx: PosTransaction = {
      id: `tx_${Date.now().toString(36)}`,
      endToEndId: buildEndToEndId(merchantProfile.country),
      status: 'AWAITING_MERCHANT_VALIDATION',
      mode: 'STATIC_MPM',
      sourceChannel: 'QR_STATIC',
      amount: params.payerAmount,
      label: params.label,
      accountId: account.id,
      aliasValue: alias.value,
      merchantName: merchantProfile.tradeName,
      terminalId: params.terminalId,
      idempotencyKey: key,
      createdAt: now,
      updatedAt: now,
      qrPayloadId: encoded.payload.payloadId,
      emvcoSnapshot: encoded.emvcoString,
      webhookHistory: [],
    };
    tx = pushWebhook(
      tx,
      'VERIFICATION_REQUESTED',
      `Montant payeur saisi: ${params.payerAmount.value} XOF`,
    );
    emitTx(tx);
    return { transaction: tx, emvcoString: encoded.emvcoString };
  });
}

export async function merchantValidateStatic(
  transaction: PosTransaction,
): Promise<{ transaction: PosTransaction; receipt: PosReceipt }> {
  if (transaction.status !== 'AWAITING_MERCHANT_VALIDATION') {
    throw new Error('Transaction hors file de validation.');
  }
  await delay(450);
  let tx: PosTransaction = {
    ...transaction,
    status: 'PENDING_SETTLEMENT',
    updatedAt: new Date().toISOString(),
    webhookHistory: [...transaction.webhookHistory],
  };
  tx = pushWebhook(tx, 'DEBIT_CONFIRMED', 'VALIDATE marchand');
  emitTx(tx);
  await delay(500);
  tx = pushWebhook(tx, 'CREDIT_CONFIRMED');
  await delay(300);
  tx = pushWebhook(tx, 'SETTLEMENT_COMPLETED');
  tx = {
    ...tx,
    status: 'CONFIRMED',
    confirmedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  const receipt = buildReceipt(tx);
  tx = { ...tx, receiptId: receipt.id };
  emitTx(tx);
  return { transaction: tx, receipt };
}

export async function merchantRejectStatic(
  transaction: PosTransaction,
  reason = 'Rejeté par le marchand',
): Promise<{ transaction: PosTransaction; receipt: PosReceipt }> {
  if (transaction.status !== 'AWAITING_MERCHANT_VALIDATION') {
    throw new Error('Transaction hors file de validation.');
  }
  await delay(350);
  let tx: PosTransaction = {
    ...transaction,
    status: 'REJECTED',
    failureReason: reason,
    updatedAt: new Date().toISOString(),
    webhookHistory: [...transaction.webhookHistory],
  };
  tx = pushWebhook(tx, 'SETTLEMENT_FAILED', reason);
  const receipt = buildReceipt(tx);
  tx = { ...tx, receiptId: receipt.id };
  emitTx(tx);
  return { transaction: tx, receipt };
}

/** POST /revoke-consent simulé + purge locale + webhook ASPSP. */
export async function revokeConsent(params: {
  accountId: string;
  reason: string;
}): Promise<{
  success: boolean;
  revokedAt: string;
  webhook: WebhookHistoryEntry;
  account: MerchantAccount;
}> {
  await delay(400);
  const account = mockAccounts.find((a) => a.id === params.accountId);
  if (!account) {
    throw new Error('Compte introuvable.');
  }
  if (!account.consent) {
    throw new Error('Aucun consentement à révoquer.');
  }

  await secureStore.purgeAccountSecrets(params.accountId);

  account.consent = { ...account.consent, status: 'REVOKED' };
  if (account.alias) {
    account.alias = { ...account.alias, status: 'REVOKED' };
  }
  account.syncStatus = 'REVOKED';

  const webhook: WebhookHistoryEntry = {
    id: `wh_rev_${Date.now().toString(36)}`,
    type: 'CONSENT_REVOKED',
    status: 'DELIVERED',
    at: new Date().toISOString(),
    detail: `ASPSP notification — ${params.reason}`,
  };

  return {
    success: true,
    revokedAt: webhook.at,
    webhook,
    account: structuredClone(account),
  };
}

function buildReceipt(tx: PosTransaction): PosReceipt {
  const terminalStatuses = ['CONFIRMED', 'REJECTED', 'FAILED', 'EXPIRED'] as const;
  const status = terminalStatuses.includes(
    tx.status as (typeof terminalStatuses)[number],
  )
    ? (tx.status as PosReceipt['status'])
    : 'FAILED';

  return {
    id: `rcp_${Date.now().toString(36)}`,
    transactionId: tx.id,
    endToEndId: tx.endToEndId,
    amount: tx.amount,
    label: tx.label,
    merchantName: tx.merchantName,
    aliasValue: tx.aliasValue,
    status,
    issuedAt: new Date().toISOString(),
  };
}

export function getMerchantProfile() {
  return merchantProfile;
}

export type ScenarioTrigger =
  | 'S1_DYNAMIC_CONFIRM'
  | 'S2_PERSONAL_BLOCK'
  | 'S3_STATIC_VALIDATE'
  | 'S4_STATIC_REJECT'
  | 'S5_REVOKE_CONSENT';

/** Déclencheurs des 5 scénarios de test inclus. */
export async function triggerTestScenario(
  scenario: ScenarioTrigger,
  ctx: {
    terminalId: string;
    businessAccountId: string;
    personalAccountId: string;
  },
): Promise<{ message: string; transaction?: PosTransaction; blocked?: string }> {
  switch (scenario) {
    case 'S1_DYNAMIC_CONFIRM': {
      const { transaction, emvcoString } = await createDynamicPayment({
        amount: { value: 15_000, currency: 'XOF' },
        label: 'Scénario S1 — demo',
        accountId: ctx.businessAccountId,
        terminalId: ctx.terminalId,
      });
      const result = await simulateDynamicPayerFlow({
        transaction,
        outcome: 'CONFIRMED',
      });
      return {
        message: `S1 OK — ${emvcoString.slice(0, 24)}… confirmé`,
        transaction: result.transaction,
      };
    }
    case 'S2_PERSONAL_BLOCK': {
      const attempt = await linkAccountAttempt(ctx.personalAccountId);
      return {
        message: attempt.ok ? 'Inattendu' : attempt.reason,
        blocked: attempt.ok ? undefined : attempt.reason,
      };
    }
    case 'S3_STATIC_VALIDATE': {
      const { transaction } = await createStaticPaymentRequest({
        accountId: ctx.businessAccountId,
        terminalId: ctx.terminalId,
        payerAmount: { value: 7_500, currency: 'XOF' },
        label: 'Scénario S3 — static VALIDATE',
      });
      const result = await merchantValidateStatic(transaction);
      return { message: 'S3 OK — VALIDATE → CONFIRMED', transaction: result.transaction };
    }
    case 'S4_STATIC_REJECT': {
      const { transaction } = await createStaticPaymentRequest({
        accountId: ctx.businessAccountId,
        terminalId: ctx.terminalId,
        payerAmount: { value: 2_000, currency: 'XOF' },
        label: 'Scénario S4 — static REJECT',
      });
      const result = await merchantRejectStatic(transaction);
      return { message: 'S4 OK — REJECT → REJECTED', transaction: result.transaction };
    }
    case 'S5_REVOKE_CONSENT': {
      const result = await revokeConsent({
        accountId: ctx.businessAccountId,
        reason: 'Scénario S5 — révocation démo',
      });
      return {
        message: `S5 OK — consentement révoqué, webhook ${result.webhook.type}`,
      };
    }
    default:
      return { message: 'Scénario inconnu' };
  }
}

export type { QrMode };
