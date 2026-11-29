import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  merchantProfile,
  seedTransactions,
  staff,
  stockItems,
  subscriptionSummary,
  supplierBills,
  terminals,
} from '@/mocks/smartposMocks';
import {
  createDynamicPayment,
  createStaticPaymentRequest,
  fetchAccounts,
  merchantRejectStatic,
  merchantValidateStatic,
  revokeConsent,
  simulateDynamicPayerFlow,
  type DynamicOutcome,
} from '@/services/vortex-pispi';
import type {
  MerchantAccount,
  MerchantProfile,
  MerchantStaffMember,
  PosReceipt,
  PosTerminal,
  PosTransaction,
  StockItem,
  SubscriptionPlanSummary,
  SupplierBill,
  WebhookHistoryEntry,
} from '@/types/smartpos';

interface SmartPosState {
  profile: MerchantProfile;
  accounts: MerchantAccount[];
  transactions: PosTransaction[];
  receipts: PosReceipt[];
  consentWebhooks: WebhookHistoryEntry[];
  terminals: PosTerminal[];
  staff: MerchantStaffMember[];
  supplierBills: SupplierBill[];
  stockItems: StockItem[];
  subscription: SubscriptionPlanSummary;
  activeTerminalId: string;
  loading: boolean;
  consolidatedBalance: number;
  validationQueue: PosTransaction[];
  refreshAccounts: () => Promise<void>;
  setActiveTerminalId: (id: string) => void;
  startDynamicPayment: (params: {
    amount: number;
    label: string;
    accountId: string;
  }) => Promise<{ transaction: PosTransaction; emvcoString: string }>;
  runDynamicPayer: (
    txId: string,
    outcome: DynamicOutcome,
  ) => Promise<PosReceipt>;
  enqueueStaticRequest: (params: {
    amount: number;
    label: string;
    accountId: string;
  }) => Promise<PosTransaction>;
  validateStatic: (txId: string) => Promise<PosReceipt>;
  rejectStatic: (txId: string) => Promise<PosReceipt>;
  revokeAccount: (accountId: string, reason: string) => Promise<void>;
  getTransaction: (id: string) => PosTransaction | undefined;
  getReceiptForTx: (txId: string) => PosReceipt | undefined;
}

const SmartPosContext = createContext<SmartPosState | null>(null);

