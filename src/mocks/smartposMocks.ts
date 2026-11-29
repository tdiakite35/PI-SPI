import type {
  MerchantAccount,
  MerchantProfile,
  MerchantStaffMember,
  PosTerminal,
  PosTransaction,
  StockItem,
  SubscriptionPlanSummary,
  SupplierBill,
} from '@/types/smartpos';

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

export const merchantProfile: MerchantProfile = {
  id: 'mrc_tlia_abidjan_001',
  legalName: 'T-LIA DIGITAL FINANCE SAS',
  tradeName: "Boutique N'Zi — T-LIA PAY",
  brand: 'T-LIA PAY',
  platform: 'IKL PAYMENT SERVICES',
  mcc: '5411',
  country: 'CI',
  city: 'Abidjan',
};

export const terminals: PosTerminal[] = [
  {
    id: 'term_abj_01',
    name: 'Caisse N\'Zi — Plateau',
    location: 'Abidjan Plateau',
    country: 'CI',
    active: true,
  },
  {
    id: 'term_dkr_01',
    name: 'Kiosque Médina',
    location: 'Dakar Médina',
    country: 'SN',
    active: true,
  },
];

export const staff: MerchantStaffMember[] = [
  {
    id: 'staff_awa',
    displayName: 'Awa Koné',
    role: 'CAISSIER',
    terminalId: 'term_abj_01',
    active: true,
  },
  {
    id: 'staff_moussa',
    displayName: 'Moussa Diop',
    role: 'GERANT',
    terminalId: 'term_abj_01',
    active: true,
  },
  {
    id: 'staff_fatou',
    displayName: 'Fatou Sarr',
    role: 'CAISSIER',
    terminalId: 'term_dkr_01',
    active: true,
  },
];

/** Données démo UEMOA uniquement — pas de N° compte / secrets bruts. */
export const mockAccounts: MerchantAccount[] = [
  {
    id: 'acc_biz_ecobank_ci',
    category: 'BUSINESS',
    providerType: 'BANK',
    label: 'Compte pro Ecobank CI',
    accountMasked: 'CI93 **** **** **** 4821',
    providerName: "Ecobank Côte d'Ivoire",
    country: 'CI',
    currency: 'XOF',
    balanceXof: 4_850_000,
    alias: {
      id: 'alias_nz_boutique',
      value: 'boutique.nzi@ecobank.ci',
      label: "Alias boutique N'Zi",
      status: 'ACTIVE',
      createdAt: daysAgo(40),
    },
    consent: {
      id: 'cns_ecobank_001',
      status: 'ACTIVE',
      grantedAt: daysAgo(15),
      expiresAt: daysFromNow(75),
      scopes: ['PAYMENT_INITIATION', 'ACCOUNT_INFO', 'BALANCE'],
      technicalTokenRef: 'tok_ref_eco_ci_opaque_7f3a',
    },
    syncStatus: 'SYNCED',
  },
  {
    id: 'acc_biz_orange_ci',
    category: 'BUSINESS',
    providerType: 'EME',
    label: 'Wallet pro Orange Money CI',
    accountMasked: 'OM **** **** 2291',
    providerName: 'Orange Money Côte d\'Ivoire',
    country: 'CI',
    currency: 'XOF',
    balanceXof: 1_120_000,
    alias: {
      id: 'alias_om_pro',
      value: 'tlia.om@orange.ci',
      label: 'Alias OM pro',
      status: 'ACTIVE',
      createdAt: daysAgo(25),
    },
    consent: {
      id: 'cns_om_001',
      status: 'ACTIVE',
      grantedAt: daysAgo(10),
      expiresAt: daysFromNow(80),
      scopes: ['PAYMENT_INITIATION', 'BALANCE'],
      technicalTokenRef: 'tok_ref_om_ci_opaque_44aa',
    },
    syncStatus: 'SYNCED',
  },
  {
    id: 'acc_biz_boa_sn',
    category: 'BUSINESS',
    providerType: 'BANK',
    label: 'Compte pro BOA Sénégal',
    accountMasked: 'SN08 **** **** **** 3344',
    providerName: 'Bank of Africa Sénégal',
    country: 'SN',
    currency: 'XOF',
    balanceXof: 920_000,
    alias: {
      id: 'alias_dakar_kiosk',
      value: 'kiosk.dakar@boa.sn',
      label: 'Kiosque Dakar',
      status: 'ACTIVE',
      createdAt: daysAgo(60),
    },
    consent: {
      id: 'cns_boa_sn_001',
      status: 'ACTIVE',
      grantedAt: daysAgo(60),
      expiresAt: daysFromNow(30),
      scopes: ['PAYMENT_INITIATION', 'ACCOUNT_INFO', 'BALANCE'],
      technicalTokenRef: 'tok_ref_boa_sn_opaque_2e11',
    },
    syncStatus: 'SYNCED',
  },
  {
    id: 'acc_personal_wave',
    category: 'PERSONAL',
    providerType: 'EME',
    label: 'Compte personnel Wave',
    accountMasked: 'SN-- **** **** **** 7788',
    providerName: 'Wave Sénégal',
    country: 'SN',
    currency: 'XOF',
    balanceXof: 85_000,
    alias: null,
    consent: null,
    syncStatus: 'ERROR',
  },
];

