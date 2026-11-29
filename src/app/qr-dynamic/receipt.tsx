import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  Badge,
  Body,
  Button,
  MoneyText,
  Screen,
  Title,
} from '@/components/ui';
import { useVortex } from '@/context/VortexStore';
import { STATUS_LABELS_FR, statusColor } from '@/features/pos-qr-dynamic';
import { colors } from '@/theme/colors';
import { formatFcfa, formatMoney } from '@/utils/money';

export default function ReceiptScreen() {
  const { txId } = useLocalSearchParams<{ txId: string }>();
  const { getTransaction, getReceiptForTx, consolidatedBalance, accounts } =
    useVortex();
  const tx = getTransaction(txId ?? '');
  const receipt = getReceiptForTx(txId ?? '');
  const account = accounts.find((a) => a.id === tx?.accountId);

  if (!tx) {
    return (
      <Screen>
        <Body>Reçu indisponible.</Body>
        <Button label="Accueil" onPress={() => router.replace('/')} />
      </Screen>
    );
  }

  const badge = statusColor(tx.status);

  return (
    <Screen>
      <ScrollView>
        <Title>Reçu SmartPOS</Title>
        <Badge label={STATUS_LABELS_FR[tx.status]} bg={badge.bg} fg={badge.fg} />

        <View style={styles.card}>
          <Text style={styles.merchant}>{tx.merchantName}</Text>
          <Text style={styles.brand}>T-LIA PAY · IKL PAYMENT SERVICES</Text>
          <MoneyText size="xl">{formatMoney(tx.amount)}</MoneyText>
          <Body>{tx.label}</Body>
          <Row k="Réf. E2E" v={tx.endToEndId} />
          <Row k="Alias" v={tx.aliasValue} />
          <Row k="Mode" v={tx.mode === 'DYNAMIC' ? 'QR Dynamique MPM' : 'QR Statique'} />
          {tx.payerBank ? <Row k="Banque payeur" v={tx.payerBank} /> : null}
          {tx.failureReason ? <Row k="Motif" v={tx.failureReason} /> : null}
          <Row
            k="Émis"
            v={new Date(receipt?.issuedAt ?? tx.updatedAt).toLocaleString('fr-FR')}
          />
          {receipt ? <Row k="N° reçu" v={receipt.id} /> : null}
        </View>

        <View style={styles.balance}>
          <Text style={styles.balanceLabel}>Solde compte après opération</Text>
          <MoneyText size="lg">
            {formatFcfa(account?.balance ?? 0)}
          </MoneyText>
          <Text style={styles.balanceLabel}>Solde consolidé pro</Text>
          <MoneyText size="md">{formatFcfa(consolidatedBalance)}</MoneyText>
        </View>

        <Button
          label="Voir le journal"
          onPress={() => router.replace('/transactions')}
        />
        <Button
          label="Nouvel encaissement"
          variant="secondary"
          onPress={() => router.replace('/qr-dynamic')}
        />
        <Button
          label="Accueil"
          variant="ghost"
          onPress={() => router.replace('/')}
        />
      </ScrollView>
    </Screen>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.k}>{k}</Text>
      <Text style={styles.v}>{v}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: 14,
    backgroundColor: colors.white,
    borderRadius: 14,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
  merchant: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.forest,
  },
  brand: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.gold,
    letterSpacing: 0.5,
    marginBottom: 12,
    textTransform: 'uppercase',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  k: { fontSize: 13, color: colors.inkMuted, fontWeight: '600' },
  v: { fontSize: 13, color: colors.ink, flex: 1, textAlign: 'right' },
  balance: {
    marginTop: 16,
    marginBottom: 8,
    padding: 14,
    backgroundColor: colors.forest,
    borderRadius: 12,
  },
  balanceLabel: {
    color: colors.goldSoft,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 6,
  },
});
