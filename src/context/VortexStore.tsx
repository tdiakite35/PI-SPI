import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { seedTransactions } from '@/mocks/data';
import {
  fetchMerchantAccounts,
  revokeConsent,
  subscribeWebhooks,
} from '@/services/vortex-pispi';
import type {
  MerchantAccount,
  PaymentReceipt,
  PaymentTransaction,
  WebhookEvent,
} from '@/types';

interface VortexState {
  accounts: MerchantAccount[];
  transactions: PaymentTransaction[];
  receipts: PaymentReceipt[];
  webhooks: WebhookEvent[];
  loading: boolean;
  consolidatedBalance: number;
  refreshAccounts: () => Promise<void>;
  upsertTransaction: (tx: PaymentTransaction) => void;
  addReceipt: (receipt: PaymentReceipt) => void;
  applyBalanceCredit: (accountId: string, amount: number) => void;
  revokeAccountConsent: (accountId: string, reason: string) => Promise<void>;
  getTransaction: (id: string) => PaymentTransaction | undefined;
  getReceiptForTx: (txId: string) => PaymentReceipt | undefined;
}

const VortexContext = createContext<VortexState | null>(null);

export function VortexProvider({ children }: { children: React.ReactNode }) {
  const [accounts, setAccounts] = useState<MerchantAccount[]>([]);
  const [transactions, setTransactions] =
    useState<PaymentTransaction[]>(seedTransactions);
  const [receipts, setReceipts] = useState<PaymentReceipt[]>([]);
  const [webhooks, setWebhooks] = useState<WebhookEvent[]>([]);
  const [loading, setLoading] = useState(true);

  const refreshAccounts = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchMerchantAccounts();
      setAccounts(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshAccounts();
  }, [refreshAccounts]);

  useEffect(() => {
    return subscribeWebhooks((event) => {
      setWebhooks((prev) => [event, ...prev]);
    });
  }, []);

  const upsertTransaction = useCallback((tx: PaymentTransaction) => {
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

  const addReceipt = useCallback((receipt: PaymentReceipt) => {
    setReceipts((prev) => {
      if (prev.some((r) => r.id === receipt.id)) {
        return prev;
      }
      return [receipt, ...prev];
    });
  }, []);

  const applyBalanceCredit = useCallback((accountId: string, amount: number) => {
    setAccounts((prev) =>
      prev.map((a) =>
        a.id === accountId ? { ...a, balance: a.balance + amount } : a,
      ),
    );
  }, []);

  const revokeAccountConsent = useCallback(
    async (accountId: string, reason: string) => {
      const account = accounts.find((a) => a.id === accountId);
      if (!account?.consent) {
        throw new Error('Aucun consentement à révoquer.');
      }
      await revokeConsent({
        consentId: account.consent.id,
        accountId,
        aliasIds: account.aliases.map((a) => a.id),
        reason,
      });
      await refreshAccounts();
    },
    [accounts, refreshAccounts],
  );

  const getTransaction = useCallback(
    (id: string) => transactions.find((t) => t.id === id),
    [transactions],
  );

  const getReceiptForTx = useCallback(
    (txId: string) => receipts.find((r) => r.transactionId === txId),
    [receipts],
  );

  const consolidatedBalance = useMemo(
    () =>
      accounts
        .filter((a) => a.kind === 'BUSINESS' || a.kind === 'PRO')
        .reduce((sum, a) => sum + a.balance, 0),
    [accounts],
  );

  const value = useMemo(
    () => ({
      accounts,
      transactions,
      receipts,
      webhooks,
      loading,
      consolidatedBalance,
      refreshAccounts,
      upsertTransaction,
      addReceipt,
      applyBalanceCredit,
      revokeAccountConsent,
      getTransaction,
      getReceiptForTx,
    }),
    [
      accounts,
      transactions,
      receipts,
      webhooks,
      loading,
      consolidatedBalance,
      refreshAccounts,
      upsertTransaction,
      addReceipt,
      applyBalanceCredit,
      revokeAccountConsent,
      getTransaction,
      getReceiptForTx,
    ],
  );

  return (
    <VortexContext.Provider value={value}>{children}</VortexContext.Provider>
  );
}

export function useVortex(): VortexState {
  const ctx = useContext(VortexContext);
  if (!ctx) {
    throw new Error('useVortex doit être utilisé dans VortexProvider');
  }
  return ctx;
}
