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
import { STATUS_LABELS_FR, statusColor } from '@/features/transactions';
import { colors } from '@/theme/colors';
import { formatMoney } from '@/utils/money';

export default function TransactionDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getTransaction, getReceiptForTx, webhooks } = useVortex();
  const tx = getTransaction(id ?? '');
  const receipt = getReceiptForTx(id ?? '');
  const relatedWh = webhooks.filter((w) => w.transactionId === id);

  if (!tx) {
    return (
      <Screen>
        <Body>Transaction introuvable.</Body>
        <Button label="Retour" onPress={() => router.back()} />
      </Screen>
    );
  }

  const badge = statusColor(tx.status);

  return (
    <Screen>
      <ScrollView>
        <Title>{tx.label}</Title>
        <Badge label={STATUS_LABELS_FR[tx.status]} bg={badge.bg} fg={badge.fg} />
        <MoneyText size="xl">{formatMoney(tx.amount)}</MoneyText>

        <View style={styles.block}>
          <Line k="EndToEndId" v={tx.endToEndId} />
          <Line k="Alias" v={tx.aliasValue} />
          <Line k="Mode" v={tx.mode} />
          <Line k="Idempotence" v={tx.idempotencyKey} />
          {tx.failureReason ? <Line k="Motif" v={tx.failureReason} /> : null}
          {receipt ? <Line k="Reçu" v={receipt.id} /> : null}
        </View>

        <Text style={styles.section}>Webhooks liés</Text>
        {relatedWh.length === 0 ? (
          <Body muted>Aucun webhook pour cette transaction.</Body>
        ) : (
          relatedWh.map((w) => (
            <View key={w.id} style={styles.wh}>
              <Text style={styles.whType}>{w.type}</Text>
              <Text style={styles.whMeta}>
                {w.source} · {new Date(w.receivedAt).toLocaleString('fr-FR')}
              </Text>
              <Text style={styles.whPayload}>
                {JSON.stringify(w.payload, null, 2)}
              </Text>
            </View>
          ))
        )}

        {receipt ? (
          <Button
            label="Voir le reçu"
            onPress={() =>
              router.push({
                pathname: '/qr-dynamic/receipt',
                params: { txId: tx.id },
              })
            }
          />
        ) : null}
      </ScrollView>
    </Screen>
  );
}

function Line({ k, v }: { k: string; v: string }) {
  return (
    <View style={styles.line}>
      <Text style={styles.k}>{k}</Text>
      <Text style={styles.v}>{v}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    marginTop: 14,
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  line: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    paddingVertical: 6,
  },
  k: { color: colors.inkMuted, fontSize: 13, fontWeight: '600' },
  v: { color: colors.ink, fontSize: 13, flex: 1, textAlign: 'right' },
  section: {
    marginTop: 18,
    marginBottom: 8,
    fontWeight: '700',
    color: colors.forest,
  },
  wh: {
    backgroundColor: colors.white,
    borderRadius: 10,
    padding: 10,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  whType: { fontWeight: '700', color: colors.ink },
  whMeta: { fontSize: 12, color: colors.inkMuted, marginTop: 2 },
  whPayload: {
    marginTop: 6,
    fontSize: 11,
    fontFamily: 'monospace',
    color: colors.ink,
  },
});