export const seedTransactions: PosTransaction[] = [
  {
    id: 'tx_seed_001',
    endToEndId: 'E2E20261128CI0001',
    status: 'CONFIRMED',
    mode: 'DYNAMIC_MPM',
    sourceChannel: 'QR_DYNAMIC',
    amount: { value: 12_500, currency: 'XOF' },
    label: 'Courses — client Awa',
    accountId: 'acc_biz_ecobank_ci',
    aliasValue: 'boutique.nzi@ecobank.ci',
    merchantName: merchantProfile.tradeName,
    terminalId: 'term_abj_01',
    idempotencyKey: 'idem_seed_001',
    createdAt: daysAgo(1),
    updatedAt: daysAgo(1),
    confirmedAt: daysAgo(1),
    receiptId: 'rcp_seed_001',
    webhookHistory: [
      {
        id: 'wh_s1',
        type: 'VERIFICATION_REQUESTED',
        status: 'DELIVERED',
        at: daysAgo(1),
      },
      {
        id: 'wh_s2',
        type: 'DEBIT_CONFIRMED',
        status: 'DELIVERED',
        at: daysAgo(1),
      },
      {
        id: 'wh_s3',
        type: 'CREDIT_CONFIRMED',
        status: 'DELIVERED',
        at: daysAgo(1),
      },
      {
        id: 'wh_s4',
        type: 'SETTLEMENT_COMPLETED',
        status: 'DELIVERED',
        at: daysAgo(1),
      },
    ],
  },
  {
    id: 'tx_seed_002',
    endToEndId: 'E2E20261127CI0002',
    status: 'EXPIRED',
    mode: 'DYNAMIC_MPM',
    sourceChannel: 'QR_DYNAMIC',
    amount: { value: 3_000, currency: 'XOF' },
    label: 'Boisson',
    accountId: 'acc_biz_orange_ci',
    aliasValue: 'tlia.om@orange.ci',
    merchantName: merchantProfile.tradeName,
    terminalId: 'term_abj_01',
    idempotencyKey: 'idem_seed_002',
    createdAt: daysAgo(2),
    updatedAt: daysAgo(2),
    failureReason: 'QR expiré (TTL dépassé)',
    webhookHistory: [
      {
        id: 'wh_s5',
        type: 'SETTLEMENT_FAILED',
        status: 'DELIVERED',
        at: daysAgo(2),
        detail: 'TTL dépassé',
      },
    ],
  },
];

export const supplierBills: SupplierBill[] = [
  {
    id: 'sup_001',
    supplierName: 'SODECI — Abidjan',
    amount: { value: 85_000, currency: 'XOF' },
    dueDate: daysFromNow(12),
    status: 'OPEN',
  },
  {
    id: 'sup_002',
    supplierName: 'DistriBoissons SN',
    amount: { value: 240_000, currency: 'XOF' },
    dueDate: daysAgo(3),
    status: 'OVERDUE',
  },
];

export const stockItems: StockItem[] = [
  {
    id: 'stk_001',
    sku: 'EAU-15L',
    name: 'Eau 1,5 L',
    quantity: 48,
    unitPriceXof: 500,
  },
  {
    id: 'stk_002',
    sku: 'RIZ-25KG',
    name: 'Riz 25 kg',
    quantity: 12,
    unitPriceXof: 18_500,
  },
  {
    id: 'stk_003',
    sku: 'HUILE-5L',
    name: 'Huile 5 L',
    quantity: 20,
    unitPriceXof: 7_200,
  },
];

export const subscriptionSummary: SubscriptionPlanSummary = {
  planId: 'plan_pays_001',
  name: 'SmartPOS Pay-as-you-sell',
  model: 'PAY_AS_YOU_SELL',
  caByTerminal: [
    { terminalId: 'term_abj_01', period: 'DAY', amountXof: 185_000 },
    { terminalId: 'term_abj_01', period: 'MONTH', amountXof: 3_420_000 },
    { terminalId: 'term_abj_01', period: 'YEAR', amountXof: 28_100_000 },
    { terminalId: 'term_dkr_01', period: 'DAY', amountXof: 92_000 },
    { terminalId: 'term_dkr_01', period: 'MONTH', amountXof: 1_650_000 },
    { terminalId: 'term_dkr_01', period: 'YEAR', amountXof: 14_200_000 },
  ],
};

/** Cinq scénarios de test inclus (démo LIF-BCEAO). */
export const TEST_SCENARIOS = [
  {
    id: 'S1',
    title: 'QR Dynamique — parcours confirmé',
    steps: 'Montant → compte BUSINESS → QR → SCA OK → SETTLEMENT_COMPLETED',
  },
  {
    id: 'S2',
    title: 'Blocage compte PERSONAL',
    steps: 'Sélection PERSONAL → message clair, pas de QR',
  },
  {
    id: 'S3',
    title: 'QR Statique — VALIDATE marchand',
    steps: 'Scan mock → AWAITING_MERCHANT_VALIDATION → VALIDATE → CONFIRMED',
  },
  {
    id: 'S4',
    title: 'QR Statique — REJECT marchand',
    steps: 'Scan mock → AWAITING_MERCHANT_VALIDATION → REJECT → REJECTED',
  },
  {
    id: 'S5',
    title: 'Révocation consentement + webhook ASPSP',
    steps: 'Révoquer → purge locale → CONSENT_REVOKED',
  },
] as const;
