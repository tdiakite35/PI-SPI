import { StyleSheet, Text, View } from 'react-native';
import { colors } from '@/theme/colors';
import type { PosReceipt, PosTransaction } from '@/types/smartpos';
import { formatMoney, tabularNumsStyle } from '@/utils/money';
import { StatusBadge } from './StatusBadge';

export function ReceiptCard({
  transaction,
  receipt,
  consolidatedBalance,
  accountBalance,
}: {
  transaction: PosTransaction;
  receipt?: PosReceipt;
  consolidatedBalance?: number;
  accountBalance?: number;
}) {
  return (
    <View style={styles.card}>
      <Text style={styles.brand}>T-LIA PAY · SmartPOS Vortex</Text>
      <Text style={styles.merchant}>{transaction.merchantName}</Text>
      <StatusBadge status={transaction.status} />
      <Text style={[styles.amount, tabularNumsStyle]}>
        {formatMoney(transaction.amount)}
      </Text>
      <Text style={styles.label}>{transaction.label}</Text>
      <Line k="E2E" v={transaction.endToEndId} />
      <Line k="Alias" v={transaction.aliasValue} />
      <Line k="Mode" v={transaction.mode} />
      <Line k="Idempotence" v={transaction.idempotencyKey} />
      {receipt ? <Line k="Reçu" v={receipt.id} /> : null}
      {transaction.failureReason ? (
        <Line k="Motif" v={transaction.failureReason} />
      ) : null}
      {accountBalance !== undefined ? (
        <Line k="Solde compte" v={formatMoney({ value: accountBalance, currency: 'XOF' })} />
      ) : null}
      {consolidatedBalance !== undefined ? (
        <Line
          k="Solde consolidé"
          v={formatMoney({ value: consolidatedBalance, currency: 'XOF' })}
        />
      ) : null}
    </View>
  );
}

function Line({ k, v }: { k: string; v: string }) {
  return (
    <View style={styles.line}>
      <Text style={styles.k}>{k}</Text>
      <Text style={[styles.v, tabularNumsStyle]}>{v}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  brand: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.gold,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  merchant: {
    marginTop: 4,
    marginBottom: 8,
    fontSize: 17,
    fontWeight: '700',
    color: colors.forest,
  },
  amount: {
    marginTop: 10,
    fontSize: 30,
    fontWeight: '800',
    color: colors.forestDeep,
  },
  label: { marginBottom: 10, color: colors.ink, fontSize: 15 },
  line: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    paddingVertical: 5,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  k: { fontSize: 12, color: colors.inkMuted, fontWeight: '600' },
  v: { fontSize: 12, color: colors.ink, flex: 1, textAlign: 'right' },
});
