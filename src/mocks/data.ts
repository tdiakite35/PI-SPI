import type {
  MerchantAccount,
  MerchantProfile,
  PaymentTransaction,
  WebhookEvent,
} from '@/types';

export const merchantProfile: MerchantProfile = {
  id: 'mrc_tlia_abidjan_001',
  legalName: 'T-LIA DIGITAL FINANCE SAS',
  tradeName: "Boutique N'Zi — T-LIA PAY",
  mcc: '5411',
  country: 'CI',
  city: 'Abidjan',
  brand: 'T-LIA PAY',
  platform: 'IKL PAYMENT SERVICES',
};

function daysFromNow(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

function daysAgo(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString();
}

/** Comptes réalistes CI/SN — BUSINESS/PRO encaissables, PERSONAL bloqué. */
export const mockAccounts: MerchantAccount[] = [
  {
    id: 'acc_biz_ecobank_ci',
    kind: 'BUSINESS',
    label: 'Compte pro Ecobank CI',
    ibanMasked: 'CI93 **** **** **** 4821',
    currency: 'XOF',
    aspsp: 'ECOBANK_CI',
    aspspDisplayName: 'Ecobank Côte d\'Ivoire',
    balance: 4_850_000,
    aliases: [
      {
        id: 'alias_nz_boutique',
        value: 'boutique.nzi@ecobank.ci',
        label: 'Alias boutique N\'Zi',
        accountId: 'acc_biz_ecobank_ci',
        status: 'ACTIVE',
        createdAt: daysAgo(40),
      },
    ],
    consent: {
      id: 'cns_ecobank_001',
      accountId: 'acc_biz_ecobank_ci',
      status: 'ACTIVE',
      grantedAt: daysAgo(15),
      expiresAt: daysFromNow(75),
      scopes: ['PAYMENT_INITIATION', 'ACCOUNT_INFO', 'BALANCE'],
      technicalTokenRef: 'tok_ref_eco_ci_opaque_7f3a',
    },
  },
  {
    id: 'acc_pro_sgbci',
    kind: 'PRO',
    label: 'Compte PRO SGBCI',
    ibanMasked: 'CI59 **** **** **** 1190',
    currency: 'XOF',
    aspsp: 'SGBCI',
    aspspDisplayName: 'Société Générale Côte d\'Ivoire',
    balance: 1_275_500,
    aliases: [
      {
        id: 'alias_sg_pro',
        value: 'tlia.pro@sgbci.ci',
        label: 'Alias PRO SGBCI',
        accountId: 'acc_pro_sgbci',
        status: 'ACTIVE',
        createdAt: daysAgo(20),
      },
    ],
    consent: {
      id: 'cns_sgbci_001',
      accountId: 'acc_pro_sgbci',
      status: 'ACTIVE',
      grantedAt: daysAgo(5),
      expiresAt: daysFromNow(85),
      scopes: ['PAYMENT_INITIATION', 'BALANCE'],
      technicalTokenRef: 'tok_ref_sg_ci_opaque_91bc',
    },
  },
  {
    id: 'acc_biz_boa_sn',
    kind: 'BUSINESS',
    label: 'Compte pro BOA Sénégal',
    ibanMasked: 'SN08 **** **** **** 3344',
    currency: 'XOF',
    aspsp: 'BOA_SN',
    aspspDisplayName: 'Bank of Africa Sénégal',
    balance: 920_000,
    aliases: [
      {
        id: 'alias_dakar_kiosk',
        value: 'kiosk.dakar@boa.sn',
        label: 'Kiosque Dakar',
        accountId: 'acc_biz_boa_sn',
        status: 'ACTIVE',
        createdAt: daysAgo(60),
      },
    ],
    consent: {
      id: 'cns_boa_sn_001',
      accountId: 'acc_biz_boa_sn',
      status: 'ACTIVE',
      grantedAt: daysAgo(60),
      expiresAt: daysFromNow(30),
      scopes: ['PAYMENT_INITIATION', 'ACCOUNT_INFO', 'BALANCE'],
      technicalTokenRef: 'tok_ref_boa_sn_opaque_2e11',
    },
  },
  {
    id: 'acc_personal_wave',
    kind: 'PERSONAL',
    label: 'Compte personnel Wave',
    ibanMasked: 'SN-- **** **** **** 7788',
    currency: 'XOF',
    aspsp: 'WAVE_SN',
    aspspDisplayName: 'Wave Sénégal',
    balance: 85_000,
    aliases: [],
    consent: null,
  },
];

export const seedTransactions: PaymentTransaction[] = [
  {
    id: 'tx_seed_001',
    endToEndId: 'E2E20261128CI0001',
    mode: 'DYNAMIC',
    status: 'CONFIRMED',
    amount: { value: 12_500, currency: 'XOF' },
    label: 'Courses — client Awa',
    accountId: 'acc_biz_ecobank_ci',
    aliasId: 'alias_nz_boutique',
    aliasValue: 'boutique.nzi@ecobank.ci',
    merchantName: merchantProfile.tradeName,
    createdAt: daysAgo(1),
    updatedAt: daysAgo(1),
    confirmedAt: daysAgo(1),
    payerBank: 'ORANGE_MONEY_CI',
    receiptId: 'rcp_seed_001',
    idempotencyKey: 'idem_seed_001',
  },
  {
    id: 'tx_seed_002',
    endToEndId: 'E2E20261127CI0002',
    mode: 'DYNAMIC',
    status: 'EXPIRED',
    amount: { value: 3_000, currency: 'XOF' },
    label: 'Boisson',
    accountId: 'acc_pro_sgbci',
    aliasId: 'alias_sg_pro',
    aliasValue: 'tlia.pro@sgbci.ci',
    merchantName: merchantProfile.tradeName,
    createdAt: daysAgo(2),
    updatedAt: daysAgo(2),
    failureReason: 'QR expiré (TTL dépassé)',
    receiptId: 'rcp_seed_002',
    idempotencyKey: 'idem_seed_002',
  },
];

export const seedWebhooks: WebhookEvent[] = [];