export function SmartPosProvider({ children }: { children: React.ReactNode }) {
  const [accounts, setAccounts] = useState<MerchantAccount[]>([]);
  const [transactions, setTransactions] =
    useState<PosTransaction[]>(seedTransactions);
  const [receipts, setReceipts] = useState<PosReceipt[]>([]);
  const [consentWebhooks, setConsentWebhooks] = useState<WebhookHistoryEntry[]>(
    [],
  );
  const [activeTerminalId, setActiveTerminalId] = useState(
    terminals[0]?.id ?? 'term_abj_01',
  );
  const [loading, setLoading] = useState(true);

  const refreshAccounts = useCallback(async () => {
    setLoading(true);
    try {
      setAccounts(await fetchAccounts());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAccounts();
  }, [refreshAccounts]);

  const upsertTx = useCallback((tx: PosTransaction) => {
    setTransactions((prev) => {
      const idx = prev.findIndex((t) => t.id === tx.id);
      if (idx === -1) {
        return [tx, ...prev];
      }
      const next = [...prev];
      next[idx] = tx;
      return next;
    });
  }, []);

  const addReceipt = useCallback((receipt: PosReceipt) => {
    setReceipts((prev) =>
      prev.some((r) => r.id === receipt.id) ? prev : [receipt, ...prev],
    );
  }, []);

  const creditBalance = useCallback((accountId: string, amount: number) => {
    setAccounts((prev) =>
      prev.map((a) =>
        a.id === accountId ? { ...a, balanceXof: a.balanceXof + amount } : a,
      ),
    );
  }, []);

  const startDynamicPayment = useCallback(
    async (params: { amount: number; label: string; accountId: string }) => {
      const result = await createDynamicPayment({
        amount: { value: params.amount, currency: 'XOF' },
        label: params.label,
        accountId: params.accountId,
        terminalId: activeTerminalId,
      });
      upsertTx(result.transaction);
      return result;
    },
    [activeTerminalId, upsertTx],
  );

  const runDynamicPayer = useCallback(
    async (txId: string, outcome: DynamicOutcome) => {
      const tx = transactions.find((t) => t.id === txId);
      if (!tx) {
        throw new Error('Transaction introuvable.');
      }
      const result = await simulateDynamicPayerFlow({ transaction: tx, outcome });
      upsertTx(result.transaction);
      addReceipt(result.receipt);
      if (result.transaction.status === 'CONFIRMED') {
        creditBalance(result.transaction.accountId, result.transaction.amount.value);
      }
      return result.receipt;
    },
    [transactions, upsertTx, addReceipt, creditBalance],
  );

  const enqueueStaticRequest = useCallback(
    async (params: { amount: number; label: string; accountId: string }) => {
      const result = await createStaticPaymentRequest({
        accountId: params.accountId,
        terminalId: activeTerminalId,
        payerAmount: { value: params.amount, currency: 'XOF' },
        label: params.label,
      });
      upsertTx(result.transaction);
      return result.transaction;
    },
    [activeTerminalId, upsertTx],
  );

  const validateStatic = useCallback(
    async (txId: string) => {
      const tx = transactions.find((t) => t.id === txId);
      if (!tx) {
        throw new Error('Transaction introuvable.');
      }
      const result = await merchantValidateStatic(tx);
      upsertTx(result.transaction);
      addReceipt(result.receipt);
      creditBalance(result.transaction.accountId, result.transaction.amount.value);
      return result.receipt;
    },
    [transactions, upsertTx, addReceipt, creditBalance],
  );

  const rejectStatic = useCallback(
    async (txId: string) => {
      const tx = transactions.find((t) => t.id === txId);
      if (!tx) {
        throw new Error('Transaction introuvable.');
      }
      const result = await merchantRejectStatic(tx);
      upsertTx(result.transaction);
      addReceipt(result.receipt);
      return result.receipt;
    },
    [transactions, upsertTx, addReceipt],
  );

  const revokeAccount = useCallback(
    async (accountId: string, reason: string) => {
      const result = await revokeConsent({ accountId, reason });
      setConsentWebhooks((prev) => [result.webhook, ...prev]);
      await refreshAccounts();
    },
    [refreshAccounts],
  );

  const consolidatedBalance = useMemo(
    () =>
      accounts
        .filter((a) => a.category === 'BUSINESS')
        .reduce((sum, a) => sum + a.balanceXof, 0),
    [accounts],
  );

  const validationQueue = useMemo(
    () =>
      transactions.filter((t) => t.status === 'AWAITING_MERCHANT_VALIDATION'),
    [transactions],
  );

  const value = useMemo<SmartPosState>(
    () => ({
      profile: merchantProfile,
      accounts,
      transactions,
      receipts,
      consentWebhooks,
      terminals,
      staff,
      supplierBills,
      stockItems,
      subscription: subscriptionSummary,
      activeTerminalId,
      loading,
      consolidatedBalance,
      validationQueue,
      refreshAccounts,
      setActiveTerminalId,
      startDynamicPayment,
      runDynamicPayer,
      enqueueStaticRequest,
      validateStatic,
      rejectStatic,
      revokeAccount,
      getTransaction: (id) => transactions.find((t) => t.id === id),
      getReceiptForTx: (txId) => receipts.find((r) => r.transactionId === txId),
    }),
    [
      accounts,
      transactions,
      receipts,
      consentWebhooks,
      activeTerminalId,
      loading,
      consolidatedBalance,
      validationQueue,
      refreshAccounts,
      startDynamicPayment,
      runDynamicPayer,
      enqueueStaticRequest,
      validateStatic,
      rejectStatic,
      revokeAccount,
    ],
  );

  return (
    <SmartPosContext.Provider value={value}>{children}</SmartPosContext.Provider>
  );
}

export function useSmartPos(): SmartPosState {
  const ctx = useContext(SmartPosContext);
  if (!ctx) {
    throw new Error('useSmartPos doit être utilisé dans SmartPosProvider');
  }
  return ctx;
}
