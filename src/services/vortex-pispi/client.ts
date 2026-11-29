import { mockAccounts, merchantProfile } from '@/mocks/data';
import { secureStore } from '@/services/secure-store';
import type {
  DynamicQrPayload,
  MerchantAccount,
  MoneyAmount,
  PaymentReceipt,
  PaymentTransaction,
  RevokeConsentRequest,
  RevokeConsentResponse,
} from '@/types';
import { makeIdempotencyKey, withIdempotency } from './idempotency';
import { buildEndToEndId, buildPain001Stub } from './iso20022';
import { createDynamicQr } from './qr-emvco';
import {
  simulateAspSpRevokeWebhook,
  simulatePaymentWebhook,
} from './webhooks';

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const PERSONAL_ACCOUNT_BLOCK_MESSAGE =
  'Encaissement refusé : seuls les comptes professionnels (BUSINESS / PRO) sont autorisés. Un compte PERSONAL ne peut pas recevoir de paiements PI-SPI via SmartPOS Vortex.';

export function assertCollectibleAccount(account: MerchantAccount): void {
  if (account.kind === 'PERSONAL') {
    throw new Error(PERSONAL_ACCOUNT_BLOCK_MESSAGE);
  }
  if (!account.consent || account.consent.status !== 'ACTIVE') {
    throw new Error(
      'Consentement manquant ou inactif. Renouvelez le consentement (~90 jours) pour ce compte.',
    );
  }
  const activeAlias = account.aliases.find((a) => a.status === 'ACTIVE');
  if (!activeAlias) {
    throw new Error('Aucun alias PI-SPI actif sur ce compte.');
  }
}

export function listCollectibleAccounts(
  accounts: MerchantAccount[],
): MerchantAccount[] {
  return accounts.filter((a) => a.kind === 'BUSINESS' || a.kind === 'PRO');
}

export function isPersonalAccount(account: MerchantAccount): boolean {
  return account.kind === 'PERSONAL';
}

export async function fetchMerchantAccounts(): Promise<MerchantAccount[]> {
  await delay(200);
  return structuredClone(mockAccounts);
}

export async function generateDynamicPayment(params: {
  amount: MoneyAmount;
  label: string;
  accountId: string;
  aliasId: string;
}): Promise<{ qr: DynamicQrPayload; transaction: PaymentTransaction; pain001: ReturnType<typeof buildPain001Stub> }> {
  const account = mockAccounts.find((a) => a.id === params.accountId);
  if (!account) {
    throw new Error('Compte introuvable.');
  }
  assertCollectibleAccount(account);

  const alias = account.aliases.find((a) => a.id === params.aliasId);
  if (!alias || alias.status !== 'ACTIVE') {
    throw new Error('Alias PI-SPI invalide ou révoqué.');
  }

  const idempotencyKey = makeIdempotencyKey('dynqr');

  return withIdempotency(idempotencyKey, async () => {
    await delay(350);
    const qr = createDynamicQr({
      amount: params.amount,
      label: params.label,
      aliasId: alias.id,
      aliasValue: alias.value,
      accountId: account.id,
    });

    const endToEndId = buildEndToEndId(merchantProfile.country);
    const pain001 = buildPain001Stub({
      amount: params.amount,
      endToEndId,
      creditorAlias: alias.value,
      remittanceInfo: params.label,
    });

    const now = new Date().toISOString();
    const transaction: PaymentTransaction = {
      id: `tx_${Date.now().toString(36)}`,
      endToEndId,
      mode: 'DYNAMIC',
      status: 'QR_GENERATED',
      amount: params.amount,
      label: params.label,
      accountId: account.id,
      aliasId: alias.id,
      aliasValue: alias.value,
      merchantName: merchantProfile.tradeName,
      qrPayloadId: qr.payloadId,
      createdAt: now,
      updatedAt: now,
      idempotencyKey,
    };

    if (account.consent) {
      await secureStore.setItem(
        `consent.token.${account.id}`,
        account.consent.technicalTokenRef,
      );
    }

    return { qr, transaction, pain001 };
  });
}

export type PayerSimOutcome = 'CONFIRMED' | 'FAILED' | 'EXPIRED';

/** Simulation parcours payeur (SCA) + webhook Hub PI-SPI. */
export async function simulatePayerJourney(params: {
  transaction: PaymentTransaction;
  outcome: PayerSimOutcome;
}): Promise<{ transaction: PaymentTransaction; receipt: PaymentReceipt }> {
  await delay(800);

  let status: PaymentTransaction['status'] = 'AWAITING_SCA';
  const updated: PaymentTransaction = {
    ...params.transaction,
    status,
    updatedAt: new Date().toISOString(),
  };

  await delay(600);
  status = 'PENDING';
  updated.status = status;
  updated.updatedAt = new Date().toISOString();

  await delay(700);

  const finalStatus = params.outcome;
  simulatePaymentWebhook({
    transactionId: updated.id,
    status: finalStatus,
    payerBank: finalStatus === 'CONFIRMED' ? 'ORANGE_MONEY_CI' : undefined,
    reason:
      finalStatus === 'FAILED'
        ? 'SCA refusée par le payeur'
        : finalStatus === 'EXPIRED'
          ? 'TTL QR dépassé'
          : undefined,
  });

  updated.status = finalStatus;
  updated.updatedAt = new Date().toISOString();
  if (finalStatus === 'CONFIRMED') {
    updated.confirmedAt = updated.updatedAt;
    updated.payerBank = 'ORANGE_MONEY_CI';
  } else {
    updated.failureReason =
      finalStatus === 'FAILED' ? 'SCA refusée par le payeur' : 'TTL QR dépassé';
  }

  const receipt: PaymentReceipt = {
    id: `rcp_${Date.now().toString(36)}`,
    transactionId: updated.id,
    endToEndId: updated.endToEndId,
    amount: updated.amount,
    label: updated.label,
    merchantName: updated.merchantName,
    aliasValue: updated.aliasValue,
    status: finalStatus,
    issuedAt: new Date().toISOString(),
    payerBank: updated.payerBank,
  };
  updated.receiptId = receipt.id;

  return { transaction: updated, receipt };
}

/** POST /revoke-consent simulé + purge locale + webhook ASPSP. */
export async function revokeConsent(
  request: RevokeConsentRequest,
): Promise<RevokeConsentResponse> {
  await delay(400);

  const account = mockAccounts.find((a) => a.id === request.accountId);
  if (!account) {
    throw new Error('Compte introuvable pour révocation.');
  }

  await secureStore.purgeAccountSecrets(request.accountId);

  if (account.consent) {
    account.consent = {
      ...account.consent,
      status: 'REVOKED',
    };
  }
  account.aliases = account.aliases.map((a) =>
    request.aliasIds.includes(a.id) ? { ...a, status: 'REVOKED' as const } : a,
  );

  simulateAspSpRevokeWebhook({
    consentId: request.consentId,
    accountId: request.accountId,
  });

  return {
    success: true,
    revokedAt: new Date().toISOString(),
    webhookQueued: true,
  };
}

export function getMerchantProfile() {
  return merchantProfile;
}
